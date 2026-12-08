import { version } from '../package.json';
import { createRecordUI } from './record-ui.js';
import { createSeasonMenu } from './season-menu.js';
import { FAN_TILES } from './fan-mode-config.js';
import { FAN_FRONT_PAGES, MATCH_BULLETINS, FRONT_PAGES, SEASONS, TASK_HINTS } from './red-devils.js';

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
  const fanSkill = document.querySelector('#fan-skill');
  const resourceLabel = document.querySelector('#resource-label');
  const puzzle = document.querySelector('#fan-puzzle');
  const puzzleTarget = document.querySelector('#fan-puzzle-target');
  const puzzleTiles = document.querySelector('#fan-tiles');
  const challengeInstruction = document.querySelector('#challenge-instruction');
  const tiles = FAN_TILES.map((symbol, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.textContent = (index + 1) + ' ' + symbol;
    puzzleTiles.append(tile);
    return tile;
  });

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
      fanSkill.addEventListener('click', () => scene.skill());
      tiles.forEach((tile, index) => tile.addEventListener('click', () => scene.tile(index)));
      menu.bind((key, faction) => {
        area.hidden = false;
        scene.enterRun(key, faction);
        window.scrollTo(0, 0);
        game.focus({ preventScroll: true });
      });
      async function goToMenu() {
        scene.leaveRun();
        if (dialog.open) dialog.close();
        await exitFullscreen();
        area.hidden = true;
        menu.show(scene.difficultyKey, scene.faction);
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
      meter.removeAttribute('aria-valuetext');
      fans.textContent = fanCount;
      seasonLabel.textContent = SEASONS[difficultyKey].title;
      pause.disabled = false;
      meter.max = staminaMax;
      reset.disabled = false;
      area.classList.remove('fan-mode');
      fanSkill.hidden = true;
      puzzle.hidden = true;
      document.querySelector('#fan-legend').hidden = true;
      document.querySelector('#sprint-action').hidden = false;
      challengeView.hidden = true;
      fieldMessage.hidden = false;
      updateText(challengeInstruction, '游标进入金色区时按 E 或点「挑战」');
      updateText(interact, '交互');
      this.setDriving(false);
      this.setPaused(false);
      updateText(fieldMessage, '赛前简报｜' + SEASONS[difficultyKey].headline + '。移动或交互后开始计时。');
      this.showTask('bus', TASK_HINTS.bus);
    },
    resetFan(difficultyKey) {
      this.reset(difficultyKey, 0, 100);
      area.classList.add('fan-mode');
      document.querySelector('#map-title').textContent = '看台竞技场';
      document.querySelector('#clock-label').textContent = '助威时间';
      resourceLabel.textContent = 'AI 进度';
      document.querySelector('#count-label').textContent = '看台积分';
      document.querySelector('#mood-label').textContent = '区域';
      document.querySelector('#team-status').hidden = true;
      document.querySelector('#base-legend').hidden = true;
      document.querySelector('#sprint-label').textContent = '鼓舞';
      document.querySelector('#sprint-key').textContent = 'F';
      document.querySelector('#fan-legend').hidden = false;
      document.querySelector('#sprint-action').hidden = true;
      fanSkill.hidden = false;
      game.setAttribute('aria-label', '俯视角虚构看台竞技场');
      this.setHint('走入活动区后交互。鼓舞可提速计分或放宽节奏判定。');
      updateText(fieldMessage, '看台快讯｜完成三项活动，赶在红魔小队前达到目标积分。');
    },
    updateFan(match, station, paused) {
      renderClock(Math.ceil(match.timeLeft / 1000));
      renderResource(Math.floor(match.aiProgress * 100));
      updateText(fans, `${Math.floor(match.points)}/${match.config.goal}`);
      updateText(moodValue, match.owned.size + '/3');
      const activity = station && !match.owned.has(station.id) ? station.label : '完成活动并累计积分';
      updateText(task, activity);
      updateText(resourceLabel, 'AI · ' + match.aiStage);
      const accessibleProgress = match.aiStage + ' · ' + staminaValue.textContent;
      if (meter.getAttribute('aria-valuetext') !== accessibleProgress) meter.setAttribute('aria-valuetext', accessibleProgress);
      fanSkill.disabled = paused || match.cooldown > 0 || Boolean(match.outcome);
      updateText(fanSkill, match.cooldown ? '鼓舞 ' + Math.ceil(match.cooldown / 1000) + 's' : '鼓舞');
      const challenge = !match.outcome && match.challenge;
      const rhythm = challenge?.kind === 'rhythm';
      const banner = challenge?.kind === 'banner';
      challengeView.hidden = !rhythm;
      puzzle.hidden = !banner;
      fieldMessage.hidden = rhythm || banner;
      interact.disabled = paused || Boolean(match.outcome) || Boolean(challenge && !rhythm);
      updateText(interact, rhythm ? '打拍' : '交互');
      if (rhythm) {
        const { low, high, position, beat, beats, hits, required } = match.rhythmStatus();
        updateText(challengeTitle, `节奏 ${hits}/${required}`);
        updateText(challengeInstruction, '游标进入金色区时按 E 或点「打拍」');
        updateText(challengeTime, `第 ${beat + 1}/${beats} 拍`);
        track.style.setProperty('--target-start', low * 100 + '%');
        track.style.setProperty('--target-width', (high - low) * 100 + '%');
        track.style.setProperty('--cursor', position * 100 + '%');
      } else if (banner) {
        const { pattern, entered } = challenge;
        const target = pattern.map(index => FAN_TILES[index]).join(' → ');
        updateText(puzzleTarget, `标语 ${entered}/${pattern.length} · ${target}`);
        tiles.forEach((tile, index) => { tile.disabled = paused || pattern.slice(0, entered).includes(index); });
      } else if (challenge?.kind === 'flag') {
        const seconds = Math.ceil((match.config.flagMs - match.elapsed + challenge.start) / 1000);
        updateText(task, `守住积分旗 ${seconds} 秒`);
      }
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
    showEvent(eventId, faction = 'player') {
      updateText(fieldMessage, MATCH_BULLETINS[faction][eventId]);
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
      const fan = result.faction === 'fan';
      const title = fan ? (result.won ? '看台获胜' : '看台落后') : (result.won ? '撤离成功' : '任务失败');
      if (fan) {
        updateText(task, title);
        this.setHint(result.reason);
      } else this.showTask(outcome, result.reason);
      interact.disabled = true;
      pause.disabled = true;
      const frontPage = (fan ? FAN_FRONT_PAGES : FRONT_PAGES)[outcome];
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
