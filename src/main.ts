// ============================================================
// WHERE THE SIGNAL PRAYS — entry point.
// Boots Phaser into #game and mounts the React overlay into
// #overlay (which sits above the canvas).
// ============================================================

import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { GameScene } from './scenes/GameScene';
import { EndingScene } from './scenes/EndingScene';
import { mountOverlay } from './ui/OverlayRoot';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO, // prefers WebGL (needed for post-FX); falls back to Canvas gracefully
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#02060a',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720,
  },
  render: {
    antialias: true,
    powerPreference: 'high-performance',
  },
  audio: {
    disableWebAudio: false,
  },
  scene: [BootScene, TitleScene, GameScene, EndingScene],
};

const game = new Phaser.Game(config);

if (import.meta.env.DEV) {
  (window as unknown as { __game: Phaser.Game }).__game = game;
}

const overlayEl = document.getElementById('overlay');
if (overlayEl) mountOverlay(overlayEl);
