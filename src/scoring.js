const clamp = value => Math.min(1, Math.max(0, value));
export const RANKS = ['S', 'A', 'B', 'C', 'D'];
const rate = (won, total) => !won ? 'D' : total >= 94 ? 'S' : total >= 84 ? 'A' : total >= 72 ? 'B' : total >= 60 ? 'C' : 'D';

export function scoreEscape(run, difficulty) {
  const elapsedSeconds = (run.walkMs + run.driveMs) / 1000;
  const budget = difficulty.durationSeconds + difficulty.driveSeconds;
  const pace = difficulty.scorePaceSeconds;
  const breakdown = {
    time: run.won ? Math.round(40 * clamp(1 - Math.max(0, elapsedSeconds - pace) / (budget - pace))) : 0,
    team: Math.round(20 * clamp(run.gathered / run.teamTotal)),
    durability: Math.round(25 * clamp(run.durability / 100)),
    challenges: run.challengeAttempts ? Math.round(15 * clamp(run.challengeWins / run.challengeAttempts)) : 0,
  };
  const total = Object.values(breakdown).reduce((sum, points) => sum + points, 0);
  const grade = rate(run.won, total);
  return { ...run, elapsedSeconds, breakdown, total, grade };
}

export function scoreFans(match, reason) {
  const { config, owned, rhythmBest, puzzleMistakes, points, elapsed, aiProgress, outcome } = match;
  const won = outcome === 'won';
  const breakdown = {
    rhythm: Math.round(30 * clamp(rhythmBest / config.hits)),
    puzzle: owned.has('banner') ? Math.max(10, 25 - 3 * puzzleMistakes) : 0,
    territory: Math.round(30 * (owned.size / 3) * clamp(points / config.goal)),
    pace: won ? Math.round(15 * clamp((1 - aiProgress) / 0.45)) : 0,
  };
  const total = Object.values(breakdown).reduce((sum, points) => sum + points, 0);
  const grade = rate(won, total);
  return { faction: 'fan', won, reason, total, grade, breakdown, elapsedSeconds: elapsed / 1000,
    rhythmBest, rhythmGoal: config.hits, puzzleMistakes, bannerSolved: owned.has('banner'),
    zones: owned.size, points: Math.floor(points), goal: config.goal, aiProgress };
}
