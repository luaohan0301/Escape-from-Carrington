import Phaser from 'phaser';
import { createBaseMap, MAP_WIDTH, MAP_HEIGHT, PLAYER_START, VEHICLES } from './base-map.js';
import { FanCrowd } from './fan-crowd.js';
import { GAME_RULES } from './game-config.js';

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
    this.createPlayerTexture();
    this.player = this.physics.add.sprite(PLAYER_START.x, PLAYER_START.y, 'player')
      .setDepth(1)
      .setSize(10, 10)
      .setOffset(3, 5)
      .setCollideWorldBounds(true);
    this.physics.add.collider(this.player, obstacles);
    this.arrows = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E');
    this.keys.E.on('down', () => this.interact());
    this.direction = new Phaser.Math.Vector2();
    this.crowd = new FanCrowd(this, this.player, obstacles);
    this.vehicleMarker = this.add.graphics();
    this.resetRun();
  }

  createPlayerTexture() {
    const art = this.make.graphics({ add: false });
    art.fillStyle(0x242326).fillRect(1, 3, 14, 12);
    art.fillStyle(0xece0c9).fillRect(5, 2, 6, 5);
    art.fillStyle(0x65443c).fillRect(5, 2, 6, 2);
    art.fillStyle(0xf44e50).fillRect(2, 7, 12, 5);
    art.fillStyle(0xad2936).fillRect(2, 11, 12, 2);
    art.fillStyle(0xf1d5b0).fillRect(2, 11, 2, 2).fillRect(12, 11, 2, 2);
    art.fillStyle(0xece0c9).fillRect(5, 13, 2, 2).fillRect(9, 13, 2, 2);
    art.generateTexture('player', 16, 16);
    art.destroy();
  }

  resetRun() {
    this.touch.clear();
    this.input.keyboard.resetKeys();
    this.player.body.reset(PLAYER_START.x, PLAYER_START.y);
    this.crowd.reset();
    this.physics.resume();

    this.stage = 'bus';
    this.started = false;
    this.ended = false;
    this.remainingMs = GAME_RULES.durationSeconds * 1000;
    this.stamina = rules.staminaMax;
    this.exhausted = false;
    this.markTarget();
    this.ui.reset(this.crowd.count, rules.staminaMax);
    this.updateHUD();
  }

  markTarget() {
    const { x, y, width, height } = VEHICLES[this.stage];
    this.vehicleMarker.clear().lineStyle(1, 0xffd789, 1)
      .strokeRect(x - 2, y - 2, width + 4, height + 4);
  }

  updateHUD() {
    this.ui.update(
      Math.ceil(this.remainingMs / 1000), this.stamina,
      this.crowd.occupiedCount, this.crowd.zones.length,
    );
  }

  interact() {
    if (this.ended) return;
    this.started = true;

    const { x, y, width, height } = VEHICLES[this.stage];
    const dx = this.player.x - Phaser.Math.Clamp(this.player.x, x, x + width);
    const dy = this.player.y - Phaser.Math.Clamp(this.player.y, y, y + height);
    if (Math.hypot(dx, dy) > rules.interactionRange) {
      this.ui.setHint(this.stage === 'bus' ? '再靠近一点，检查球队大巴。' : '再靠近一点，到小货车旁交互。');
      return;
    }

    if (this.stage === 'bus') {
      this.stage = 'van';
      this.markTarget();
      this.ui.showTask('van', '大巴暂时走不了。找到停车场的小货车，靠近后交互撤离。');
      return;
    }
    this.finish(true);
  }

  finish(won) {
    this.ended = true;
    this.player.setVelocity(0);
    this.crowd.stop();
    this.physics.pause();
    this.touch.clear();
    this.vehicleMarker.clear();
    this.updateHUD();
    this.ui.finish(won);
  }

  update(time, delta) {
    if (this.ended) return;

    const { arrows, keys, touch } = this;
    const left = arrows.left.isDown || keys.A.isDown || touch.isHeld('left');
    const right = arrows.right.isDown || keys.D.isDown || touch.isHeld('right');
    const up = arrows.up.isDown || keys.W.isDown || touch.isHeld('up');
    const down = arrows.down.isDown || keys.S.isDown || touch.isHeld('down');
    this.direction.set(Number(right) - Number(left), Number(down) - Number(up));
    const moving = this.direction.lengthSq() > 0;

    if (moving) this.started = true;
    if (this.started) {
      this.remainingMs = Math.max(0, this.remainingMs - delta);
      if (this.remainingMs === 0) {
        this.finish(false);
        return;
      }
    }

    if (!this.started) return;

    const wantsSprint = arrows.shift.isDown || touch.isHeld('sprint');
    const sprinting = moving && wantsSprint && !this.exhausted;
    if (moving) {
      const rate = sprinting ? -rules.staminaDrainPerSecond : rules.staminaRecoveryPerSecond;
      this.stamina = Phaser.Math.Clamp(this.stamina + rate * delta / 1000, 0, rules.staminaMax);
      if (this.stamina === 0) this.exhausted = true;
      if (this.stamina >= rules.sprintResumeStamina) this.exhausted = false;
    }

    this.direction.normalize().scale(sprinting ? rules.sprintSpeed : rules.walkSpeed);
    this.player.setVelocity(this.direction.x, this.direction.y);
    this.crowd.update(time);
    this.updateHUD();
  }
}
