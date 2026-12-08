import Phaser from 'phaser';
import { createBaseMap, MAP_HEIGHT, MAP_WIDTH } from './base-map.js';
import { createPlayerControls } from './controls.js';
import { FAN_MODE, FAN_STATIONS } from './fan-mode-config.js';
import { FanMatch } from './fan-match.js';
import { createMatchEvents, RAIN_SPEED } from './match-events.js';
import { animateActor, configureActor, createActorTextures, resetActor } from './pixel-actors.js';
import { scoreFans } from './scoring.js';

const START = { x: 135, y: 168 };

export class FanScene extends Phaser.Scene {
  constructor(touch, ui) {
    super('fan-mode');
    this.touch = touch;
    this.ui = ui;
  }

  create({ key }) {
    this.difficultyKey = key;
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT);
    const obstacles = createBaseMap(this);
    if (!this.textures.exists('fan-idle')) createActorTextures(this, 'fan');
    this.player = configureActor(this.physics.add.sprite(START.x, START.y, 'fan-idle'), 'fan').setDepth(3);
    this.physics.add.collider(this.player, obstacles);
    this.controls = createPlayerControls(this, this.touch, {
      interact: () => this.interact(), togglePause: () => this.togglePause(),
      skill: () => this.skill(), tile: index => this.tile(index),
    });
    this.markers = FAN_STATIONS.map(station => ({
      station,
      art: this.add.graphics().setDepth(1),
      label: this.add.text(station.x, station.y + station.radius - 3, station.short, {
        fontFamily: 'monospace', fontSize: '9px', fontStyle: 'bold', backgroundColor: '#242229',
        padding: { x: 4, y: 2 },
      }).setOrigin(0.5).setDepth(2),
      style: null,
    }));
    this.resetRun();
  }

  resetRun() {
    if (!this.controls) return;
    this.match = new FanMatch(FAN_MODE[this.difficultyKey]);
    this.eventsDeck = createMatchEvents('fan');
    this.paused = false;
    this.started = false;
    this.controls.clear();
    resetActor(this.player, 'fan', START.x, START.y, 1);
    this.physics.resume();
    this.ui.resetFan(this.difficultyKey);
    this.renderHUD();
  }

  get currentStation() {
    const { x, y } = this.player;
    return FAN_STATIONS.find(zone => Math.hypot(x - zone.x, y - zone.y) <= zone.radius);
  }

  canAct() {
    return this.scene.isActive() && this.match && !this.paused && !this.match.outcome;
  }

  togglePause() {
    if (!this.scene.isActive() || !this.match || this.match.outcome) return;
    this.paused = !this.paused;
    this.controls.clear();
    this.player.setVelocity(0);
    if (this.paused) {
      this.physics.pause();
      this.player.anims.pause();
    } else {
      this.physics.resume();
      this.player.anims.resume();
    }
    this.ui.setPaused(this.paused);
    this.renderHUD();
  }

  interact() {
    if (!this.canAct()) return;
    this.started = true;
    const zone = this.currentStation;
    const message = this.match.interact(zone?.id);
    if (message) this.feedback(message);
    else if (!this.match.challenge) this.ui.setHint(zone ? '这里已在计分，试试另一处活动。' : '走入圆形区域，再按 E 或点「交互」。');
    this.renderHUD();
  }

  tile(index) {
    if (!this.canAct()) return;
    this.feedback(this.match.tile(index));
    this.renderHUD();
  }

  skill() {
    if (!this.canAct()) return;
    this.started = true;
    if (this.match.cheer()) {
      this.ui.setHint('鼓舞生效：计分加快，节奏判定区变宽。已完成的区域各送 5 分。');
      this.renderHUD();
    }
  }

  feedback(code) {
    if (!code) return;
    const messages = {
      started: '活动开始。看地图上方的玩法提示。',
      hit: '命中！继续。',
      miss: '这次没对上，继续当前活动。',
      captured: '活动完成。该区域会持续产生看台积分。',
      abandoned: '离开了旗区。返回区内可重新开始。',
      retry: '活动时间到了。在原区交互即可重试。',
    };
    this.ui.setHint(messages[code]);
  }

  renderHUD() {
    const current = this.currentStation;
    for (const marker of this.markers) {
      const { station, label, art } = marker;
      const owned = this.match.owned.has(station.id);
      const near = current === station;
      const style = (owned ? 'owned' : 'open') + (near ? '-near' : '');
      if (marker.style === style) continue;
      marker.style = style;
      const color = owned ? 0x9bcb80 : near ? 0xffd895 : 0xe8a872;
      art.clear().fillStyle(color, owned ? 0.25 : 0.11).fillCircle(station.x, station.y, station.radius);
      art.lineStyle(near ? 2 : 1, color, 0.95).strokeCircle(station.x, station.y, station.radius);
      label.setText(station.short + (owned ? ' +' : '')).setColor(owned ? '#cceeb0' : '#ffdb9d');
    }
    this.ui.updateFan(this.match, current, this.paused);
  }

  update(_, delta) {
    if (!this.canAct()) return;
    const direction = this.controls.read();
    if (direction.lengthSq()) this.started = true;
    if (!this.started) return;

    const event = this.eventsDeck.take(this.match.elapsed);
    if (event) {
      this.match.effect(event);
      this.ui.showEvent(event.id, 'fan');
    }
    this.feedback(this.match.tick(delta, this.currentStation?.id));
    if (this.match.outcome) {
      this.controls.clear();
      this.player.setVelocity(0);
      this.player.anims.pause();
      this.physics.pause();
      this.renderHUD();
      const reason = this.match.outcome === 'won' ? '看台完成三项活动并率先达成目标分。'
        : this.match.outcome === 'opponent' ? '红魔小队先完成了集合、解锁和登车。' : '终场哨响，看台未达目标分。';
      this.ui.finish(scoreFans(this.match, reason), this.difficultyKey);
      return;
    }

    const canMove = !this.match.challenge || this.match.challenge.kind === 'flag';
    const rain = this.match.elapsed < this.match.slowUntil ? RAIN_SPEED : 1;
    direction.normalize().scale(canMove ? 92 * rain : 0);
    this.player.setVelocity(direction.x, direction.y);
    animateActor(this.player, direction.lengthSq() > 0);
    this.renderHUD();
  }
}
