export const DEFAULT_DIFFICULTY = 'normal';

export const DIFFICULTIES = {
  easy: {
    label: '简单', durationSeconds: 110, fansPerZone: 3, fanSpeed: 19,
    challengeCooldownMs: 14500, alertMs: 900, mood: 25,
  },
  normal: {
    label: '普通', durationSeconds: 90, fansPerZone: 4, fanSpeed: 25,
    challengeCooldownMs: 10500, alertMs: 720, mood: 45,
  },
  hard: {
    label: '困难', durationSeconds: 70, fansPerZone: 5, fanSpeed: 32,
    challengeCooldownMs: 7500, alertMs: 560, mood: 65,
  },
};

export const GAME_RULES = {
  player: {
    walkSpeed: 78,
    sprintSpeed: 124,
    staminaMax: 100,
    staminaDrainPerSecond: 32,
    staminaRecoveryPerSecond: 20,
    sprintResumeStamina: 20,
    interactionRange: 18,
  },
  fans: {
    patrolInset: 8,
    minWaitMs: 300,
    maxWaitMs: 1100,
    occupiedAt: 2,
    initialGraceMs: 1600,
    alertRange: 38,
    releaseRange: 46,
    challengeRange: 23,
    alertTimeoutMs: 2200,
    returnTimeoutMs: 5500,
  },
  challenge: {
    durationMs: 3100,
    staminaReward: 15,
    staminaPenalty: 18,
    moodOnWin: -8,
    moodOnMiss: 8,
  },
  events: {
    minDelayMs: 13500,
    maxDelayMs: 21000,
    mood: [
      { label: '球迷开始齐声助威，情绪 +15', mood: 15 },
      { label: '广播播放球场音乐，情绪 −15', mood: -15 },
    ],
    supplies: { label: '补给送达，体力 +24', stamina: 24 },
  },
};
