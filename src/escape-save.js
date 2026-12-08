import { RANKS } from './scoring.js';

export const SAVE_KEY = 'carrington-escape-record-v1';
export const ACHIEVEMENTS = {
  'fergie-time': { title: '弗格森时间', description: '驾驶倒计时剩余 8 秒或更少时通关。' },
  treble: { title: '三冠王', description: '通关争四希望、赛季危机、保级大战。' },
  'red-devils': { title: '红魔集结', description: '全员登车并成功抵达终点。' },
  'van-legend': { title: '小货车传奇', description: '困难难度取得 S 评级，且耐久至少为 85%。' },
};

const seasons = ['easy', 'normal', 'hard'];
const uniqueKnown = (values, keys) => Array.isArray(values) ? [...new Set(values.filter(key => keys.includes(key)))] : [];
const integer = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;

function load(storage) {
  let saved;
  try {
    saved = JSON.parse(storage?.getItem(SAVE_KEY));
  } catch {
    saved = null;
  }
  return {
    clears: integer(saved?.clears),
    highScore: Math.min(100, integer(saved?.highScore)),
    bestGrade: RANKS.includes(saved?.bestGrade) ? saved.bestGrade : null,
    completedSeasons: uniqueKnown(saved?.completedSeasons, seasons),
    achievements: uniqueKnown(saved?.achievements, Object.keys(ACHIEVEMENTS)),
  };
}

export function createEscapeSave(storage) {
  const profile = load(storage);
  return {
    profile,
    record(result, key) {
      profile.highScore = Math.max(profile.highScore, result.total);
      if (!profile.bestGrade || RANKS.indexOf(result.grade) < RANKS.indexOf(profile.bestGrade)) {
        profile.bestGrade = result.grade;
      }
      if (result.won) {
        profile.clears++;
        if (!profile.completedSeasons.includes(key)) profile.completedSeasons.push(key);
      }

      const candidates = [
        [result.driveRemainingMs <= 8000, 'fergie-time'],
        [profile.completedSeasons.length === seasons.length, 'treble'],
        [result.aboard === result.teamTotal, 'red-devils'],
        [key === 'hard' && result.grade === 'S' && result.durability >= 85, 'van-legend'],
      ];
      const unlocked = candidates.filter(([eligible, id]) => result.won && eligible && !profile.achievements.includes(id))
        .map(([, id]) => id);
      profile.achievements.push(...unlocked);
      try {
        storage?.setItem(SAVE_KEY, JSON.stringify(profile));
      } catch {
        // Keep the current session playable if browser storage is unavailable.
      }
      return unlocked;
    },
  };
}

export const FAN_SAVE_KEY = 'carrington-fan-record-v1';

export function createFanSave(storage) {
  let saved;
  try {
    saved = JSON.parse(storage?.getItem(FAN_SAVE_KEY));
  } catch {
    saved = null;
  }
  const profile = {
    clears: integer(saved?.clears),
    highScore: Math.min(100, integer(saved?.highScore)),
    bestGrade: RANKS.includes(saved?.bestGrade) ? saved.bestGrade : null,
  };
  return {
    profile,
    record(result) {
      if (result.won) profile.clears++;
      profile.highScore = Math.max(profile.highScore, result.total);
      if (!profile.bestGrade || RANKS.indexOf(result.grade) < RANKS.indexOf(profile.bestGrade)) profile.bestGrade = result.grade;
      try {
        storage?.setItem(FAN_SAVE_KEY, JSON.stringify(profile));
      } catch {
        // Retain the session record when storage is unavailable.
      }
    },
  };
}
