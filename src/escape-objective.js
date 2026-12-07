import { VEHICLES } from './base-map.js';

export function createEscapeObjective(interactionRange) {
  let stage = 'bus';
  return {
    get stage() {
      return stage;
    },
    reset() {
      stage = 'bus';
    },
    interact(player) {
      const { x, y, width, height } = VEHICLES[stage];
      const dx = Math.max(x - player.x, player.x - x - width, 0);
      const dy = Math.max(y - player.y, player.y - y - height, 0);
      if (Math.hypot(dx, dy) > interactionRange) return 'out-of-range';
      if (stage === 'van') return 'won';
      stage = 'van';
      return 'advanced';
    },
    outcome(remainingMs) {
      return remainingMs <= 0 ? 'lost' : null;
    },
  };
}
