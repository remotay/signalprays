// ============================================================
// Tiny typed event bus bridging Phaser <-> React overlays.
// Type-only imports keep this free of runtime cycles.
// ============================================================

import type { EndingType } from './types';
import type { Settings } from './settings';

export interface EventMap {
  'loading:start': { total: number };
  'loading:progress': { value: number; label?: string };
  'loading:done': undefined;
  'settings:open': undefined;
  'settings:close': undefined;
  'settings:changed': Settings;
  'ending:show': { type: EndingType };
  'ending:hide': undefined;
}

type Handler<T> = (payload: T) => void;

class Bus {
  private map = new Map<keyof EventMap, Set<Handler<unknown>>>();

  on<K extends keyof EventMap>(event: K, handler: Handler<EventMap[K]>): () => void {
    let set = this.map.get(event);
    if (!set) {
      set = new Set();
      this.map.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => this.off(event, handler);
  }

  off<K extends keyof EventMap>(event: K, handler: Handler<EventMap[K]>): void {
    this.map.get(event)?.delete(handler as Handler<unknown>);
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const set = this.map.get(event);
    if (!set) return;
    // copy to allow handlers to unsubscribe during dispatch
    for (const handler of [...set]) {
      (handler as Handler<EventMap[K]>)(payload);
    }
  }
}

export const bus = new Bus();
