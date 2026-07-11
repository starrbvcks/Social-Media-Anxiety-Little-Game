import Phaser from 'phaser';

export class Eye {
  constructor(scene, x, y, scale = 1, depth = 1, options = {}) {
    this.scene = scene;
    this.openAmount = 0;
    this.targetPupilX = 0;
    this.targetPupilY = 0;
    this.isShy = options.isShy ?? false;
    this.isForeground = depth > 1;
    this.followLerp = options.followLerp ?? 0.12;
    this.container = scene.add.container(x, y).setDepth(depth).setAlpha(0);
    this.shadow = scene.add.ellipse(0, 0, 70, 34, 0x000000, 0.36);
    this.white = scene.add.ellipse(0, 0, 58, 24, 0xd9d9df, this.isForeground ? 0.9 : 0.62);
    this.lid = scene.add.ellipse(0, 0, 62, 27, 0x050508, 1);
    this.pupil = scene.add.circle(0, 0, this.isForeground ? 7 : 5, 0x09090e, 1);
    this.container.add([this.shadow, this.white, this.pupil, this.lid]);
    this.container.setScale(scale);
    this.container.rotation = Phaser.Math.FloatBetween(-0.08, 0.08);
    this.closed = false;
  }

  activate(delay = 0) {
    const duration = Phaser.Math.Between(700, 1800);
    const sudden = Phaser.Math.FloatBetween(0, 1) < 0.28;
    this.scene.tweens.add({
      targets: this.container,
      alpha: Phaser.Math.FloatBetween(this.isForeground ? 0.6 : 0.26, this.isForeground ? 0.95 : 0.72),
      duration: sudden ? 180 : duration,
      delay,
    });
    this.scene.tweens.add({
      targets: this,
      openAmount: 1,
      duration: sudden ? 140 : duration * 0.75,
      delay,
      onUpdate: () => this.applyOpenAmount(),
      onComplete: () => this.scheduleBlink(),
    });
  }

  applyOpenAmount() {
    this.lid.scaleY = Phaser.Math.Linear(1, 0.02, this.openAmount);
    this.pupil.setAlpha(this.openAmount);
  }

  scheduleBlink() {
    this.scene.time.delayedCall(Phaser.Math.Between(900, 6800), () => this.blink());
  }

  blink() {
    if (!this.container.active) return;
    this.scene.tweens.add({
      targets: this,
      openAmount: 0.05,
      duration: 80,
      yoyo: true,
      onUpdate: () => this.applyOpenAmount(),
      onComplete: () => this.scheduleBlink(),
    });
  }

  stareOpen() {
    this.scene.tweens.killTweensOf(this);
    this.openAmount = 1;
    this.applyOpenAmount();
  }

  settleClosed(delay = 0) {
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      openAmount: 0.16,
      duration: 1800,
      delay,
      ease: 'Sine.easeInOut',
      onUpdate: () => this.applyOpenAmount(),
    });
    this.scene.tweens.add({
      targets: this.container,
      alpha: Math.max(this.container.alpha * 0.72, 0.2),
      duration: 1800,
      delay,
      ease: 'Sine.easeInOut',
    });
  }

  update(playerX, playerY) {
    const distance = Phaser.Math.Distance.Between(playerX, playerY, this.container.x, this.container.y);
    if (this.isShy && distance < 72 && this.openAmount > 0.1) {
      this.openAmount = Phaser.Math.Linear(this.openAmount, 0.16, 0.1);
      this.applyOpenAmount();
    }

    this.targetPupilX = Phaser.Math.Clamp((playerX - this.container.x) / 26, -8, 8);
    this.targetPupilY = Phaser.Math.Clamp((playerY - this.container.y) / 42, -5, 5);
    this.pupil.x = Phaser.Math.Linear(this.pupil.x, this.targetPupilX, this.followLerp);
    this.pupil.y = Phaser.Math.Linear(this.pupil.y, this.targetPupilY, this.followLerp);
  }
}
