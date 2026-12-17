import { useEffect } from 'react';

export function useDialogViewport(active = true) {
  useEffect(() => {
    const vp = window.visualViewport;
    if (!active || !vp) return;
    const style = document.documentElement.style;
    const resize = () => {
      style.setProperty('--ac-visible-height', vp.height + 'px');
      style.setProperty('--ac-visible-top', vp.offsetTop + 'px');
    };
    resize();
    vp.addEventListener('resize', resize);
    vp.addEventListener('scroll', resize);
    return () => {
      vp.removeEventListener('resize', resize);
      vp.removeEventListener('scroll', resize);
      style.removeProperty('--ac-visible-height');
      style.removeProperty('--ac-visible-top');
    };
  }, [active]);
}
