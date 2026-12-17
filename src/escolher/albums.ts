import type { Edition, PickerSticker } from './catalog';

export type AlbumCategory = 'complete' | 'empty';
export type AlbumCoverFinish = 'dura' | 'brochura' | 'ouro' | 'prata' | 'kit';
export type AlbumCollection = 'albums';

/**
 * Item de catálogo compatível com `PickerSticker` (quando `Collection` incluir `'albums'`),
 * mantendo `type: 'especial'` para não alterar o contrato do catálogo.
 */
export type AlbumCatalogItem = Omit<PickerSticker, 'collection'> & {
  collection: AlbumCollection;
};

export interface AlbumEditionSpec {
  edition: Edition;
  label: string;
  hosts: string;
  shortHosts: string;
  teamsCount: number;
  stickerCount: number;
  extrasNote: string;
  artwork: string;
}

export interface AlbumProduct {
  id: string;
  code: string;
  edition: Edition;
  category: AlbumCategory;
  finish: AlbumCoverFinish;
  order: number;
  shortTitle: string;
  /** Nome completo usado na lista de cotação exportada (`formatRequest`) e no resumo do pedido. */
  fullName: string;
  subtitle: string;
  badge: string;
  coverLabel: string;
  includesAlbum: boolean;
  includesStickers: boolean;
  stickerCount: number;
  featured?: boolean;
  highlights: readonly string[];
  artwork: string;
  item: AlbumCatalogItem;
}

export const ALBUM_EDITIONS: readonly Edition[] = ['2026', '2022', '2018'];
export const ALBUM_TEAM_CODE = 'ALB';
export const ALBUM_TEAM_NAME = 'Álbuns e Coleções';

/**
 * Especificações verificadas a partir do catálogo oficial de cada edição (`catalog.generated.json` e `src/data/*`):
 * - 2026: 48 seleções × 20 (960) + 00 + FWC1..FWC19 (20) = 980 figurinhas da coleção principal.
 * - 2022: 32 seleções × 20 (640) + 00 + FWC1..FWC29 (30) = 670 figurinhas da coleção principal.
 * - 2018: numeração oficial 00 a 681 = 682 figurinhas da coleção principal.
 */
export const ALBUM_EDITION_SPECS: Record<Edition, AlbumEditionSpec> = {
  '2026': {
    edition: '2026',
    label: 'Copa 2026',
    hosts: 'Canadá · México · EUA',
    shortHosts: 'EUA · MEX · CAN',
    teamsCount: 48,
    stickerCount: 980,
    extrasNote:
      'Figurinhas Coca-Cola (CC1–CC14) e Extra Stickers Legends são cotadas à parte — você pode incluí-las na mesma lista pelas abas acima.',
    artwork: new URL('./album-2026.webp', import.meta.url).href,
  },
  '2022': {
    edition: '2022',
    label: 'Copa 2022',
    hosts: 'Catar',
    shortHosts: 'Catar',
    teamsCount: 32,
    stickerCount: 670,
    extrasNote:
      'Figurinhas Coca-Cola (C1–C8) e Extra Stickers Legends são cotadas à parte — você pode incluí-las na mesma lista pelas abas acima.',
    artwork: new URL('./album-2022.webp', import.meta.url).href,
  },
  '2018': {
    edition: '2018',
    label: 'Copa 2018',
    hosts: 'Rússia',
    shortHosts: 'Rússia',
    teamsCount: 32,
    stickerCount: 682,
    extrasNote:
      'Figurinhas de atualização (*x) e séries promocionais regionais são cotadas à parte.',
    artwork: new URL('./album-2018.webp', import.meta.url).href,
  },
};

function makeProduct(
  spec: AlbumEditionSpec,
  def: Omit<AlbumProduct, 'id' | 'edition' | 'stickerCount' | 'artwork' | 'item'> & {
    isFoil: boolean;
    alternateName: string;
  },
): AlbumProduct {
  const id = spec.edition + '-' + def.code;
  const compactAlias = def.code.replace(/-/g, '');
  const item: AlbumCatalogItem = {
    id,
    code: def.code,
    name: def.fullName,
    teamCode: ALBUM_TEAM_CODE,
    teamName: ALBUM_TEAM_NAME,
    edition: spec.edition,
    number: def.order,
    type: 'especial',
    isFoil: def.isFoil,
    collection: 'albums',
    aliases: compactAlias !== def.code ? [compactAlias] : undefined,
    alternateName: def.alternateName,
  };

  return {
    id,
    code: def.code,
    edition: spec.edition,
    category: def.category,
    finish: def.finish,
    order: def.order,
    shortTitle: def.shortTitle,
    fullName: def.fullName,
    subtitle: def.subtitle,
    badge: def.badge,
    coverLabel: def.coverLabel,
    includesAlbum: def.includesAlbum,
    includesStickers: def.includesStickers,
    stickerCount: spec.stickerCount,
    featured: def.featured,
    highlights: def.highlights,
    artwork: def.finish === 'kit' ? new URL('./kit-cromos.svg', import.meta.url).href
      : def.finish === 'ouro' ? new URL('./album-2026-ouro.webp', import.meta.url).href
      : def.finish === 'prata' ? new URL('./album-2026-prata.webp', import.meta.url).href
      : spec.artwork,
    item,
  };
}

