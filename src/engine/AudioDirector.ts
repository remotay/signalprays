// ============================================================
// AudioDirector — one looping ambient bed per act (crossfaded on
// act change), one-shot SFX/stingers, a soft typing tick, and bed
// ducking under the text crawl. Bound to the settings store for
// master volume + mute. Gracefully silent for any missing asset.
// ============================================================

import Phaser from 'phaser';
import { getSettings, subscribeSettings, type Settings } from './settings';

const BED_VOLUME = 0.5;
const SFX_VOLUME = 0.7;
const DUCK_FACTOR = 0.42;
const CROSSFADE_MS = 1000;

type Snd = Phaser.Sound.BaseSound & { volume: number };

export class AudioDirector {
  private scene: Phaser.Scene;
  private manager: Phaser.Sound.BaseSoundManager;
  private beds = new Map<string, Snd>();
  private currentBedId: string | null = null;
  private ducked = false;
  private unsub: () => void;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.manager = scene.sound;
    this.applySettings(getSettings());
    this.unsub = subscribeSettings((s) => this.applySettings(s));
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
    scene.events.once(Phaser.Scenes.Events.DESTROY, () => this.destroy());
  }

  private applySettings(s: Settings): void {
    this.manager.mute = s.muted;
    this.manager.volume = s.masterVolume;
  }

  private bedTarget(): number {
    return this.ducked ? BED_VOLUME * DUCK_FACTOR : BED_VOLUME;
  }

  private tweenVolume(sound: Snd, to: number, duration: number, onComplete?: () => void): void {
    this.scene.tweens.killTweensOf(sound);
    this.scene.tweens.add({ targets: sound, volume: to, duration, ease: 'Sine.inOut', onComplete });
  }

  /** Crossfade to the act's ambient bed. No-op if already playing or missing. */
  ensureBed(id?: string): void {
    if (!id || id === this.currentBedId) return;
    if (!this.scene.cache.audio.exists(id)) {
      this.currentBedId = id; // remember intent; stays silent
      return;
    }

    const prevId = this.currentBedId;
    let bed = this.beds.get(id);
    if (!bed) {
      bed = this.manager.add(id, { loop: true, volume: 0 }) as Snd;
      this.beds.set(id, bed);
    }
    if (!bed.isPlaying) bed.play();
    this.tweenVolume(bed, this.bedTarget(), CROSSFADE_MS);

    if (prevId && this.beds.has(prevId)) {
      const prev = this.beds.get(prevId)!;
      this.tweenVolume(prev, 0, CROSSFADE_MS, () => prev.stop());
    }
    this.currentBedId = id;
  }

  duck(on: boolean): void {
    if (this.ducked === on) return;
    this.ducked = on;
    if (this.currentBedId && this.beds.has(this.currentBedId)) {
      this.tweenVolume(this.beds.get(this.currentBedId)!, this.bedTarget(), 450);
    }
  }

  playSfx(id?: string, volume = SFX_VOLUME): void {
    if (!id || !this.scene.cache.audio.exists(id)) return;
    this.manager.play(id, { volume });
  }

  /** Soft per-character tick during the crawl. */
  tick(): void {
    if (!this.scene.cache.audio.exists('sfx_choice_click')) return;
    this.manager.play('sfx_choice_click', {
      volume: 0.1,
      rate: 1.35 + Math.random() * 0.35,
      detune: Math.random() * 220 - 110,
    });
  }

  destroy(): void {
    this.unsub?.();
    this.beds.forEach((b) => {
      try {
        b.stop();
        b.destroy();
      } catch {
        /* ignore */
      }
    });
    this.beds.clear();
    this.currentBedId = null;
  }
}
