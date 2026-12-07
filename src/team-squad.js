import { animateActor, configureActor, resetActor } from './pixel-actors.js';
import { boardingPath, CAPTAIN, TEAM_ROSTER, TEAM_SIZE } from './team-routes.js';

export class TeamSquad {
  constructor(scene, obstacles) {
    const group = scene.physics.add.group();
    this.members = TEAM_ROSTER.map(kit => ({
      ...kit,
      sprite: configureActor(group.create(kit.start.x, kit.start.y, 'player-idle'), 'player'),
      badge: scene.add.text(0, 0, String(kit.number), {
        fontFamily: 'monospace', fontSize: '8px', fontStyle: 'bold',
        color: '#ffdb91', backgroundColor: '#40232b', padding: { x: 2, y: 0 },
      }).setDepth(2).setOrigin(0.5, 1),
    }));
    // Players and fans can pass teammates. Static map collisions remain enabled.
    scene.physics.add.collider(group, obstacles);
  }

  reset(difficulty) {
    this.difficulty = difficulty;
    this.calls = 0;
    this.captain = 'captain';
    for (const member of this.members) {
      const { sprite, start, look } = member;
      sprite.enableBody().setActive(true).setVisible(true);
      resetActor(sprite, 'player', start.x, start.y, look);
      member.state = 'waiting';
      member.path = [];
      this.#badge(member, false);
    }
  }

  callNearest(player) {
    const nearest = this.members.reduce((best, member) => {
      const distance = Math.hypot(player.x - member.sprite.x, player.y - member.sprite.y);
      return member.state === 'waiting' && distance < best.distance ? { member, distance } : best;
    }, { distance: Infinity });
    if (nearest.distance > 21) return false;

    this.calls++;
    this.#assemble(nearest.member);
    if (this.calls === this.difficulty.teamCalls) {
      for (const member of this.members.filter(item => item.state === 'waiting')) this.#assemble(member);
    }
    return true;
  }

  #assemble(member) {
    member.state = 'moving';
    member.path = [...member.route, member.slot];
  }

  board() {
    this.captain = 'aboard';
    this.members.forEach((member, index) => {
      member.state = 'boarding';
      // Spread the approaches so the squad does not all overlap at the door.
      member.path = boardingPath(member.slot, index);
    });
  }

  update(recruiting) {
    for (const member of this.members) {
      const { sprite, path } = member;
      const target = path[0];
      if (target) {
        const dx = target.x - sprite.x;
        const dy = target.y - sprite.y;
        const distance = Math.hypot(dx, dy);
        if (distance <= 0.85) {
          sprite.setVelocity(0);
          path.shift();
          if (!path.length) {
            if (member.state === 'moving') member.state = 'gathered';
            else {
              member.state = 'aboard';
              sprite.disableBody(true, true);
            }
          }
        } else {
          const scale = Math.min(this.difficulty.teamSpeed / distance, 28);
          sprite.setVelocity(dx * scale, dy * scale);
        }
      }
      animateActor(sprite, Boolean(target));
      this.#badge(member, recruiting);
    }
  }

  #badge(member, recruiting) {
    const { badge, sprite, state } = member;
    const marked = recruiting && state === 'waiting';
    badge.setPosition(sprite.x, sprite.y - 9).setColor(marked ? '#ffdb91' : '#e3cad0')
      .setVisible(state !== 'aboard');
  }

  freeze(frozen) {
    for (const { sprite } of this.members) {
      if (frozen) sprite.anims.pause();
      else sprite.anims.resume();
    }
  }

  get stats() {
    const roster = [{ number: CAPTAIN, state: this.captain }, ...this.members.map(({ number, state }) => ({ number, state }))];
    return {
      total: TEAM_SIZE, calls: this.calls, required: this.difficulty.teamCalls,
      gathered: roster.filter(({ state }) => ['captain', 'gathered', 'boarding', 'aboard'].includes(state)).length,
      aboard: roster.filter(({ state }) => state === 'aboard').length,
      roster,
    };
  }
}
