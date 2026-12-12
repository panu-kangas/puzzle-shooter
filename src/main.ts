import Phaser from 'phaser';
import level01 from './levels/level-01.json';
import { CELL, GameScene } from './render/GameScene';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14161a',
  // Landscape 16:9 world, scaled to fit any screen.
  width: level01.grid.cols * CELL,
  height: level01.grid.rows * CELL,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 3 }, // two thumbs + one spare
  scene: [GameScene],
});
