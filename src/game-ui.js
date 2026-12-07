import { version } from '../package.json';
import { DIFFICULTIES } from './game-config.js';

const TASK_TEXT = {
  bus: '检查球队大巴',
  van: '靠近小货车并撤离',
  won: '撤离成功',
  lost: '任务失败',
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
  const difficulty = document.querySelector('#difficulty');
  const pause = document.querySelector('#pause');
  const pauseOverlay = document.querySelector('#paused-overlay');
  const fieldMessage = document.querySelector('#field-message');
  const challengeView = document.querySelector('#challenge');
  const track = document.querySelector('#challenge-track');
  const challengeTime = document.querySelector('#challenge-time');
  const touchButtons = document.querySelectorAll('[data-direction]');

  for (const badge of document.querySelectorAll('[data-version]')) badge.textContent = 'V' + version;
  for (const [value, preset] of Object.entries(DIFFICULTIES)) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = preset.label;
    difficulty.append(option);
  }

  difficulty.addEventListener('keydown', event => {
    if (event.key.startsWith('Arrow')) event.stopPropagation();
  });
  bindFullscreen(document);
  dialog.addEventListener('cancel', event => event.preventDefault());

  return {
    bind(scene) {
      interact.addEventListener('click', () => scene.interact());
      reset.addEventListener('click', () => scene.resetRun());
      replay.addEventListener('click', () => scene.resetRun());
      pause.addEventListener('click', () => scene.togglePause());
      difficulty.addEventListener('change', () => {
        scene.resetRun(difficulty.value);
        document.querySelector('#game').focus({ preventScroll: true });
      });
    },
    reset(difficultyKey, fanCount, staminaMax) {
      if (dialog.open) dialog.close();
      fans.textContent = fanCount;
      difficulty.value = difficultyKey;
      difficulty.disabled = false;
      pause.disabled = false;
      meter.max = staminaMax;
      reset.disabled = false;
      this.setPaused(false);
      this.showEvent('移动或交互后开始计时。');
      this.showTask('bus', '靠近大巴后按 E 或点「交互」。');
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
    showEvent(message) {
      fieldMessage.textContent = message;
    },
    update({ seconds, stamina, mood, occupiedCount, zoneCount, alertCount, challenge }) {
      const timeText = [Math.floor(seconds / 60), seconds % 60]
        .map(value => String(value).padStart(2, '0')).join(':');
      updateText(timer, timeText);
      timer.classList.toggle('urgent', seconds <= 15);
      const rounded = Math.ceil(stamina);
      if (meter.value !== rounded) meter.value = rounded;
      updateText(staminaValue, Math.ceil(stamina / meter.max * 100) + '%');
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
        const { low, high, position, remainingMs } = challenge;
        track.style.setProperty('--target-start', low * 100 + '%');
        track.style.setProperty('--target-width', (high - low) * 100 + '%');
        track.style.setProperty('--cursor', position * 100 + '%');
        updateText(challengeTime, Math.ceil(remainingMs / 1000) + ' 秒');
      }
    },
    finish(outcome, durationSeconds) {
      const title = TASK_TEXT[outcome];
      const message = outcome === 'won' ? '小货车已离开训练基地。' : `${durationSeconds} 秒已到，球员未能撤离。`;
      this.showTask(outcome, message);
      interact.disabled = true;
      pause.disabled = true;
      resultTitle.textContent = title;
      resultDetail.textContent = message;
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
    if (document.fullscreenElement === area) {
      await document.exitFullscreen();
    } else if (area.classList.contains('expanded')) {
      area.classList.remove('expanded');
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
  document.addEventListener('fullscreenchange', updateButton);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && area.classList.contains('expanded') && !area.querySelector('dialog[open]')) {
      area.classList.remove('expanded');
      updateButton();
    }
  });
  updateButton();
}
