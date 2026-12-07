const bounds = [
  { x: 0, y: 0, w: 480, h: 14 }, { x: 0, y: 274, w: 480, h: 14 },
  { x: 0, y: 14, w: 14, h: 260 }, { x: 466, y: 14, w: 14, h: 260 },
];

const courses = {
  easy: {
    island: { x: 119, y: 89, w: 238, h: 105 },
    barriers: [{ x: 233, y: 251, w: 59, h: 12 }],
    gates: [[265, 229], [411, 141], [255, 56]],
  },
  normal: {
    island: { x: 111, y: 88, w: 251, h: 110 },
    barriers: [{ x: 209, y: 241, w: 65, h: 22 }, { x: 434, y: 102, w: 22, h: 37 }],
    gates: [[263, 226], [409, 143], [259, 56]],
  },
  hard: {
    island: { x: 102, y: 87, w: 260, h: 116 },
    barriers: [
      { x: 207, y: 243, w: 69, h: 25 }, { x: 380, y: 95, w: 19, h: 18 },
      { x: 429, y: 164, w: 27, h: 40 }, { x: 275, y: 22, w: 53, h: 16 },
    ],
    gates: [[131, 232], [308, 227], [409, 142], [260, 55]],
  },
};

export function createDriveTrack(key, gateSize) {
  const course = courses[key];
  return {
    ...course,
    start: { x: 56, y: 230, angle: 0 },
    solids: [...bounds, course.island, ...course.barriers],
    gates: [...course.gates, [66, 55]].map(([x, y]) => ({ x, y, size: gateSize })),
  };
}
