import { FAN_BOOST_MS, FAN_SKILL_MS, FAN_STATIONS, FAN_TILES } from './fan-mode-config.js';
import { MAX_EVENT_EXTRA_MS } from './match-events.js';

const AI_STEPS = ['集合', '解锁', '登车'];

function sequence(length, random) {
  const pool = FAN_TILES.map((_, index) => index);
  return Array.from({ length }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}

export class FanMatch {
  constructor(config, random = Math.random) {
    this.config = config;
    this.random = random;
    this.elapsed = 0;
    this.deadline = config.seconds * 1000;
    this.aiElapsed = 0;
    this.aiPauseUntil = 0;
    this.readyAt = 0;
    this.boostUntil = 0;
    this.slowUntil = 0;
    this.points = 0;
    this.owned = new Set();
    this.rhythmBest = 0;
    this.puzzleMistakes = 0;
    this.challenge = null;
    this.outcome = null;
  }

  get aiProgress() {
    return Math.min(1, this.aiElapsed / (this.config.aiSeconds * 1000));
  }

  get aiStage() {
    return AI_STEPS[Math.min(2, Math.floor(this.aiProgress * 3))];
  }

  get timeLeft() {
    return Math.max(0, this.deadline - this.elapsed);
  }

  get cooldown() {
    return Math.max(0, this.readyAt - this.elapsed);
  }

  effect(event) {
    this.deadline = Math.min(this.config.seconds * 1000 + MAX_EVENT_EXTRA_MS, this.deadline + (event.addedTime ?? 0));
    this.points += event.points ?? 0;
    if (event.aiDelay) this.aiPauseUntil = Math.max(this.aiPauseUntil, this.elapsed + event.aiDelay);
    if (event.aiAdvance) {
      this.aiElapsed = Math.min(Math.max(this.aiElapsed, this.config.aiSeconds * 1000 - 3500), this.aiElapsed + event.aiAdvance);
    }
    if (event.slowMs) this.slowUntil = this.elapsed + event.slowMs;
    if (event.cooldownExtra && this.cooldown) this.readyAt += event.cooldownExtra;
  }

  cheer() {
    if (this.cooldown > 0 || this.outcome) return false;
    this.readyAt = this.elapsed + FAN_SKILL_MS;
    this.boostUntil = this.elapsed + FAN_BOOST_MS;
    this.points += 5 * this.owned.size;
    return true;
  }

  interact(zone) {
    if (this.outcome) return null;
    if (this.challenge?.kind === 'rhythm') return this.tapRhythm();
    if (this.challenge || !zone || this.owned.has(zone)) return null;
    this.challenge = zone === 'rhythm' ? { kind: zone, start: this.elapsed, attempted: new Set(), hits: 0 }
      : zone === 'banner' ? { kind: zone, start: this.elapsed, pattern: sequence(this.config.tiles, this.random), entered: 0 }
        : { kind: zone, start: this.elapsed };
    return 'started';
  }

  rhythmStatus() {
    const { beatMs, hits, beats, window } = this.config;
    const age = this.elapsed - this.challenge.start;
    const beat = Math.min(beats - 1, Math.floor(age / beatMs));
    const position = (age % beatMs) / beatMs;
    const width = window + (this.elapsed < this.boostUntil ? 0.16 : 0);
    return { position, low: 0.67 - width / 2, high: 0.67 + width / 2,
      beat, beats, hits: this.challenge.hits, required: hits };
  }

  tapRhythm() {
    const { position, low, high, beat } = this.rhythmStatus();
    if (this.challenge.attempted.has(beat)) return null;
    this.challenge.attempted.add(beat);
    const hit = position >= low && position <= high;
    if (hit) this.challenge.hits++;
    this.rhythmBest = Math.max(this.rhythmBest, this.challenge.hits);
    if (this.challenge.hits >= this.config.hits) {
      this.capture('rhythm');
      return 'captured';
    }
    return hit ? 'hit' : 'miss';
  }

  tile(index) {
    if (this.outcome || this.challenge?.kind !== 'banner') return null;
    const { pattern, entered } = this.challenge;
    if (index !== pattern[entered]) {
      this.puzzleMistakes++;
      return 'miss';
    }
    this.challenge.entered++;
    if (this.challenge.entered === pattern.length) {
      this.capture('banner');
      return 'captured';
    }
    return 'hit';
  }

  capture(id) {
    this.owned.add(id);
    this.points += FAN_STATIONS.find(zone => zone.id === id).bonus;
    this.challenge = null;
  }

  tick(delta, currentZone) {
    if (this.outcome) return null;
    const previous = this.elapsed;
    this.elapsed += delta;
    this.aiElapsed += Math.max(0, this.elapsed - Math.max(previous, this.aiPauseUntil));
    const rate = FAN_STATIONS.reduce((total, station) => total + (this.owned.has(station.id) ? station.rate : 0), 0);
    this.points += rate * (this.elapsed < this.boostUntil ? 1.45 : 1) * delta / 1000;
    let message = null;
    const active = this.challenge;
    if (active) {
      const age = this.elapsed - active.start;
      if (active.kind === 'flag') {
        if (currentZone !== 'flag') {
          this.challenge = null;
          message = 'abandoned';
        } else if (age >= this.config.flagMs) {
          this.capture('flag');
          message = 'captured';
        }
      } else if (age >= (active.kind === 'rhythm' ? this.config.beatMs * this.config.beats : 14000)) {
        this.challenge = null;
        message = 'retry';
        if (active.kind === 'banner') this.puzzleMistakes++;
      }
    }
    if (this.owned.size === FAN_STATIONS.length && this.points >= this.config.goal) this.outcome = 'won';
    else if (this.aiProgress >= 1) this.outcome = 'opponent';
    else if (!this.timeLeft) this.outcome = 'time';
    return message;
  }
}
