import assert from 'node:assert/strict';
import test from 'node:test';
import { createFanSave, createEscapeSave, SAVE_KEY } from '../src/escape-save.js';
import { FAN_MODE } from '../src/fan-mode-config.js';
import { FanMatch } from '../src/fan-match.js';
import { createMatchEvents, MATCH_EVENTS } from '../src/match-events.js';
import { scoreFans } from '../src/scoring.js';

function playActivities(match) {
  match.interact('rhythm');
  for (let i = 0; i < match.config.hits; i++) {
    match.tick(i ? match.config.beatMs : match.config.beatMs * 0.67, 'rhythm');
    assert.equal(match.interact('rhythm'), i + 1 === match.config.hits ? 'captured' : 'hit');
    if (match.challenge) assert.equal(match.interact('rhythm'), null);
  }
  match.interact('banner');
  const { pattern } = match.challenge;
  assert.equal(new Set(pattern).size, match.config.tiles);
  assert.equal(match.tile((pattern[0] + 1) % 5), 'miss');
  assert.equal(match.challenge.entered, 0);
  for (const tile of pattern) match.tile(tile);
  match.interact('flag');
  assert.equal(match.tick(20, 'banner'), 'abandoned');
  match.interact('flag');
  assert.equal(match.tick(match.config.flagMs, 'flag'), 'captured');
}

test('each fan difficulty is winnable from three activities, territory income and encouragement', () => {
  for (const config of Object.values(FAN_MODE)) {
    const match = new FanMatch(config, () => 0.4);
    playActivities(match);
    assert.equal(match.owned.size, 3);
    const prior = match.points;
    assert.equal(match.cheer(), true);
    assert.ok(Math.abs(match.points - prior - 15) < 0.001);
    assert.equal(match.cheer(), false);
    // Include 10 seconds of travel in the race.
    match.tick(10000, null);
    for (let i = 0; i < 50 && !match.outcome; i++) match.tick(1000, null);
    assert.equal(match.outcome, 'won');
    assert.ok(scoreFans(match, '').total >= 84);
  }
});

test('the AI can finish, the fan clock can expire, and points alone cannot win', () => {
  const match = new FanMatch(FAN_MODE.hard);
  match.points = 999;
  match.tick(18000, null);
  assert.equal(match.aiStage, '解锁');
  assert.equal(match.outcome, null);
  match.tick(40000, null);
  assert.equal(match.outcome, 'opponent');
  const timeout = new FanMatch({ ...FAN_MODE.easy, aiSeconds: 99 });
  timeout.tick(83000, null);
  assert.equal(timeout.outcome, 'time');
  assert.equal(scoreFans(timeout, '').grade, 'D');
});

test('events are unique, bounded, and cannot instantly complete the AI or add unlimited time', () => {
  const ids = MATCH_EVENTS.map(event => event.id);
  for (const id of ['fergie', 'rain', 'var', 'injury', 'morale', 'fixtures']) assert.ok(ids.includes(id));
  for (const faction of ['player', 'fan']) {
    const deck = createMatchEvents(faction, () => 0.99);
    const drawn = [];
    for (let i = 0; i < 9; i++) {
      const event = deck.take(i * 18000);
      if (event) drawn.push(event.id);
    }
    assert.equal(drawn.length, 4);
    assert.equal(new Set(drawn).size, 4);
  }
  const match = new FanMatch(FAN_MODE.hard);
  match.effect({ addedTime: 9000, aiDelay: 4000 });
  match.effect({ addedTime: 9000, aiAdvance: 90000 });
  assert.equal(match.timeLeft, 74000);
  assert.ok(match.aiProgress < 1);
  const progress = match.aiProgress;
  match.tick(3000, null);
  assert.equal(match.aiProgress, progress);
});

test('fan scores and existing player records save independently', () => {
  const entries = new Map([[SAVE_KEY, JSON.stringify({ clears: 4, highScore: 97, bestGrade: 'S' })]]);
  const storage = { getItem: key => entries.get(key), setItem: (key, value) => entries.set(key, value) };
  createFanSave(storage).record({ won: true, total: 88, grade: 'A' });
  assert.deepEqual(createFanSave(storage).profile, { clears: 1, highScore: 88, bestGrade: 'A' });
  assert.equal(createEscapeSave(storage).profile.clears, 4);
  assert.equal(createEscapeSave(storage).profile.highScore, 97);
});
