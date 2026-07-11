import Phaser from 'phaser';
import { ENDING_LINES } from '../data/dialogue.js';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';

export class EndScene extends Phaser.Scene {
  constructor() {
    super('EndScene');
  }

  create() {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x07050a, 0x07050a, 0x120d17, 0x040406, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    for (let i = 0; i < 6; i += 1) {
      const eye = this.add.ellipse(
        Phaser.Math.Between(120, GAME_WIDTH - 120),
        Phaser.Math.Between(80, GAME_HEIGHT - 90),
        Phaser.Math.Between(46, 88),
        Phaser.Math.Between(14, 24),
        0xd9d9df,
        0.08,
      );
      this.tweens.add({ targets: eye, alpha: 0.02, duration: 2800, yoyo: true, repeat: -1, delay: i * 220 });
    }

    const center = this.add.container(GAME_WIDTH / 2, 286);
    const lines = ENDING_LINES.map((line, index) => {
      const yOffset = index * 62;
      return this.add.text(0, yOffset, line, {
        fontSize: index === 1 ? '34px' : '28px',
        color: index === 1 ? '#f4f1ed' : '#aaa2b8',
        align: 'center',
      }).setOrigin(0.5).setAlpha(0).setScale(index === 1 ? 0.96 : 1);
    });
    center.add(lines);

    lines.forEach((line, index) => {
      this.tweens.add({
        targets: line,
        alpha: 1,
        scale: 1,
        duration: index === 1 ? 1300 : 1000,
        delay: 650 + index * 1400,
      });
    });

    const restart = this.add.text(GAME_WIDTH / 2, 620, 'RESTART', {
      fontSize: '18px',
      color: '#f6f0ed',
      backgroundColor: '#15131c',
      padding: { x: 28, y: 14 },
    }).setOrigin(0.5).setAlpha(0).setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: restart, alpha: 1, duration: 800, delay: 4300 });
    restart.on('pointerdown', () => this.scene.start('MenuScene'));
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('MenuScene'));
  }
}
