import { useProduct, availabilityFor } from './ProductDialog';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { AlertTriangle, Minus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { PickerSticker as StickerItem } from './catalog';
import { CountryFlag } from './CountryFlag';
import { displayName, stickerLabel } from './photos';
import { ItemPriceTag } from './PricesContext';
import { maxQuantity, rarityLabel } from './selection';
import type { SelectionEntry } from './selection';
import { StickerPhoto } from './StickerPhoto';

export type Step = 1 | 2 | 3;

export function useScoreDirection(value: number): 'up' | 'down' | undefined {
  const [state, setState] = useState<{ value: number; dir?: 'up' | 'down' }>({ value });
  if (state.value !== value) {
    const nextDir = value > state.value ? 'up' : 'down';
    setState({ value, dir: nextDir });
    return nextDir;
  }
  return state.dir;
}

/** Retorna true apenas na transição desmarcado -> marcado para o mesmo item (evita reanimação no mount). */
export function useJustSelected(selected: boolean, itemKey?: string): boolean {
  const [state, setState] = useState<{ selected: boolean; itemKey?: string; fresh: boolean }>({
    selected,
    itemKey,
    fresh: false,
  });
  if (state.itemKey !== itemKey) {
    setState({ selected, itemKey, fresh: false });
    return false;
  }
  if (state.selected !== selected) {
    setState({ selected, itemKey, fresh: selected });
    return selected;
  }
  return state.fresh;
}

/** Atualiza --foil-x/--foil-y via rAF no card sob o cursor sem causar re-render do React. */
export function useFoilPointer<T extends HTMLElement>(selector: string) {
  const rafRef = useRef(0);
  const activeRef = useRef<HTMLElement | null>(null);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  function onPointerMove(event: PointerEvent<T>) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = (event.target as HTMLElement | null)?.closest<HTMLElement>(selector) ?? null;
    if (activeRef.current && activeRef.current !== card) {
      delete activeRef.current.dataset.foil;
    }
    activeRef.current = card;
    if (!card) return;
    const { clientX, clientY } = event;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      card.style.setProperty('--foil-x', x.toFixed(3));
      card.style.setProperty('--foil-y', y.toFixed(3));
      card.dataset.foil = '1';
    });
  }

  function onPointerLeave() {
    cancelAnimationFrame(rafRef.current);
    if (activeRef.current) {
      delete activeRef.current.dataset.foil;
      activeRef.current = null;
    }
  }

  return { onPointerMove, onPointerLeave };
}


export function plural(count: number, one: string, many: string) {
  return count + ' ' + (count === 1 ? one : many);
}

export function formatEditionList(entries: SelectionEntry[]) {
  const years = [...new Set(entries.map(({ sticker }) => sticker.edition))]
    .sort((a, b) => Number(b) - Number(a))
    .map((year) => 'Copa ' + year);
  if (years.length <= 1) return years[0] ?? '';
  if (years.length === 2) return years[0] + ' e ' + years[1];
  return years.slice(0, -1).join(', ') + ' e ' + years.at(-1);
}

export function groupEntries(entries: SelectionEntry[]) {
  const groups = new Map<string, { title: string; edition: string; flag?: string; teamCode: string; items: SelectionEntry[] }>();
  for (const entry of entries) {
    const isCountryGroup = entry.sticker.collection === 'teams' || entry.sticker.collection === 'legends';
    const key = entry.sticker.edition + '|' + entry.sticker.teamName;
    const group = groups.get(key) ?? {
      title: entry.sticker.teamName,
      edition: entry.sticker.edition,
      flag: isCountryGroup ? entry.sticker.flag : undefined,
      teamCode: isCountryGroup ? entry.sticker.teamCode : '',
      items: [],
    };
    group.items.push(entry);
    groups.set(key, group);
  }
  return [...groups.values()];
}

