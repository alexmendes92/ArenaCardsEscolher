import type { CSSProperties, SVGProps } from 'react';

export type ArenaCardsMarkVariant = 'color' | 'mono' | 'inverted';

export interface ArenaCardsMarkProps
  extends Omit<SVGProps<SVGSVGElement>, 'children' | 'width' | 'height'> {
  /**
   * Variante cromática oficial da marca ArenaCards (T2 v2):
   * - `color`: Verde Arena `#0F3527` + Ouro Cromo Oficial `#B67C10` (fundos claros)
   * - `mono`: Preto puro `#111111` (1-bit, impressão térmica 203 dpi e carimbos)
   * - `inverted`: Papel Luz `#F2F0E8` + Ouro Brilho `#E8C568` (fundos escuros Obsidiana / Verde Arena)
   */
  variant?: ArenaCardsMarkVariant;
  /** Largura e altura do símbolo quadrado (`viewBox="0 0 120 120"`). Padrão: `32`. */
  size?: number | string;
  /**
   * Título acessível opcional.
   * Quando omitido ou vazio, o SVG é marcado automaticamente como decorativo (`aria-hidden="true"`).
   */
  title?: string;
  className?: string;
  style?: CSSProperties;
}

const VARIANT_PALETTE: Record<ArenaCardsMarkVariant, { body: string; flap: string }> = {
  color: { body: '#0F3527', flap: '#B67C10' },
  mono: { body: '#111111', flap: '#111111' },
  inverted: { body: '#F2F0E8', flap: '#E8C568' },
};

// Geometria vetorial oficial T2 v2 copiada literalmente de arenacards-mark.svg
const MARK_BODY_PATH =
  'M 20.59 103.48 L 32.03 16.35 A 5 5 0 0 1 36.99 12 L 56 12 L 100 56 L 100 104 ' +
  'A 4 4 0 0 1 96 108 L 78 108 L 72 84 L 48 84 L 42 108 L 24.56 108 A 4 4 0 0 1 20.59 103.48 Z ' +
  'M 59.5 37 L 46.5 68 L 72.5 68 Z';

const MARK_FLAP_PATH = 'M 69 12 L 95 12 A 5 5 0 0 1 100 17 L 100 43 Z';

export function ArenaCardsMark({
  variant = 'color',
  size = 32,
  title,
  className,
  style,
  ...rest
}: ArenaCardsMarkProps) {
  const { body, flap } = VARIANT_PALETTE[variant];
  const cleanTitle = title?.trim();
  const isDecorative = !cleanTitle;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      style={style}
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : cleanTitle}
      aria-hidden={isDecorative ? true : undefined}
      focusable="false"
      {...rest}
    >
      {cleanTitle ? <title>{cleanTitle}</title> : null}
      <path d={MARK_BODY_PATH} fill={body} fillRule="evenodd" />
      <path d={MARK_FLAP_PATH} fill={flap} />
    </svg>
  );
}

export default ArenaCardsMark;
