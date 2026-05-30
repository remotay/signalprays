// ============================================================
// EndingCard (React) — a dramatic, non-blocking title flourish that
// fades in over the Phaser ending art when one of the three endings
// is reached, then fades out on its own. Clicks pass through to the
// underlying "continue" choice.
// ============================================================

import { useEffect, useRef, useState } from 'react';
import { bus } from '../engine/bus';
import type { EndingType } from '../engine/types';

const NAMES: Record<EndingType, string> = {
  mercy: 'MERCY',
  truth: 'TRUTH',
  godhead: 'GODHEAD',
};

const KICKERS: Record<EndingType, string> = {
  mercy: 'you chose to let them sleep',
  truth: 'you chose to wake them',
  godhead: 'you chose the throne',
};

export function EndingCard() {
  const [type, setType] = useState<EndingType | null>(null);
  const [pulse, setPulse] = useState(0); // bump to restart the CSS animation
  const hideTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const offShow = bus.on('ending:show', ({ type: t }) => {
      setType(t);
      setPulse((n) => n + 1);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => setType(null), 5200);
    });
    const offHide = bus.on('ending:hide', () => setType(null));
    return () => {
      offShow();
      offHide();
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  if (!type) return null;

  return (
    <div className={`endcard endcard--${type}`} key={pulse}>
      <div className="endcard__kicker">{KICKERS[type]}</div>
      <h1 className="endcard__name">{NAMES[type]}</h1>
    </div>
  );
}
