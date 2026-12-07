import Phaser from 'phaser';
import { createBaseMap, MAP_WIDTH, MAP_HEIGHT, PLAYER_START, VEHICLES } from './base-map.js';
import { createPlayerControls } from './controls.js';
import { createEscapeObjective } from './escape-objective.js';
import { FanCrowd } from './fan-crowd.js';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, GAME_RULES } from './game-config.js';
import { TASK_HINTS } from './red-devils.js';
import { FACTIONS, animateActor, configureActor, createActorTextures, resetActor } from './pixel-actors.js';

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
    this.controls.clear();
    this.player.setVelocity(0);
    this.physics.pause();
    this.freezeActors(true);
  }

  resetRun(difficultyKey = this.difficultyKey ?? DEFAULT_DIFFICULTY) {
    this.difficultyKey = difficultyKey;
    this.difficulty = DIFFICULTIES[difficultyKey];
    this.controls.clear();
    const look = Phaser.Math.Between(0, FACTIONS.player.looks.length - 1);
    resetActor(this.player, 'player', PLAYER_START.x, PLAYER_START.y, look);
    this.crowd.reset(this.difficulty);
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
    this.markTarget();
    this.ui.reset(this.difficultyKey, this.crowd.count, rules.staminaMax);
    this.updateHUD();
  }

  togglePause() {
    if (!this.activeRun || this.ended) return;
    this.paused = !this.paused;
    this.controls.clear();
    this.player.setVelocity(0);
    if (this.paused) this.physics.pause();
    else this.physics.resume();
    this.freezeActors(this.paused);
    this.ui.setPaused(this.paused);
  }

  freezeActors(frozen) {
    if (frozen) this.player.anims.pause();
    else this.player.anims.resume();
    this.crowd.freeze(frozen);
  }

  markTarget() {
    const { x, y, width, height } = VEHICLES[this.objective.stage];
    this.vehicleMarker.clear().lineStyle(1, 0xffd789, 1)
      .strokeRect(x - 2, y - 2, width + 4, height + 4);
  }

  updateHUD() {
    this.ui.update({
      seconds: Math.ceil(this.remainingMs / 1000),
      stamina: this.stamina,
      mood: this.mood,
      occupiedCount: this.crowd.occupiedCount,
      zoneCount: this.crowd.zones.length,
      alertCount: this.crowd.alertCount,
      challenge: this.ended ? null : this.crowd.challengeStatus(this.elapsedMs),
    });
  }

  startRun() {
    if (this.started) return;
    this.started = true;
    this.applyEvent(GAME_RULES.events.mood);
  }

  applyEvent(options) {
    const event = Phaser.Utils.Array.GetRandom(options);
    this.adjustMood(event.mood ?? 0);
    this.adjustStamina(event.stamina ?? 0);
    this.nextEventAt = this.elapsedMs +
      Phaser.Math.Between(GAME_RULES.events.minDelayMs, GAME_RULES.events.maxDelayMs);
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

  settleChallenge(outcome) {
    const passed = outcome === 'passed';
    const challenge = GAME_RULES.challenge;
    this.adjustStamina(passed ? challenge.staminaReward : -challenge.staminaPenalty);
    this.adjustMood(passed ? challenge.moodOnWin : challenge.moodOnMiss);
    this.ui.setHint(passed ? '挑战成功，恢复体力。继续撤离！' : '错过挑战，损失少量体力。继续撤离！');
    this.updateHUD();
  }

  interact() {
    if (!this.activeRun || this.paused || this.ended) return;
    this.startRun();
    if (this.crowd.challenge) {
      this.settleChallenge(this.crowd.answerChallenge(this.elapsedMs));
      return;
    }

    const result = this.objective.interact(this.player);
    if (result === 'out-of-range') {
      this.ui.setHint(this.objective.stage === 'bus' ? TASK_HINTS.busFar : TASK_HINTS.vanFar);
    } else if (result === 'advanced') {
      this.markTarget();
      this.ui.showTask('van', TASK_HINTS.van);
    } else {
      this.finish(result);
    }
  }

  finish(outcome) {
    this.ended = true;
    this.player.setVelocity(0);
    this.physics.pause();
    this.freezeActors(true);
    this.controls.clear();
    this.vehicleMarker.clear();
    this.updateHUD();
    this.ui.finish(outcome, this.difficulty.durationSeconds, this.difficultyKey);
  }

  update(_, delta) {
    if (!this.activeRun || this.paused || this.ended) return;

    const direction = this.controls.read();
    if (direction.lengthSq() > 0) this.startRun();
    if (!this.started) return;

    this.elapsedMs += delta;
    this.remainingMs = Math.max(0, this.remainingMs - delta);
    const outcome = this.objective.outcome(this.remainingMs);
    if (outcome) {
      this.finish(outcome);
      return;
    }

    if (this.elapsedMs >= this.nextEventAt) {
      this.applyEvent([...GAME_RULES.events.mood, GAME_RULES.events.supplies]);
    }
    const challengeOutcome = this.crowd.update(this.elapsedMs, this.mood);
    if (challengeOutcome) this.settleChallenge(challengeOutcome);

    const moving = !this.crowd.challenge && direction.lengthSq() > 0;
    const sprinting = moving && this.controls.sprintHeld() && !this.exhausted;
    if (moving) {
      const rate = sprinting ? -rules.staminaDrainPerSecond : rules.staminaRecoveryPerSecond;
      this.adjustStamina(rate * delta / 1000);
    }
    direction.normalize().scale(moving ? (sprinting ? rules.sprintSpeed : rules.walkSpeed) : 0);
    this.player.setVelocity(direction.x, direction.y);
    animateActor(this.player, moving);
    this.updateHUD();
  }
}
