export const FACTIONS = {
  player: {
    jersey: 0xf44e50, shadow: 0xad2936, shoes: 0xece0c9,
    body: { width: 10, height: 10, offsetX: 3, offsetY: 5 },
  },
  fan: {
    jersey: 0x4b657c, shadow: 0x354a5d, shoes: 0xb0bcc1,
    body: { width: 8, height: 8, offsetX: 4, offsetY: 7 },
  },
};

export function createActorTextures(scene, faction) {
  const { jersey, shadow, shoes } = FACTIONS[faction];
  const art = scene.make.graphics({ add: false });
  for (const [frame, left, right] of [['idle', 0, 0], ['left', 1, -1], ['right', -1, 1]]) {
    art.clear();
    art.fillStyle(0x242326).fillRect(1, 3, 14, 12);
    art.fillStyle(jersey).fillRect(2, 7, 12, 5);
    art.fillStyle(shadow).fillRect(2, 11, 12, 2);
    art.fillStyle(0xe1b48d).fillRect(5, 3, 6, 5);
    if (faction === 'fan') {
      art.fillStyle(0xe5b56d).fillRect(4, 2, 8, 3).fillRect(3, 5, 10, 2);
      art.fillStyle(0xf1d496).fillRect(4, 9, 8, 2).fillRect(10, 10, 2, 3);
    } else {
      art.fillStyle(0x65443c).fillRect(5, 2, 6, 2);
      art.fillStyle(0xf1d5b0).fillRect(2, 10 + right, 2, 2).fillRect(12, 10 + left, 2, 2);
    }
    art.fillStyle(shoes).fillRect(5, 13 + left, 2, 2).fillRect(9, 13 + right, 2, 2);
    art.generateTexture(faction + '-' + frame, 16, 16);
  }
  art.destroy();
  scene.anims.create({
    key: faction + '-walk',
    frames: ['left', 'idle', 'right', 'idle'].map(frame => ({ key: faction + '-' + frame })),
    frameRate: faction === 'player' ? 12 : 8,
    repeat: -1,
  });
}

export function configureActor(sprite, faction) {
  const { width, height, offsetX, offsetY } = FACTIONS[faction].body;
  return sprite.setDepth(1).setSize(width, height).setOffset(offsetX, offsetY).setCollideWorldBounds(true);
}

export function animateActor(sprite, faction, moving) {
  if (moving && Math.hypot(sprite.body.deltaX(), sprite.body.deltaY()) > 0.05) {
    sprite.anims.play(faction + '-walk', true);
  } else if (sprite.anims.isPlaying) {
    sprite.anims.stop();
    sprite.setTexture(faction + '-idle');
  }
}

export function resetActor(sprite, faction, x, y) {
  sprite.anims.stop();
  sprite.setTexture(faction + '-idle');
  sprite.body.reset(x, y);
}
