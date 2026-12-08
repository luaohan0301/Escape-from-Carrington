const KICKOFF = [
  { id: 'boost', player: { mood: 15 }, fan: { points: 4 } },
  { id: 'calm', player: { mood: -15 }, fan: { aiDelay: 2000 } },
];

export const MATCH_EVENTS = [
  { id: 'supplies', player: { stamina: 24 }, fan: { points: 8 } },
  { id: 'fergie', player: { addedTime: 6000 }, fan: { addedTime: 6000, aiDelay: 2000 } },
  { id: 'rain', player: { slowMs: 5000 }, fan: { slowMs: 5000 } },
  { id: 'var', player: { addedTime: 4000 }, fan: { aiDelay: 4000 } },
  { id: 'injury', player: { stamina: -14 }, fan: { cooldownExtra: 2500 } },
  { id: 'morale', player: { stamina: 18, mood: -8 }, fan: { points: 10 } },
  { id: 'fixtures', player: { stamina: -10, mood: 8 }, fan: { aiAdvance: 2500 } },
];

export const MAX_EVENT_EXTRA_MS = 10000;
export const RAIN_SPEED = 0.82;

export function createMatchEvents(faction, random = Math.random) {
  const remaining = [...MATCH_EVENTS];
  let started = false;
  let nextAt = 0;
  let played = 0;

  return {
    take(elapsedMs) {
      if (played >= 4 || elapsedMs < nextAt) return null;
      const pool = started ? remaining : KICKOFF;
      const index = Math.floor(random() * pool.length);
      const event = started ? pool.splice(index, 1)[0] : pool[index];
      started = true;
      played++;
      nextAt = elapsedMs + 11000 + Math.floor(random() * 6500);
      return { id: event.id, ...event[faction] };
    },
  };
}
