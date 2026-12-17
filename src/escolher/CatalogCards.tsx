import { availabilityFor } from './ProductDialog';
import { useProduct } from './ProductDialog';
import { memo } from 'react';
import { Check, Minus, Plus, Trash2 } from 'lucide-react';
import type { PickerSticker as StickerItem } from './catalog';
import { CountryFlag } from './CountryFlag';
import { getCountryStyle, getCountryTheme } from './country-themes';
import { displayName } from './photos';
import { ItemPriceTag } from './PricesContext';
import { maxQuantity, rarityLabel, type Selection } from './selection';
import { StickerPhoto } from './StickerPhoto';

export { buildRows, type RowItem } from './rows';

export function roleLabelFor(sticker: StickerItem, detailed = false) {
  if (sticker.isFoil) {
    if (/escudo/i.test(sticker.name)) return detailed ? 'Escudo · Brilhante' : 'Escudo';
    return 'Brilhante';
  }
  return /foto da sele/i.test(sticker.name) ? 'Equipe' : null;
}

type LegendRowProps = {
  variants: readonly StickerItem[];
  selection: Selection;
  update?: (id: string, delta: number) => void;
  paletteRow?: boolean;
};

function legendRowPropsEqual(prev: LegendRowProps, next: LegendRowProps) {
  if (
    prev.variants !== next.variants ||
    prev.update !== next.update ||
    prev.paletteRow !== next.paletteRow
  ) {
    return false;
  }
  if (prev.selection === next.selection) return true;
  for (const variant of next.variants) {
    if ((prev.selection[variant.id] ?? 0) !== (next.selection[variant.id] ?? 0)) {
      return false;
    }
  }
  return true;
}

export const LegendRow = memo(function LegendRow({
  variants,
  selection,
  update,
  paletteRow,
}: LegendRowProps) {
  const base = variants[0];
  const openProduct = useProduct();
  const name = displayName(base);
  const picked = variants.find((variant) => (selection[variant.id] ?? 0) > 0);
  const legendTheme = getCountryTheme(base.teamCode);
  const stockCode = base.aliases?.[0]?.split('-')[0];
  return (
    <li
      className={'sticker-row legend-row' + (legendTheme ? ' is-country' : '') + (picked ? ' is-selected' : '')}
      style={getCountryStyle(legendTheme)}
      data-palette-row={paletteRow ? '' : undefined}
    >
      <StickerPhoto sticker={picked ?? base} />
      <span className="sticker-detail">
        <span className="code legend">{base.code}{stockCode && stockCode !== base.code ? ' · ' + stockCode : ''}</span>
        <button type="button" className="product-open" aria-haspopup="dialog" onClick={() => openProduct(picked ?? base)}>
          <strong>{name}</strong></button>
        <small><CountryFlag flag={base.flag} teamCode={base.teamCode} /><span>{base.teamName}</span></small>
      </span>
      <div className="rarities" role="group" aria-label={'Cores de ' + name}>
        {variants.map((variant) => {
          const quantity = selection[variant.id] ?? 0;
          const rarity = variant.rarity ?? 'base';
          const color = rarityLabel(rarity);
          const { soldOut } = availabilityFor(variant);
          if (quantity > 0 && update) {
            return (
              <span key={variant.id} className={'rarity-group rarity-' + rarity}>
                <button type="button" className="rarity-group-toggle" aria-pressed={true}
                  onClick={() => openProduct(variant)}
                  aria-label={name + ' ' + color + (quantity > 1 ? ', ' + quantity + ' unidades' : '')}>
                  <i aria-hidden="true" />{color}
                </button>
                <button type="button" className="rarity-group-step"
                  onClick={() => update(variant.id, -1)}
                  aria-label={'Remover uma ' + name + ' ' + color}>
                  {quantity === 1 ? <Trash2 size={14} aria-hidden="true" /> : <Minus size={15} aria-hidden="true" />}
                </button>
                <span className="rarity-group-qty" aria-label={'Quantidade: ' + quantity}>{quantity}</span>
                <button type="button" className="rarity-group-step"
                  disabled={soldOut || quantity >= maxQuantity}
                  onClick={() => update(variant.id, 1)}
                  aria-label={'Adicionar mais uma ' + name + ' ' + color}>
                  <Plus size={15} aria-hidden="true" />
                </button>
              </span>
            );
          }
          return (
            <button key={variant.id} type="button" className={'rarity rarity-' + rarity}
              aria-pressed={quantity > 0} disabled={soldOut && !quantity}
              onClick={() => update && !quantity ? update(variant.id, 1) : openProduct(variant)}
              aria-label={(soldOut ? 'Esgotado: ' : update ? 'Adicionar ' : 'Ver detalhes de ') + name + ' ' + color}>
              <i aria-hidden="true" />{color}
              <ItemPriceTag itemId={variant.id} variant="pill" />
              {quantity > 0 && <b aria-hidden="true">{quantity > 1 ? '×' + quantity : <Check size={12} strokeWidth={3} />}</b>}
            </button>
          );
        })}
      </div>
    </li>
  );
}, legendRowPropsEqual);
