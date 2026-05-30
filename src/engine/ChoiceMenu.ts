// ============================================================
// ChoiceMenu — vertically stacked clickable text on the right
// third of the screen. Appears after the crawl finishes. Hover
// glows/shifts; as sanity falls the text jitters and corrupts.
// ============================================================

import Phaser from 'phaser';
import type { Choice } from './types';

const RIGHT_X = 1232;
const CENTER_Y = 372;
const GAP = 22;

export class ChoiceMenu {
  private scene: Phaser.Scene;
  private items: Phaser.GameObjects.Text[] = [];
  private baseY: number[] = [];
  public onSelect: ((choice: Choice, index: number) => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  show(choices: Choice[]): void {
    this.hide();

    // build first to measure heights
    choices.forEach((choice, i) => {
      const t = this.scene.add
        .text(RIGHT_X, 0, choice.text, {
          fontFamily: '"Courier New", monospace',
          fontSize: '19px',
          color: '#8fe9c0',
          align: 'right',
          wordWrap: { width: 388 },
        })
        .setOrigin(1, 0.5)
        .setDepth(20)
        .setAlpha(0)
        .setShadow(0, 0, '#02140c', 8)
        .setData('hover', false);

      t.setInteractive({ useHandCursor: true });
      t.on('pointerover', () => {
        t.setData('hover', true);
        t.setColor('#ffffff');
      });
      t.on('pointerout', () => {
        t.setData('hover', false);
        t.setColor('#8fe9c0');
      });
      t.on('pointerup', () => {
        this.onSelect?.(choice, i);
      });

      this.items.push(t);
    });

    // layout (centered vertically as a block)
    let totalH = 0;
    this.items.forEach((t) => (totalH += t.height + GAP));
    totalH -= GAP;
    let y = CENTER_Y - totalH / 2;
    this.items.forEach((t, i) => {
      const cy = y + t.height / 2;
      t.y = cy;
      this.baseY[i] = cy;
      y += t.height + GAP;
      this.scene.tweens.add({
        targets: t,
        alpha: 1,
        duration: 420,
        delay: 120 + i * 110,
        ease: 'Sine.out',
      });
    });
  }

  /** Sanity-driven corruption: jitter + occasional glitch flashes. */
  update(sanity: number): void {
    if (!this.items.length) return;
    const madness = 1 - Math.max(0, Math.min(100, sanity)) / 100;
    this.items.forEach((t, i) => {
      const hover = t.getData('hover') as boolean;
      const jx = madness > 0.02 ? (Math.random() - 0.5) * madness * 7 : 0;
      const jy = madness > 0.02 ? (Math.random() - 0.5) * madness * 4 : 0;
      t.x = RIGHT_X - (hover ? 10 : 0) + jx;
      t.y = (this.baseY[i] ?? CENTER_Y) + jy;
      if (!hover && madness > 0.35 && Math.random() < madness * 0.04) {
        // brief chromatic glitch tint
        t.setColor(Math.random() > 0.5 ? '#7fe9ff' : '#b8324a');
        this.scene.time.delayedCall(70, () => {
          if (!t.getData('hover')) t.setColor('#8fe9c0');
        });
      }
    });
  }

  hide(): void {
    this.items.forEach((t) => t.destroy());
    this.items = [];
    this.baseY = [];
  }
}
