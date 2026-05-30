// ============================================================
// Pure game state: current scene, flags, sanity, endings seen,
// the scene that last trapped you. No Phaser dependency.
// ============================================================

import type { EndingType, SaveData } from './types';
import { START_SCENE_ID } from '../data/story';

export class StateMachine {
  currentId: string = START_SCENE_ID;
  flags = new Set<string>();
  sanity = 100;
  /** The scene to return to after a game-over "try again". */
  lastTrapScene: string | null = null;
  endingsSeen = new Set<EndingType>();
  history: string[] = [];

  reset(): void {
    this.currentId = START_SCENE_ID;
    this.flags.clear();
    this.sanity = 100;
    this.lastTrapScene = null;
    this.history = [];
    // endingsSeen intentionally persists across playthroughs.
  }

  hasFlag(flag: string): boolean {
    return this.flags.has(flag);
  }

  setFlag(flag: string): void {
    this.flags.add(flag);
  }

  addSanity(delta: number): void {
    this.sanity = Math.max(0, Math.min(100, this.sanity + delta));
  }

  go(id: string): void {
    if (this.currentId) this.history.push(this.currentId);
    this.currentId = id;
  }

  toSave(): SaveData {
    return {
      sceneId: this.currentId,
      flags: [...this.flags],
      sanity: this.sanity,
      endingsSeen: [...this.endingsSeen],
      lastTrapScene: this.lastTrapScene,
      savedAt: Date.now(),
    };
  }

  loadFrom(data: SaveData): void {
    this.currentId = data.sceneId;
    this.flags = new Set(data.flags);
    this.sanity = data.sanity;
    this.endingsSeen = new Set(data.endingsSeen ?? []);
    this.lastTrapScene = data.lastTrapScene ?? null;
  }
}
