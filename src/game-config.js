export const DEFAULT_DIFFICULTY = 'normal';

export const DIFFICULTIES = {
  easy: {
    label: '简单', durationSeconds: 130, fansPerZone: 3, fanSpeed: 19,
    challengeCooldownMs: 14500, alertMs: 900, mood: 25,
    teamCalls: 2, teamSpeed: 62, lockHits: 1, lockWidth: 0.37, lockPeriod: 2100,
    driveSeconds: 74, checkpointSize: 60, impactScale: 0.75, scorePaceSeconds: 47,
  },
  normal: {
    label: '普通', durationSeconds: 112, fansPerZone: 4, fanSpeed: 25,
    challengeCooldownMs: 10500, alertMs: 720, mood: 45,
    teamCalls: 3, teamSpeed: 57, lockHits: 2, lockWidth: 0.30, lockPeriod: 1850,
    driveSeconds: 62, checkpointSize: 54, impactScale: 1, scorePaceSeconds: 42,
  },
  hard: {
    label: '困难', durationSeconds: 96, fansPerZone: 5, fanSpeed: 32,
    challengeCooldownMs: 7500, alertMs: 560, mood: 65,
    teamCalls: 4, teamSpeed: 54, lockHits: 3, lockWidth: 0.24, lockPeriod: 1650,
    driveSeconds: 52, checkpointSize: 48, impactScale: 1.15, scorePaceSeconds: 38,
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
      { id: 'boost', mood: 15 },
      { id: 'calm', mood: -15 },
    ],
    supplies: { id: 'supplies', stamina: 24 },
  },
};
