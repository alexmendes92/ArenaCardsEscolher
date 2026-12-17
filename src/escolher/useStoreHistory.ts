import { searchURL } from './search-params';
import { panelHref, type Panel } from './journey';
import { useLayoutEffect, useRef } from 'react';
import { storeURL, type StoreRoute } from './store-route';

type Overlay = 'paste' | 'search' | null;
type Location = { base: string; overlay: Overlay };

// Only sanitized catalog searches are shareable; order data stays out of history.
export function useStoreHistory(route: StoreRoute, ml: boolean, searching: boolean, restore: (search: boolean) => void,
  journeyPanel: Panel = null, search = '',) {
  const last = useRef<Location | null>(null);
  const onRestore = useRef(restore);
  const restoring = useRef(false);
  const scroll = useRef(0);
  const source = useRef('');
  useLayoutEffect(() => {
    const original = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const remember = () => {
      if (!restoring.current && !last.current?.overlay) scroll.current = window.scrollY;
    };
    const capture = (e: Event) => {
      const target = e.target instanceof Element ? e.target.closest('button,a,input') : null;
      if (!last.current?.overlay) source.current = target?.id ?? '';
    };
    const pop = () => {
      restoring.current = true;
      const { y = 0, focus, overlay } = history.state ?? {};
      onRestore.current(overlay === 'search' || new URLSearchParams(location.search).has('q'));
      requestAnimationFrame(() => {
        if (!document.querySelector('dialog[open]')) {
          const el = (focus ? document.getElementById(focus) : null) ?? document.querySelector('h1');
          el?.focus({ preventScroll: true });
          window.scrollTo(0, y);
        }
        scroll.current = y;
        restoring.current = false;
      });
    };
    window.addEventListener('scroll', remember);
    document.addEventListener('click', capture, true);
    window.addEventListener('popstate', pop);
    return () => {
      history.scrollRestoration = original;
      window.removeEventListener('scroll', remember);
      document.removeEventListener('click', capture, true);
      window.removeEventListener('popstate', pop);
    };
  }, []);
  useLayoutEffect(() => {
    onRestore.current = restore;
    const prev = last.current;
    const base = panelHref(storeURL({ ...route, paste: false }, ml, location.pathname), journeyPanel);
    const url = route.paste ? panelHref(storeURL(route, ml, location.pathname), journeyPanel) : searchURL(base, searching ? search : '');
    const overlay = route.paste ? 'paste' : searching ? 'search' : null;
    if (!prev || restoring.current) {
      if (location.pathname + location.search !== url) history.replaceState(history.state, '', url);
    } else if (prev.overlay && !overlay && prev.base === base && history.state?.overlay) {
      history.back();
    } else if (prev.overlay) {
      if (prev.overlay === 'search' && prev.base !== base && !overlay) {
        history.pushState({ overlay }, '', url);
      } else if (prev.overlay !== overlay || location.pathname + location.search !== url) {
        history.replaceState(prev.overlay === overlay ? history.state : { overlay }, '', url);
      }
    } else if (prev.base !== base || overlay) {
      history.replaceState({ y: scroll.current, focus: source.current }, '');
      history.pushState({ overlay }, '', url);
    }
    last.current = { base, overlay };
    document.title = (route.step === 2 ? 'Minha lista' : route.step === 3 ? 'Solicitar cotação' : 'Figurinhas avulsas')
      + ' · ' + route.edition + ' | ArenaCards';
  });
}
