'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Large mode for the 3D games. The game covers the page by itself; the browser's own full screen comes on top
 * where there is one (not on iPhone). Phones start large, and the last choice is kept for the next round.
 */
export function useFullScreen(active: boolean, touch: boolean) {
  const [full, setFull] = useState(false);
  const want = useRef<boolean | null>(null);
  const goFull = useCallback((on: boolean) => {
    want.current = on; setFull(on);
    if (on) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);
  /** Call inside the tap that starts a round, or the browser refuses. */
  const enter = useCallback(() => { if (want.current ?? touch) goFull(true); }, [touch, goFull]);
  const toggle = useCallback(() => goFull(!want.current), [goFull]);
  useEffect(() => {
    if (!active) return;
    // Esc leaves full screen on a computer. A tablet can drop out from a swipe while steering, so there the game stays large.
    const onChange = () => { if (!document.fullscreenElement && !touch) { want.current = false; setFull(false); } };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange); setFull(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [active, touch]);
  useEffect(() => {
    if (!full) return;
    const was = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = was; };
  }, [full]);
  return { full, goFull, enter, toggle };
}
