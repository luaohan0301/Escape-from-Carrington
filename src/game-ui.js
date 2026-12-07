import { version } from '../package.json';
import { createRecordUI } from './record-ui.js';
import { createSeasonMenu } from './season-menu.js';
import { BULLETINS, FRONT_PAGES, SEASONS, TASK_HINTS } from './red-devils.js';

const TASK_TEXT = {
  bus: '1/6 检查球队大巴',
  gather: '2/6 召集队友',
  unlock: '3/6 解锁小货车',
  board: '4/6 全员登车',
  boarding: '4/6 等待全员登车',
  depart: '4/6 发车准备',
  drive: '5/6 补时赛道',
  won: '6/6 撤离成功',
  lost: '6/6 任务评分',
};

export function createGameUI(document) {
  const timer = document.querySelector('#timer');
  const task = document.querySelector('#task');
  const meter = document.querySelector('#stamina');
  const staminaValue = document.querySelector('#stamina-value');
  const fans = document.querySelector('#fans');
  const moodValue = document.querySelector('#mood');
  const alerts = document.querySelector('#alerts');
  const occupied = document.querySelector('#occupied');
  const hint = document.querySelector('#hint');
  const dialog = document.querySelector('#result');
  const resultTitle = document.querySelector('#result-title');
  const resultDetail = document.querySelector('#result-detail');
  const reset = document.querySelector('#reset');
  const interact = document.querySelector('#interact');
  const replay = document.querySelector('#replay');
  const area = document.querySelector('#play-area');
  const game = document.querySelector('#game');
  const seasonLabel = document.querySelector('#match-season');
  const resultMeta = document.querySelector('#result-meta');
  const menu = createSeasonMenu(document);
  const record = createRecordUI(document);
  const challengeTitle = document.querySelector('#challenge-title');
  const teamProgress = document.querySelector('#team-progress');
  const teamRoster = document.querySelector('#team-roster');
  const exitFullscreen = bindFullscreen(document);
  const pause = document.querySelector('#pause');
  const pauseOverlay = document.querySelector('#paused-overlay');
  const fieldMessage = document.querySelector('#field-message');
  const challengeView = document.querySelector('#challenge');
  const track = document.querySelector('#challenge-track');
  const challengeTime = document.querySelector('#challenge-time');
  const touchButtons = document.querySelectorAll('[data-direction]');

  let rosterText = '';
  const names = { captain: '队长', waiting: '待召集', moving: '赶往集合点', gathered: '已集合', boarding: '登车中', aboard: '已登车' };
  function renderTeam({ roster, gathered, aboard, total, calls, required }) {
    updateText(teamProgress, `召集 ${calls}/${required} · 集合 ${gathered}/${total} · 登车 ${aboard}/${total}`);
    const states = roster.map(item => item.state).join();
    if (states === rosterText) return;
    rosterText = states;
    teamRoster.replaceChildren(...roster.map(({ number, state }) => {
      const item = document.createElement('li');
      item.dataset.status = state;
      item.textContent = `#${number} ${names[state]}`;
      return item;
    }));
  }

  function renderClock(seconds) {
    const timeText = [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
    updateText(timer, timeText);
    timer.classList.toggle('urgent', seconds <= 15);
  }

  function renderResource(value) {
    const rounded = Math.ceil(value);
    if (meter.value !== rounded) meter.value = rounded;
    updateText(staminaValue, Math.ceil(value / meter.max * 100) + '%');
  }

  for (const badge of document.querySelectorAll('[data-version]')) badge.textContent = 'V' + version;
  dialog.addEventListener('cancel', event => event.preventDefault());

  return {
    bind(scene) {
      interact.addEventListener('click', () => scene.interact());
      reset.addEventListener('click', () => scene.resetRun());
      replay.addEventListener('click', () => scene.resetRun());
      pause.addEventListener('click', () => scene.togglePause());
      menu.bind(key => {
        area.hidden = false;
        scene.enterRun(key);
        window.scrollTo(0, 0);
        game.focus({ preventScroll: true });
      });
      async function goToMenu() {
        scene.leaveRun();
        if (dialog.open) dialog.close();
        await exitFullscreen();
        area.hidden = true;
        menu.show(scene.difficultyKey);
        window.scrollTo(0, 0);
      }
      document.querySelector('#menu-return').addEventListener('click', goToMenu);
      document.querySelector('#result-menu').addEventListener('click', goToMenu);
    },
    ready() {
      menu.ready();
    },
    reset(difficultyKey, fanCount, staminaMax) {
      if (dialog.open) dialog.close();
      fans.textContent = fanCount;
      seasonLabel.textContent = SEASONS[difficultyKey].title;
      pause.disabled = false;
      meter.max = staminaMax;
      reset.disabled = false;
      this.setDriving(false);
      this.setPaused(false);
      updateText(fieldMessage, '赛前简报｜' + SEASONS[difficultyKey].headline + '。移动或交互后开始计时。');
      this.showTask('bus', TASK_HINTS.bus);
    },
    setDriving(driving) {
      area.classList.toggle('driving', driving);
      for (const [id, field, track] of [
        ['map-title', '基地地图', '补时赛道'],
        ['clock-label', '步行时间', '驾驶时间'],
        ['resource-label', '体力', '耐久'],
        ['count-label', '球迷人数', '检查点'],
        ['mood-label', '球迷不满', '车速'],
        ['movement-label', '移动', '油门 / 转向'],
        ['sprint-label', '加速', '手刹'],
        ['sprint-key', 'SHIFT', 'SPACE'],
        ['sprint-action', '加速', '手刹'],
      ]) updateText(document.getElementById(id), driving ? track : field);
      document.querySelector('#base-legend').hidden = driving;
      document.querySelector('#drive-legend').hidden = !driving;
      document.querySelector('#team-status').hidden = driving;
      document.querySelector('#interact-keys').hidden = driving;
      interact.hidden = driving;
      for (const [direction, walking, drivingLabel] of [
        ['up', '向上', '油门'], ['down', '向下', '刹车或倒车'],
        ['left', '向左', '左转'], ['right', '向右', '右转'],
      ]) document.querySelector(`[data-direction="${direction}"]`).setAttribute('aria-label', driving ? drivingLabel : walking);
      game.setAttribute('aria-label', driving ? '俯视角虚构补时赛道' : '俯视角训练基地');
      if (driving) {
        challengeView.hidden = true;
        fieldMessage.hidden = false;
        updateText(fieldMessage, '虚构街机赛道 · 首次使用油门或倒车后开始计时，按顺序驶过金色检查点。');
        this.showTask('drive', '上键油门，下键刹车或倒车，左右转向。急转弯前先松油门，也可按空格或点「手刹」。');
      }
    },
    updateDrive({ seconds, durability, speed, passed, total }) {
      renderClock(seconds);
      renderResource(durability);
      updateText(fans, `${Math.min(passed, total)}/${total}`);
      updateText(moodValue, String(speed));
      updateText(task, passed >= total ? '5/6 驶过终点' : '5/6 驶向检查点 ' + (passed + 1));
    },
    setPaused(paused) {
      pauseOverlay.hidden = !paused;
      pause.textContent = paused ? '继续' : '暂停';
      interact.disabled = paused;
      for (const button of touchButtons) button.disabled = paused;
    },
    showTask(stage, message) {
      task.textContent = TASK_TEXT[stage];
      hint.textContent = message;
    },
    setHint(message) {
      hint.textContent = message;
    },
    showEvent(eventId) {
      updateText(fieldMessage, BULLETINS[eventId]);
    },
    update({ seconds, stamina, mood, occupiedCount, zoneCount, alertCount, team, challenge }) {
      renderClock(seconds);
      renderResource(stamina);
      renderTeam(team);
      updateText(moodValue, String(mood));
      updateText(alerts, String(alertCount));
      updateText(occupied, occupiedCount + '/' + zoneCount);

      if (challengeView.hidden === Boolean(challenge)) {
        challengeView.hidden = !challenge;
        fieldMessage.hidden = Boolean(challenge);
        updateText(interact, challenge ? '挑战' : '交互');
        if (challenge) this.setHint('游标进入金色区时按 E 或点「挑战」。');
      }
      if (challenge) {
        updateText(challengeTitle, challenge.kind === 'lock'
          ? `解锁 ${challenge.completed}/${challenge.required}` : '球迷时机挑战');
        const { low, high, position, remainingMs } = challenge;
        track.style.setProperty('--target-start', low * 100 + '%');
        track.style.setProperty('--target-width', (high - low) * 100 + '%');
        track.style.setProperty('--cursor', position * 100 + '%');
        updateText(challengeTime, Math.ceil(remainingMs / 1000) + ' 秒');
      }
    },
    finish(result, difficultyKey) {
      const outcome = result.won ? 'won' : 'lost';
      const title = result.won ? '撤离成功' : '任务失败';
      this.showTask(outcome, result.reason);
      interact.disabled = true;
      pause.disabled = true;
      const frontPage = FRONT_PAGES[outcome];
      resultTitle.textContent = frontPage.headline;
      resultMeta.textContent = SEASONS[difficultyKey].title + ' · ' + title;
      const caption = frontPage.captions[Math.floor(Math.random() * frontPage.captions.length)];
      resultDetail.textContent = result.reason + caption;
      record.finish(result, difficultyKey);
      dialog.showModal();
    },
  };
}

function updateText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function bindFullscreen(document) {
  const area = document.querySelector('#play-area');
  const button = document.querySelector('#fullscreen');
  const inFullscreen = () => document.fullscreenElement === area || area.classList.contains('expanded');

  function updateButton() {
    const active = inFullscreen();
    updateText(button, active ? '退出全屏' : '全屏');
    button.setAttribute('aria-pressed', String(active));
  }

  button.addEventListener('click', async () => {
    if (inFullscreen()) {
      await exit();
    } else {
      try {
        await area.requestFullscreen();
      } catch {
        // Mobile browsers without element fullscreen still get an expanded game view.
        area.classList.add('expanded');
      }
    }
    updateButton();
  });
  async function exit() {
    if (document.fullscreenElement === area) await document.exitFullscreen();
    area.classList.remove('expanded');
    updateButton();
  }

  document.addEventListener('fullscreenchange', updateButton);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && area.classList.contains('expanded') && !area.querySelector('dialog[open]')) {
      area.classList.remove('expanded');
      updateButton();
    }
  });
  updateButton();
  return exit;
}
