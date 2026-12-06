import { GAME_RULES } from './game-config.js';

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
  const occupied = document.querySelector('#occupied');
  const hint = document.querySelector('#hint');
  const dialog = document.querySelector('#result');
  const resultTitle = document.querySelector('#result-title');
  const resultDetail = document.querySelector('#result-detail');
  const reset = document.querySelector('#reset');
  const interact = document.querySelector('#interact');
  const replay = document.querySelector('#replay');

  dialog.addEventListener('cancel', event => event.preventDefault());

  return {
    bind(scene) {
      interact.addEventListener('click', () => scene.interact());
      reset.addEventListener('click', () => scene.resetRun());
      replay.addEventListener('click', () => scene.resetRun());
    },
    reset(fanCount, staminaMax) {
      if (dialog.open) dialog.close();
      fans.textContent = fanCount;
      meter.max = staminaMax;
      reset.disabled = false;
      interact.disabled = false;
      this.showTask('bus', '靠近大巴后按 E 或点「交互」。首次移动或交互后开始计时。');
    },
    showTask(stage, message) {
      task.textContent = TASK_TEXT[stage];
      hint.textContent = message;
    },
    setHint(message) {
      hint.textContent = message;
    },
    update(seconds, stamina, occupiedCount, zoneCount) {
      const timeText = [Math.floor(seconds / 60), seconds % 60]
        .map(value => String(value).padStart(2, '0')).join(':');
      if (timer.textContent !== timeText) timer.textContent = timeText;
      timer.classList.toggle('urgent', seconds <= 15);
      const rounded = Math.ceil(stamina);
      if (meter.value !== rounded) meter.value = rounded;
      const percent = Math.ceil(stamina / meter.max * 100) + '%';
      if (staminaValue.textContent !== percent) staminaValue.textContent = percent;
      const occupation = occupiedCount + '/' + zoneCount;
      if (occupied.textContent !== occupation) occupied.textContent = occupation;
    },
    finish(won) {
      const title = TASK_TEXT[won ? 'won' : 'lost'];
      const message = won ? '小货车已离开训练基地。' : `${GAME_RULES.durationSeconds} 秒已到，球员未能撤离。`;
      this.showTask(won ? 'won' : 'lost', message);
      interact.disabled = true;
      resultTitle.textContent = title;
      resultDetail.textContent = message;
      dialog.showModal();
    },
  };
}
