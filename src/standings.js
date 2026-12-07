import fixtureData from './data/standings.json';

// Providers return normalized rows in display order. A future API adapter can
// supply the same { source, round, rows } shape without changing the table.
export const fictionalStandings = {
  getTable(season) {
    return {
      source: fixtureData.source,
      round: fixtureData.round,
      rows: fixtureData.seasons[season].map(({ club, ...record }) => ({
        ...record,
        club,
        name: fixtureData.clubs[club],
      })),
    };
  },
};
