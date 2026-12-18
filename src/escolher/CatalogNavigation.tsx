import { CollectorIcon } from './CollectorIcons';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { Edition, getSortedTeamsForPicker } from './catalog';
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

export function CatalogShortcuts({ teams, code, onChoose, onSearch }: {
  teams: ReturnType<typeof getSortedTeamsForPicker> | null;
  code?: string;
  onChoose: (code: string | null) => void;
  onSearch: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState('');
  useEffect(() => {
    const filters = document.querySelector('.shop-filters');
    const headings = Array.from(document.querySelectorAll('.country-group h3'));
    let frame = 0;
    function measure() {
      frame = 0;
      const shown = (filters?.getBoundingClientRect().bottom ?? 1) <= 0;
      setVisible(shown);
      if (!shown || !headings.length) return;
      let lo = 0;
      let hi = headings.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (headings[mid].getBoundingClientRect().top <= 96) lo = mid + 1;
        else hi = mid;
      }
      setCurrent(headings[Math.max(0, lo - 1)].id.slice(5));
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, [teams, code]);

  if (!visible) return null;
  const country = teams?.find(item => item.code === (code || current));
  return (
    <div className="catalog-quick">
      <div className="shop-width">
        <button type="button" aria-haspopup="dialog" onClick={onSearch}>
          <Search size={18} aria-hidden="true" />Buscar
        </button>
        {teams ? (
          <label>
            <CollectorIcon name="countries" size={18} /><span>{country?.name || 'Países'}</span><ChevronDown size={16} aria-hidden="true" />
            <select aria-label="Navegar pelas seleções" value={code ?? ''}
              onChange={event => onChoose(event.currentTarget.value || null)}>
              <option value="">{code ? 'Todos os países' : 'Ir para uma seleção'}</option>
              {teams.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </label>
        ) : (
          <button type="button" onClick={() => {
            const tab = document.querySelector<HTMLButtonElement>('.shop-tabs [aria-pressed="true"]');
            tab?.focus({ preventScroll: true });
            tab?.scrollIntoView({ block: 'center' });
          }}>Categorias</button>
        )}
      </div>
    </div>
  );
}
