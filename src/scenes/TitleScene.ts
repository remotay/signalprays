// ============================================================
// TitleScene — distressed title, a short procedural intro, an
// animated "data-rain" field, and the New Game / Continue / Settings
// menu. All procedural; needs no generated asset.
// ============================================================

import Phaser from 'phaser';
import { installCRT, type CRTPipeline } from '../engine/Effects';
import { getSettings } from '../engine/settings';
import { SaveSystem } from '../engine/SaveSystem';
import { bus } from '../engine/bus';

interface MenuItem {
  label: string;
  action: () => void;
}

export class TitleScene extends Phaser.Scene {
  private crt: CRTPipeline | null = null;
  private field!: Phaser.GameObjects.Graphics;
  private elapsed = 0;
  private title!: Phaser.GameObjects.Text;

  constructor() {
    super('Title');
  }

  create(): void {
    this.elapsed = 0;
    this.cameras.main.setBackgroundColor('#02060a');
    this.crt = installCRT(this);

    this.field = this.add.graphics().setDepth(1);

    // faint sigil behind the title
    const sigil = this.add.graphics().setDepth(2);
    sigil.lineStyle(2, 0x8a6a1f, 0.35);
    sigil.strokeCircle(640, 286, 150);
    sigil.lineBetween(640, 150, 640, 422);
    sigil.lineBetween(484, 286, 796, 286);
    sigil.lineStyle(1, 0x2f9e74, 0.2);
    sigil.strokeCircle(640, 286, 110);

    // title
    this.title = this.add
      .text(640, 250, 'WHERE THE\nSIGNAL PRAYS', {
        fontFamily: '"Courier New", monospace',
        fontSize: '62px',
        color: '#e7c15a',
        align: 'center',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setLineSpacing(4)
      .setShadow(0, 0, '#7fe9ff', 16);
    this.title.setLetterSpacing(3);

    const sub = this.add
      .text(640, 356, 'an art-horror transmission', {
        fontFamily: '"Courier New", monospace',
        fontSize: '16px',
        color: '#6ff7b0',
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0.8);
    sub.setLetterSpacing(6);

    // menu
    const items: MenuItem[] = [{ label: 'NEW GAME', action: () => this.scene.start('Game', { mode: 'new' }) }];
    if (SaveSystem.has()) {
      items.push({ label: 'CONTINUE', action: () => this.scene.start('Game', { mode: 'continue' }) });
    }
    items.push({ label: 'SETTINGS', action: () => bus.emit('settings:open', undefined) });

    const menuObjs: Phaser.GameObjects.Text[] = [];
    items.forEach((item, i) => {
      const t = this.add
        .text(640, 452 + i * 46, item.label, {
          fontFamily: '"Courier New", monospace',
          fontSize: '22px',
          color: '#d8e6e2',
        })
        .setOrigin(0.5)
        .setDepth(12)
        .setAlpha(0)
        .setInteractive({ useHandCursor: true });
      t.setLetterSpacing(4);
      t.on('pointerover', () => t.setColor('#7fe9ff').setScale(1.06));
      t.on('pointerout', () => t.setColor('#d8e6e2').setScale(1));
      t.on('pointerup', item.action);
      menuObjs.push(t);
    });

    const footer = this.add
      .text(640, 690, 'the render holds only while no one looks too closely', {
        fontFamily: '"Courier New", monospace',
        fontSize: '12px',
        color: '#2f9e74',
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setAlpha(0);
    footer.setLetterSpacing(2);

    // --- short procedural intro: a decoding line, then reveal ---
    const intro = this.add
      .text(640, 360, 'ESTABLISHING SIGNAL…', {
        fontFamily: '"Courier New", monospace',
        fontSize: '20px',
        color: '#6ff7b0',
      })
      .setOrigin(0.5)
      .setDepth(30);
    intro.setLetterSpacing(4);

    [this.title, sub, sigil].forEach((o) => o.setAlpha(0));

    this.tweens.add({ targets: intro, alpha: 0.2, duration: 110, yoyo: true, repeat: 5 });
    this.time.delayedCall(900, () => {
      this.tweens.add({ targets: intro, alpha: 0, duration: 400, onComplete: () => intro.destroy() });
      this.tweens.add({ targets: [this.title, sigil], alpha: 1, duration: 900, ease: 'Sine.out' });
      this.tweens.add({ targets: sub, alpha: 0.8, duration: 900, delay: 300 });
      menuObjs.forEach((t, i) =>
        this.tweens.add({ targets: t, alpha: 1, duration: 600, delay: 700 + i * 150 }),
      );
      this.tweens.add({ targets: footer, alpha: 1, duration: 1400, delay: 1400 });
    });

    this.input.keyboard?.on('keydown-ESC', () => bus.emit('settings:open', undefined));
  }

  override update(_time: number, delta: number): void {
    this.elapsed += delta;
    const reduce = getSettings().reduceMotion;
    if (this.crt) {
      this.crt.uTime += delta / 1000;
      this.crt.uSanity = 0.92;
      this.crt.uReduce = reduce ? 1 : 0;
    }

    // data-rain field
    const g = this.field;
    g.clear();
    const cols = 44;
    const speedScale = reduce ? 0.4 : 1;
    const alphaScale = reduce ? 0.55 : 1;
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * (1280 / cols);
      const speed = 30 + (c % 5) * 16;
      const head = (((this.elapsed * speed * speedScale) / 1000 + c * 37) % 820) - 90;
      for (let k = 0; k < 10; k++) {
        const y = head - k * 22;
        if (y < 0 || y > 720) continue;
        g.fillStyle(0x2f9e74, (1 - k / 10) * 0.22 * alphaScale);
        g.fillRect(x, y, 2, 12);
      }
    }

    if (this.title) {
      this.title.y = 250 + Math.sin(this.elapsed / 900) * 3;
    }
  }
}
