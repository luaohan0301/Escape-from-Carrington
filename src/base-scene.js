import Phaser from 'phaser';
import { createBaseMap, MAP_WIDTH, MAP_HEIGHT, PLAYER_START } from './base-map.js';

const WALK_SPEED = 78;
const SPRINT_SPEED = 124;

export class BaseScene extends Phaser.Scene {
  constructor(touch, resetButton) {
    super('base');
    this.touch = touch;
    this.resetButton = resetButton;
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
    this.keys = this.input.keyboard.addKeys('W,A,S,D');
    this.direction = new Phaser.Math.Vector2();
    this.resetButton.disabled = false;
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

  resetPlayer() {
    this.touch.clear();
    this.input.keyboard.resetKeys();
    this.player.body.reset(PLAYER_START.x, PLAYER_START.y);
  }

  update() {
    const { arrows, keys, touch } = this;
    const left = arrows.left.isDown || keys.A.isDown || touch.isHeld('left');
    const right = arrows.right.isDown || keys.D.isDown || touch.isHeld('right');
    const up = arrows.up.isDown || keys.W.isDown || touch.isHeld('up');
    const down = arrows.down.isDown || keys.S.isDown || touch.isHeld('down');
    const speed = arrows.shift.isDown ? SPRINT_SPEED : WALK_SPEED;
    this.direction.set(Number(right) - Number(left), Number(down) - Number(up))
      .normalize().scale(speed);
    this.player.setVelocity(this.direction.x, this.direction.y);
  }
}
