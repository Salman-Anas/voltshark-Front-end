import { useRef } from 'react';

// Horizontal swipe on touch and pen. Calls onSwipe(1) for a left swipe (next), onSwipe(-1) for a right swipe.
export function useSwipe(onSwipe, threshold = 40) {
  const start = useRef(null);
  return {
    onPointerDown: (e) => {
      if (e.pointerType === 'mouse') return;
      start.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.2) onSwipe(dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => (start.current = null),
  };
}