function buildEditionProducts(edition: Edition): readonly AlbumProduct[] {
  const spec = ALBUM_EDITION_SPECS[edition];
  const { stickerCount, teamsCount } = spec;

  const products: AlbumProduct[] = [
    makeProduct(spec, {
      code: 'COMP-DURA',
      category: 'complete',
      finish: 'dura',
      order: 1,
      featured: true,
      shortTitle: 'Álbum Completo · Capa Dura',
      fullName: `Álbum Completo Capa Dura (álbum + ${stickerCount} figurinhas soltas)`,
      subtitle: `Álbum Capa Dura oficial Panini + todas as ${stickerCount} figurinhas para colar.`,
      badge: 'Mais procurado',
      coverLabel: 'Capa dura',
      includesAlbum: true,
      includesStickers: true,
      isFoil: true,
      alternateName: `Álbum completo capa dura coleção completa todas as ${stickerCount} figurinhas soltas para colar`,
      highlights: [
        `1 álbum oficial Panini Copa ${edition} em Capa Dura`,
        `Todas as ${stickerCount} figurinhas da coleção principal, sem repetidas`,
        '100% soltas e conferidas, prontas para você colar',
        'Embalagem rígida anti-dobra para colecionador',
      ],
    }),
    makeProduct(spec, {
      code: 'COMP-MOLE',
      category: 'complete',
      finish: 'brochura',
      order: 2,
      shortTitle: 'Álbum Completo · Capa Brochura',
      fullName: `Álbum Completo Capa Brochura (álbum + ${stickerCount} figurinhas soltas)`,
      subtitle: `Álbum Brochura (capa mole) + todas as ${stickerCount} figurinhas para colar.`,
      badge: 'Coleção completa',
      coverLabel: 'Capa brochura',
      includesAlbum: true,
      includesStickers: true,
      isFoil: true,
      alternateName: `Álbum completo capa mole brochura coleção completa todas as ${stickerCount} figurinhas soltas para colar`,
      highlights: [
        `1 álbum oficial Panini Copa ${edition} Capa Brochura (mole)`,
        `Todas as ${stickerCount} figurinhas da coleção principal, sem repetidas`,
        '100% soltas e conferidas, prontas para você colar',
        'Embalagem rígida anti-dobra para colecionador',
      ],
    }),
    makeProduct(spec, {
      code: 'KIT-COMP',
      category: 'complete',
      finish: 'kit',
      order: 3,
      shortTitle: 'Kit Completo de Figurinhas',
      fullName: `Kit Completo de Figurinhas (${stickerCount} figurinhas soltas, sem álbum)`,
      subtitle: `Todas as ${stickerCount} figurinhas soltas para quem já possui o álbum.`,
      badge: 'Sem álbum',
      coverLabel: `${stickerCount} figurinhas`,
      includesAlbum: false,
      includesStickers: true,
      isFoil: true,
      alternateName: `Kit completo todas as ${stickerCount} figurinhas soltas sem álbum coleção completa`,
      highlights: [
        `Todas as ${stickerCount} figurinhas da coleção principal, sem repetidas`,
        `Inclui escudos brilhantes, especiais FIFA e todas as ${teamsCount} seleções`,
        'Não acompanha álbum vazio — ideal para quem já tem a capa',
        'Separadas e conferidas em embalagem rígida',
      ],
    }),
    makeProduct(spec, {
      code: 'ALB-DURA',
      category: 'empty',
      finish: 'dura',
      order: 4,
      shortTitle: 'Álbum Vazio · Capa Dura',
      fullName: 'Álbum Vazio Capa Dura Oficial Panini',
      subtitle: 'Livro ilustrado oficial em capa rígida, sem figurinhas.',
      badge: 'Capa dura',
      coverLabel: 'Sem figurinhas',
      includesAlbum: true,
      includesStickers: false,
      isFoil: false,
      alternateName: 'Álbum vazio avulso capa dura clássica sem figurinhas Panini',
      highlights: [
        `Álbum oficial Panini Copa ${edition} vazio (sem figurinhas)`,
        'Acabamento rígido de alta durabilidade para colecionador',
        `Espaço para as ${stickerCount} figurinhas da coleção principal`,
      ],
    }),
    makeProduct(spec, {
      code: 'ALB-MOLE',
      category: 'empty',
      finish: 'brochura',
      order: 5,
      shortTitle: 'Álbum Vazio · Capa Brochura',
      fullName: 'Álbum Vazio Capa Brochura (Mole) Oficial Panini',
      subtitle: 'Versão tradicional em capa cartão flexível, sem figurinhas.',
      badge: 'Clássico',
      coverLabel: 'Sem figurinhas',
      includesAlbum: true,
      includesStickers: false,
      isFoil: false,
      alternateName: 'Álbum vazio avulso capa mole capa cartão brochura sem figurinhas Panini',
      highlights: [
        `Álbum oficial Panini Copa ${edition} vazio (sem figurinhas)`,
        'Capa cartão flexível tradicional e leve',
        `Espaço para as ${stickerCount} figurinhas da coleção principal`,
      ],
    }),
  ];

  // Edições metálicas oficiais da Copa 2026 presentes no catálogo comercial ArenaCards.
  if (edition === '2026') {
    products.push(
      makeProduct(spec, {
        code: 'ALB-OURO',
        category: 'empty',
        finish: 'ouro',
        order: 6,
        shortTitle: 'Álbum Vazio · Capa Dura Ouro',
        fullName: 'Álbum Vazio Capa Dura Ouro Premium Panini',
        subtitle: 'Edição especial metalizada dourada em capa rígida, sem figurinhas.',
        badge: 'Edição Ouro',
        coverLabel: 'Capa dura ouro',
        includesAlbum: true,
        includesStickers: false,
        isFoil: true,
        alternateName: 'Álbum vazio capa dura ouro dourado dourada edição especial premium Panini',
        highlights: [
          'Álbum oficial Panini Copa 2026 Capa Dura Ouro (vazio)',
          'Acabamento dourado metalizado de colecionador',
          `Espaço para as ${stickerCount} figurinhas da coleção principal`,
        ],
      }),
      makeProduct(spec, {
        code: 'ALB-PRATA',
        category: 'empty',
        finish: 'prata',
        order: 7,
        shortTitle: 'Álbum Vazio · Capa Dura Prata',
        fullName: 'Álbum Vazio Capa Dura Prata Especial Panini',
        subtitle: 'Edição especial metalizada prateada em capa rígida, sem figurinhas.',
        badge: 'Edição Prata',
        coverLabel: 'Capa dura prata',
        includesAlbum: true,
        includesStickers: false,
        isFoil: true,
        alternateName: 'Álbum vazio capa dura prata prateada edição especial Panini',
        highlights: [
          'Álbum oficial Panini Copa 2026 Capa Dura Prata (vazio)',
          'Acabamento prateado metalizado de colecionador',
          `Espaço para as ${stickerCount} figurinhas da coleção principal`,
        ],
      }),
    );
  }

  return products;
}

