// ============================================================
// SceneRenderer — draws the scene art, runs the character-by-
// character text crawl (with paging + fast-forward), fades in act
// titles, and drives bespoke animated overlays for select scenes.
// ============================================================

import Phaser from 'phaser';
import type { Scene } from './types';

const W = 1280;
const H = 720;
const PLACEHOLDER = '__placeholder';

const CPS: Record<NonNullable<Scene['textSpeed']>, number> = {
  normal: 46,
  slow: 30,
  crawl: 13,
};

export class SceneRenderer {
  private scene: Phaser.Scene;

  private bg: Phaser.GameObjects.Image;
  private anim: Phaser.GameObjects.Graphics;
  private panel: Phaser.GameObjects.Graphics;
  private textObj: Phaser.GameObjects.Text;
  private prompt: Phaser.GameObjects.Text;
  private titleObj: Phaser.GameObjects.Text;

  private pages: string[] = [];
  private pageIndex = 0;
  private shown = 0; // float char count for the current page
  private cps = CPS.normal;
  private fullPage = '';
  private complete = false;
  private lastFloor = 0;
  private tickAcc = 0;

  private animator?: Scene['animator'];
  private animTime = 0;
  private reduceMotion = false;

  /** Fired once, after the last paragraph has been revealed and clicked past. */
  public onComplete: (() => void) | null = null;
  /** Fired per few characters during the crawl (for the typing tick SFX). */
  public onType: (() => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.bg = scene.add.image(W / 2, H / 2, PLACEHOLDER).setDepth(0);
    this.applyTexture(PLACEHOLDER);

    this.anim = scene.add.graphics().setDepth(5);
    this.anim.setBlendMode(Phaser.BlendModes.ADD);

    this.panel = scene.add.graphics().setDepth(9);
    this.drawPanel();

    this.textObj = scene.add
      .text(96, 470, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '20px',
        color: '#d8e6e2',
        lineSpacing: 9,
        wordWrap: { width: 792 },
      })
      .setDepth(10)
      .setShadow(0, 0, '#021014', 6);

    this.prompt = scene.add
      .text(96, 666, '▸', {
        fontFamily: '"Courier New", monospace',
        fontSize: '20px',
        color: '#e7c15a',
      })
      .setDepth(11)
      .setVisible(false);

