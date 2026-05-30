// ============================================================
// BootScene — preloads every manifest asset, reports progress to
// the React loading overlay, builds a runtime fallback texture so
// the game NEVER crashes on a missing asset, then opens the title.
// ============================================================

import Phaser from 'phaser';
import { bus } from '../engine/bus';
import { IMAGE_ASSETS, AUDIO_ASSETS } from '../data/assets.manifest';

const PLACEHOLDER = '__placeholder';

export class BootScene extends Phaser.Scene {
  private finished = false;
  private safety?: number;

  constructor() {
    super('Boot');
  }

  preload(): void {
    bus.emit('loading:start', { total: IMAGE_ASSETS.length + AUDIO_ASSETS.length });

    this.load.on('progress', (value: number) => {
      bus.emit('loading:progress', { value });
    });
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.warn(`[Boot] asset failed to load, falling back: ${file.key}`);
    });

    for (const img of IMAGE_ASSETS) {
      this.load.image(img.id, `assets/img/${img.id}.png`);
    }
    for (const audio of AUDIO_ASSETS) {
      this.load.audio(audio.id, `assets/audio/${audio.id}.wav`);
    }

    // Safety net: a stalled asset (e.g. audio decode wedged in a backgrounded
    // tab) must never hang the game. Proceed with whatever loaded; the runtime
    // falls back to placeholder textures / silence for anything missing.
    this.safety = window.setTimeout(() => {
      if (!this.finished) {
        console.warn('[Boot] load stalled; proceeding with loaded assets');
        this.finishBoot();
      }
    }, 9000);
  }

  create(): void {
    this.finishBoot();
  }

  private finishBoot(): void {
    if (this.finished) return;
    this.finished = true;
    if (this.safety) window.clearTimeout(this.safety);
    // If we got here via the stall timeout, the loader is still mid-flight and
    // would block the scene transition — abort it before moving on.
    if (this.load.isLoading()) this.load.reset();
    this.buildPlaceholderTexture();
    bus.emit('loading:progress', { value: 1, label: 'the signal is listening' });
    bus.emit('loading:done', undefined);
    // Use the SceneManager directly: ScenePlugin.start() won't process while
    // this scene is wedged in LOADING (the stall path).
    this.scene.manager.start('Title');
    this.scene.manager.stop('Boot');
  }

  /** A coherent tinted placeholder used for any image that fails to load. */
  private buildPlaceholderTexture(): void {
    if (this.textures.exists(PLACEHOLDER)) return;
    const W = 640;
    const H = 360;
    const g = this.add.graphics();

    // vertical gradient base
    const top = new Phaser.Display.Color(2, 10, 16);
    const bottom = new Phaser.Display.Color(8, 28, 30);
    for (let y = 0; y < H; y += 4) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, H, y);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(0, y, W, 4);
    }

    // sickly central glow + faint halo
    g.fillStyle(0x2f9e74, 0.1);
    g.fillCircle(W / 2, H / 2, 150);
    g.fillStyle(0xe7c15a, 0.06);
    g.fillCircle(W / 2, H / 2 - 18, 84);

    // grid
    g.lineStyle(1, 0x0e2a30, 0.6);
    for (let x = 0; x <= W; x += 40) g.lineBetween(x, 0, x, H);
    for (let y = 0; y <= H; y += 40) g.lineBetween(0, y, W, y);

    // dither-ish noise
    for (let i = 0; i < 600; i++) {
      g.fillStyle(Math.random() > 0.5 ? 0x6ff7b0 : 0x123244, 0.05 + Math.random() * 0.07);
      g.fillRect(Math.random() * W, Math.random() * H, 1, 1);
    }

    g.generateTexture(PLACEHOLDER, W, H);
    g.destroy();
    this.textures.get(PLACEHOLDER).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}
