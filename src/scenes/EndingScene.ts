// ============================================================
// EndingScene — the finale after the shared epilogue: the ending
// swell, an animated field, and a slow credits crawl. Returns to
// the title on click / Enter.
// ============================================================

import Phaser from 'phaser';
import { installCRT, type CRTPipeline } from '../engine/Effects';
import { getSettings } from '../engine/settings';
import type { EndingType } from '../engine/types';

interface EndData {
  ending?: EndingType;
}

const CREDITS = [
  'WHERE THE SIGNAL PRAYS',
  '',
  '',
  'an art-horror transmission',
  'in the spirit of Water Womb World & SOMA',
  '',
  '',
  '— credits —',
  '',
  'written, rendered & corrupted',
  'by the signal',
  '',
  'engine · Phaser 3',
  'language · TypeScript',
  'overlays · React',
  'bundler · Vite',
  '',
  'images · gpt-image-2',
  'sound · Google Lyria',
  '',
  '',
  'God. Religion. The eldritch. The wire. The mind.',
  '',
  '',
  'thank you for looking too closely.',
  '',
  'the render holds only while no one looks.',
];

export class EndingScene extends Phaser.Scene {
  private crt: CRTPipeline | null = null;
  private field!: Phaser.GameObjects.Graphics;
  private elapsed = 0;

  constructor() {
    super('Ending');
  }

  create(data: EndData): void {
    this.elapsed = 0;
    this.cameras.main.setBackgroundColor('#02060a');
    this.crt = installCRT(this);

    if (this.cache.audio.exists('sfx_ending_swell')) {
      this.sound.play('sfx_ending_swell', { volume: getSettings().muted ? 0 : 0.7 });
    }

    this.field = this.add.graphics().setDepth(1);

    const kicker = this.add
      .text(640, 80, data?.ending ? `ending witnessed — ${data.ending}` : 'the signal has gone quiet', {
        fontFamily: '"Courier New", monospace',
        fontSize: '13px',
        color: '#6ff7b0',
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setAlpha(0);
    kicker.setLetterSpacing(4);
    this.tweens.add({ targets: kicker, alpha: 0.85, duration: 2400 });

    const credits = this.add
      .text(640, 760, CREDITS.join('\n'), {
        fontFamily: '"Courier New", monospace',
        fontSize: '17px',
        color: '#d8e6e2',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0)
      .setDepth(10);
    credits.setLetterSpacing(2);

    this.tweens.add({
      targets: credits,
      y: -credits.height - 60,
      duration: 26000,
      ease: 'Linear',
    });

    const back = this.add
      .text(640, 690, '▸ return to the silence', {
        fontFamily: '"Courier New", monospace',
        fontSize: '16px',
        color: '#e7c15a',
      })
      .setOrigin(0.5)
      .setDepth(20)
      .setAlpha(0)
      .setInteractive({ useHandCursor: true });
    back.setLetterSpacing(2);
    back.on('pointerover', () => back.setColor('#ffffff'));
    back.on('pointerout', () => back.setColor('#e7c15a'));
    back.on('pointerup', () => this.scene.start('Title'));
    this.tweens.add({ targets: back, alpha: 1, delay: 3200, duration: 1400 });

    this.input.keyboard?.on('keydown-ENTER', () => this.scene.start('Title'));
  }

  override update(_time: number, delta: number): void {
    this.elapsed += delta;
    const reduce = getSettings().reduceMotion;
    if (this.crt) {
      this.crt.uTime += delta / 1000;
      this.crt.uSanity = 0.8;
      this.crt.uReduce = reduce ? 1 : 0;
    }

    const g = this.field;
    g.clear();
    const cols = 44;
    const speedScale = reduce ? 0.4 : 1;
    const alphaScale = reduce ? 0.5 : 1;
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * (1280 / cols);
      const speed = 24 + (c % 6) * 12;
      const head = (((this.elapsed * speed * speedScale) / 1000 + c * 53) % 820) - 90;
      for (let k = 0; k < 9; k++) {
        const y = head - k * 24;
        if (y < 0 || y > 720) continue;
        g.fillStyle(0x2f9e74, (1 - k / 9) * 0.16 * alphaScale);
        g.fillRect(x, y, 2, 12);
      }
    }
  }
}