export function StickerRow({ sticker, quantity, update, owned, showTeam = true, showEdition, paletteRow }: {
  sticker: StickerItem;
  quantity: number;
  update: (id: string, delta: number) => void;
  owned?: boolean;
  showTeam?: boolean;
  showEdition?: boolean;
  paletteRow?: boolean;
}) {
  const openProduct = useProduct();
  const label = stickerLabel(sticker) + ' · ' + displayName(sticker);
  const soldOut = availabilityFor(sticker).soldOut;
  const marker = sticker.type === 'legend' ? 'legend' : sticker.isFoil ? 'special' : '';
  const meta = [
    owned ? 'Já colada' : '',
    showEdition ? 'Copa ' + sticker.edition : '',
    showTeam ? sticker.teamName : '',
    !paletteRow && sticker.rarity ? rarityLabel(sticker.rarity) : '',
  ].filter(Boolean).join(' · ');

  return (
    <li className={'sticker-row' + (quantity > 0 ? ' is-selected' : '')} data-palette-row={paletteRow ? '' : undefined}
      data-preview-id={paletteRow ? sticker.id : undefined}>
      <StickerPhoto sticker={sticker} />
      <span className="sticker-detail">
        <span className={'code ' + marker}>{sticker.code}
          {paletteRow && sticker.type === 'legend' && ' · ' + rarityLabel(sticker.rarity ?? 'base')}
        </span>
        <button type="button" className="product-open" aria-haspopup="dialog" aria-label={'Ver detalhes de ' + label}
          onClick={() => openProduct(sticker)}><strong>{displayName(sticker)}</strong></button>
        {soldOut && <span className="stock-label">Esgotado</span>}
        {meta && <small>
          {showTeam && <CountryFlag flag={sticker.flag} teamCode={sticker.teamCode} />}
          <span>{meta}</span>
        </small>}
        <ItemPriceTag itemId={sticker.id} quantity={quantity > 1 ? quantity : 1} variant="inline" />
      </span>
      <div className={'quantity' + (quantity > 0 ? ' has-quantity' : '')}>
        {quantity > 0 && <>
          <button
            type="button"
            onClick={() => update(sticker.id, -1)}
            aria-label={quantity === 1 ? 'Remover ' + label + ' da lista' : 'Diminuir quantidade de ' + label}
          >
            {quantity === 1 ? <Trash2 size={16} aria-hidden="true" /> : <Minus size={17} aria-hidden="true" />}
          </button>
          <span>
            <span className="sr-only">Quantidade: </span>
            {quantity}
          </span>
        </>}
        <button
          type="button"
          onClick={() => update(sticker.id, 1)}
          disabled={soldOut || quantity >= maxQuantity}
          aria-label={quantity > 0 ? 'Aumentar quantidade de ' + label : 'Adicionar ' + label}
        >
          <Plus size={19} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export function StorageBadge({ storageOk, savedLabel = 'Salvo automaticamente' }: {
  storageOk: boolean;
  savedLabel?: string;
}) {
  if (storageOk) {
    return (
      <span className="storage-badge is-saved">
        <ShieldCheck size={15} aria-hidden="true" />
        <span>{savedLabel}</span>
      </span>
    );
  }
  return (
    <span className="storage-badge is-temp" role="status">
      <AlertTriangle size={15} aria-hidden="true" />
      <span>Modo temporário: copie sua lista antes de sair desta página.</span>
    </span>
  );
}

export function ClearListControl({
  contents,
  triggerLabel = 'Limpar lista',
  triggerClassName = 'text-button clear',
  onClear,
}: {
  contents: string;
  triggerLabel?: string;
  triggerClassName?: string;
  onClear: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={triggerClassName} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Trash2 size={16} aria-hidden="true" /> {triggerLabel}
      </button>
      <dialog className="purchase-dialog clear-modal" ref={dialog} aria-label="Limpar sua lista?">
        <h2>Limpar sua lista?</h2>
        <p>{contents}</p>
        <div className="clear-confirm-actions">
          <button type="button" className="secondary" onClick={() => dialog.current?.close()}>Cancelar</button>
          <button type="button" className="danger" onClick={() => { dialog.current?.close(); onClear(); }}>Sim, limpar tudo</button>
        </div>
      </dialog>
    </>
  );
}
