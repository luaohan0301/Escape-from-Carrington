export const FAN_MODE = {
  easy: { seconds: 82, aiSeconds: 76, goal: 88, beats: 4, hits: 2, beatMs: 1250, window: 0.23, tiles: 3, flagMs: 2600 },
  normal: { seconds: 73, aiSeconds: 64, goal: 105, beats: 4, hits: 3, beatMs: 1150, window: 0.2, tiles: 4, flagMs: 3300 },
  hard: { seconds: 64, aiSeconds: 53, goal: 119, beats: 5, hits: 4, beatMs: 1050, window: 0.18, tiles: 5, flagMs: 4000 },
};

export const FAN_STATIONS = [
  { id: 'rhythm', label: '节奏看台', short: 'RHYTHM', x: 97, y: 94, radius: 34, bonus: 17, rate: 1.3 },
  { id: 'banner', label: '标语工坊', short: 'BANNER', x: 262, y: 151, radius: 31, bonus: 19, rate: 1.1 },
  { id: 'flag', label: '积分旗区', short: 'FLAG', x: 105, y: 220, radius: 33, bonus: 13, rate: 0.9 },
];

export const FAN_TILES = ['红', '金', '球', '星', '旗'];
export const FAN_SKILL_MS = 11000;
export const FAN_BOOST_MS = 6500;
