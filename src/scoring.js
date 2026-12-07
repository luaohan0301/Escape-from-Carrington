const clamp = value => Math.min(1, Math.max(0, value));
export const RANKS = ['S', 'A', 'B', 'C', 'D'];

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
  const grade = !run.won ? 'D' : total >= 94 ? 'S' : total >= 84 ? 'A' : total >= 72 ? 'B' : total >= 60 ? 'C' : 'D';
  return { ...run, elapsedSeconds, breakdown, total, grade };
}
