/** Miniaturas da coleção. O controle que as contém fornece o nome acessível. */
const ink = 'var(--forest)';
const paper = 'var(--paper)';
const gold = 'var(--ac-icon-gold)';
const shade = 'var(--ac-brand-accent)';
const foil = 'var(--ac-icon-foil)';
const green = 'var(--ac-icon-green)';

const drawings = {
  teams: <>
    <path fill={gold} d="M10.5 3.5h11l6.5 3 2.5 7.5-6 2.5L23 13v15.5H9V13l-1.5 3.5-6-2.5L4 6.5Z" />
    <path fill={shade} stroke="none" d="M22 14v13.5H10V25l10-2Z" />
    <path fill={green} d="M10.5 3.5Q16 6 21.5 3.5c-.5 6.5-10.5 6.5-11 0ZM2.5 11l6 2.5-1 3-6-2.5Zm27 0-6 2.5 1 3 6-2.5Z" />
    <path stroke={paper} strokeWidth="1.5" d="M6 7.5 9 6m14 0 3 1.5" />
    <path strokeWidth="2.35" d="m11.5 14 2-1.5V21" />
    <rect x="16.5" y="12.5" width="4" height="8.5" rx="2" strokeWidth="2.2" />
  </>,
  specials: <>
    <g transform="rotate(-14 12 17)">
      <rect x="4" y="6" width="16" height="22" rx="2.5" fill={foil} />
      <path d="M7 10v11" stroke={paper} strokeWidth="1.5" />
    </g>
    <g transform="rotate(10 19 17)">
      <rect x="10.5" y="5" width="16.5" height="23" rx="2.5" fill={paper} />
      <path fill="var(--ac-icon-sky)" stroke="none" d="M13.5 8h10.5v13H13.5Z" />
      <path fill={foil} stroke="none" d="M13.5 16 21 8h3v13H13.5Z" />
      <path fill={paper} stroke="none" d="m13.5 17 8-9H24l-10.5 12Z" />
      <path d="M14 24h7" />
    </g>
    <path fill={gold} d="M24 1.5Q25 7 30.5 8 25 9 24 15 23 9 17.5 8 23 7 24 1.5Z" />
  </>,
  legends: <>
    <path fill={gold} d="m16 2 4.4 8.4 9.6 1.5-7 6.8 1.7 9.6-8.7-4.6-8.7 4.6L9 18.7l-7-6.8 9.6-1.5Z" />
    <path stroke="none" fill={shade} d="m16 4.4 3.7 7L16 16Zm0 11.6 11.8-3.4-5.9 5.8 1.4 8L16 16v6.6l-7.3 3.8Z" />
    <path stroke="none" fill="var(--gold-bg)" d="m16 4.4-3.7 7L16 16ZM4.2 12.6l8.1-1.2L16 16Z" />
    <path d="M5 3v4M3 5h4m20-1v2m-1-1h2" />
  </>,
  coca: <>
    <g transform="rotate(15 16 16)">
      <path fill="var(--ac-icon-cola)" d="M12.5 5h7v4c0 2 3 3 3 7v4c-2 4 2 10-2.5 10h-8c-4.5 0-.5-6-2.5-10v-4c0-4 3-5 3-7Z" />
      <path fill={foil} d="M12.5 5h7v4h-7Z" />
      <rect fill="var(--ac-icon-red)" x="11.5" y="2" width="9" height="3.5" rx="1.25" />
      <path fill="var(--ac-icon-red)" d="M9.5 14h13v8h-13Z" />
      <path stroke={paper} d="M12 19.5c3-4 5.5 1 8-3" />
      <path stroke="var(--gold-bg)" strokeWidth="1.5" d="M12.5 25v2" />
    </g>
    <path d="M6 4v5M3.5 6.5h5M26 23v4m-2-2h4" />
  </>,
  trophy: <>
    <path stroke={gold} strokeWidth="3" d="M9 7H3c.5 6 3 9 9 9M23 7h6c-.5 6-3 9-9 9" />
    <path fill={gold} d="M7 3h18c0 10-2.5 15-7 17v4l5 2v3H9v-3l5-2v-4C9.5 18 7 13 7 3Z" />
    <path fill={shade} stroke="none" d="M22 4h2q0 12-7 15v5h-2v-5q6-2 7-15Z" />
    <path stroke="var(--gold-bg)" d="M9 4h13M11 27h9" />
    <path fill={ink} stroke="none" d="m16 6 1.6 3.2 3.5.6-2.5 2.5.6 3.5-3.2-1.7-3.2 1.7.6-3.5-2.5-2.5 3.5-.6Z" />
  </>,
  album: <>
    <rect x="4" y="4.5" width="18" height="23" rx="2.5" transform="rotate(-14 13 16)" fill={foil} />
    <path fill="var(--lime)" d="M12 4h10l6 6v16a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
    <path fill={paper} d="M22 4v6h6Z" />
    <path strokeWidth="3" d="m14 17 3.5 3.5L24 14" />
  </>,
  paste: <>
    <rect x="5" y="5.5" width="22" height="24" rx="3.5" fill={paper} />
    <path stroke="none" fill="var(--gold-bg)" d="M6 23q8 3 20-3v6q0 2.5-2.5 2.5h-15Q6 28.5 6 26Z" />
    <path fill={gold} d="M10 4.5h3a3 3 0 0 1 6 0h3V9H10Z" />
    <path strokeWidth="2.5" d="m9.5 16 2.5 2.5 4-5m3 3h3.5M10 23h12.5" />
  </>,
  account: <>
    <circle cx="16" cy="9" r="6.5" fill={gold} />
    <path fill={green} d="M12 18a10 10 0 0 0-8 10.5h24A10 10 0 0 0 20 18l-4 4Z" />
    <path stroke={paper} d="m10 20 6 5 6-5" />
  </>,
  countries: <>
    <circle cx="16" cy="16" r="14" fill="var(--ac-icon-sky)" />
    <path fill="var(--lime)" d="M4 9A14 14 0 0 1 18 2.15L16 7l-5 2 1 3 4 1 4 5-5 5-1 4-3-5v-5l-5-3Z" />
    <path fill={foil} d="M27 7.35A14 14 0 0 1 28.65 22L25 19l-2-6Z" />
  </>,
  glint: <path fill={gold} d="M12 5Q14 15 23 17 14 19 12 29 10 19 1 17 10 15 12 5ZM25 1q1 5 6 6-5 1-6 6-1-5-6-6 5-1 6-6Z" />,
};

export function CollectorIcon({ name, size = 32 }: { name: keyof typeof drawings; size?: number }) {
  return (
    <svg className="collector-icon" width={size} height={size} viewBox="0 0 32 32"
      aria-hidden="true" focusable="false" fill="none" stroke={ink}
      strokeWidth={size < 28 ? 2.3 : 2} strokeLinejoin="round" strokeLinecap="round">
      {drawings[name]}
    </svg>
  );
}
