import { ArenaCardsMark } from './ArenaCardsMark';
import { MessageCircle, Paperclip } from 'lucide-react';
import { ALBUM_EDITION_SPECS } from './albums';
import { coverPhotos } from './coverPhotos';
import type { Edition } from './catalog';

/** Marca decorativa: não abre outra página, inclusive no canal de cópia. */
export function PanelBrand() {
  return <span className="panel-brand" aria-hidden="true"><ArenaCardsMark size={32}/>ArenaCards</span>;
}

export function StickerFan({ year = '2026' }: { year?: Edition }) {
  const images = year === '2018' ? [ALBUM_EDITION_SPECS[year].artwork] : coverPhotos(year, 'teams', 'BRA', 'all');
  return <span className="desk-fan" aria-hidden="true">
    {images.map(src => <img key={src} src={src} alt=""/>)}
  </span>;
}

export function FolderArt() {
  return <span className="attachment-folder" aria-hidden="true">
    <span className="folder-paper">Copa 2026<br/>BRA14<br/>ARG17</span>
    <StickerFan />
    <span className="folder-flap"><Paperclip size={24}/></span>
  </span>;
}

const wave = [8,14,10,20,28,12,22,34,19,10,18,25,32,21,10,14,8,15,29,40,24,14,22,16,8,15,21,14,8];
export function AudioWave() {
  return <span className="voice-wave" aria-hidden="true">
    {wave.map((height, i) => <i key={i} style={{ height }}/>)}
  </span>;
}

const van = new URL('./caminhao.svg', import.meta.url).href;
const bag = new URL('./sacola.svg', import.meta.url).href;
export function DeliveryArt({ kind }: { kind: 'later' | 'ship' | 'pickup' }) {
  return kind === 'later' ? <MessageCircle className="combine-icon" aria-hidden="true"/>
    : <img className="delivery-art" src={kind === 'ship' ? van : bag} alt="" />;
}
