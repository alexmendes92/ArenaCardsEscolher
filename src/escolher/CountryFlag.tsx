import { memo } from 'react';
import { TEAMS_2022, TEAMS_2026 } from '../data';

// Todas as 55 bandeiras (41 SVGs + 14 WebPs <= 2,1 KB, ~40 KB brutos no total) são embutidas
// em chunk próprio cacheável (`flags`), eliminando até 48 requisições HTTP extras na grade.
const images = Boolean(import.meta.env?.BASE_URL)
  ? import.meta.glob<string>('./flags/*.{svg,webp}', {
      eager: true,
      import: 'default',
    })
  : {};

const CSS_FLAGS = new Set(['ru', 'pe', 'is', 'ng']);

function getFlagCode(flag?: string) {
  if (!flag) return undefined;

  if (/^[\u{1f1e6}-\u{1f1ff}]{2}$/u.test(flag)) {
    return Array.from(flag, (letter) =>
      String.fromCodePoint(letter.codePointAt(0)! - 0x1f1e6 + 0x61),
    ).join('');
  }

  // England, Scotland and Wales use Unicode tag sequences, not ISO country pairs.
  const subdivision = /^\u{1f3f4}\u{e0067}\u{e0062}([\u{e0061}-\u{e007a}]{3})\u{e007f}$/u.exec(flag)?.[1];
  if (subdivision) {
    return (
      'gb-' +
      Array.from(subdivision, (letter) =>
        String.fromCodePoint(letter.codePointAt(0)! - 0xe0000),
      ).join('')
    );
  }

  return undefined;
}

const teamFlags = new Map(
  [...TEAMS_2022, ...TEAMS_2026].map(({ code, flag }) => [code, getFlagCode(flag)]),
);

export const CountryFlag = memo(function CountryFlag({
  flag,
  teamCode,
  eager = false,
}: {
  flag?: string;
  teamCode?: string;
  eager?: boolean;
}) {
  const code = getFlagCode(flag) ?? (teamCode ? teamFlags.get(teamCode) : undefined);
  const icon = code
    ? (images['./flags/' + code + '.svg'] ?? images['./flags/' + code + '.webp'])
    : undefined;

  if (code && CSS_FLAGS.has(code)) {
    return <span className={'country-flag flag-' + code} aria-hidden="true" />;
  }
  if (!icon) return null;

  const isInlined = icon.startsWith('data:');
  return (
    <img
      className="country-flag"
      src={icon}
      alt=""
      width={32}
      height={24}
      loading={isInlined || eager ? undefined : 'lazy'}
      decoding="async"
    />
  );
});
