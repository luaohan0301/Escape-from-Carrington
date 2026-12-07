import { VEHICLES } from './base-map.js';

export function distanceToVehicle(player, vehicle) {
  const dx = Math.max(vehicle.x - player.x, player.x - vehicle.x - vehicle.width, 0);
  const dy = Math.max(vehicle.y - player.y, player.y - vehicle.y - vehicle.height, 0);
  return Math.hypot(dx, dy);
}

export function createEscapeObjective(interactionRange) {
  let stage = 'bus';
  return {
    get stage() {
      return stage;
    },
    reset() {
      stage = 'bus';
    },
    syncTeam({ gathered, aboard, total }) {
      if (stage === 'gather' && gathered === total) stage = 'unlock';
      if (stage === 'boarding' && aboard === total) stage = 'depart';
    },
    unlock() {
      if (stage === 'unlock') stage = 'board';
    },
    interact(player) {
      switch (stage) {
        case 'bus':
          if (distanceToVehicle(player, VEHICLES.bus) > interactionRange) return 'bus-far';
          stage = 'gather';
          return 'gather';
        case 'gather':
          return 'call';
        case 'unlock':
        case 'board':
        case 'depart':
          if (distanceToVehicle(player, VEHICLES.van) > interactionRange) return 'van-far';
          if (stage === 'unlock') return 'unlock';
          if (stage === 'board') {
            stage = 'boarding';
            return 'board';
          }
          stage = 'drive';
          return 'drive';
        case 'boarding':
          return 'wait';
        default:
          return null;
      }
    },
  };
}

export function createVanLock(difficulty, time, random = Math.random) {
  let completed = 0;
  let cycleStart, deadline, low, high;
  const duration = 4200;
  const { lockHits, lockWidth, lockPeriod } = difficulty;

  function next(now) {
    cycleStart = now;
    deadline = now + duration;
    low = 0.23 + random() * (0.54 - lockWidth);
    high = low + lockWidth;
  }
  next(time);

  function status(now) {
    const progress = (now - cycleStart) % lockPeriod / lockPeriod * 2;
    return {
      kind: 'lock', low, high, position: 1 - Math.abs(progress - 1),
      remainingMs: Math.max(0, deadline - now), completed, required: lockHits,
    };
  }

  return {
    status,
    restart: next,
    expired(now) {
      return now >= deadline;
    },
    answer(now) {
      const { position } = status(now);
      const success = now < deadline && position >= low && position <= high;
      if (success) completed++;
      const done = completed === lockHits;
      if (success && !done) next(now);
      return { success, done };
    },
  };
}
