import Phaser from 'phaser';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const WORLD = {
  startX: 135,
  floorY: 552,
  postX: 1160,
  postY: 472,
  postReachDistance: 34,
};

export const ANXIETY_CONFIG = {
  routeLength: WORLD.postX - WORLD.startX,
  thresholds: {
    first: 0.25,
    crowd: 0.55,
    final: 0.8,
  },
  speed: { min: 92, max: 255 },
  acceleration: 720,
  drag: 0.86,
  maxEyes: 34,
  shake: { min: 0, max: 0.0065 },
  vignette: { min: 0.15, max: 0.62 },
  glow: { min: 0.24, max: 1 },
  thoughtDelay: { min: 900, max: 4300 },
  thoughtVisibleMs: 1600,
  holdDurationMs: 2000,
  postCompleteThreshold: 0.78,
};

export const VISUAL_CONFIG = {
  camera: {
    followLerp: 0.035,
    zoomMin: 1,
    zoomMax: 1.045,
    importantTextPauseMs: 95,
  },
  parallax: {
    far: 0.012,
    mid: 0.028,
    fog: 0.045,
  },
  player: {
    breatheScale: 0.025,
    walkBob: 4,
    anxietyLean: 0.11,
    eyeStartleScale: 1.045,
  },
  eyes: {
    pupilLerp: 0.12,
    fadeMinMs: 700,
    fadeMaxMs: 1800,
    nearCloseDistance: 72,
    suddenOpenChance: 0.28,
  },
  text: {
    minAlpha: 0.48,
    maxAlpha: 0.94,
    driftMin: 10,
    driftMax: 26,
    rapidDurationMs: 520,
  },
  post: {
    basePulseMs: 1500,
    highAnxietyPulseMs: 620,
    flickerChance: 0.018,
    holdGlowScale: 1.55,
  },
};

export const AUDIO_CONFIG = {
  enabledByDefault: true,
  masterVolume: 0.13,
  droneVolume: 0.028,
  heartbeatBaseMs: 980,
  heartbeatFastMs: 310,
  stepBaseMs: 420,
  stepFastMs: 250,
};

export const PHASER_CONFIG = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#030306',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
};
