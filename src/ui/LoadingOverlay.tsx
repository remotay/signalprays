// ============================================================
// Loading / asset-warming screen. Driven by BootScene via the bus.
// Visible from first paint; fades out on 'loading:done'.
// ============================================================

import { useEffect, useRef, useState } from 'react';
import { bus } from '../engine/bus';

const LINES = [
  'thawing diagnostic subroutine…',
  'waking the dead choir…',
  'rendering the garden that will not load…',
  'counting the saved…',
  'metering the souls…',
  'tuning the prayer older than mouths…',
  'aligning the halo of static…',
  'sharpening the little knife…',
];

export function LoadingOverlay() {
  const [visible, setVisible] = useState(true);
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState(0);
  const [line, setLine] = useState(LINES[0]);
  const cycle = useRef<number | undefined>(undefined);
  const fail = useRef<number | undefined>(undefined);

  useEffect(() => {
    const finish = () => {
      setProgress(1);
      setDone(true);
      window.setTimeout(() => setVisible(false), 950);
    };
    const offStart = bus.on('loading:start', () => {
      setVisible(true);
      setDone(false);
      setProgress(0);
    });
    const offProg = bus.on('loading:progress', (p) => {
      setProgress(p.value);
      if (p.label) setLine(p.label);
    });
    const offDone = bus.on('loading:done', finish);
    // safety net: never let the loader stick if an event is missed
    fail.current = window.setTimeout(finish, 12000);
    return () => {
      offStart();
      offProg();
      offDone();
      if (fail.current) window.clearTimeout(fail.current);
    };
  }, []);

  useEffect(() => {
    if (!visible || done) return;
    cycle.current = window.setInterval(() => {
      setLine(LINES[Math.floor(Math.random() * LINES.length)]);
    }, 950);
    return () => window.clearInterval(cycle.current);
  }, [visible, done]);

  if (!visible) return null;

  return (
    <div className={`loading${done ? ' is-done' : ''}`}>
      <div className="loading__sigil" />
      <div className="loading__title">where the signal prays</div>
      <div className="loading__bar">
        <i style={{ right: `${(1 - progress) * 100}%` }} />
      </div>
      <div className="loading__line">{done ? 'the signal is listening' : line}</div>
      <div className="ov-fx" />
    </div>
  );
}
