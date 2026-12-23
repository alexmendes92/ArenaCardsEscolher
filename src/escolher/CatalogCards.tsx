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
import { StickerPhoto, StickerThumb } from './StickerPhoto';
import { useJustSelected } from './shared';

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
  gallery?: boolean;
  onComplete?: (ids: string[]) => void;
};

function legendRowPropsEqual(prev: LegendRowProps, next: LegendRowProps) {
  if (
    prev.variants !== next.variants ||
    prev.update !== next.update ||
    prev.gallery !== next.gallery ||
    prev.onComplete !== next.onComplete ||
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

function LegendChoice({ sticker, quantity, update, quickPick }: {
  quickPick: boolean;
  sticker: StickerItem;
  quantity: number;
  update: (id: string, delta: number) => void;
}) {
  const openProduct = useProduct();
  const justSelected = useJustSelected(quantity > 0, sticker.id);
  const { soldOut } = availabilityFor(sticker);
  const color = rarityLabel(sticker.rarity ?? 'base');
  const label = displayName(sticker) + ' ' + color;
  return (
    <div className="legend-choice" data-preview-id={sticker.id} data-rarity={sticker.rarity ?? 'base'} data-selected={quantity > 0} data-just-selected={justSelected}>
      <button type="button" className="legend-preview" aria-haspopup={quickPick ? undefined : 'dialog'}
        aria-pressed={quickPick ? quantity > 0 : undefined} disabled={quickPick && soldOut && !quantity}
        aria-label={(quickPick ? 'Marcar ' : 'Ver detalhes de ') + label + (quantity ? ', na lista: ' + quantity : '')}
        onClick={() => quickPick ? update(sticker.id, quantity ? -1 : 1) : openProduct(sticker)}>
        <StickerThumb sticker={sticker} grid sizes="(max-width: 480px) 100px, 180px" />
        {quantity > 0 && <span className="legend-count"><Check size={14} strokeWidth={3} />{quantity}</span>}
      </button>
      <strong><i className="legend-tone-dot" aria-hidden="true" />{color}</strong>
      {soldOut ? <span className="stock-label">Esgotado</span> : <ItemPriceTag itemId={sticker.id} variant="pill" />}
      <div className="legend-adjust">
        {quantity > 0 && (
          <button type="button" aria-label={'Remover uma ' + label} onClick={() => update(sticker.id, -1)}>
            <Minus size={20} />
          </button>
        )}
        <button type="button" aria-label={(quantity ? 'Adicionar mais uma ' : 'Adicionar ') + label}
          disabled={soldOut || quantity >= maxQuantity} onClick={() => update(sticker.id, 1)}>
          <Plus size={20} />
        </button>
      </div>
    </div>
  );
}

export const LegendRow = memo(function LegendRow({
  variants,
  selection,
  update,
  paletteRow,
  gallery,
  onComplete,
}: LegendRowProps) {
  const base = variants[0];
  const openProduct = useProduct();
  const name = displayName(base);
  let picked: StickerItem | undefined;
  for (let i = variants.length - 1; i >= 0; i -= 1) {
    if ((selection[variants[i].id] ?? 0) > 0) {
      picked = variants[i];
      break;
    }
  }
  const legendTheme = getCountryTheme(base.teamCode);
  const stockCode = base.aliases?.[0]?.split('-')[0];
  if (gallery && update) {
    const missing = variants.filter(item => !selection[item.id] && !availabilityFor(item).soldOut);
    return (
      <li className="legend-gallery" data-variants={variants.length} data-palette-row={paletteRow ? '' : undefined}>
        <div className="legend-heading" data-preview-id={(picked ?? base).id}>
          <div>
            <button type="button" aria-haspopup="dialog" onClick={() => openProduct(picked ?? base)}>{name}</button>
            <small><CountryFlag flag={base.flag} teamCode={base.teamCode} />{base.teamName}
              {picked && <b className="legend-picked">{variants.filter(item => selection[item.id]).length}/{variants.length} na lista</b>}
            </small>
          </div>
          <span className="code legend">{base.code}{stockCode && stockCode !== base.code ? ' · ' + stockCode : ''}</span>
        </div>
        <div className="legend-options" role="group" aria-label={'Cores de ' + name}>
          {variants.map(sticker => (
            <LegendChoice key={sticker.id} sticker={sticker} quantity={selection[sticker.id] ?? 0} update={update} quickPick={!paletteRow} />
          ))}
        </div>
        {onComplete && <div className="series-cta">
          <div aria-hidden="true">{variants.map(item => <i key={item.id} data-rarity={item.rarity} data-in={!!selection[item.id]}/>)}</div>
          <p>{variants.filter(item => selection[item.id]).length} de {variants.length} versões na lista</p>
          <button className="primary" disabled={!missing.length} onClick={() => onComplete(missing.map(item => item.id))}>
            {missing.length ? 'Incluir ' + missing.length + (missing.length === 1 ? ' versão' : ' versões') + ' +' : 'Sem versões disponíveis para incluir'}
          </button>
        </div>}
      </li>
    );
  }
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
