import Phaser from 'phaser';
import { FAN_ZONES } from './base-map.js';
import { GAME_RULES } from './game-config.js';
import { FACTIONS, FAN_SIGNS, animateActor, configureActor, createActorTextures, resetActor } from './pixel-actors.js';

export const FAN_STATE = {
  PATROL: 'PATROL',
  ALERT: 'ALERT',
  CHALLENGE: 'CHALLENGE',
  RETURN: 'RETURN',
};

const { PATROL, ALERT, CHALLENGE, RETURN } = FAN_STATE;
const BADGES = {
  ALERT: { text: '!', color: '#ffd789' },
  CHALLENGE: { text: '◆', color: '#ff8d97' },
  RETURN: { text: '↩', color: '#d1e2f4' },
};
const rules = GAME_RULES.fans;

export class FanCrowd {
  constructor(scene, player, obstacles) {
    this.scene = scene;
    this.player = player;
    this.obstacles = obstacles;
    this.sightLine = new Phaser.Geom.Line();
    createActorTextures(scene, 'fan');
    this.group = scene.physics.add.group();
    this.zones = FAN_ZONES.map(zone => ({
      zone,
      marker: scene.add.graphics(),
      captureArea: new Phaser.Geom.Rectangle(zone.x + 8, zone.y + 8, zone.width - 16, zone.height - 16),
      occupied: null,
      fans: [],
    }));
    scene.physics.add.collider(this.group, obstacles);
    scene.physics.add.collider(player, this.group);
  }

  reset(difficulty) {
    this.difficulty = difficulty;
    this.challenge = null;
    this.alertCount = 0;
    this.nextChallengeAt = rules.initialGraceMs;
    this.group.clear(true, true);
    for (const [zoneIndex, patrol] of this.zones.entries()) {
      for (const fan of patrol.fans) {
        fan.badge.destroy();
        fan.sign?.destroy();
      }
      const { zone } = patrol;
      patrol.fans = Array.from({ length: difficulty.fansPerZone }, (_, index) => {
        const fraction = (index + 0.5) / difficulty.fansPerZone;
        const horizontal = zone.width >= zone.height;
        const x = zone.x + zone.width * (horizontal ? fraction : 0.5);
        const y = zone.y + zone.height * (horizontal ? 0.5 : fraction);
        const sprite = configureActor(this.group.create(x, y, 'fan-idle'), 'fan');
        sprite.setPushable(false);
        const look = (zoneIndex + index) % FACTIONS.fan.looks.length;
        resetActor(sprite, 'fan', x, y, look);
        const badge = this.scene.add.text(x, y - 9, '', {
          fontFamily: 'monospace', fontStyle: 'bold', fontSize: '11px',
          backgroundColor: '#242126', padding: { x: 2, y: 0 },
        }).setOrigin(0.5, 1).setDepth(2).setVisible(false);
        const sign = index === 0 ? this.scene.add.text(x, y + 8, FAN_SIGNS[zoneIndex], {
          fontFamily: 'monospace', fontStyle: 'bold', fontSize: '6px', color: '#38272a',
          backgroundColor: '#e7cca0', padding: { x: 2, y: 1 },
        }).setOrigin(0.5, 0).setDepth(2) : null;
        return { sprite, badge, sign, zone, state: PATROL, target: { x, y }, nextPick: 0 };
      });
    }
    this.count = this.group.getLength();
    this.#refreshOccupation();
  }

  update(time, mood, canChallenge = true) {
    const outcome = this.challenge && time >= this.challenge.deadline
      ? this.#completeChallenge(false, time) : null;

    this.alertCount = 0;
    for (const { fans } of this.zones) {
      for (const fan of fans) {
        this.#updateFan(fan, time, mood, canChallenge);
        if (fan.state === ALERT) this.alertCount++;
        fan.badge.setPosition(fan.sprite.x, fan.sprite.y - 9);
        fan.sign?.setPosition(fan.sprite.x, fan.sprite.y + 8).setVisible(fan.state === PATROL);
        animateActor(fan.sprite, fan.sprite.body.velocity.lengthSq() > 0);
      }
    }
    this.#refreshOccupation();
    return outcome;
  }

  challengeStatus(time) {
    if (!this.challenge) return null;
    const { startedAt, deadline, period, low, high } = this.challenge;
    const elapsed = time - startedAt;
    const progress = (elapsed % period) / period * 2;
    return { low, high, position: 1 - Math.abs(progress - 1), remainingMs: deadline - time };
  }

  answerChallenge(time) {
    const { position, low, high } = this.challengeStatus(time);
    return this.#completeChallenge(position >= low && position <= high, time);
  }

  freeze(frozen) {
    for (const sprite of this.group.getChildren()) {
      if (frozen) sprite.anims.pause();
      else sprite.anims.resume();
    }
  }

