import Phaser from 'phaser';
import { ANXIETY_CONFIG, WORLD } from '../config/gameConfig.js';

export class AnxietySystem {
  constructor() {
    this.value = 0;
  }

  update(playerX) {
    this.value = Phaser.Math.Clamp((playerX - WORLD.startX) / ANXIETY_CONFIG.routeLength, 0, 1);
    return this.value;
  }

  getSpeed() {
    const eased = Phaser.Math.Easing.Sine.InOut(this.value);
    return Phaser.Math.Linear(ANXIETY_CONFIG.speed.max, ANXIETY_CONFIG.speed.min, eased);
  }

  getTargetEyeCount() {
    return Math.floor(Phaser.Math.Easing.Quadratic.Out(this.value) * ANXIETY_CONFIG.maxEyes);
  }

  getShakeIntensity(extra = 0) {
    return Phaser.Math.Linear(ANXIETY_CONFIG.shake.min, ANXIETY_CONFIG.shake.max, this.value) + extra;
  }

  getVignetteAlpha() {
    return Phaser.Math.Linear(ANXIETY_CONFIG.vignette.min, ANXIETY_CONFIG.vignette.max, this.value);
  }

  getGlowAlpha() {
    return Phaser.Math.Linear(ANXIETY_CONFIG.glow.max, ANXIETY_CONFIG.glow.min, this.value);
  }

  getThoughtDelay() {
    return Phaser.Math.Linear(ANXIETY_CONFIG.thoughtDelay.max, ANXIETY_CONFIG.thoughtDelay.min, this.value);
  }
}
