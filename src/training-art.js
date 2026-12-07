// Decorative pixel art shares the map coordinate system and adds no colliders.
export function drawTeamBus(graphics, { x, y, width, height }) {
  const rect = (color, dx, dy, w, h) => graphics.fillStyle(color).fillRect(x + dx, y + dy, w, h);
  rect(0x231e24, 0, 0, width, height);
  rect(0x781d2e, 2, 2, width - 4, height - 4);
  rect(0xcf3347, 4, 3, width - 11, 12);
  rect(0xa62637, 4, 15, width - 11, 3);
  rect(0xf5e9ca, 4, 19, width - 10, 2);
  rect(0x34505a, width - 9, 4, 6, 14);
  rect(0x7a9ca1, width - 9, 5, 2, 7);
  for (let dx = 9; dx < width - 13; dx += 11) rect(0x2f2830, dx, 22, 8, 3);
  for (const dx of [11, width - 19]) rect(0x1a171b, dx, 25, 8, 2);
  rect(0xffcd7a, width - 3, 5, 2, 3);
  rect(0xffcd7a, width - 3, 16, 2, 3);
}

export function drawTrainingDecor(scene, graphics) {
  const rect = (color, x, y, w, h) => graphics.fillStyle(color).fillRect(x, y, w, h);
  const text = (x, y, value, color, size = 7) => scene.add.text(x, y, value, {
    color, fontFamily: 'monospace', fontSize: size + 'px', fontStyle: 'bold',
  });

  // Ball rack, loose footballs, cones, and a row of agility hurdles.
  rect(0x26322d, 37, 172, 34, 10);
  rect(0x6c7462, 39, 173, 30, 2);
  for (const [x, y] of [[44, 177], [53, 177], [63, 177], [97, 158], [118, 166], [58, 59]]) {
    rect(0x273133, x - 2, y - 1, 6, 5);
    rect(0xf5ecd2, x - 1, y - 2, 4, 5);
    rect(0x30383c, x, y, 2, 1);
  }
  for (const [x, y] of [[85, 177], [99, 183], [113, 177], [127, 183], [141, 177]]) {
    rect(0x855436, x - 2, y + 3, 7, 1);
    rect(0xe98542, x, y, 3, 3);
    rect(0xf9c87b, x + 1, y - 1, 1, 2);
  }
  for (let x = 43; x < 140; x += 23) {
    rect(0xc7c6ad, x, 201, 13, 1);
    rect(0x83876d, x, 202, 1, 5);
    rect(0x83876d, x + 12, 202, 1, 5);
  }

  // Honours wall depicts European Cup winning years, with original pixel cups.
  rect(0x2a2626, 291, 43, 126, 16);
  rect(0x90423d, 293, 45, 122, 12);
  text(297, 46, 'EUROPE', '#fae5bd');
  for (const [x, year] of [[332, '68'], [360, '99'], [388, '08']]) {
    rect(0xf0c277, x, 47, 6, 3);
    rect(0xd5a050, x + 2, 50, 2, 2);
    rect(0xf0c277, x + 1, 52, 4, 1);
    text(x + 8, 46, year, '#fff0cb');
  }

  rect(0x282327, 33, 216, 122, 16);
  rect(0xba2f3f, 35, 218, 118, 12);
  text(44, 219, 'RED DEVILS TRAINING', '#fff0d8');
  for (const [x, y] of [[204, 28], [445, 82], [251, 246]]) {
    rect(0xd8b087, x, y, 1, 12);
    rect(0xb72a3d, x + 1, y, 9, 6);
    rect(0xffd789, x + 4, y + 1, 1, 4);
    rect(0xffd789, x + 2, y + 2, 5, 1);
  }
}
