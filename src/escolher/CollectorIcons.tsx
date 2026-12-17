/** Ilustrações da vitrine. O nome acessível vem sempre do texto ao lado. */
const drawings = {
  teams: <>
    <path fill="#ffda48" d="M11 4 5 7l-3 7 5 3 2-3v14h14V14l2 3 5-3-3-7-6-3Z" />
    <path fill="#1d995a" d="M11 4q5 3 10 0c0 7-10 7-10 0Z" />
    <path d="m4 11 5 3m14 0 5-3M11.5 15l2-1v7" />
    <rect x="16.5" y="14" width="4.5" height="7" rx="2" />
  </>,
  specials: <>
    <path fill="#5fcfc1" d="M4 10 18 6l6 19-14 4Z" />
    <g transform="rotate(11 18 16)">
      <rect fill="#e5f9ff" x="11" y="5" width="15" height="21" rx="2" />
      <path fill="#6ecbfa" d="M14 8h9v11h-9z" />
      <path d="M15 22h6" />
    </g>
    <path fill="#ffe36a" d="m24 1 1.8 4.2L30 7l-4.2 1.8L24 13l-1.8-4.2L18 7l4.2-1.8Z" />
  </>,
  legends: <>
    <path fill="#ffbb39" d="m16 2 4.3 8.4 9.4 1.4-6.8 6.6 1.6 9.4-8.5-4.5-8.5 4.5 1.6-9.4-6.8-6.6 9.4-1.4Z" />
    <path fill="#ffe783" stroke="none" d="m16 4 3.6 7.2 8 1.2L16 16l-7.2 10 1.4-7.8-5.7-5.8 8-1.2Z" />
    <path d="M4 4v4M2 6h4m21 16v6m-3-3h6" />
  </>,
  coca: <>
    <g transform="rotate(14 16 16)">
      <path fill="#bfeee1" d="M13 5h6v4c0 3 3 3 3 7v4c-2 4 3 10-2 10h-8c-5 0 0-6-2-10v-4c0-4 3-4 3-7Z" />
      <path fill="#64312a" d="M13 10h6c0 2 3 3 3 6v4c-2 4 3 10-2 10h-8c-5 0 0-6-2-10v-4c0-3 3-4 3-6Z" />
      <path fill="#fc5446" d="M12 2h8v3h-8zM9.5 14h13v8h-13z" />
      <path stroke="white" d="M12 19q2.2-2 4-1t4-1" />
    </g>
    <path d="M7 3v5M4.5 5.5h5M26 23v4m-2-2h4" />
  </>,
  trophy: <>
    <path stroke="#ffce55" strokeWidth="2.5" d="M9 7H3q1 10 10 10M23 7h6q-1 10-10 10M16 18v7" />
    <path stroke="#ffdf70" fill="#ffce55" d="M8 4h16q-1 15-8 15T8 4Zm5 21h6l3 3H10Z" />
    <path stroke="none" fill="#654421" d="m16 6 1.4 3 3.2.4-2.3 2.1.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.3-2.1 3.2-.4Z" />
  </>,
  album: <>
    <path fill="#a9d9b7" d="m3 8 17-5 6 21-17 5Z" />
    <rect x="10" y="5" width="18" height="23" rx="2" fill="var(--lime)" />
    <path fill="#fff" d="m19 9 1.6 3.2 3.5.5-2.5 2.5.6 3.5-3.2-1.6-3.2 1.6.6-3.5-2.5-2.5 3.5-.5Z" />
    <path d="M15 23h8" />
  </>,
  paste: <>
    <rect x="6" y="6" width="20" height="23" rx="3" fill="#ffffeb" />
    <rect fill="#ffce55" x="11" y="3" width="10" height="6" rx="2" />
    <path d="m10 16 2 2 4-5m2 3h4m-12 7h12" />
  </>,
  glint: <path fill="#ffdf65" d="M13 4c1.6 8.6 3.4 10.4 12 12-8.6 1.6-10.4 3.4-12 12C11.4 19.4 9.6 17.6 1 16 9.6 14.4 11.4 12.6 13 4Zm12-3 1.5 4.5L31 7l-4.5 1.5L25 13l-1.5-4.5L19 7l4.5-1.5Z" />,
};

export function CollectorIcon({ name, size = 32 }: { name: keyof typeof drawings; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" fill="none"
      stroke="var(--forest)" strokeWidth="1.85" strokeLinejoin="round" strokeLinecap="round">
      {drawings[name]}
    </svg>
  );
}
