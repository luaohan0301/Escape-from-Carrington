import assert from 'node:assert/strict';
import test from 'node:test';
import { BASE_SOLIDS } from '../src/base-map.js';
import { createDriveTrack } from '../src/drive-track.js';
import { createEscapeObjective, createVanLock } from '../src/escape-objective.js';
import { createEscapeSave, SAVE_KEY } from '../src/escape-save.js';
import { DIFFICULTIES } from '../src/game-config.js';
import { scoreEscape } from '../src/scoring.js';
import { boardingPath, CAPTAIN, TEAM_ROSTER, TEAM_SIZE } from '../src/team-routes.js';
import { advanceGate, createVehicle, stepVehicle } from '../src/vehicle-physics.js';

test('the van cannot depart before the bus, assembly, lock and boarding are complete', () => {
  const objective = createEscapeObjective(18);
  const van = { x: 385, y: 247 };
  assert.equal(objective.interact(van), 'bus-far');
  assert.equal(objective.interact({ x: 289, y: 203 }), 'gather');
  objective.syncTeam({ gathered: 4, aboard: 0, total: TEAM_SIZE });
  assert.equal(objective.interact(van), 'call');
  objective.syncTeam({ gathered: 5, aboard: 0, total: TEAM_SIZE });
  assert.equal(objective.interact(van), 'unlock');
  objective.unlock();
  assert.equal(objective.interact(van), 'board');
  objective.syncTeam({ gathered: 5, aboard: 4, total: TEAM_SIZE });
  assert.equal(objective.interact(van), 'wait');
  objective.syncTeam({ gathered: 5, aboard: 5, total: TEAM_SIZE });
  assert.equal(objective.interact({ x: 276, y: 204 }), 'van-far');
  assert.equal(objective.interact(van), 'drive');
  assert.equal(objective.interact(van), null);
  objective.reset();
  assert.equal(objective.stage, 'bus');
});

test('three-hit lock retains prior hits across misses and retries', () => {
  const lock = createVanLock(DIFFICULTIES.hard, 0, () => 0);
  assert.deepEqual(lock.answer(250), { success: true, done: false });
  assert.deepEqual(lock.answer(250), { success: false, done: false });
  assert.equal(lock.expired(4500), true);
  lock.restart(4500);
  assert.equal(lock.status(4500).completed, 1);
  assert.deepEqual(lock.answer(4750), { success: true, done: false });
  assert.deepEqual(lock.answer(5000), { success: true, done: true });
});

test('all four teammate routes clear static collision bodies through boarding', () => {
  assert.equal(new Set([CAPTAIN, ...TEAM_ROSTER.map(p => p.number)]).size, 5);
  TEAM_ROSTER.forEach(({ number, start, route, slot }, index) => {
    const points = [start, ...route, slot, ...boardingPath(slot, index)];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4);
      for (let step = 0; step <= steps; step++) {
        const x = a.x + (b.x - a.x) * step / steps;
        const y = a.y + (b.y - a.y) * step / steps;
        assert.ok(!BASE_SOLIDS.some(s => x + 5 > s.x && x - 5 < s.x + s.width &&
          y + 7 > s.y && y - 3 < s.y + s.height), `player ${number} near ${x},${y}`);
      }
    }
  });
});

test('all courses have a drivable route and require the gates in order', () => {
  for (const [key, difficulty] of Object.entries(DIFFICULTIES)) {
    const track = createDriveTrack(key, difficulty.checkpointSize);
    const car = createVehicle(track.start);
    assert.equal(advanceGate(track.gates.at(-1), track.gates, 0), 0);
    let gate = 0;
    let steps = 0;
    function driveUntil(steer, done) {
      for (let i = 0; i < 400 && !done(); i++) {
        stepVehicle(car, { throttle: 1, steer, handbrake: false }, 1 / 60, track.solids, difficulty.impactScale);
        gate = advanceGate(car, track.gates, gate);
        steps++;
      }
      assert.ok(done(), `unable to complete segment on ${key}`);
    }
    driveUntil(0, () => car.x >= 360);
    driveUntil(-1, () => car.angle <= -Math.PI / 2);
    driveUntil(0, () => car.y <= 104);
    driveUntil(-1, () => car.angle <= -Math.PI);
    driveUntil(0, () => gate === track.gates.length);
    assert.equal(car.durability, 100);
    assert.ok(steps / 60 < difficulty.driveSeconds);
  }
});

test('handbrake reduces forward speed, reverse hits the wall without penetrating', () => {
  const track = createDriveTrack('hard', 48);
  const car = createVehicle(track.start);
  const tick = (throttle, steer = 0, handbrake = false) =>
    stepVehicle(car, { throttle, steer, handbrake }, 1 / 60, track.solids, 1);
  for (let i = 0; i < 70; i++) tick(1);
  assert.ok(car.speed > 100 && car.x > 110);
  for (let i = 0; i < 18; i++) tick(0, 1, true);
  assert.ok(car.speed < 80 && car.angle > 0.3);
  Object.assign(car, createVehicle(track.start));
  for (let i = 0; i < 160; i++) tick(-1);
  assert.ok(car.x >= 22 && car.x < 30 && car.durability < 100);
});

test('grades and achievements survive reload, while failures do not alter clear records', () => {
  const entries = new Map();
  const storage = { getItem: key => entries.get(key), setItem: (key, value) => entries.set(key, value) };
  const run = {
    won: true, walkMs: 15000, driveMs: 7000, driveRemainingMs: 6000, durability: 100,
    aboard: 5, gathered: 5, teamTotal: 5, challengeAttempts: 3, challengeWins: 3,
  };
  const clean = scoreEscape(run, DIFFICULTIES.hard);
  assert.equal(clean.total, 100);
  assert.equal(clean.grade, 'S');
  assert.equal(scoreEscape({ ...run, won: false }, DIFFICULTIES.hard).grade, 'D');
  const save = createEscapeSave(storage);
  for (const key of Object.keys(DIFFICULTIES)) save.record(clean, key);
  const reloaded = createEscapeSave(storage);
  assert.equal(reloaded.profile.clears, 3);
  assert.equal(reloaded.profile.highScore, 100);
  assert.equal(reloaded.profile.bestGrade, 'S');
  assert.equal(reloaded.profile.achievements.length, 4);
  const failed = scoreEscape({ ...run, won: false }, DIFFICULTIES.hard);
  assert.deepEqual(reloaded.record(failed, 'hard'), []);
  assert.equal(reloaded.profile.highScore, 100);
  assert.equal(reloaded.profile.clears, 3);
  entries.set(SAVE_KEY, '{bad json');
  const fresh = createEscapeSave(storage);
  assert.equal(fresh.profile.highScore, 0);
  assert.deepEqual(fresh.record(failed, 'hard'), []);
  assert.equal(createEscapeSave(storage).profile.highScore, failed.total);
  assert.equal(createEscapeSave(storage).profile.clears, 0);
  assert.equal(createEscapeSave({ getItem() { throw new Error(); } }).profile.clears, 0);
});
