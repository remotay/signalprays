// ============================================================
// GameScene — the heart. Renders the current story scene, applies
// onEnter effects, shows choices after the crawl, resolves choice
// effects (flags, sanity, branches, death-traps, endings), drives
// the sanity-bound post-FX, and persists progress every scene.
// ============================================================

import Phaser from 'phaser';
import { SCENE_BY_ID, START_SCENE_ID, CREDITS_SENTINEL } from '../data/story';
import type { Scene, Choice } from '../engine/types';
import { StateMachine } from '../engine/StateMachine';
import { SaveSystem } from '../engine/SaveSystem';
import { SceneRenderer } from '../engine/SceneRenderer';
import { ChoiceMenu } from '../engine/ChoiceMenu';
import { AudioDirector } from '../engine/AudioDirector';
import { installCRT, type CRTPipeline } from '../engine/Effects';
import { getSettings } from '../engine/settings';
import { bus } from '../engine/bus';

interface InitData {
  mode?: 'new' | 'continue';
}

export class GameScene extends Phaser.Scene {
  private state!: StateMachine;
  private view!: SceneRenderer;
  private menu!: ChoiceMenu;
  private audio!: AudioDirector;
  private crt: CRTPipeline | null = null;
  private zone!: Phaser.GameObjects.Zone;

  constructor() {
    super('Game');
  }

  create(data: InitData): void {
    this.state = new StateMachine();
    if (data?.mode === 'continue') {
      const save = SaveSystem.read();
      if (save) this.state.loadFrom(save);
      else this.state.reset();
    } else {
      this.state.reset();
    }

    this.cameras.main.setBackgroundColor('#02060a');
    this.crt = installCRT(this);

    this.view = new SceneRenderer(this);
    this.menu = new ChoiceMenu(this);
    this.audio = new AudioDirector(this);

    this.view.onType = () => this.audio.tick();
    this.view.onComplete = () => this.onTextComplete();
    this.menu.onSelect = (choice) => this.applyChoice(choice);

    // full-screen click-to-advance; choices sit above and win input
    this.input.topOnly = true;
    this.zone = this.add.zone(0, 0, 1280, 720).setOrigin(0).setDepth(8).setInteractive();
    this.zone.on('pointerdown', () => {
      if (!this.view.isComplete) this.view.advance();
    });

    // settings affordance
    const gear = this.add
      .text(1258, 22, '≡', { fontFamily: '"Courier New", monospace', fontSize: '26px', color: '#6ff7b0' })
      .setOrigin(1, 0)
      .setDepth(24)
      .setAlpha(0.45)
      .setInteractive({ useHandCursor: true });
    gear.on('pointerover', () => gear.setAlpha(1));
    gear.on('pointerout', () => gear.setAlpha(0.45));
    gear.on('pointerup', () => bus.emit('settings:open', undefined));
    this.input.keyboard?.on('keydown-ESC', () => bus.emit('settings:open', undefined));

    if (import.meta.env.DEV) this.installDebugApi();

    this.enterScene(this.state.currentId);
  }

  /** Dev-only bridge for deterministic playtesting (stripped in prod builds). */
  private installDebugApi(): void {
    const api = {
      state: () => ({
        id: this.state.currentId,
        sanity: this.state.sanity,
        flags: [...this.state.flags],
        endings: [...this.state.endingsSeen],
      }),
      choices: () => {
        const sc = SCENE_BY_ID[this.state.currentId];
        return sc ? this.visibleChoices(sc).map((c) => c.text) : [];
      },
      complete: () => this.view.isComplete,
      finish: () => {
        let guard = 0;
        while (!this.view.isComplete && guard++ < 200) this.view.advance();
        return this.view.isComplete;
      },
      choose: (i: number) => {
        const sc = SCENE_BY_ID[this.state.currentId];
        if (!sc) return false;
        const c = this.visibleChoices(sc)[i];
        if (!c) return false;
        this.applyChoice(c);
        return true;
      },
      enter: (id: string) => this.enterScene(id),
    };
    (window as unknown as { __wsp: typeof api }).__wsp = api;
  }

  private resolveText(scene: Scene): string[] {
    const out = [...scene.text];
    if (scene.textVariants) {
      for (const v of scene.textVariants) {
        if (this.state.hasFlag(v.requiresFlag)) out.push(...v.text);
      }
    }
    return out;
  }

  private enterScene(id: string): void {
    this.menu.hide();
    bus.emit('ending:hide', undefined);

    if (this.state.currentId !== id) this.state.history.push(this.state.currentId);
    this.state.currentId = id;

    const scene = SCENE_BY_ID[id];
    if (!scene) {
      console.error('[Game] missing scene id:', id);
      return;
    }

    // onEnter effects
    if (scene.onEnter?.flag) this.state.setFlag(scene.onEnter.flag);
    if (typeof scene.onEnter?.sanity === 'number') this.state.addSanity(scene.onEnter.sanity);

    // sanity-zero dissolution — Act III only, never on a game-over card
    if (!scene.isGameOver && scene.act === 3 && this.state.sanity <= 0) {
      this.state.lastTrapScene = id;
      this.enterScene('death_light');
      return;
    }

    // audio
    this.audio.ensureBed(scene.ambientId);
    if (scene.onEnter?.sfx) this.audio.playSfx(scene.onEnter.sfx);

    // render + duck the bed under the crawl
    const paragraphs = this.resolveText(scene);
    this.view.setScene(scene, paragraphs, getSettings().reduceMotion);
    this.audio.duck(true);

    // ending flourish
    if (scene.isEnding) {
      this.state.endingsSeen.add(scene.isEnding);
      bus.emit('ending:show', { type: scene.isEnding });
    }

    SaveSystem.write(this.state.toSave());
  }

  private visibleChoices(scene: Scene): Choice[] {
    return scene.choices.filter(
      (c) =>
        (!c.requiresFlag || this.state.hasFlag(c.requiresFlag)) &&
        (!c.hideIfFlag || !this.state.hasFlag(c.hideIfFlag)),
    );
  }

  private onTextComplete(): void {
    this.audio.duck(false);
    const scene = SCENE_BY_ID[this.state.currentId];
    if (!scene) return;
    this.menu.show(this.visibleChoices(scene));
  }

  private applyChoice(choice: Choice): void {
    const e = choice.effect;
    this.audio.playSfx('sfx_choice_click', 0.5);
    this.menu.hide();

    if (e.setFlag) this.state.setFlag(e.setFlag);
    if (typeof e.sanity === 'number') this.state.addSanity(e.sanity);

    if (e.retry) {
      this.state.sanity = Math.max(this.state.sanity, 40);
      this.enterScene(this.state.lastTrapScene ?? START_SCENE_ID);
      return;
    }
    if (e.death) {
      this.state.lastTrapScene = this.state.currentId;
      this.enterScene(e.gameOver ?? e.goto ?? 'death_light');
      return;
    }
    if (e.goto === CREDITS_SENTINEL) {
      this.toCredits();
      return;
    }
    if (e.goto) this.enterScene(e.goto);
  }

  private toCredits(): void {
    const seen = [...this.state.endingsSeen];
    SaveSystem.clear();
    this.scene.start('Ending', { ending: seen[seen.length - 1] });
  }

  override update(time: number, delta: number): void {
    if (this.crt) {
      this.crt.uTime += delta / 1000;
      this.crt.uSanity = this.state.sanity / 100;
      this.crt.uReduce = getSettings().reduceMotion ? 1 : 0;
    }
    this.view.update(time, delta);
    this.menu.update(this.state.sanity);
  }
}
