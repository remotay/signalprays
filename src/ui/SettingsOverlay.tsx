// ============================================================
// Settings overlay (React). Opened from the title menu, the in-game
// ≡ affordance, or ESC. Master volume, mute, reduce-motion, and a
// progress wipe. Writes straight to the persisted settings store.
// ============================================================

import { useEffect, useState } from 'react';
import { bus } from '../engine/bus';
import { getSettings, setSettings, type Settings } from '../engine/settings';
import { SaveSystem } from '../engine/SaveSystem';

export function SettingsOverlay() {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState<Settings>(getSettings());

  useEffect(() => {
    const offOpen = bus.on('settings:open', () => {
      setS(getSettings());
      setOpen(true);
    });
    const offClose = bus.on('settings:close', () => setOpen(false));
    return () => {
      offOpen();
      offClose();
    };
  }, []);

  if (!open) return null;

  const patch = (p: Partial<Settings>) => {
    setSettings(p);
    setS(getSettings());
  };

  const close = () => bus.emit('settings:close', undefined);

  return (
    <div
      className="settings ov-interactive"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="settings__panel">
        <h2 className="settings__title">settings</h2>

        <div className="settings__row">
          <label>
            Master Volume
            <small>the prayer, the choir, the static</small>
          </label>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={s.masterVolume}
            onChange={(e) => patch({ masterVolume: Number(e.target.value) })}
          />
        </div>

        <div className="settings__row">
          <label>
            Mute
            <small>silence is also an aesthetic</small>
          </label>
          <input
            type="checkbox"
            className="toggle"
            checked={s.muted}
            onChange={(e) => patch({ muted: e.target.checked })}
          />
        </div>

        <div className="settings__row">
          <label>
            Reduce Motion
            <small>calms glitching &amp; the harshest post-fx; text stays readable</small>
          </label>
          <input
            type="checkbox"
            className="toggle"
            checked={s.reduceMotion}
            onChange={(e) => patch({ reduceMotion: e.target.checked })}
          />
        </div>

        <div className="settings__actions">
          <button
            className="btn btn--ghost"
            onClick={() => {
              if (window.confirm('Erase saved progress? This cannot be undone.')) {
                SaveSystem.clear();
              }
            }}
          >
            erase save
          </button>
          <button className="btn" onClick={close}>
            close
          </button>
        </div>
      </div>
    </div>
  );
}
