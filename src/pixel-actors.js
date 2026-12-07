export const FACTIONS = {
  player: {
    body: { width: 10, height: 10, offsetX: 3, offsetY: 5 },
    looks: [
      { skin: 0xe1b48d, hair: 0x5f3d37, style: 'part', captain: true, number: ['111', '001', '010', '010', '010'] },
      { skin: 0xa66d50, hair: 0x2c2229, style: 'crop', number: ['111', '101', '111', '001', '111'] },
      { skin: 0xb78260, hair: 0x342b28, style: 'curl', number: ['111', '101', '111', '101', '111'] },
      { skin: 0xedbc95, hair: 0xc19a53, style: 'part', number: ['101', '101', '111', '001', '001'] },
      { skin: 0x815345, hair: 0x302127, style: 'curl', number: ['111', '100', '111', '101', '111'] },
    ],
  },
  fan: {
    body: { width: 8, height: 8, offsetX: 4, offsetY: 7 },
    looks: [
      { skin: 0xe1b48d, hat: 0x783444, coat: 0x353842, scarf: 0xe3394a, trim: 0xf2ded0 },
      { skin: 0xb5815d, hat: 0x363a35, coat: 0x4b5a68, scarf: 0x42895c, trim: 0xf5c16c },
      { skin: 0x8d5c4a, hat: 0x513d5b, coat: 0x453944, scarf: 0xd92f43, trim: 0xf2ded0 },
      { skin: 0xd3a182, hat: 0x514432, coat: 0x53645c, scarf: 0x42895c, trim: 0xf5c16c },
    ],
  },
};

export const FAN_SIGNS = ['90+VAN', 'VAR THE BUS', 'POINTS PLS'];

function actorKey(faction, look) {
  return look === 0 ? faction : faction + '-' + look;
}

export function createActorTextures(scene, faction) {
  const art = scene.make.graphics({ add: false });
  FACTIONS[faction].looks.forEach((look, variant) => {
    const key = actorKey(faction, variant);
    for (const [frame, left, right] of [['idle', 0, 0], ['left', 1, -1], ['right', -1, 1]]) {
      art.clear();
      art.fillStyle(0x242326).fillRect(1, 3, 14, 12);
      if (faction === 'player') drawPlayer(art, look, left, right);
      else drawFan(art, look, left, right);
      art.generateTexture(key + '-' + frame, 16, 16);
    }
    scene.anims.create({
      key: key + '-walk',
      frames: ['left', 'idle', 'right', 'idle'].map(frame => ({ key: key + '-' + frame })),
      frameRate: faction === 'player' ? 12 : 8,
      repeat: -1,
    });
  });
  art.destroy();
}

function drawPlayer(art, { skin, hair, style, captain, number }, left, right) {
  art.fillStyle(skin).fillRect(5, 2, 6, 4);
  art.fillStyle(hair).fillRect(5, style === 'crop' ? 2 : 1, 6, 2);
  if (style === 'part') art.fillRect(5, 3, 1, 1);
  if (style === 'curl') art.fillRect(4, 2, 2, 2).fillRect(10, 2, 2, 2);
  art.fillStyle(0xe23a46).fillRect(2, 6, 12, 5);
  if (captain) art.fillStyle(0xf5c16c).fillRect(2, 7, 3, 1);
  art.fillStyle(skin).fillRect(2, 10 + right, 2, 1).fillRect(12, 10 + left, 2, 1);
  art.fillStyle(0xf4eadd).fillRect(5, 11, 6, 2);
  number.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === '1') art.fillRect(7 + x, 6 + y, 1, 1);
    });
  });
  art.fillStyle(0x141317).fillRect(5, 13 + left, 2, 2).fillRect(9, 13 + right, 2, 2);
  art.fillStyle(0xc4b8b5).fillRect(5, 14 + left, 2, 1).fillRect(9, 14 + right, 2, 1);
}

function drawFan(art, { skin, hat, coat, scarf, trim }, left, right) {
  art.fillStyle(coat).fillRect(3, 7, 10, 6);
  art.fillStyle(hat).fillRect(4, 2, 8, 3).fillRect(3, 5, 10, 2);
  art.fillStyle(skin).fillRect(5, 7, 6, 3);
  art.fillStyle(scarf).fillRect(3, 9, 10, 2).fillRect(10, 10, 2, 4);
  art.fillStyle(trim).fillRect(4, 9, 2, 2).fillRect(8, 9, 2, 2).fillRect(10, 12, 2, 1);
  art.fillStyle(0xb0bcc1).fillRect(5, 14 + left, 2, 1).fillRect(9, 14 + right, 2, 1);
}

export function configureActor(sprite, faction) {
  const { width, height, offsetX, offsetY } = FACTIONS[faction].body;
  return sprite.setDepth(1).setSize(width, height).setOffset(offsetX, offsetY).setCollideWorldBounds(true);
}

export function animateActor(sprite, moving) {
  const key = sprite.getData('look');
  if (moving && Math.hypot(sprite.body.deltaX(), sprite.body.deltaY()) > 0.05) {
    sprite.anims.play(key + '-walk', true);
  } else if (sprite.anims.isPlaying) {
    sprite.anims.stop();
    sprite.setTexture(key + '-idle');
  }
}

export function resetActor(sprite, faction, x, y, look = 0) {
  const key = actorKey(faction, look);
  sprite.setData('look', key);
  sprite.anims.stop();
  sprite.setTexture(key + '-idle');
  sprite.body.reset(x, y);
}
