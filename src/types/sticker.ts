export type StickerType = 'comum' | 'foil' | 'coca' | 'legend' | 'especial';

export type CopaEdition = '2026' | '2022';

export type LegendRarity = 'base' | 'bordo' | 'bronze' | 'prata' | 'ouro';

export interface StickerItem {
  id: string; // Ex: "2026-BRA1", "2026-FWC2", "2026-CC1"
  code: string; // Ex: "BRA1", "FWC2", "CC1", "LM"
  name: string; // Nome do jogador ou item
  teamCode: string; // Ex: "BRA", "ARG", "FWC", "CC", "LEG"
  teamName: string; // Ex: "Brasil", "Especiais FIFA"
  edition: CopaEdition;
  number: number; // 0, 1..20, ou índice
  type: StickerType;
  isFoil: boolean;
  basePrice: number; // Preço unitário de tabela ArenaCards
  rackCoordinate?: string; // Coordenada de gaveteiro físico, ex: "L1-C3"
  flag?: string; // Emoji de bandeira
  rarity?: LegendRarity; // Se for Legend
}

export interface SelectedSticker {
  sticker: StickerItem;
  quantity: number;
  rarity?: LegendRarity;
  unitPrice: number;
}

export interface QuoteBreakdown {
  totalCount: number;
  uniqueCount: number;
  comunsCount: number;
  foilsCount: number;
  cocaCount: number;
  legendsCount: number;
  subtotalBalcao: number;
  mlPriceCharged: number;
  mlCommission: number;
  mlFixedFee: number;
  mlFreeShipping: number;
  mlNetReceived: number;
  whatsappSavings: number;
  shippingOption: 'carta' | 'pac' | 'sedex' | 'retirada' | 'gratis';
  shippingCost: number;
  totalWhatsapp: number;
}

export interface TeamGroup {
  code: string;
  name: string;
  flag: string;
  rackCoordinate: string; // Ex: "L1-C3"
  line: number; // 1 a 6
  column: number; // 1 a 8
  stickers: StickerItem[];
}
