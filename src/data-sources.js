import { fictionalStandings } from './standings.js';
import { SEASONS } from './red-devils.js';

/**
 * A future season provider may fetch remotely, normalize and cache first, then
 * expose the same snapshots through entries(). Keys map to gameplay presets.
 *
 * @typedef {{faction: 'player'|'fan', season: string, score: number, grade: string, elapsedSeconds: number}} ScoreEntry
 * @typedef {{list: (filter: {season: string, faction: string, limit: number}) => Promise<ScoreEntry[]>,
 *   submit: (entry: ScoreEntry) => Promise<void>}} LeaderboardProvider
 */
export function createSeasonSource(standings = fictionalStandings, stories = SEASONS) {
  return {
    entries() {
      return Object.entries(stories).map(([key, story]) => ({ key, story, table: standings.getTable(key) }));
    },
  };
}
