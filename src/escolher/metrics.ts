import { isMercadoLivreChannel } from './selection';
import type { UXEvent } from './events';

const seen = new Set<UXEvent>();
const enabled = import.meta.env.VITE_AC_UX_METRICS === 'true' && typeof window !== 'undefined' &&
  !window.location.hostname.endsWith('.pages.dev') && !isMercadoLivreChannel(window.location.search);

export function recordUX(event: UXEvent) {
  if (!enabled || seen.has(event) || isMercadoLivreChannel(window.location.search)) return;
  seen.add(event);
  void fetch('/api/metricas-ux', {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', mode: 'same-origin',
    keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event }),
  }).catch(() => { /* Métricas opcionais nunca bloqueiam a compra. */ });
}