    this.titleObj = scene.add
      .text(W / 2, 86, '', {
        fontFamily: '"Courier New", monospace',
        fontSize: '23px',
        color: '#e7c15a',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(16)
      .setAlpha(0);
    this.titleObj.setLetterSpacing(7);
  }

  private drawPanel(): void {
    this.panel.clear();
    this.panel.fillStyle(0x02060a, 0.62);
    this.panel.fillRoundedRect(56, 446, 840, 244, 6);
    this.panel.lineStyle(1, 0x8a6a1f, 0.5);
    this.panel.strokeRoundedRect(56, 446, 840, 244, 6);
    // top hairline accent
    this.panel.lineStyle(1, 0x2f9e74, 0.35);
    this.panel.lineBetween(70, 458, 882, 458);
  }

  private applyTexture(key: string): void {
    this.bg.setTexture(key);
    const tex = this.scene.textures.get(key);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.bg.setDisplaySize(W, H);
  }

  /** Configure and begin rendering a scene. `paragraphs` is pre-resolved
   *  (base text + any flag variants) by the caller. */
  setScene(scene: Scene, paragraphs: string[], reduceMotion: boolean): void {
    this.reduceMotion = reduceMotion;

    // text state
    this.pages = paragraphs.length ? paragraphs : [''];
    this.pageIndex = 0;
    this.shown = 0;
    this.lastFloor = 0;
    this.tickAcc = 0;
    this.complete = false;
    this.fullPage = this.pages[0];
    this.cps = CPS[scene.textSpeed ?? 'normal'];
    this.textObj.setText('');
    this.prompt.setVisible(false);

    // crossfade background
    const key = this.scene.textures.exists(scene.imageId) ? scene.imageId : PLACEHOLDER;
    this.scene.tweens.add({
      targets: this.bg,
      alpha: 0.1,
      duration: 200,
      ease: 'Sine.in',
      onComplete: () => {
        this.applyTexture(key);
        this.scene.tweens.add({ targets: this.bg, alpha: 1, duration: 320, ease: 'Sine.out' });
      },
    });

    // act / scene title
    if (scene.title) {
      this.titleObj.setText(scene.title).setAlpha(0);
      this.scene.tweens.add({
        targets: this.titleObj,
        alpha: 1,
        duration: 900,
        ease: 'Sine.out',
        hold: 1600,
        yoyo: true,
      });
    } else {
      this.titleObj.setAlpha(0);
    }

    // animator overlay
    this.animator = scene.animator;
    this.animTime = 0;
    this.anim.clear();
  }

  get isComplete(): boolean {
    return this.complete;
  }

  /** A click. Fast-forwards the current page, then advances pages, then completes. */
  advance(): void {
    if (this.complete || !this.pages.length) return;
    if (this.shown < this.fullPage.length) {
      this.shown = this.fullPage.length;
      this.renderText();
      this.prompt.setVisible(true);
      return;
    }
    if (this.pageIndex < this.pages.length - 1) {
      this.pageIndex += 1;
      this.fullPage = this.pages[this.pageIndex];
      this.shown = 0;
      this.lastFloor = 0;
      this.prompt.setVisible(false);
      this.renderText();
    } else {
      this.complete = true;
      this.prompt.setVisible(false);
      this.onComplete?.();
    }
  }

  private renderText(): void {
    this.textObj.setText(this.fullPage.slice(0, Math.floor(this.shown)));
  }

  update(_time: number, delta: number): void {
    // --- text crawl ---
    if (this.pages.length && this.shown < this.fullPage.length) {
      this.shown = Math.min(this.fullPage.length, this.shown + this.cps * (delta / 1000));
      const f = Math.floor(this.shown);
      if (f > this.lastFloor) {
        this.tickAcc += f - this.lastFloor;
        this.lastFloor = f;
        if (this.tickAcc >= 2) {
          this.tickAcc = 0;
          const ch = this.fullPage[f - 1];
          if (ch && ch !== ' ' && ch !== '\n') this.onType?.();
        }
      }
      this.renderText();
      if (this.shown >= this.fullPage.length) this.prompt.setVisible(true);
    }

    // --- blinking continue prompt ---
    if (this.prompt.visible) {
      this.prompt.setAlpha(0.35 + 0.65 * Math.abs(Math.sin(_time / 360)));
    }

    // --- bespoke animated overlay ---
    if (this.animator) {
      this.animTime += delta;
      this.drawAnimator();
    }
  }

  private drawAnimator(): void {
    const g = this.anim;
    const t = this.animTime / 1000;
    const mo = this.reduceMotion ? 0.32 : 1;
    g.clear();

    switch (this.animator) {
      case 'angel': {
        // drifting tentacles from the warden's head
        const baseX = W / 2;
        const baseY = 250;
        for (let i = 0; i < 6; i++) {
          const phase = i * 1.05;
          g.lineStyle(2, i % 2 ? 0x6ff7b0 : 0x7fe9ff, 0.22);
          g.beginPath();
          g.moveTo(baseX + (i - 2.5) * 26, baseY);
          for (let s = 1; s <= 14; s++) {
            const yy = baseY + s * 22;
            const sway = Math.sin(t * 1.3 + phase + s * 0.5) * (s * 3.2) * mo;
            g.lineTo(baseX + (i - 2.5) * 26 + sway, yy);
          }
          g.strokePath();
        }
        break;
      }
      case 'eye': {
        // pulsing iris/wound at the bottom of the garden
        const cx = W / 2;
        const cy = 312;
        const pulse = 1 + Math.sin(t * 1.6) * 0.12 * mo;
        g.fillStyle(0xb8324a, 0.1);
        g.fillCircle(cx, cy, 150 * pulse);
        g.lineStyle(3, 0xe7c15a, 0.3);
        g.strokeCircle(cx, cy, 96 * pulse);
        g.fillStyle(0x6ff7b0, 0.18);
        g.fillCircle(cx, cy, 58 * pulse);
        g.fillStyle(0x02060a, 0.85);
        g.fillCircle(cx, cy, 26 * (2 - pulse));
        break;
      }
      case 'garden': {
        // wireframe ground that flickers in and out of being rendered
        const flicker = (Math.sin(t * 5) > 0.2 || Math.sin(t * 13) > 0.7) ? 0.28 : 0.04;
        g.lineStyle(1, 0x6ff7b0, flicker * (this.reduceMotion ? 0.5 : 1));
        const horizon = 380;
        for (let i = -8; i <= 8; i++) {
          g.lineBetween(W / 2 + i * 70, horizon, W / 2 + i * 320, H + 40);
        }
        for (let r = 0; r < 8; r++) {
          const yy = horizon + r * r * 7;
          g.lineBetween(0, yy, W, yy);
        }
        break;
      }
      case 'void': {
        // unrendered static crawling along the edge of the world
        const density = this.reduceMotion ? 70 : 220;
        for (let i = 0; i < density; i++) {
          const x = Math.random() * W;
          const y = Math.random() * H;
          const shade = Math.random();
          g.fillStyle(shade > 0.5 ? 0xd8e6e2 : 0x2f9e74, 0.12 + Math.random() * 0.1);
          g.fillRect(x, y, 2 + Math.random() * 3, 2);
        }
        if (Math.sin(t * 7) > 0.85) {
          g.fillStyle(0x000000, 0.5);
          const by = Math.random() * H;
          g.fillRect(0, by, W, 6 + Math.random() * 18);
        }
        break;
      }
      case 'doors': {
        // three thresholds pulsing in slow sequence
        const cols = [
          { x: 360, c: 0xe7c15a },
          { x: 640, c: 0x7fe9ff },
          { x: 920, c: 0xd8e6e2 },
        ];
        cols.forEach((d, i) => {
          const a = 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.1 + i * 2.094));
          g.fillStyle(d.c, a * (this.reduceMotion ? 0.6 : 1));
          g.fillRect(d.x - 46, 150, 92, 380);
          g.lineStyle(1, d.c, a + 0.15);
          g.strokeRect(d.x - 46, 150, 92, 380);
        });
        break;
      }
      default:
        break;
    }
  }
}
