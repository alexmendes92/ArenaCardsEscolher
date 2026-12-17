import { useRef, type TouchEvent } from 'react';

export function useCountrySwipe(change: (direction: -1 | 1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);

  return {
    onTouchStart(event: TouchEvent) {
      const target = event.target;
      const finger = event.touches[0];
      start.current = event.touches.length === 1 && target instanceof Element
        && target.closest('.shop-products, .country-nav')
        ? { x: finger.clientX, y: finger.clientY } : null;
    },
    onTouchMove(event: TouchEvent) {
      if (!start.current || !event.touches.length) return;
      const finger = event.touches[0];
      const dy = Math.abs(finger.clientY - start.current.y);
      if (event.touches.length !== 1 || (dy > 12 && dy > Math.abs(finger.clientX - start.current.x))) {
        start.current = null;
      }
    },
    onTouchCancel() {
      start.current = null;
    },
    onTouchEnd(event: TouchEvent) {
      const origin = start.current;
      start.current = null;
      if (!origin || event.touches.length || !event.changedTouches.length) return;
      const finger = event.changedTouches[0];
      const dx = finger.clientX - origin.x;
      if (Math.abs(dx) >= 56 && Math.abs(dx) > 1.6 * Math.abs(finger.clientY - origin.y)) {
        // A swipe starting on a quantity control must never add or remove an item.
        if (event.cancelable) event.preventDefault();
        change(dx < 0 ? 1 : -1);
      }
    },
  };
}
