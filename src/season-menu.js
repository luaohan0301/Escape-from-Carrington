import { FAN_ZONES } from './base-map.js';
import { DEFAULT_DIFFICULTY, DIFFICULTIES } from './game-config.js';
import { createSeasonSource } from './data-sources.js';
import { DEFAULT_FACTION, FACTIONS } from './faction-controller.js';
import { FAN_MODE } from './fan-mode-config.js';

const FORM_LABEL = { W: '胜', D: '平', L: '负' };

function seasonSummary(preset, united) {
  return `曼联第 ${united.rank} 名 · 不满 ${preset.mood}/100 · ${preset.durationSeconds} 秒步行 / ${preset.driveSeconds} 秒驾驶 · ${preset.fansPerZone * FAN_ZONES.length} 名球迷`;
}

export function createSeasonMenu(document, seasons = createSeasonSource()) {
  const menu = document.querySelector('#season-menu');
  const scenarioGroup = document.querySelector('#scenarios');
  const preview = document.querySelector('#season-headline');
  const metrics = document.querySelector('#season-metrics');
  const tableNote = document.querySelector('#standings-note');
  const tableBody = document.querySelector('#standings-body');
  const scroller = document.querySelector('#standings-scroll');
  const ticker = document.querySelector('#ticker-headline');
  const tickerToggle = document.querySelector('#ticker-toggle');
  const kickoff = document.querySelector('#kickoff');
  const brief = document.querySelector('#brief');

  let selected = DEFAULT_DIFFICULTY;
  let faction = DEFAULT_FACTION;
  let newsIndex = 0;
  let tickerTimer;
  let tickerPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tables = new Map();
  const buttons = new Map();
  const factionButtons = new Map();
  for (const [id, option] of Object.entries(FACTIONS)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option.label;
    button.addEventListener('click', () => {
      faction = id;
      render(selected);
    });
    factionButtons.set(id, button);
    document.querySelector('#factions').append(button);
  }

  for (const { key, story, table } of seasons.entries()) {
    const united = table.rows.find(row => row.club === 'MUN');
    tables.set(key, { table, story, united });
    const button = document.createElement('button');
    button.type = 'button';
    const title = document.createElement('strong');
    title.textContent = story.title;
    const meta = document.createElement('span');
    meta.textContent = `${DIFFICULTIES[key].label} · 曼联第 ${united.rank} 名`;
    button.append(title, meta);
    button.addEventListener('click', () => render(key));
    scenarioGroup.append(button);
    buttons.set(key, button);
  }

  function render(key) {
    selected = key;
    for (const [id, button] of buttons) button.setAttribute('aria-pressed', String(id === key));
    for (const [id, button] of factionButtons) button.setAttribute('aria-pressed', String(id === faction));
    const { table, united, story } = tables.get(key);
    preview.textContent = faction === 'fan' ? FACTIONS.fan.summary : story.headline;
    const rules = FAN_MODE[key];
    metrics.textContent = faction === 'fan'
      ? `曼联第 ${united.rank} 名 · ${rules.seconds} 秒 · 目标 ${rules.goal} 分 · ${rules.tiles} 片标语`
      : seasonSummary(DIFFICULTIES[key], united);
    tableNote.textContent = `第 ${table.round} 轮 · ${table.source === 'fictional' ? '虚构剧情数据，非实时战绩' : '足球数据服务'}`;
    renderTable(document, tableBody, table.rows);
    scroller.scrollTop = 0;
    newsIndex = 0;
    renderTicker();
  }

  function renderTicker() {
    const { story } = tables.get(selected);
    const headlines = [story.headline, ...story.news];
    const line = document.createElement('span');
    line.textContent = headlines[newsIndex];
    ticker.replaceChildren(line);
  }

  function syncTicker() {
    window.clearInterval(tickerTimer);
    if (!menu.hidden && !tickerPaused) {
      tickerTimer = window.setInterval(() => {
        newsIndex = (newsIndex + 1) % (SEASONS[selected].news.length + 1);
        renderTicker();
      }, 5000);
    }
    tickerToggle.setAttribute('aria-pressed', String(tickerPaused));
    tickerToggle.setAttribute('aria-label', tickerPaused ? '继续滚动新闻' : '暂停滚动新闻');
    tickerToggle.textContent = tickerPaused ? '▶' : 'Ⅱ';
  }

  tickerToggle.addEventListener('click', () => {
    tickerPaused = !tickerPaused;
    syncTicker();
  });
  document.querySelector('#find-united').addEventListener('click', () => {
    const row = tableBody.querySelector('.is-united');
    scroller.scrollTop += row.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 45;
  });
  kickoff.addEventListener('click', () => {
    const { story, united } = tables.get(selected);
    document.querySelector('#brief-title').textContent = story.headline;
    document.querySelector('#brief-metrics').textContent = story.title + ' · ' + FACTIONS[faction].label + ' · 曼联第 ' + united.rank + ' 名';
    document.querySelector('#brief-detail').textContent = faction === 'fan'
      ? '完成节奏看台、标语工坊和积分旗区三项活动。区域完成后持续计分。按 F 或点「鼓舞」可暂时提高计分速度，并拓宽节奏判定窗口。'
      : story.brief;
    document.querySelector('#enter-game').textContent = FACTIONS[faction].start;
    brief.showModal();
  });
  document.querySelector('#brief-back').addEventListener('click', () => brief.close());

  render(selected);
  syncTicker();
  return {
    bind(onPlay) {
      document.querySelector('#enter-game').addEventListener('click', () => {
        menu.hidden = true;
        brief.close();
        syncTicker();
        onPlay(selected, faction);
      });
    },
    ready() {
      kickoff.disabled = false;
    },
    show(key, selectedFaction) {
      faction = selectedFaction;
      menu.hidden = false;
      render(key);
      syncTicker();
      kickoff.focus({ preventScroll: true });
    },
  };
}

function renderTable(document, body, rows) {
  body.replaceChildren(...rows.map(row => {
    const element = document.createElement('tr');
    element.classList.toggle('is-united', row.club === 'MUN');
    element.classList.toggle('is-relegation', row.rank >= 18);
    const stats = [row.rank, row.name, row.played, row.wins, row.draws, row.losses,
      row.gd > 0 ? '+' + row.gd : row.gd, row.points];
    stats.forEach((value, index) => {
      const cell = document.createElement(index === 1 ? 'th' : 'td');
      if (index === 1) cell.scope = 'row';
      cell.textContent = index === 0 && row.rank >= 18 ? '↓ ' + value : value;
      element.append(cell);
    });
    const form = document.createElement('td');
    form.className = 'form';
    for (const result of row.form) {
      const marker = document.createElement('span');
      marker.className = 'form-' + result.toLowerCase();
      marker.textContent = FORM_LABEL[result];
      form.append(marker);
    }
    element.append(form);
    return element;
  }));
}
