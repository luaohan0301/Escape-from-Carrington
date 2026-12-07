import Phaser from 'phaser';
import { BaseScene } from './base-scene.js';
import { DriveScene } from './drive-scene.js';
import { MAP_WIDTH, MAP_HEIGHT } from './base-map.js';
import { createTouchControls } from './controls.js';
import { createGameUI } from './game-ui.js';
import './style.css';
import './edition.css';

const ui = createGameUI(document);
const touch = createTouchControls(document.querySelector('.instructions-body'));
const scene = new BaseScene(touch, ui);
ui.bind(scene);

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: MAP_WIDTH,
  height: MAP_HEIGHT,
  pixelArt: true,
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  scene: [scene, new DriveScene(touch, ui)],
});