  #updateFan(fan, time, mood, canChallenge) {
    const { sprite, zone } = fan;
    switch (fan.state) {
      case PATROL:
        if (canChallenge && !this.challenge && time >= this.nextChallengeAt && this.#canSee(sprite, rules.alertRange)) {
          this.#setState(fan, ALERT);
          fan.alertReady = time + this.difficulty.alertMs;
          fan.alertEnds = fan.alertReady + rules.alertTimeoutMs;
          sprite.setVelocity(0);
          break;
        }
        if (time >= fan.nextPick) {
          this.#pickPatrolTarget(fan);
          const distance = Phaser.Math.Distance.Between(sprite.x, sprite.y, fan.target.x, fan.target.y);
          fan.nextPick = time + distance / this.difficulty.fanSpeed * 1000 +
            Phaser.Math.Between(rules.minWaitMs, rules.maxWaitMs);
        }
        this.#walkTo(fan, this.difficulty.fanSpeed);
        break;

      case ALERT:
        if (!canChallenge || this.challenge || time < this.nextChallengeAt || time >= fan.alertEnds ||
            !this.#canSee(sprite, rules.releaseRange)) {
          this.#returnToPatrol(fan, time);
        } else if (time >= fan.alertReady && this.#canSee(sprite, rules.challengeRange)) {
          this.#startChallenge(fan, time, mood);
        } else {
          const inset = rules.patrolInset;
          fan.target.x = Phaser.Math.Clamp(this.player.x, zone.x + inset, zone.x + zone.width - inset);
          fan.target.y = Phaser.Math.Clamp(this.player.y, zone.y + inset, zone.y + zone.height - inset);
          this.#walkTo(fan, this.difficulty.fanSpeed * 0.65);
        }
        break;

      case CHALLENGE:
        sprite.setVelocity(0);
        break;

      case RETURN:
        if (this.#walkTo(fan, this.difficulty.fanSpeed) || time >= fan.returnEnds) {
          this.#setState(fan, PATROL);
          fan.nextPick = time + rules.minWaitMs;
        }
        break;
    }
  }

  #canSee(sprite, range) {
    const { x, y } = this.player;
    if (Phaser.Math.Distance.Squared(sprite.x, sprite.y, x, y) > range * range) return false;
    this.sightLine.setTo(sprite.x, sprite.y, x, y);
    return !this.obstacles.getChildren().some(({ body }) =>
      Phaser.Geom.Intersects.LineToRectangle(this.sightLine, body));
  }

  #pickPatrolTarget(fan) {
    const { zone, target } = fan;
    const inset = rules.patrolInset;
    target.x = Phaser.Math.Between(zone.x + inset, zone.x + zone.width - inset);
    target.y = Phaser.Math.Between(zone.y + inset, zone.y + zone.height - inset);
  }

  #walkTo({ sprite, target }, speed) {
    const dx = target.x - sprite.x;
    const dy = target.y - sprite.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1) {
      sprite.setVelocity(0);
      return true;
    }
    const scale = Math.min(speed / distance, 30);
    sprite.setVelocity(dx * scale, dy * scale);
    return false;
  }

  #startChallenge(fan, time, mood) {
    const center = Phaser.Math.FloatBetween(0.33, 0.67);
    const halfWidth = (0.48 - mood * 0.0028) / 2;
    this.challenge = {
      fan, startedAt: time, deadline: time + GAME_RULES.challenge.durationMs,
      period: 1700 - mood * 5, low: center - halfWidth, high: center + halfWidth,
    };
    this.#setState(fan, CHALLENGE);
    fan.sprite.setVelocity(0);
  }

  #completeChallenge(passed, time) {
    const { fan } = this.challenge;
    this.challenge = null;
    this.nextChallengeAt = time + this.difficulty.challengeCooldownMs;
    this.#returnToPatrol(fan, time);
    return passed ? 'passed' : 'missed';
  }

  #returnToPatrol(fan, time) {
    this.#setState(fan, RETURN);
    this.#pickPatrolTarget(fan);
    fan.returnEnds = time + rules.returnTimeoutMs;
  }

  #setState(fan, state) {
    fan.state = state;
    const badge = BADGES[state];
    fan.badge.setVisible(Boolean(badge));
    if (badge) fan.badge.setText(badge.text).setColor(badge.color);
  }

  #refreshOccupation() {
    this.occupiedCount = 0;
    for (const patrol of this.zones) {
      const { zone, fans, marker, captureArea } = patrol;
      const count = fans.filter(({ sprite }) => captureArea.contains(sprite.x, sprite.y)).length;
      const occupied = count >= rules.occupiedAt;
      this.occupiedCount += Number(occupied);
      if (patrol.occupied === occupied) continue;
      patrol.occupied = occupied;
      marker.clear();
      const color = occupied ? 0xe1a85c : 0xbbad8e;
      marker.fillStyle(color, occupied ? 0.15 : 0.04).fillRect(zone.x, zone.y, zone.width, zone.height);
      marker.lineStyle(1, color, occupied ? 0.9 : 0.45).strokeRect(zone.x, zone.y, zone.width, zone.height);
    }
  }
}
