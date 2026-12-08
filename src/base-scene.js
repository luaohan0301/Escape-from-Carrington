import Phaser from 'phaser';
import { createBaseMap, MAP_WIDTH, MAP_HEIGHT, PLAYER_START, VEHICLES } from './base-map.js';
import { createPlayerControls } from './controls.js';
import { createEscapeObjective, createVanLock } from './escape-objective.js';
import { FanCrowd } from './fan-crowd.js';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, GAME_RULES } from './game-config.js';
import { TASK_HINTS } from './red-devils.js';
import { animateActor, configureActor, createActorTextures, resetActor } from './pixel-actors.js';
import { TeamSquad } from './team-squad.js';
import { scoreEscape } from './scoring.js';
import { createMatchEvents, MAX_EVENT_EXTRA_MS, RAIN_SPEED } from './match-events.js';

const rules = GAME_RULES.player;

export class BaseScene extends Phaser.Scene {
  constructor(touch, ui) {
    super('base');
    this.touch = touch;
    this.ui = ui;
  }

  create() {
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
    const obstacles = createBaseMap(this);
    createActorTextures(this, 'player');
    this.player = configureActor(this.physics.add.sprite(PLAYER_START.x, PLAYER_START.y, 'player-idle'), 'player');
    this.physics.add.collider(this.player, obstacles);
    this.controls = createPlayerControls(this, this.touch, {
      interact: () => this.interact(),
      togglePause: () => this.togglePause(),
    });
    this.crowd = new FanCrowd(this, this.player, obstacles);
    this.team = new TeamSquad(this, obstacles);
    this.objective = createEscapeObjective(rules.interactionRange);
    this.vehicleMarker = this.add.graphics();
    this.activeRun = false;
    this.resetRun();
    this.leaveRun();
    this.ui.ready();
  }

  enterRun(difficultyKey) {
    this.activeRun = true;
    this.resetRun(difficultyKey);
  }

  leaveRun() {
    this.activeRun = false;
    this.stopDriving();
    this.freezeBase();
  }

  stopDriving() {
    if (this.scene.isActive('drive')) this.scene.stop('drive');
    this.scene.setVisible(true);
  }

  resetRun(difficultyKey = this.difficultyKey ?? DEFAULT_DIFFICULTY) {
    this.stopDriving();
    this.difficultyKey = difficultyKey;
    this.difficulty = DIFFICULTIES[difficultyKey];
    this.controls.clear();
    this.player.enableBody().setActive(true).setVisible(true);
    resetActor(this.player, 'player', PLAYER_START.x, PLAYER_START.y);
    this.crowd.reset(this.difficulty);
    this.team.reset(this.difficulty);
    this.objective.reset();
    this.physics.resume();

    this.started = false;
    this.paused = false;
    this.ended = false;
    this.elapsedMs = 0;
    this.remainingMs = this.difficulty.durationSeconds * 1000;
    this.stamina = rules.staminaMax;
    this.exhausted = false;
    this.mood = this.difficulty.mood;
    this.lock = null;
    this.lockOpen = false;
    this.challengeAttempts = 0;
    this.challengeWins = 0;
    this.eventsDeck = createMatchEvents('player');
    this.addedTime = 0;
    this.slowUntil = 0;
    this.markTarget();
    this.ui.reset(this.difficultyKey, this.crowd.count, rules.staminaMax);
    this.updateHUD();
  }

  togglePause() {
    if (!this.activeRun || this.ended) return;
    if (this.objective.stage === 'drive') {
      if (this.scene.isActive('drive')) this.scene.get('drive').togglePause();
      return;
    }

    this.paused = !this.paused;
    if (this.paused) this.freezeBase();
    else {
      this.controls.clear();
      this.physics.resume();
      this.player.anims.resume();
      this.crowd.freeze(false);
      this.team.freeze(false);
    }
    this.ui.setPaused(this.paused);
  }

  freezeBase() {
    this.controls.clear();
    this.player.setVelocity(0);
    this.physics.pause();
    this.player.anims.pause();
    this.crowd.freeze(true);
    this.team.freeze(true);
  }

  markTarget() {
    this.vehicleMarker.clear();
    const stage = this.objective.stage;
    if (stage === 'gather') return;
    const { x, y, width, height } = stage === 'bus' ? VEHICLES.bus : VEHICLES.van;
    this.vehicleMarker.lineStyle(1, 0xffd789, 1).strokeRect(x - 2, y - 2, width + 4, height + 4);
  }

  showStage() {
    this.markTarget();
    const stage = this.objective.stage;
    this.ui.showTask(stage, TASK_HINTS[stage]);
  }

  updateHUD() {
    this.ui.update({
      seconds: Math.ceil(this.remainingMs / 1000),
      stamina: this.stamina,
      mood: this.mood,
      occupiedCount: this.crowd.occupiedCount,
      zoneCount: this.crowd.zones.length,
      alertCount: this.crowd.alertCount,
      team: this.team.stats,
      challenge: this.ended ? null : this.lockOpen ? this.lock.status(this.elapsedMs) : this.crowd.challengeStatus(this.elapsedMs),
    });
  }

  startRun() {
    if (this.started) return;
    this.started = true;
    this.applyEvent();
  }

  applyEvent() {
    const event = this.eventsDeck.take(this.elapsedMs);
    if (!event) return;
    this.adjustMood(event.mood ?? 0);
    this.adjustStamina(event.stamina ?? 0);
    const extra = Math.min(event.addedTime ?? 0, MAX_EVENT_EXTRA_MS - this.addedTime);
    this.addedTime += extra;
    this.remainingMs += extra;
    if (event.slowMs) this.slowUntil = this.elapsedMs + event.slowMs;
    this.ui.showEvent(event.id);
  }

