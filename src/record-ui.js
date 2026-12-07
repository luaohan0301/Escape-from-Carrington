import { ACHIEVEMENTS, createEscapeSave } from './escape-save.js';

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const dimensions = [
  ['time', '完成时间', 40, result => `${result.elapsedSeconds.toFixed(1)} 秒`],
  ['team', '团队集合', 20, result => `${result.gathered}/${result.teamTotal} 集合 · ${result.aboard} 人登车`],
  ['durability', '车辆耐久', 25, result => result.driveMs ? `${result.durability}%` : '未发车'],
  ['challenges', '挑战完成率', 15, ({ challengeWins, challengeAttempts }) => challengeAttempts
    ? `${Math.round(challengeWins / challengeAttempts * 100)}%（${challengeWins}/${challengeAttempts}）` : '未挑战'],
];

export function createRecordUI(document) {
  const save = createEscapeSave(browserStorage());
  const overview = document.querySelector('#profile-overview');
  const achievements = document.querySelector('#achievements');
  const resultGrade = document.querySelector('#result-grade');
  const resultScore = document.querySelector('#result-score');
  const breakdown = document.querySelector('#result-breakdown');
  const newAchievements = document.querySelector('#result-achievements');

  function renderProfile() {
    const { highScore, bestGrade, clears, achievements: unlocked } = save.profile;
    overview.textContent = `最高 ${highScore} 分 · 最佳 ${bestGrade ?? '—'} · 通关 ${clears} 次 · 成就 ${unlocked.length}/4`;
    achievements.replaceChildren(...Object.entries(ACHIEVEMENTS).map(([key, item]) => {
      const row = document.createElement('li');
      const earned = unlocked.includes(key);
      row.classList.toggle('unlocked', earned);
      const title = document.createElement('strong');
      title.textContent = item.title + (earned ? ' · 已解锁' : '');
      const description = document.createElement('span');
      description.textContent = item.description;
      row.append(title, description);
      return row;
    }));
  }

  renderProfile();
  return {
    finish(result, scenario) {
      const unlocked = save.record(result, scenario);
      renderProfile();
      resultGrade.textContent = result.grade;
      resultScore.textContent = `${result.total} / 100 分`;
      breakdown.replaceChildren(...dimensions.flatMap(([key, label, maximum, detail]) => {
        const name = document.createElement('dt');
        name.textContent = label + ' · ' + detail(result);
        const score = document.createElement('dd');
        score.textContent = `${result.breakdown[key]}/${maximum} 分`;
        return [name, score];
      }));
      newAchievements.hidden = unlocked.length === 0;
      newAchievements.textContent = unlocked.map(id => ACHIEVEMENTS[id].title).join(' · ');
      if (unlocked.length) newAchievements.prepend('新成就：');
    },
  };
}