export const ALBUM_PRODUCTS_BY_EDITION: Record<Edition, readonly AlbumProduct[]> = {
  '2026': buildEditionProducts('2026'),
  '2022': buildEditionProducts('2022'),
  '2018': buildEditionProducts('2018'),
};

export const ALL_ALBUM_PRODUCTS: readonly AlbumProduct[] = ALBUM_EDITIONS.flatMap(
  (edition) => ALBUM_PRODUCTS_BY_EDITION[edition],
);

export const ALBUM_CATALOG_ITEMS: readonly AlbumCatalogItem[] = ALL_ALBUM_PRODUCTS.map(
  (product) => product.item,
);

export const albumProductsById: ReadonlyMap<string, AlbumProduct> = new Map(
  ALL_ALBUM_PRODUCTS.map((product) => [product.id, product]),
);

const productsByEditionAndCode = new Map<string, AlbumProduct>();
for (const product of ALL_ALBUM_PRODUCTS) {
  const key = product.edition + ':' + product.code.toUpperCase();
  productsByEditionAndCode.set(key, product);
  productsByEditionAndCode.set(product.edition + ':' + product.code.replace(/-/g, '').toUpperCase(), product);
}

export function getAlbumProductsForEdition(edition: Edition): readonly AlbumProduct[] {
  return ALBUM_PRODUCTS_BY_EDITION[edition];
}

export function getAllAlbumProducts(): readonly AlbumProduct[] {
  return ALL_ALBUM_PRODUCTS;
}

export function getAlbumCatalogItemsForEdition(edition: Edition): readonly AlbumCatalogItem[] {
  return ALBUM_PRODUCTS_BY_EDITION[edition].map((product) => product.item);
}

export function getAlbumProductById(id: string): AlbumProduct | undefined {
  return albumProductsById.get(id);
}

export function isAlbumItemId(id: string): boolean {
  return albumProductsById.has(id);
}

export function getAlbumArtwork(edition: Edition): string {
  return ALBUM_EDITION_SPECS[edition].artwork;
}

/**
 * Resolve códigos de álbuns (ex.: `COMP-DURA`, `ALB-MOLE`, `2026-KIT-COMP`, `COMPDURA`)
 * para round-trip seguro em `parseSelection` ao colar linhas copiadas de `formatRequest`.
 */
export function findAlbumProductByCode(rawCode: string, edition: Edition): AlbumProduct | undefined {
  const cleaned = rawCode
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/^(?:2026|2022|2018)-/, '');
  if (!cleaned) return undefined;
  return (
    productsByEditionAndCode.get(edition + ':' + cleaned) ??
    productsByEditionAndCode.get(edition + ':' + cleaned.replace(/-/g, ''))
  );
}
