import Phaser from 'phaser';
import './styles.css';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { EndScene } from './scenes/EndScene.js';
import { PHASER_CONFIG } from './config/gameConfig.js';

new Phaser.Game({
  ...PHASER_CONFIG,
  scene: [MenuScene, GameScene, EndScene],
});
