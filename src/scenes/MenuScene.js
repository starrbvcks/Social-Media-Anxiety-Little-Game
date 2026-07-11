import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConfig.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    this.isStarting = false;
    if (new URLSearchParams(window.location.search).has('captureEnding')) {
      this.time.delayedCall(100, () => this.scene.start('GameScene'));
      return;
    }
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x030306, 0x030306, 0x12091d, 0x050307, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    for (let i = 0; i < 46; i += 1) {
      const mote = this.add.circle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.FloatBetween(0.6, 1.8),
        0x897d99,
        Phaser.Math.FloatBetween(0.04, 0.13),
      );
      this.tweens.add({
        targets: mote,
        y: mote.y + Phaser.Math.Between(-18, 18),
        alpha: mote.alpha * 0.45,
        duration: Phaser.Math.Between(3500, 7600),
        yoyo: true,
        repeat: -1,
      });
    }

    const eye = this.add.container(GAME_WIDTH / 2, 138);
    const eyeWhite = this.add.ellipse(0, 0, 96, 34, 0xd9d9df, 0.45);
    const pupil = this.add.circle(0, 0, 8, 0x08070d, 0.9);
    const lid = this.add.ellipse(0, 0, 102, 38, 0x030306, 0.95);
    eye.add([eyeWhite, pupil, lid]);
    this.tweens.add({
      targets: lid,
      scaleY: 0.04,
      duration: 1200,
      delay: 500,
      yoyo: true,
      hold: 2400,
      repeat: -1,
    });

    this.add.text(GAME_WIDTH / 2, 210, 'POST', {
      fontSize: '76px',
      color: '#f3f0ee',
      fontFamily: 'Georgia, serif',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 292, 'A game about the fear of being seen.', {
      fontSize: '22px',
      color: '#aaa2b8',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 490, 'Headphones recommended.', {
      fontSize: '16px',
      color: '#726c7d',
      align: 'center',
    }).setOrigin(0.5);

    const enter = this.add.text(GAME_WIDTH / 2, 390, 'ENTER', {
      fontSize: '20px',
      color: '#f6f0ed',
      backgroundColor: '#3a1822',
      padding: { x: 34, y: 16 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    enter.on('pointerover', () => this.tweens.add({ targets: enter, scale: 1.08, duration: 160 }));
    enter.on('pointerout', () => this.tweens.add({ targets: enter, scale: 1, duration: 160 }));
    this.tweens.add({ targets: enter, alpha: 0.68, duration: 1300, yoyo: true, repeat: -1 });
    enter.on('pointerdown', () => this.startGame());
    this.input.keyboard.once('keydown-SPACE', () => this.startGame());
    this.input.keyboard.once('keydown-ENTER', () => this.startGame());
  }

  startGame() {
    if (this.isStarting) return;
    this.isStarting = true;
    this.cameras.main.fadeOut(650, 3, 3, 6);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start('GameScene');
    });
  }
}