  adjustMood(change) {
    this.mood = Phaser.Math.Clamp(this.mood + change, 0, 100);
  }

  adjustStamina(change) {
    this.stamina = Phaser.Math.Clamp(this.stamina + change, 0, rules.staminaMax);
    if (this.stamina === 0) this.exhausted = true;
    if (this.stamina >= rules.sprintResumeStamina) this.exhausted = false;
  }

  recordChallenge(passed) {
    this.challengeAttempts++;
    if (passed) this.challengeWins++;
  }

  settleFanChallenge(outcome) {
    const passed = outcome === 'passed';
    this.recordChallenge(passed);
    const challenge = GAME_RULES.challenge;
    this.adjustStamina(passed ? challenge.staminaReward : -challenge.staminaPenalty);
    this.adjustMood(passed ? challenge.moodOnWin : challenge.moodOnMiss);
    this.ui.setHint(passed ? '挑战成功，恢复体力。' : '错过球迷挑战，损失少量体力。');
    this.updateHUD();
  }

  answerLock() {
    const { success, done } = this.lock.answer(this.elapsedMs);
    this.recordChallenge(success);
    if (done) {
      this.lockOpen = false;
      this.objective.unlock();
      this.showStage();
    } else if (!success) {
      this.lockOpen = false;
      this.ui.setHint('解锁错过判定区，已命中的进度保留。按 E 或点「交互」继续。');
    }
    this.updateHUD();
  }

  interact() {
    if (!this.activeRun || this.paused || this.ended || this.objective.stage === 'drive') return;
    this.startRun();
    if (this.lockOpen) {
      this.answerLock();
      return;
    }
    if (this.crowd.challenge) {
      this.settleFanChallenge(this.crowd.answerChallenge(this.elapsedMs));
      return;
    }

    switch (this.objective.interact(this.player)) {
      case 'bus-far':
        this.ui.setHint(TASK_HINTS.busFar);
        break;
      case 'van-far':
        this.ui.setHint(TASK_HINTS.vanFar);
        break;
      case 'gather':
        this.showStage();
        break;
      case 'call': {
        const called = this.team.callNearest(this.player);
        const { calls, required } = this.team.stats;
        this.ui.setHint(calls >= required ? '全队已收到通知，等待队友走到小货车旁集合。'
          : called ? `已召集 ${calls}/${required}，继续找地图上带号码的队友。`
            : '走到等待中的队友旁按 E 或点「交互」。');
        break;
      }
      case 'unlock':
        if (this.lock) this.lock.restart(this.elapsedMs);
        else this.lock = createVanLock(this.difficulty, this.elapsedMs);
        this.lockOpen = true;
        break;
      case 'board':
        this.team.board();
        this.player.disableBody(true, true);
        this.showStage();
        break;
      case 'wait':
        this.ui.setHint(TASK_HINTS.boarding);
        break;
      case 'drive':
        this.launchDrive();
        return;
    }
    this.updateHUD();
  }

  launchDrive() {
    this.freezeBase();
    this.scene.setVisible(false);
    this.scene.launch('drive', {
      key: this.difficultyKey, difficulty: this.difficulty,
      complete: result => this.finish(result),
    });
  }

  finish({ won, reason, driveMs = 0, durability = 0, driveRemainingMs = 0 }) {
    if (!this.activeRun || this.ended) return;
    this.ended = true;
    const { gathered, aboard, total } = this.team.stats;
    const result = scoreEscape({
      won, reason, walkMs: this.elapsedMs, driveMs, driveRemainingMs, durability,
      gathered, aboard, teamTotal: total, challengeAttempts: this.challengeAttempts, challengeWins: this.challengeWins,
    }, this.difficulty);
    if (this.objective.stage !== 'drive') {
      this.freezeBase();
      this.vehicleMarker.clear();
      this.updateHUD();
    }
    this.ui.finish(result, this.difficultyKey);
  }

  update(_, delta) {
    if (!this.activeRun || this.paused || this.ended || this.objective.stage === 'drive') return;

    const direction = this.controls.read();
    if (direction.lengthSq() > 0) this.startRun();
    if (!this.started) return;

    this.elapsedMs += delta;
    this.remainingMs = Math.max(0, this.remainingMs - delta);
    if (!this.remainingMs) {
      this.finish({ won: false, reason: '步行阶段时间耗尽。' });
      return;
    }

    this.applyEvent();
    if (this.lockOpen && this.lock.expired(this.elapsedMs)) this.answerLock();
    let stage = this.objective.stage;
    const canChallenge = !this.lockOpen && stage !== 'boarding' && stage !== 'depart';
    const challengeOutcome = this.crowd.update(this.elapsedMs, this.mood, canChallenge);
    if (challengeOutcome) this.settleFanChallenge(challengeOutcome);

    this.team.update(stage === 'gather');
    this.objective.syncTeam(this.team.stats);
    if (stage !== this.objective.stage) {
      stage = this.objective.stage;
      this.showStage();
    }
    const moving = this.player.active && !this.crowd.challenge && !this.lockOpen && direction.lengthSq() > 0;
    const sprinting = moving && this.controls.sprintHeld() && !this.exhausted;
    if (moving) {
      const rate = sprinting ? -rules.staminaDrainPerSecond : rules.staminaRecoveryPerSecond;
      this.adjustStamina(rate * delta / 1000);
    }
    const rain = this.elapsedMs < this.slowUntil ? RAIN_SPEED : 1;
    direction.normalize().scale(moving ? rain * (sprinting ? rules.sprintSpeed : rules.walkSpeed) : 0);
    this.player.setVelocity(direction.x, direction.y);
    animateActor(this.player, moving);
    this.updateHUD();
  }
}
