import Phaser from 'phaser';
import { createPlayerControls } from './controls.js';
import { createDriveTrack } from './drive-track.js';
import { advanceGate, createVehicle, stepVehicle } from './vehicle-physics.js';

export class DriveScene extends Phaser.Scene {
  constructor(touch, ui) {
    super('drive');
    this.touch = touch;
    this.ui = ui;
  }

  create({ key, difficulty, complete }) {
    this.complete = complete;
    this.difficulty = difficulty;
    this.track = createDriveTrack(key, difficulty.checkpointSize);
    this.car = createVehicle(this.track.start);
    this.elapsedMs = 0;
    this.remainingMs = difficulty.driveSeconds * 1000;
    this.gateIndex = 0;
    this.started = false;
    this.paused = false;
    this.ended = false;
    this.controls = createPlayerControls(this, this.touch, {}, { driving: true });
    this.controls.clear();
    this.drawTrack();
    this.gates = this.add.graphics();
    this.drawGates();

    const art = this.add.graphics();
    art.fillStyle(0x231b20).fillRect(-12, -8, 24, 16);
    art.fillStyle(0xeee0bb).fillRect(-11, -6, 22, 12);
    art.fillStyle(0xac3447).fillRect(-10, -6, 12, 12);
    art.fillStyle(0x395862).fillRect(4, -5, 4, 10);
    art.fillStyle(0xffe299).fillRect(10, -5, 2, 2).fillRect(10, 3, 2, 2);
    this.sprite = this.add.container(this.car.x, this.car.y, [art]).setDepth(2);
    this.ui.setDriving(true);
    this.updateHUD();
  }

  drawTrack() {
    const art = this.add.graphics();
    const rect = (color, x, y, w, h) => art.fillStyle(color).fillRect(x, y, w, h);
    rect(0x33313a, 0, 0, 480, 288);
    rect(0x45434b, 28, 30, 424, 228);
    for (let x = 37; x < 445; x += 20) {
      rect(0x9b8c7a, x, 55, 10, 1);
      rect(0x9b8c7a, x, 229, 10, 1);
    }
    for (let y = 61; y < 226; y += 17) {
      rect(0x9b8c7a, 62, y, 1, 8);
      rect(0x9b8c7a, 409, y, 1, 8);
    }
    for (const { x, y, w, h } of this.track.solids) {
      rect(0x201923, x, y, w, h);
      rect(0x963042, x + 1, y + 1, w - 2, 3);
      for (let offset = 2; offset < w - 5; offset += 12) rect(0xe3c39a, x + offset, y + 1, 5, 3);
    }
    const { x, y, w, h } = this.track.island;
    rect(0x302831, x + 5, y + 7, w - 10, h - 12);
    art.lineStyle(1, 0x715461).strokeRect(x + 12, y + 15, w - 24, h - 30);
    this.add.text(x + w / 2, y + h / 2, 'OVERTIME\nCIRCUIT', {
      align: 'center', fontFamily: 'monospace', fontStyle: 'bold', fontSize: '19px', color: '#fae2b4',
    }).setOrigin(0.5);
    this.add.text(54, 245, 'START >', {
      fontFamily: 'monospace', fontSize: '8px', color: '#ead2b2',
    }).setOrigin(0.5);
    this.landmarks = this.track.gates.map((gate, index) => this.add.text(gate.x, gate.y - gate.size / 2 - 1,
      index === this.track.gates.length - 1 ? 'FINISH' : 'CP ' + (index + 1), {
        backgroundColor: '#231d24', fontFamily: 'monospace', fontSize: '8px', padding: { x: 3, y: 1 },
      }).setOrigin(0.5, 1).setDepth(1));
  }

  drawGates() {
    this.gates.clear();
    this.track.gates.forEach(({ x, y, size }, i) => {
      const current = i === this.gateIndex;
      const passed = i < this.gateIndex;
      const color = current ? 0xffda8e : passed ? 0x77b88d : 0x9f96a0;
      this.gates.fillStyle(color, current ? 0.18 : 0.06).fillRect(x - size / 2, y - size / 2, size, size);
      this.gates.lineStyle(1, color, current ? 1 : 0.45).strokeRect(x - size / 2, y - size / 2, size, size);
      if (i === this.track.gates.length - 1) {
        for (let row = 0; row < 6; row++) {
          this.gates.fillStyle(row % 2 ? 0xf0debd : 0x302630).fillRect(x - 3, y - 15 + row * 5, 5, 5);
          this.gates.fillStyle(row % 2 ? 0x302630 : 0xf0debd).fillRect(x + 2, y - 15 + row * 5, 5, 5);
        }
      }
      this.landmarks[i].setColor(current ? '#ffda8e' : passed ? '#a1d5a6' : '#b4a5aa');
    });
  }

  togglePause() {
    if (this.ended) return;
    this.paused = !this.paused;
    this.controls.clear();
    this.ui.setPaused(this.paused);
  }

  updateHUD() {
    this.ui.updateDrive({
      seconds: Math.ceil(this.remainingMs / 1000),
      durability: this.car.durability,
      speed: Math.round(Math.hypot(this.car.vx, this.car.vy)),
      passed: this.gateIndex, total: this.track.gates.length - 1,
    });
  }

  finish(won, reason) {
    if (this.ended) return;
    this.ended = true;
    this.controls.clear();
    this.updateHUD();
    this.complete({ won, reason, driveMs: this.elapsedMs, durability: this.car.durability, driveRemainingMs: this.remainingMs });
  }

  update(_, delta) {
    if (this.paused || this.ended) return;
    const direction = this.controls.read();
    if (!this.started && !direction.y) return;
    this.started = true;
    this.elapsedMs += delta;
    this.remainingMs = Math.max(0, this.remainingMs - delta);
    if (!this.remainingMs) {
      this.finish(false, '驾驶时间耗尽。');
      return;
    }

    const hit = stepVehicle(this.car, {
      throttle: -direction.y, steer: direction.x, handbrake: this.controls.brakeHeld(),
    }, delta / 1000, this.track.solids, this.difficulty.impactScale);
    const { x, y, angle, durability } = this.car;
    this.sprite.setPosition(x, y).setRotation(angle);
    if (hit) this.ui.setHint('撞到固定护栏，车辆耐久下降。松油门调整车头。');
    if (durability === 0) {
      this.finish(false, '小货车耐久耗尽。');
      return;
    }

    const nextGate = advanceGate(this.car, this.track.gates, this.gateIndex);
    if (nextGate !== this.gateIndex) {
      this.gateIndex = nextGate;
      this.drawGates();
      if (this.gateIndex === this.track.gates.length) {
        this.finish(true, '全员随小货车驶过终点。');
        return;
      }
      this.ui.setHint(this.gateIndex === this.track.gates.length - 1 ? '检查点齐全，驶入金色终点区。' : '检查点通过，驶向下一处金色标记。');
    }
    this.updateHUD();
  }
}
