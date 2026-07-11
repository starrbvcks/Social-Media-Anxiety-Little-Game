import Phaser from 'phaser';
import { WORLD, ANXIETY_CONFIG } from '../config/gameConfig.js';

export class Player {
  constructor(scene) {
    this.scene = scene;
    this.velocityX = 0;
    this.walkTime = 0;
    this.currentAnxiety = 0;
    this.container = scene.add.container(WORLD.startX, WORLD.floorY);
    this.shadow = scene.add.ellipse(0, 24, 52, 10, 0x000000, 0.42);
    this.lightHalo = scene.add.circle(5, -30, 58, 0xffc66b, 0.045);
    this.body = scene.add.ellipse(0, -18, 30, 58, 0xd7d7db, 1);
    this.head = scene.add.circle(0, -57, 18, 0xe5e5e9, 1);
    this.objectGlow = scene.add.circle(23, -24, 21, 0xffc66b, 0.2);
    this.objectCore = scene.add.circle(23, -24, 6, 0xffd991, 1);
    this.container.add([this.shadow, this.lightHalo, this.objectGlow, this.body, this.head, this.objectCore]);
  }

  update(input, anxiety, delta) {
    const left = input.left.isDown || input.a.isDown;
    const right = input.right.isDown || input.d.isDown;
    const direction = Number(right) - Number(left);
    const maxSpeed = anxiety.getSpeed();
    const seconds = delta / 1000;
    this.currentAnxiety = anxiety.value;

    if (direction !== 0) {
      this.velocityX += direction * ANXIETY_CONFIG.acceleration * seconds;
    } else {
      this.velocityX *= Math.pow(ANXIETY_CONFIG.drag, delta / 16.67);
    }

    this.velocityX = Phaser.Math.Clamp(this.velocityX, -maxSpeed, maxSpeed);
    this.container.x = Phaser.Math.Clamp(this.container.x + this.velocityX * seconds, WORLD.startX, WORLD.postX + 6);
    this.animate(delta, direction, anxiety.getGlowAlpha());
  }

  stop() {
    this.velocityX = 0;
    this.animate(16, 0, 1 - this.currentAnxiety);
  }

  startle() {
    this.scene.tweens.add({
      targets: this.container,
      scaleX: 1.045,
      scaleY: 0.97,
      duration: 80,
      yoyo: true,
    });
  }

  brightenObject(amount = 1) {
    this.objectGlow.setAlpha(0.28 + amount * 0.28);
    this.lightHalo.setAlpha(0.05 + amount * 0.09);
  }

  animate(delta, direction, glowAlpha) {
    const moving = Math.abs(this.velocityX) > 8;
    this.walkTime += delta * (moving ? 0.012 : 0.004);
    const bob = Math.sin(this.walkTime) * (moving ? 4 : 1.2);
    const breathe = 1 + Math.sin(this.walkTime * 0.55) * 0.025;
    const lean = direction * 0.035 + this.currentAnxiety * 0.11;

    this.body.y = -18 + bob * 0.28;
    this.head.y = -57 + bob * 0.2;
    this.body.scaleY = breathe - this.currentAnxiety * 0.04;
    this.head.scaleY = breathe;
    this.container.rotation = Phaser.Math.Linear(this.container.rotation, lean, 0.08);
    this.shadow.scaleX = 1 + Math.abs(this.velocityX) / 280 + this.currentAnxiety * 0.45;
    this.shadow.alpha = 0.35 + this.currentAnxiety * 0.18;
    this.objectGlow.setAlpha(0.12 + glowAlpha * 0.34);
    this.objectGlow.setScale(1 + glowAlpha * 0.45 + Math.sin(this.walkTime * 0.7) * 0.05);
    this.lightHalo.setAlpha(0.025 + glowAlpha * 0.075);
    this.lightHalo.setScale(1 + glowAlpha * 0.45);
  }
}
