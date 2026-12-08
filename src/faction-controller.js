export const DEFAULT_FACTION = 'player';
export const FACTIONS = {
  player: { label: '球员阵营', start: '开始撤离', summary: '带五人小队撤离，驾驶小货车驶过终点。' },
  fan: { label: '球迷阵营', start: '开始助威', summary: '踩节奏、排标语、夺积分旗，在红魔小队完成任务前拿到目标分。' },
};

export function createFactionController(base, fan) {
  let faction = DEFAULT_FACTION;
  let difficultyKey;
  const scene = () => faction === 'fan' ? fan : base;
  return {
    get faction() { return faction; },
    get difficultyKey() { return difficultyKey; },
    enterRun(key, selectedFaction) {
      difficultyKey = key;
      faction = selectedFaction;
      if (faction === 'fan') {
        base.leaveRun();
        base.scene.setVisible(false);
        base.scene.launch('fan-mode', { key });
      } else {
        base.enterRun(key);
      }
    },
    leaveRun() {
      if (faction === 'fan') base.scene.stop('fan-mode');
      base.leaveRun();
    },
    interact() { scene().interact(); },
    togglePause() { scene().togglePause(); },
    resetRun() { if (scene().scene.isActive()) scene().resetRun(); },
    skill() { if (faction === 'fan') fan.skill(); },
    tile(index) { if (faction === 'fan') fan.tile(index); },
  };
}
