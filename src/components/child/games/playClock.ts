'use client';

import { useEffect, useState } from 'react';
import { getCredit, setCredit } from '@/lib/mathfun/footballCredit';

/**
 * Earned play time, shared by every reward game: null until loaded, Infinity in the parent preview.
 * Spent only while `running`, persisted every second, so pausing, leaving the page or a refresh
 * keeps whatever is left. `bonus` changing means credit was just added: read it again.
 */
export function usePlayClock(running: boolean, preview: boolean, bonus = 0): number | null {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(preview ? Infinity : null);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
  useEffect(() => { if (!preview) setSecondsLeft(getCredit()); }, [preview, bonus]);

  useEffect(() => {
    if (!running || preview) return;
    if (getCredit() <= 0) return;
    const id = setInterval(() => {
      const left = Math.max(0, getCredit() - 1); // re-read: a gift may land mid-game
      setCredit(left);
      setSecondsLeft(left);
      if (left <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [running, preview]);

  return secondsLeft;
}

export const clockText = (sec: number) => (Number.isFinite(sec) ? `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}` : '∞');

/** Switching app, locking the phone or hiding the tab pauses the game, so the clock stops too. `pause` must be stable. */
export function usePauseWhenHidden(active: boolean, pause: () => void) {
  useEffect(() => {
    if (!active) return;
    const hide = () => { if (document.hidden) pause(); };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', pause);
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', pause); };
  }, [active, pause]);
}
