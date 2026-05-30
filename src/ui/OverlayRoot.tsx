// ============================================================
// React overlay root — mounted into #overlay, above the Phaser
// canvas. Hosts the loading screen, settings, and ending cards.
// Applies the reduce-motion class so CSS animations calm too.
// ============================================================

import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getSettings, subscribeSettings } from '../engine/settings';
import { LoadingOverlay } from './LoadingOverlay';
import { SettingsOverlay } from './SettingsOverlay';
import { EndingCard } from './EndingCard';

export function OverlayRoot() {
  const [reduceMotion, setReduceMotion] = useState(getSettings().reduceMotion);

  useEffect(() => subscribeSettings((s) => setReduceMotion(s.reduceMotion)), []);

  return (
    <div
      className={reduceMotion ? 'reduce-motion' : undefined}
      style={{ position: 'absolute', inset: 0 }}
    >
      <LoadingOverlay />
      <EndingCard />
      <SettingsOverlay />
    </div>
  );
}

export function mountOverlay(el: HTMLElement): void {
  createRoot(el).render(<OverlayRoot />);
}
