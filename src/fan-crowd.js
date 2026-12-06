import Phaser from 'phaser';
import { FAN_ZONES } from './base-map.js';
import { GAME_RULES } from './game-config.js';

const rules = GAME_RULES.fans;
const inset = 6;

export class FanCrowd {
  constructor(scene, player, obstacles) {
    createFanTexture(scene);
    this.group = scene.physics.add.group();
    this.zones = FAN_ZONES.map(zone => ({
      zone,
      marker: scene.add.graphics(),
      captureArea: new Phaser.Geom.Rectangle(zone.x + 8, zone.y + 8, zone.width - 16, zone.height - 16),
      occupied: null,
      fans: Array.from({ length: rules.perZone }, (_, index) => {
        const sprite = this.group.create(0, 0, 'fan').setDepth(1);
        sprite.setSize(8, 8).setOffset(4, 7).setCollideWorldBounds(true);
        // Fans block the player without being shoved by collisions.
        sprite.setImmovable(true);
        return { sprite, index, target: new Phaser.Math.Vector2(), nextPick: 0 };
      }),
    }));
    scene.physics.add.collider(this.group, obstacles);
    scene.physics.add.collider(player, this.group);
    this.count = this.group.getLength();
    this.reset();
  }

  reset() {
    for (const { zone, fans } of this.zones) {
      for (const fan of fans) {
        // Stagger spawn points along each patrol's longer dimension.
        const fraction = (fan.index + 0.5) / fans.length;
        const horizontal = zone.width >= zone.height;
        const x = zone.x + zone.width * (horizontal ? fraction : 0.5);
        const y = zone.y + zone.height * (horizontal ? 0.5 : fraction);
        fan.sprite.body.reset(x, y);
        fan.nextPick = 0;
      }
    }
    this.#refreshOccupation();
  }

  update(time) {
    for (const { zone, fans } of this.zones) {
      for (const fan of fans) {
        const { sprite, target } = fan;
        if (time >= fan.nextPick) {
          target.set(
            Phaser.Math.Between(zone.x + inset, zone.x + zone.width - inset),
            Phaser.Math.Between(zone.y + inset, zone.y + zone.height - inset),
          );
          const distance = Phaser.Math.Distance.Between(sprite.x, sprite.y, target.x, target.y);
          fan.nextPick = time + distance / rules.speed * 1000 +
            Phaser.Math.Between(rules.minWaitMs, rules.maxWaitMs);
        }
        const dx = target.x - sprite.x;
        const dy = target.y - sprite.y;
        const distance = Math.hypot(dx, dy);
        const speed = distance < 1 ? 0 : Math.min(rules.speed, distance * 30);
        sprite.setVelocity(distance ? dx / distance * speed : 0, distance ? dy / distance * speed : 0);
      }
    }
    this.#refreshOccupation();
  }

  stop() {
    for (const sprite of this.group.getChildren()) sprite.setVelocity(0);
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

function createFanTexture(scene) {
  const art = scene.make.graphics({ add: false });
  art.fillStyle(0x242326).fillRect(2, 3, 12, 13);
  art.fillStyle(0x4b657c).fillRect(3, 7, 10, 6);
  art.fillStyle(0xe5b56d).fillRect(4, 2, 8, 4).fillRect(3, 5, 10, 2);
  art.fillStyle(0xe1b48d).fillRect(5, 7, 6, 3);
  art.fillStyle(0xf1d496).fillRect(4, 10, 8, 2).fillRect(10, 11, 2, 3);
  art.fillStyle(0xb0bcc1).fillRect(5, 14, 2, 2).fillRect(9, 14, 2, 2);
  art.generateTexture('fan', 16, 16);
  art.destroy();
}
