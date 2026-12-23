import { PanelBrand } from './CollectionArt';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Minus, Plus, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ALBUM_EDITION_SPECS, getAlbumProductById } from './albums';
import { getLegendsForPicker, type PickerSticker } from './catalog';
import { CountryFlag } from './CountryFlag';
import { displayName, stickerLabel } from './photos';
import { ItemPriceTag } from './PricesContext';
import { maxQuantity, rarityLabel, type Selection } from './selection';
import { StickerThumb } from './StickerPhoto';

const ProductContext = createContext<(item: PickerSticker) => void>(() => {});
export const useProduct = () => useContext(ProductContext);

type ProductFacts = { stock?: number; condition?: string };

export function availabilityFor(item: PickerSticker & ProductFacts) {
  // TODO: integrar estoque público por edição, código e variante quando o catálogo oferecer o dado.
  const known = typeof item.stock === 'number' && Number.isInteger(item.stock) && item.stock >= 0;
  // TODO: integrar condição por exemplar quando houver informação verificada na origem.
  return { soldOut: known && item.stock === 0, known, condition: item.condition?.trim() };
}

const categories = { teams: 'Seleções', specials: 'Especiais', legends: 'Legends', coca: 'Coca-Cola', albums: 'Álbuns' };

export function ProductProvider({ children, selection, update }: {
  children: ReactNode;
  selection: Selection;
  update: (id: string, delta: number) => void;
}) {
  const [product, setProduct] = useState<PickerSticker | null>(null);
  return (
    <ProductContext.Provider value={setProduct}>
      {children}
      {product && <ProductDialog product={product} selection={selection}
        close={() => setProduct(null)} update={update} />}
    </ProductContext.Provider>
  );
}

