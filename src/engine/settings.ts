// ============================================================
// Player settings, persisted to localStorage. Read by both the
// Phaser engine (audio, post-FX) and the React settings overlay.
// ============================================================

import { bus } from './bus';

export interface Settings {
  masterVolume: number; // 0..1
  muted: boolean;
  reduceMotion: boolean;
}

const KEY = 'wsp.settings.v1';

const DEFAULTS: Settings = {
  masterVolume: 0.7,
  muted: false,
  reduceMotion: false,
};

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    /* ignore corrupt storage */
  }
  return { ...DEFAULTS };
}

let current: Settings = load();

export function getSettings(): Settings {
  return current;
}

export function setSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage may be unavailable; settings still apply for the session */
  }
  bus.emit('settings:changed', current);
}

export function subscribeSettings(cb: (s: Settings) => void): () => void {
  return bus.on('settings:changed', cb);
}
