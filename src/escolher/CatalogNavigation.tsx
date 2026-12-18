import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Edition } from './catalog';
import type { View } from './CatalogStep';

// Keep every heading addressable, but mount cards only as a group approaches the viewport.
export function useCountryFeed(active: boolean, edition: Edition, view: View) {
  const feed = useRef<HTMLDivElement>(null);
  const key = active ? edition : null;
  const [loaded, setLoaded] = useState<{ key: typeof key; codes: Set<string> }>({ key, codes: new Set() });

  function reveal(code: string) {
    setLoaded(prev => {
      if (prev.key === key && prev.codes.has(code)) return prev;
      const codes = new Set(prev.key === key ? prev.codes : []);
      codes.add(code);
      return { key, codes };
    });
  }

  useLayoutEffect(() => {
    const root = feed.current;
    if (!root || !active) return;
    const first = root.querySelector('ul');
    if (!first) return;
    // Adapt the reserved space to actual card heights, price labels and column count.
    const measure = () => root.style.setProperty('--country-list-size', first.offsetHeight + 'px');
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const resize = new ResizeObserver(measure);
    resize.observe(first);
    return () => resize.disconnect();
  }, [active, edition, view]);

  useEffect(() => {
    const root = feed.current;
    if (!root || !key || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const code = entry.target.getAttribute('data-country');
        if (code) reveal(code);
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '75% 0px' });
    root.querySelectorAll('[data-country]').forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [key]);

  return {
    feed, reveal,
    mounted: (code: string, index: number) => index < 3 || typeof IntersectionObserver === 'undefined'
      || (loaded.key === key && loaded.codes.has(code)),
  };
}

// CSS keeps the filters in place. Track only the context shown in the compact bar.
export function useCatalogBar(edition: Edition, view: View, allCountries: boolean) {
  const bar = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  const [country, setCountry] = useState('');

  useEffect(() => {
    const filters = bar.current;
    if (!filters) return;
    const headings = allCountries ? document.querySelectorAll('.country-group h3') : [];
    let frame = 0;
    const measure = () => {
      frame = 0;
      const bounds = filters.getBoundingClientRect();
      // scrollIntoView may round the scroll position to a whole pixel.
      const stuck = bounds.top < 1;
      setPinned(stuck);
      if (!stuck || !headings.length) {
        setCountry('');
        return;
      }
      let lo = 0;
      let hi = headings.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (headings[mid].getBoundingClientRect().top <= bounds.bottom + 24) lo = mid + 1;
        else hi = mid;
      }
      setCountry(headings[Math.max(0, lo - 1)].id.slice(5));
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const feed = allCountries ? document.querySelector('.country-feed') : null;
    const observer = feed && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(queue) : null;
    if (feed) observer?.observe(feed);
    queue();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, [edition, view, allCountries]);

  return { bar, pinned, country };
}
