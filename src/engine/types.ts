// ============================================================
// Core narrative + state types shared across the engine.
// ============================================================

export type EndingType = 'mercy' | 'truth' | 'godhead';

export type TextSpeed = 'normal' | 'slow' | 'crawl';

/** What clicking a choice does. All fields optional; combine freely. */
export interface ChoiceEffect {
  /** Next scene id to travel to. */
  goto?: string;
  /** Story flag to raise. */
  setFlag?: string;
  /** Sanity delta (+ heals, - harms). */
  sanity?: number;
  /** Triggers a game-over; pair with `gameOver` for the card to show. */
  death?: boolean;
  /** Game-over scene id (death_angel | death_gaspar | death_light). */
  gameOver?: string;
  /** Marks one of the three endings. */
  ending?: EndingType;
  /** Game-over "try again": returns to the scene that trapped you. */
  retry?: boolean;
}

export interface Choice {
  text: string;
  /** Only show this choice if the flag is set. */
  requiresFlag?: string;
  /** Hide this choice if the flag is set. */
  hideIfFlag?: string;
  effect: ChoiceEffect;
}

/** Prose paragraphs appended only when `requiresFlag` is present in state. */
export interface TextVariant {
  requiresFlag: string;
  text: string[];
}

export interface SceneOnEnter {
  sfx?: string;
  sanity?: number;
  flag?: string;
}

export interface Scene {
  id: string;
  act: 1 | 2 | 3 | 4;
  /** Manifest id -> public/assets/img/<imageId>.png */
  imageId: string;
  /** Act ambient bed id -> public/assets/audio/<ambientId>.wav */
  ambientId?: string;
  /** Faint title that fades in on enter (e.g. "ACT I — THE WAKING"). */
  title?: string;
  text: string[];
  /** Extra paragraphs revealed when a flag from an earlier choice is set. */
  textVariants?: TextVariant[];
  textSpeed?: TextSpeed;
  choices: Choice[];
  onEnter?: SceneOnEnter;
  /** Tags this as an ending scene so the React EndingCard appears over it. */
  isEnding?: EndingType;
  /** Tags this as a game-over card. */
  isGameOver?: boolean;
  /** Optional bespoke animated overlay drawn on top of the art. */
  animator?: 'angel' | 'eye' | 'garden' | 'void' | 'doors';
}

export interface SaveData {
  sceneId: string;
  flags: string[];
  sanity: number;
  endingsSeen: EndingType[];
  lastTrapScene: string | null;
  savedAt: number;
}
