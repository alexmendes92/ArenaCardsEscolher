import type { Step } from './shared';

export type Panel = 'detalhes' | 'entrega' | 'copiar' | null;
export type Position = 1 | 2 | 3 | 4 | 5;

export function readPanel(search: string): Panel {
  const panel = new URLSearchParams(search).get('fase');
  return panel === 'detalhes' || panel === 'entrega' || panel === 'copiar' ? panel : null;
}

// A rota da loja continua responsável pelo catálogo, pela lista e pelo canal.
export function validPanel(step: Step, panel: Panel, ready: boolean, onlyCopy: boolean): Panel {
  if (!ready) return null;
  if (step === 2 && panel === (onlyCopy ? 'copiar' : 'detalhes')) return panel;
  if (step === 3 && !onlyCopy && panel === 'entrega') return panel;
  return null;
}

export function positionOf(step: Step, panel: Panel): Position {
  if (step === 1) return 1;
  if (step === 2) return panel ? 3 : 2;
  return panel === 'entrega' ? 4 : 5;
}

export function destination(position: Position, onlyCopy: boolean): { step: Step; panel: Panel } {
  if (position <= 2) return { step: position === 1 ? 1 : 2, panel: null };
  if (onlyCopy) return { step: 2, panel: 'copiar' };
  if (position === 3) return { step: 2, panel: 'detalhes' };
  return { step: 3, panel: position === 4 ? 'entrega' : null };
}

export function panelHref(href: string, panel: Panel) {
  if (!panel && !/[?&]fase=/.test(href)) return href;
  const [beforeHash, ...fragment] = href.split('#');
  const [path, ...query] = beforeHash.split('?');
  const params = new URLSearchParams(query.join('?'));
  if (panel) params.set('fase', panel);
  else params.delete('fase');
  return path + (params.size ? '?' + params.toString() : '') + (fragment.length ? '#' + fragment.join('#') : '');
}