function ProductDialog({ product, selection, close, update }: {
  product: PickerSticker;
  selection: Selection;
  close: () => void;
  update: (id: string, delta: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [activeProduct, setActiveProduct] = useState(product);
  const [prevProduct, setPrevProduct] = useState(product);
  const [crop, setCrop] = useState(0);
  const zoom = crop !== 0;
  const setZoom = (value: boolean) => setCrop(value ? 1 : 0);
  const [amount, setAmount] = useState(1);
  if (product !== prevProduct) {
    setZoom(false);
    setPrevProduct(product);
    setActiveProduct(product);
    setAmount(1);
  }
  const current = selection[activeProduct.id] ?? 0;
  const { soldOut, known, condition } = availabilityFor(activeProduct);
  const remaining = Math.max(0, maxQuantity - current);
  const name = displayName(activeProduct);
  const legendVariants = useMemo(
    () => (activeProduct.collection === 'legends'
      ? getLegendsForPicker(activeProduct.edition).filter((item) => item.code === activeProduct.code)
      : []),
    [activeProduct.collection, activeProduct.edition, activeProduct.code],
  );
  const albumProduct = getAlbumProductById(activeProduct.id);
  const isShowcase = activeProduct.collection === 'legends' || activeProduct.isFoil;
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} className="purchase-dialog product-dialog" aria-labelledby="product-title"
      onClose={close} onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
      <article data-finish={activeProduct.rarity}>
        <header>
          <PanelBrand/>
          <div className="product-head-meta">
            <span className="product-edition-badge">Copa {activeProduct.edition}</span>
            <strong>{stickerLabel(activeProduct)}</strong>
          </div>
          <button type="button" aria-label="Fechar detalhes" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </header>
        <div className="product-cover">
          <div className="cover-caption">
            <small>Detalhes · {activeProduct.collection === 'legends' ? 'Legend' : categories[activeProduct.collection]} {activeProduct.edition}</small>
            <h2 id="product-title">{name}</h2>
          </div>
          <div className="product-preview" data-focus={crop} data-zoom={zoom} data-rarity={activeProduct.rarity} data-showcase={isShowcase ? 'true' : undefined}>
            <StickerThumb sticker={activeProduct} sizes={zoom ? '568px' : '320px'} grid eager />
            {(activeProduct.edition !== '2018' || albumProduct) && <button type="button" className="product-lens"
              onClick={() => setZoom(!zoom)} aria-pressed={zoom} aria-label={zoom ? 'Reduzir foto' : 'Ampliar foto'}>
              {zoom ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
            </button>}
          </div>
        </div>
        {activeProduct.edition !== '2018' && !albumProduct && <div className="desk-options photo-crops" role="group" aria-label="Área da figurinha">
          {['Inteira',activeProduct.collection === 'legends' || activeProduct.collection === 'teams' ? 'Rosto' : 'Centro','Rodapé'].map((label,i) =>
            <button key={i} aria-pressed={crop === i} onClick={() => setCrop(i)}>{label}</button>)}
        </div>}
        <p className="product-meta">
          {activeProduct.collection !== 'albums' && <CountryFlag flag={activeProduct.flag} teamCode={activeProduct.teamCode} />}
          <span>Copa {activeProduct.edition} · {categories[activeProduct.collection]} · {activeProduct.teamName}</span>
        </p>
        {legendVariants.length > 1 && (
          <div className="product-variants" role="group" aria-label="Versão da Legend">
            {legendVariants.map((variant) => {
              const vQty = selection[variant.id] ?? 0;
              const vColor = rarityLabel(variant.rarity ?? 'base');
              const selected = variant.id === activeProduct.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  className="product-variant"
                  data-rarity={variant.rarity ?? 'base'}
                  aria-pressed={selected}
                  onClick={() => {
                    if (!selected) {
                      setZoom(false);
                      setActiveProduct(variant);
                      setAmount(1);
                    }
                  }}
                >
                  <i className="product-variant-dot" aria-hidden="true" />
                  <span>{vColor}</span>
                  {vQty > 0 && (
                    <b aria-label={vQty + ' na lista'}>
                      {vQty > 1 ? '×' + vQty : <Check size={12} strokeWidth={3} aria-hidden="true" />}
                    </b>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {albumProduct && (
          <div className="product-receipt">
            <strong>O que vem neste item{amount > 1 ? ' (×' + amount + ')' : ''}</strong>
            <ul>
              {albumProduct.highlights.map((line) => <li key={line}>{line}</li>)}
              {amount > 1 && albumProduct.includesStickers && (
                <li>Total selecionado: {amount * albumProduct.stickerCount} figurinhas da coleção principal</li>
              )}
            </ul>
            <small>{ALBUM_EDITION_SPECS[albumProduct.edition].extrasNote}</small>
          </div>
        )}
        {condition && <p>Condição: {condition}</p>}
        {known && <p>{soldOut ? 'Esgotado' : 'Disponível'}</p>}
        <ItemPriceTag itemId={activeProduct.id} quantity={amount} />
        {current > 0 && (
          <p className="product-in-list">
            Na sua lista: <strong>{current}</strong> · Restam até {remaining}
          </p>
        )}
        <footer>
          <div className="single-quantity" role="group" aria-label="Quantidade a adicionar">
            <button type="button" aria-label="Diminuir quantidade" disabled={amount <= 1}
              onClick={() => setAmount(amount - 1)}><Minus size={18} /></button>
            <b aria-live="polite">{amount}</b>
            <button type="button" aria-label="Aumentar quantidade" disabled={soldOut || amount >= remaining}
              onClick={() => setAmount(amount + 1)}><Plus size={18} /></button>
          </div>
          <button type="button" className="primary" disabled={soldOut || remaining <= 0 || amount > remaining} onClick={() => {
            dialog.current?.close();
            update(activeProduct.id, amount);
          }}>{soldOut ? 'Esgotado' : !remaining ? 'Limite atingido' : legendVariants.length > 1 ? 'Adicionar · ' + rarityLabel(activeProduct.rarity ?? 'base') : 'Adicionar à lista'}</button>
        </footer>
      </article>
    </dialog>
  );
}
