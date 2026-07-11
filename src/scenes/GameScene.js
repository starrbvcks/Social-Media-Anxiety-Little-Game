import Phaser from 'phaser';
import { Eye } from '../entities/Eye.js';
import { Player } from '../entities/Player.js';
import { AnxietySystem } from '../systems/AnxietySystem.js';
import { INTRO_LINES, THOUGHTS } from '../data/dialogue.js';
import { ANXIETY_CONFIG, AUDIO_CONFIG, GAME_HEIGHT, GAME_WIDTH, VISUAL_CONFIG, WORLD } from '../config/gameConfig.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.anxiety = new AnxietySystem();
    this.eyes = [];
    this.availableEyes = [];
    this.shownThoughts = new Set();
    this.nextThoughtAt = 5000;
    this.isAtPost = false;
    this.isHoldingPost = false;
    this.hasPosted = false;
    this.posting = false;
    this.postProgress = 0;
    this.lastRapidThoughtAt = 0;
    this.finished = false;
    this.inClosure = false;
    this.cameraTargetX = GAME_WIDTH / 2;
    this.lastStepAt = 0;
    this.lastHeartbeatAt = 0;
    this.audioReady = false;
    this.muted = false;
    this.isCaptureEnding = new URLSearchParams(window.location.search).has('captureEnding');

    this.createInput();
    this.createWorld();
    this.createAudioControls();
    this.createEyes();
    if (this.isCaptureEnding) {
      this.renderCaptureEnding();
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.time.removeAllEvents();
        this.tweens.killAll();
      });
      return;
    }
    this.showIntro();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.time.removeAllEvents();
      this.tweens.killAll();
    });
  }

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('A,D,SPACE,M');
    this.input.keyboard.once('keydown', () => this.unlockAudio());
    this.input.once('pointerdown', () => this.unlockAudio());
    this.keys.M.on('down', () => this.toggleMute());
  }

  createWorld() {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x030306).setOrigin(0).setDepth(-30);
    this.background = this.add.graphics().setDepth(-29);
    this.background.fillGradientStyle(0x050309, 0x050309, 0x12091d, 0x020204, 1);
    this.background.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.farLayer = this.add.container(0, 0).setDepth(-24);
    this.midLayer = this.add.container(0, 0).setDepth(-18);
    this.fogLayer = this.add.container(0, 0).setDepth(-10);

    for (let i = 0; i < 9; i += 1) {
      const shadow = this.add.ellipse(
        Phaser.Math.Between(40, GAME_WIDTH - 40),
        Phaser.Math.Between(120, 520),
        Phaser.Math.Between(40, 130),
        Phaser.Math.Between(120, 310),
        0x000000,
        Phaser.Math.FloatBetween(0.09, 0.22),
      );
      shadow.rotation = Phaser.Math.FloatBetween(-0.18, 0.18);
      this.farLayer.add(shadow);
    }

    for (let i = 0; i < 7; i += 1) {
      const fog = this.add.ellipse(
        Phaser.Math.Between(-80, GAME_WIDTH + 80),
        Phaser.Math.Between(160, 610),
        Phaser.Math.Between(180, 390),
        Phaser.Math.Between(24, 70),
        0x6b5f7d,
        Phaser.Math.FloatBetween(0.035, 0.075),
      );
      this.fogLayer.add(fog);
      this.tweens.add({
        targets: fog,
        x: fog.x + Phaser.Math.Between(-35, 35),
        alpha: fog.alpha * 0.55,
        duration: Phaser.Math.Between(6000, 12000),
        yoyo: true,
        repeat: -1,
      });
    }

    for (let i = 0; i < 80; i += 1) {
      const particle = this.add.circle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.FloatBetween(0.5, 1.8),
        0x8a819b,
        Phaser.Math.FloatBetween(0.035, 0.13),
      );
      this.midLayer.add(particle);

      this.tweens.add({
        targets: particle,
        y: particle.y + Phaser.Math.Between(-18, 18),
        alpha: particle.alpha * 0.5,
        duration: Phaser.Math.Between(3200, 6800),
        yoyo: true,
        repeat: -1,
      });
    }

    this.groundTexture = this.add.graphics().setDepth(-4);
    this.drawGround();

    this.player = new Player(this);
    this.player.container.setDepth(5);
    this.playerLight = this.add.circle(this.player.container.x, this.player.container.y - 34, 170, 0xffc66b, 0.025).setDepth(1);

    this.postButton = this.add.container(WORLD.postX, WORLD.postY).setDepth(4);
    this.postAura = this.add.circle(0, 0, 140, 0x8e2437, 0.055);
    this.postGlow = this.add.rectangle(0, 0, 126, 68, 0x8e2437, 0.26);
    this.postFace = this.add.rectangle(0, 0, 98, 42, 0xeee9e5, 0.94);
    this.postLabel = this.add.text(0, 0, 'POST', { fontSize: '22px', color: '#170d12' }).setOrigin(0.5);
    this.postButton.add([this.postAura, this.postGlow, this.postFace, this.postLabel]);

    this.tweens.add({
      targets: this.postGlow,
      alpha: 0.46,
      scaleX: 1.25,
      scaleY: 1.25,
      duration: 1300,
      yoyo: true,
      repeat: -1,
    });

    this.vignette = this.add.graphics().setDepth(20);
    this.noise = this.add.graphics().setDepth(21);
    this.redrawNoise();
    this.noiseTimer = this.time.addEvent({ delay: 140, loop: true, callback: () => this.redrawNoise() });

    this.thoughtLayer = this.add.container(0, 0).setDepth(30);
    this.uiLayer = this.add.container(0, 0).setDepth(31);
  }

  drawGround() {
    this.groundTexture.clear();
    this.groundTexture.fillStyle(0x07060b, 0.85);
    this.groundTexture.fillRect(0, WORLD.floorY + 36, GAME_WIDTH, 170);
    this.groundTexture.lineStyle(2, 0x17131f, 0.85);
    this.groundTexture.lineBetween(0, WORLD.floorY + 42, GAME_WIDTH, WORLD.floorY + 42);
    for (let x = 0; x < GAME_WIDTH; x += 28) {
      const alpha = Phaser.Math.FloatBetween(0.05, 0.16);
      this.groundTexture.lineStyle(1, 0x5f526f, alpha);
      this.groundTexture.lineBetween(x, WORLD.floorY + Phaser.Math.Between(52, 98), x + Phaser.Math.Between(12, 38), WORLD.floorY + Phaser.Math.Between(52, 98));
    }
  }

  createEyes() {
    const positions = [
      [230, 176, 0.6, -2], [350, 316, 0.42, -1], [505, 120, 0.72, -2],
      [620, 420, 0.5, 2], [705, 208, 0.88, -1], [840, 328, 0.58, 2],
      [940, 132, 0.82, -2], [1048, 256, 0.5, 2], [1136, 392, 0.78, 3],
    ];

    while (positions.length < ANXIETY_CONFIG.maxEyes) {
      positions.push([
        Phaser.Math.Between(205, 1180),
        Phaser.Math.Between(70, 470),
        Phaser.Math.FloatBetween(0.28, 0.92),
        Phaser.Math.Between(-3, 3),
      ]);
    }

    this.availableEyes = positions.map(([x, y, scale, depth], index) => new Eye(this, x, y, scale, depth, {
      isShy: index % 7 === 0,
      followLerp: Phaser.Math.FloatBetween(0.08, 0.18),
    }));
  }

  createAudioControls() {
    this.muteButton = this.add.text(GAME_WIDTH - 34, 28, 'MUTE', {
      fontSize: '13px',
      color: '#9d94aa',
      backgroundColor: '#0d0a12',
      padding: { x: 10, y: 7 },
    }).setOrigin(1, 0).setDepth(40).setInteractive({ useHandCursor: true });
    this.muteButton.on('pointerdown', () => this.toggleMute());
  }

  unlockAudio() {
    if (this.audioReady) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    this.audioContext = new AudioContext();
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = this.muted ? 0 : AUDIO_CONFIG.masterVolume;
    this.masterGain.connect(this.audioContext.destination);
    this.audioReady = true;
    this.playDrone();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : AUDIO_CONFIG.masterVolume;
    }
    if (this.muteButton) {
      this.muteButton.setText(this.muted ? 'UNMUTE' : 'MUTE');
    }
  }

  playTone(frequency, duration, gain = 0.05, type = 'sine') {
    if (!this.audioReady || this.muted) return;
    const ctx = this.audioContext;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    amp.gain.setValueAtTime(0.0001, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.025);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(amp);
    amp.connect(this.masterGain);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.04);
  }

  playDrone() {
    this.playTone(48, 6.8, AUDIO_CONFIG.droneVolume, 'sawtooth');
    this.time.delayedCall(6200, () => this.playDrone());
  }

  showIntro() {
    INTRO_LINES.forEach((line, index) => {
      const text = this.add.text(78, 96 + index * 42, line, {
        fontSize: index === 2 ? '17px' : '24px',
        color: index === 2 ? '#7f778a' : '#d5d1d8',
      }).setAlpha(0).setDepth(28);

      this.tweens.add({ targets: text, alpha: 1, duration: 1000, delay: 700 + index * 1300 });
      this.tweens.add({ targets: text, alpha: 0, duration: 1100, delay: 5600 + index * 350 });
    });
  }

  update(time, delta) {
    if (this.finished) return;
    if (this.hasPosted) {
      this.updateClosureAtmosphere();
      return;
    }

    const anxietyValue = this.anxiety.update(this.player.container.x);

    if (this.isAtPost) {
      this.player.stop();
      this.updatePosting(delta);
    } else {
      this.player.update({ ...this.cursors, a: this.keys.A, d: this.keys.D }, this.anxiety, delta);
    }

    this.updateEyes();
    this.updateAtmosphere(anxietyValue);
    this.updateThoughts(time, anxietyValue);

    if (!this.isAtPost && this.player.container.x >= WORLD.postX - WORLD.postReachDistance) {
      this.startPostInteraction();
    }
  }

  updateEyes() {
    const targetCount = this.anxiety.getTargetEyeCount();
    while (this.eyes.length < targetCount && this.availableEyes.length > 0) {
      const eye = this.availableEyes.shift();
      this.eyes.push(eye);
      eye.activate(Phaser.Math.Between(0, 650));
      this.player.startle();
      this.playTone(260 + this.eyes.length * 3, 0.05, 0.018, 'triangle');
    }

    this.eyes.forEach((eye) => {
      eye.update(this.player.container.x, this.player.container.y - 45);
    });
  }

  updateAtmosphere(anxietyValue) {
    this.updateCamera(anxietyValue);
    this.updateParallax();
    this.updateSound(anxietyValue);
    this.playerLight.setPosition(this.player.container.x, this.player.container.y - 34);
    this.playerLight.setAlpha(0.018 + (1 - anxietyValue) * 0.045 + (this.posting ? this.postProgress * 0.06 : 0));
    this.playerLight.setScale(1 + (1 - anxietyValue) * 0.45);

    this.drawVignette(this.anxiety.getVignetteAlpha());

    const holdShake = this.posting ? this.postProgress * 0.008 : 0;
    const shakeIntensity = this.anxiety.getShakeIntensity(holdShake);
    if (shakeIntensity > 0.001) {
      this.cameras.main.shake(85, shakeIntensity);
    }

    this.postButton.setScale((1 - anxietyValue * 0.03) - this.postProgress * 0.06);
    this.postAura.setAlpha(0.045 + anxietyValue * 0.08 + this.postProgress * 0.08);
    this.postGlow.setAlpha(0.22 + anxietyValue * 0.18 + this.postProgress * 0.12);
    if (Phaser.Math.FloatBetween(0, 1) < VISUAL_CONFIG.post.flickerChance * anxietyValue) {
      this.postFace.setAlpha(Phaser.Math.FloatBetween(0.68, 0.95));
    } else {
      this.postFace.setAlpha(0.94);
    }
  }

  updateCamera(anxietyValue) {
    const targetX = Phaser.Math.Clamp(this.player.container.x + 110, GAME_WIDTH / 2, GAME_WIDTH / 2 + 95);
    this.cameraTargetX = Phaser.Math.Linear(this.cameraTargetX, targetX, VISUAL_CONFIG.camera.followLerp);
    this.cameras.main.scrollX = this.cameraTargetX - GAME_WIDTH / 2;
    this.cameras.main.zoom = Phaser.Math.Linear(VISUAL_CONFIG.camera.zoomMin, VISUAL_CONFIG.camera.zoomMax, anxietyValue);
  }

  updateParallax() {
    const scroll = this.cameras.main.scrollX;
    this.farLayer.x = -scroll * VISUAL_CONFIG.parallax.far;
    this.midLayer.x = -scroll * VISUAL_CONFIG.parallax.mid;
    this.fogLayer.x = -scroll * VISUAL_CONFIG.parallax.fog;
  }

  updateSound(anxietyValue) {
    if (!this.audioReady || this.muted) return;
    const now = this.time.now;
    const stepDelay = Phaser.Math.Linear(AUDIO_CONFIG.stepBaseMs, AUDIO_CONFIG.stepFastMs, anxietyValue);
    if (!this.posting && Math.abs(this.player.velocityX) > 28 && now - this.lastStepAt > stepDelay) {
      this.lastStepAt = now;
      this.playTone(95, 0.035, 0.015, 'square');
    }

    const beatDelay = Phaser.Math.Linear(AUDIO_CONFIG.heartbeatBaseMs, AUDIO_CONFIG.heartbeatFastMs, anxietyValue);
    if (anxietyValue > 0.16 && now - this.lastHeartbeatAt > beatDelay) {
      this.lastHeartbeatAt = now;
      this.playTone(62, 0.12, 0.08 + anxietyValue * 0.09, 'sine');
      this.time.delayedCall(120, () => this.playTone(49, 0.11, 0.055 + anxietyValue * 0.06, 'sine'));
      if (anxietyValue > 0.58) this.playTone(170, 0.18, 0.012, 'triangle');
    }
  }

  updateThoughts(time, anxietyValue) {
    if (time < this.nextThoughtAt) return;

    let group = null;
    if (anxietyValue >= ANXIETY_CONFIG.thresholds.final) group = 'final';
    else if (anxietyValue >= ANXIETY_CONFIG.thresholds.crowd) group = 'crowd';
    else if (anxietyValue >= ANXIETY_CONFIG.thresholds.first) group = 'first';
    if (!group) return;

    const line = THOUGHTS[group].find((thought) => !this.shownThoughts.has(thought));
    if (!line) return;

    this.shownThoughts.add(line);
    this.showThought(line, anxietyValue);
    if (anxietyValue > 0.72) {
      this.cameras.main.shake(VISUAL_CONFIG.camera.importantTextPauseMs, 0.004);
    }
    this.nextThoughtAt = time + this.anxiety.getThoughtDelay() + Phaser.Math.Between(-300, 500);
  }

  showThought(line, anxietyValue, rapid = false) {
    const nearPlayer = !rapid && Phaser.Math.FloatBetween(0, 1) < 0.35;
    const text = this.add.text(
      nearPlayer ? this.player.container.x + Phaser.Math.Between(-130, 150) : (rapid ? Phaser.Math.Between(260, 960) : Phaser.Math.Between(130, 760)),
      nearPlayer ? this.player.container.y - Phaser.Math.Between(130, 260) : (rapid ? Phaser.Math.Between(120, 500) : Phaser.Math.Between(95, 340)),
      line,
      {
        fontSize: anxietyValue > 0.76 ? `${Phaser.Math.Between(24, 31)}px` : `${Phaser.Math.Between(18, 23)}px`,
        color: anxietyValue > 0.75 ? '#e4d7dd' : '#b7afc3',
        align: 'center',
      },
    ).setOrigin(0.5).setAlpha(0).setRotation(Phaser.Math.FloatBetween(-0.025, 0.025));

    this.thoughtLayer.add(text);
    const targetAlpha = rapid ? 0.95 : Phaser.Math.FloatBetween(VISUAL_CONFIG.text.minAlpha, VISUAL_CONFIG.text.maxAlpha);
    text.setScale(rapid ? 0.96 : 0.92);
    this.tweens.add({ targets: text, alpha: targetAlpha, scale: 1, duration: rapid ? 70 : 380, ease: 'Sine.easeOut' });
    this.tweens.add({
      targets: text,
      alpha: 0,
      y: text.y - Phaser.Math.Between(VISUAL_CONFIG.text.driftMin, VISUAL_CONFIG.text.driftMax),
      duration: rapid ? 430 : ANXIETY_CONFIG.thoughtVisibleMs,
      delay: rapid ? 160 : 850,
      onComplete: () => text.destroy(),
    });
  }

  startPostInteraction() {
    if (this.isAtPost || this.hasPosted) return;
    this.isAtPost = true;
    this.isHoldingPost = false;
    this.posting = true;
    this.postProgress = 0;
    this.player.container.x = WORLD.postX - 28;
    this.player.stop();
    this.eyes.forEach((eye) => eye.stareOpen());
    this.playTone(210, 0.08, 0.035, 'triangle');

    this.holdText = this.add.text(GAME_WIDTH / 2, 448, 'Hold SPACE to post.', {
      fontSize: '22px',
      color: '#e8e2ea',
    }).setOrigin(0.5).setAlpha(0);
    this.progressBack = this.add.rectangle(GAME_WIDTH / 2, 496, 280, 13, 0x211823, 1);
    this.progressGlow = this.add.rectangle(GAME_WIDTH / 2 - 140, 496, 0, 21, 0x8e2437, 0.22).setOrigin(0, 0.5);
    this.progressFill = this.add.rectangle(GAME_WIDTH / 2 - 140, 496, 0, 9, 0xf1ece9, 1).setOrigin(0, 0.5);

    this.uiLayer.add([this.holdText, this.progressBack, this.progressGlow, this.progressFill]);
    this.tweens.add({ targets: this.holdText, alpha: 1, duration: 450 });
  }

  updatePosting(delta) {
    if (this.hasPosted || this.finished) return;

    this.isHoldingPost = this.keys.SPACE.isDown;

    if (this.isHoldingPost) {
      this.postProgress = Phaser.Math.Clamp(this.postProgress + delta / ANXIETY_CONFIG.holdDurationMs, 0, 1);
      this.postButton.setScale(1 - this.postProgress * 0.1);
      this.player.brightenObject(this.postProgress);
      this.eyes.forEach((eye) => eye.stareOpen());
      if (this.audioReady && this.time.now % 180 < 18) {
        this.playTone(315 + this.postProgress * 140, 0.035, 0.018, 'triangle');
      }

      if (this.postProgress < 0.92 && this.time.now - this.lastRapidThoughtAt > 360 && Phaser.Math.Between(0, 12) > 8) {
        this.lastRapidThoughtAt = this.time.now;
        const unseen = [...THOUGHTS.crowd, ...THOUGHTS.final].filter((thought) => !this.shownThoughts.has(thought));
        const line = unseen.length > 0 ? Phaser.Utils.Array.GetRandom(unseen) : Phaser.Utils.Array.GetRandom(THOUGHTS.final);
        this.shownThoughts.add(line);
        this.showThought(line, 1, true);
      }

    } else if (this.postProgress > 0) {
      this.postProgress = 0;
    }

    this.progressFill.width = 280 * this.postProgress;
    this.progressGlow.width = 280 * this.postProgress;

    if (this.postProgress >= ANXIETY_CONFIG.postCompleteThreshold && !this.hasPosted) {
      this.postProgress = 1;
      this.progressFill.width = 280;
      this.progressGlow.width = 280;
      this.completePost();
    }
  }

  completePost() {
    if (this.hasPosted) return;
    this.hasPosted = true;
    this.isAtPost = true;
    this.isHoldingPost = false;
    this.inClosure = true;
    this.posting = false;
    this.postProgress = 1;
    this.nextThoughtAt = Number.POSITIVE_INFINITY;
    this.cameras.main.stopShake();
    this.thoughtLayer.removeAll(true);
    if (this.progressFill) this.progressFill.width = 280;
    if (this.progressGlow) this.progressGlow.width = 280;
    this.eyes.forEach((eye, index) => eye.settleClosed(index * 35));
    this.player.stop();
    this.player.container.x = WORLD.postX - 28;
    this.player.container.rotation = 0;
    this.player.brightenObject(1);
    this.playerLight.setAlpha(0.12);
    this.drawVignette(0.1);
    this.playTone(640, 0.09, 0.05, 'triangle');

    this.tweens.add({
      targets: this.uiLayer,
      alpha: 0,
      duration: 350,
      onComplete: () => {
        this.uiLayer.setVisible(false);
      },
    });
    if (this.holdText) this.holdText.setVisible(false);
    if (this.progressBack) this.progressBack.setVisible(false);
    if (this.progressGlow) this.progressGlow.setVisible(false);
    if (this.progressFill) this.progressFill.setVisible(false);

    this.tweens.add({
      targets: [this.fogLayer, this.midLayer],
      alpha: 0.55,
      duration: 1200,
      ease: 'Sine.easeOut',
    });

    this.startEndingMessages();
  }

  updateClosureAtmosphere() {
    this.cameras.main.stopShake();
    this.player.stop();
    this.playerLight.setPosition(this.player.container.x, this.player.container.y - 34);
    this.playerLight.setAlpha(Phaser.Math.Linear(this.playerLight.alpha, 0.14, 0.035));
    this.playerLight.setScale(Phaser.Math.Linear(this.playerLight.scaleX, 1.25, 0.035));
    this.drawVignette(0.1);
  }

  startEndingMessages() {
    const quietPanel = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x030306, 0)
      .setScrollFactor(0)
      .setDepth(60);
    const normalLines = [
      { text: 'Posted.', y: 178, size: '27px', delay: 600 },
      { text: '1 view.', y: 230, size: '27px', delay: 1700 },
      { text: 'Someone saw it.', y: 282, size: '27px', delay: 2850 },
      { text: 'I posted it anyway.', y: 362, size: '46px', delay: 4450, main: true },
      { text: 'The fear did not disappear.', y: 464, size: '25px', delay: 7600 },
      { text: 'I moved with it.', y: 514, size: '28px', delay: 9000 },
    ];
    const captureLines = normalLines.map((line, index) => ({ ...line, delay: 200 + index * 220 }));
    const closureLines = (this.isCaptureEnding ? captureLines : normalLines).map((item) => {
      const line = this.add.text(GAME_WIDTH / 2, item.y, item.text, {
        fontSize: item.size,
        color: item.main ? '#f4f1ed' : '#aaa2b8',
        align: 'center',
        fontFamily: item.main ? 'Georgia, serif' : undefined,
      }).setOrigin(0.5).setAlpha(0).setScale(item.main ? 0.94 : 1).setScrollFactor(0).setDepth(61);
      return { ...item, line };
    });

    this.tweens.add({ targets: quietPanel, alpha: 0.28, duration: 800, ease: 'Sine.easeOut' });
    closureLines.forEach(({ line, delay, main }) => {
      this.tweens.add({
        targets: line,
        alpha: 1,
        scale: 1,
        duration: main ? 1500 : 850,
        delay,
        ease: 'Sine.easeOut',
      });
    });

    this.time.delayedCall(this.isCaptureEnding ? 1900 : 10600, () => this.showRestartButton());
  }

  showRestartButton() {
    const restart = this.add.text(GAME_WIDTH / 2, 628, 'RESTART', {
      fontSize: '18px',
      color: '#f6f0ed',
      backgroundColor: '#15131c',
      padding: { x: 28, y: 14 },
    }).setOrigin(0.5).setAlpha(0).setScrollFactor(0).setDepth(62).setInteractive({ useHandCursor: true });

    this.tweens.add({ targets: restart, alpha: 1, duration: 800 });
    restart.on('pointerdown', () => this.scene.start('MenuScene'));
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('MenuScene'));
  }

  renderCaptureEnding() {
    document.getElementById('capture-ending-overlay')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'capture-ending-overlay';
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '9999';
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'column';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.gap = '24px';
    overlay.style.background = 'rgba(3, 3, 6, 0.72)';
    overlay.style.color = '#aaa2b8';
    overlay.style.fontFamily = 'Georgia, serif';
    overlay.style.textAlign = 'center';
    overlay.innerHTML = `
      <div style="font-size: 27px;">Posted.</div>
      <div style="font-size: 27px;">1 view.</div>
      <div style="font-size: 27px;">Someone saw it.</div>
      <div style="font-size: 46px; color: #f4f1ed; margin: 24px 0;">I posted it anyway.</div>
      <div style="font-size: 25px;">The fear did not disappear.</div>
      <div style="font-size: 28px; color: #f4f1ed;">I moved with it.</div>
    `;
    document.body.appendChild(overlay);

    this.hasPosted = true;
    this.isAtPost = true;
    this.posting = false;
    this.player.container.x = WORLD.postX - 28;
    this.player.stop();
    this.player.brightenObject(1);
    this.playerLight.setPosition(this.player.container.x, this.player.container.y - 34);
    this.playerLight.setAlpha(0.14);
    this.drawVignette(0.1);

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x030306, 0.28)
      .setScrollFactor(0)
      .setDepth(60);

    [
      { text: 'Posted.', y: 178, size: '27px' },
      { text: '1 view.', y: 230, size: '27px' },
      { text: 'Someone saw it.', y: 282, size: '27px' },
      { text: 'I posted it anyway.', y: 362, size: '46px', main: true },
      { text: 'The fear did not disappear.', y: 464, size: '25px' },
      { text: 'I moved with it.', y: 514, size: '28px' },
    ].forEach((line) => {
      this.add.text(GAME_WIDTH / 2, line.y, line.text, {
        fontSize: line.size,
        color: line.main ? '#f4f1ed' : '#aaa2b8',
        align: 'center',
        fontFamily: line.main ? 'Georgia, serif' : undefined,
      }).setOrigin(0.5).setAlpha(1).setScrollFactor(0).setDepth(61);
    });
  }

  drawVignette(alpha) {
    this.vignette.clear();
    this.vignette.fillStyle(0x000000, alpha);
    this.vignette.fillRect(0, 0, GAME_WIDTH, 80);
    this.vignette.fillRect(0, GAME_HEIGHT - 115, GAME_WIDTH, 115);
    this.vignette.fillRect(0, 0, 145, GAME_HEIGHT);
    this.vignette.fillRect(GAME_WIDTH - 170, 0, 170, GAME_HEIGHT);
  }

  redrawNoise() {
    this.noise.clear();
    for (let i = 0; i < 145; i += 1) {
      this.noise.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.01, 0.04));
      this.noise.fillRect(Phaser.Math.Between(0, GAME_WIDTH), Phaser.Math.Between(0, GAME_HEIGHT), 1, 1);
    }
  }
}
