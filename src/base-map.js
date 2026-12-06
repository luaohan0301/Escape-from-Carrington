export const MAP_WIDTH = 480;
export const MAP_HEIGHT = 288;
export const PLAYER_START = { x: 276, y: 204 };

const office = { x: 281, y: 36, width: 146, height: 66 };
export const VEHICLES = {
  bus: { x: 299, y: 189, width: 111, height: 27 },
  van: { x: 389, y: 238, width: 42, height: 20 },
};

export const FAN_ZONES = [
  { x: 198, y: 181, width: 37, height: 74 },
  { x: 365, y: 123, width: 86, height: 36 },
  { x: 280, y: 227, width: 95, height: 27 },
];
const fences = [
  { x: 12, y: 12, width: 456, height: 5 },
  { x: 12, y: 17, width: 5, height: 253 },
  { x: 463, y: 17, width: 5, height: 101 },
  { x: 463, y: 166, width: 5, height: 104 },
  { x: 12, y: 270, width: 177, height: 5 },
  { x: 244, y: 270, width: 224, height: 5 },
];

export function createBaseMap(scene) {
  const { bus, van } = VEHICLES;
  const graphics = scene.add.graphics();
  const rect = (color, x, y, width, height) => graphics.fillStyle(color).fillRect(x, y, width, height);
  const box = (color, { x, y, width, height }) => rect(color, x, y, width, height);
  const outline = (color, x, y, width, height) => graphics.lineStyle(1, color).strokeRect(x, y, width, height);

  rect(0x273d31, 0, 0, MAP_WIDTH, MAP_HEIGHT);
  rect(0x3e5940, 17, 17, 446, 253);
  for (let x = 20; x < 460; x += 11) {
    for (let y = 20; y < 268; y += 9) {
      rect((x + y) % 3 ? 0x435f43 : 0x364e3a, x + (y % 3), y, 3, 1);
    }
  }

  rect(0x877f70, 188, 114, 292, 55);
  rect(0x877f70, 188, 166, 57, 122);
  rect(0x44464a, 191, 118, 289, 47);
  rect(0x44464a, 192, 157, 49, 131);
  rect(0x64615c, 264, 163, 181, 99);
  rect(0x38393d, 268, 169, 173, 89);
  rect(0x9b917d, 341, 102, 27, 16);

  for (let x = 220; x < 450; x += 19) rect(0xb9a783, x, 139, 9, 2);
  for (let y = 150; y < 285; y += 17) rect(0xb9a783, 215, y, 2, 7);
  for (let x = 281; x <= 431; x += 25) {
    rect(0x77736d, x, 178, 1, 43);
    rect(0x77736d, x, 230, 1, 26);
  }
  rect(0x77736d, 281, 221, 151, 1);
  rect(0x77736d, 281, 230, 151, 1);

  rect(0x20392c, 26, 29, 152, 113);
  for (let i = 0; i < 8; i++) rect(i % 2 ? 0x446e4d : 0x4b7853, 30 + i * 18, 33, 18, 105);
  outline(0xbad2ac, 38, 42, 128, 87);
  rect(0xbad2ac, 102, 42, 1, 87);
  graphics.lineStyle(1, 0xbad2ac).strokeCircle(102, 85, 13);
  outline(0xbad2ac, 38, 67, 20, 36);
  outline(0xbad2ac, 146, 67, 20, 36);
  outline(0xd0d9bb, 34, 77, 4, 17);
  outline(0xd0d9bb, 166, 77, 4, 17);
  rect(0xcbd4ad, 101, 84, 3, 3);

  rect(0x293a31, 285, 41, 146, 65);
  box(0x332c2a, office);
  rect(0x9c8873, 283, 38, 142, 51);
  rect(0xb7a68c, 287, 41, 134, 16);
  for (let y = 60; y <= 84; y += 6) rect(0x84715f, 285, y, 138, 1);
  rect(0x6b5550, 283, 89, 142, 11);
  for (let x = 291; x <= 411; x += 15) rect(0x252e34, x, 92, 9, 5);
  rect(0x2e3538, 345, 88, 19, 14);
  rect(0xbd9d74, 351, 90, 2, 9);

  box(0x222228, bus);
  rect(0x9d2533, 301, 191, 107, 23);
  rect(0xd44b47, 304, 192, 98, 14);
  rect(0xf2d9b8, 304, 207, 98, 3);
  for (let x = 311; x < 389; x += 11) rect(0x3b323a, x, 211, 8, 3);
  rect(0x42565a, 400, 193, 7, 13);
  box(0x282929, van);
  rect(0xd4c2a1, 391, 240, 38, 16);
  rect(0xb5a587, 393, 242, 23, 12);
  rect(0x5c7378, 421, 241, 6, 14);

  for (const fence of fences) {
    box(0x242d29, fence);
    const horizontal = fence.width > fence.height;
    for (let offset = 0; offset < Math.max(fence.width, fence.height); offset += 7) {
      rect(0x8e8c73, fence.x + (horizontal ? offset : 1), fence.y + (horizontal ? 1 : offset), 2, 2);
    }
  }
  for (const [x, y] of [[188, 270], [240, 270], [463, 115], [463, 164]]) {
    rect(0x292621, x, y, 6, 7);
    rect(0xf5c16c, x + 1, y + 1, 4, 4);
  }

  function label(x, y, text, color = '#f0e0be') {
    scene.add.text(x, y, text, {
      fontFamily: 'monospace', fontSize: '9px', fontStyle: 'bold',
      color, backgroundColor: '#242626', padding: { x: 3, y: 2 },
    });
  }

  label(29, 146, 'PITCH');
  label(333, 65, 'OFFICE');
  label(285, 234, 'PARKING');
  label(328, 193, 'TEAM BUS');
  label(388, 259, 'VAN');
  label(411, 147, 'SIDE >', '#f5c16c');
  label(155, 252, 'MAIN v', '#f5c16c');

  const obstacles = scene.physics.add.staticGroup();
  for (const { x, y, width, height } of [office, bus, van, ...fences]) {
    const zone = scene.add.zone(x + width / 2, y + height / 2, width, height);
    obstacles.add(zone);
  }
  return obstacles;
}
