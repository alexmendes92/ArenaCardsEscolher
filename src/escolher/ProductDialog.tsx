import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { PickerSticker } from './catalog';
import { displayName, stickerLabel } from './photos';
import { ItemPriceTag } from './PricesContext';
import { maxQuantity, type Selection } from './selection';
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
      {product && <ProductDialog product={product} current={selection[product.id] ?? 0}
        close={() => setProduct(null)} add={quantity => update(product.id, quantity)} />}
    </ProductContext.Provider>
  );
}

function ProductDialog({ product, current, close, add }: {
  product: PickerSticker;
  current: number;
  close: () => void;
  add: (quantity: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState(1);
  const { soldOut, known, condition } = availabilityFor(product);
  const remaining = maxQuantity - current;
  const name = displayName(product);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} className="purchase-dialog product-dialog" aria-labelledby="product-title"
      onClose={close} onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
      <article>
        <header>
          <strong>{stickerLabel(product)}</strong>
          <button type="button" aria-label="Fechar detalhes" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </header>
        <div className="product-preview">
          <StickerThumb sticker={product} sizes="320px" grid eager />
        </div>
        <h2 id="product-title">{name}</h2>
        <p>Copa {product.edition} · {categories[product.collection]} · {product.teamName}</p>
        {condition && <p>Condição: {condition}</p>}
        {known && <p>{soldOut ? 'Esgotado' : 'Disponível'}</p>}
        <ItemPriceTag itemId={product.id} quantity={amount} />
        {current > 0 && <p>Na sua lista: {current}</p>}
        <footer>
          <div className="single-quantity" role="group" aria-label="Quantidade a adicionar">
            <button type="button" aria-label="Diminuir quantidade" disabled={amount <= 1}
              onClick={() => setAmount(amount - 1)}><Minus size={18} /></button>
            <b aria-live="polite">{amount}</b>
            <button type="button" aria-label="Aumentar quantidade" disabled={soldOut || amount >= remaining}
              onClick={() => setAmount(amount + 1)}><Plus size={18} /></button>
          </div>
          <button type="button" className="primary" disabled={soldOut || amount > remaining} onClick={() => {
            dialog.current?.close();
            add(amount);
          }}>{soldOut ? 'Esgotado' : !remaining ? 'Limite atingido' : 'Adicionar à lista'}</button>
        </footer>
      </article>
    </dialog>
  );
}
