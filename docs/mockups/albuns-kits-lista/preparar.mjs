// Execute na raiz com node docs/mockups/albuns-kits-lista/preparar.mjs.
// Foto local disponível ou código: o protótipo não tenta buscar imagens ausentes.
import { readdirSync, writeFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as icons from 'lucide-react';

const names = [
  'ArrowLeft', 'ArrowRight', 'ChevronDown', 'ChevronRight', 'ChevronLeft', 'Check', 'X', 'Plus', 'Minus',
  'ClipboardList', 'ClipboardPaste', 'Copy', 'Undo2', 'Pencil', 'Trash2', 'BookOpen', 'Layers', 'PackageOpen',
  'CircleAlert', 'CircleCheck', 'Info', 'ScanLine', 'ZoomIn', 'Maximize2', 'LayoutGrid', 'ListChecks',
  'Sparkles', 'Trophy', 'Shuffle', 'Image', 'FileText', 'ArrowUpRight', 'CheckCheck', 'Book', 'BadgeCheck'
];
const iconsHTML = Object.fromEntries(names.map(name => [name,
  renderToStaticMarkup(createElement(icons[name], { size: 20, strokeWidth: 1.9, 'aria-hidden': true }))
]));
const photos = {};
for (const dir of ['thumb', 'destaques-2026']) {
  for (const file of readdirSync('public/fotos/' + dir)) {
    if (!file.endsWith('.webp')) continue;
    const id = (dir === 'thumb' ? '' : '2026-') + file.slice(0, -5);
    photos[id] = dir + '/' + file;
  }
}
const { outputFiles } = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { ALBUM_PRODUCTS_BY_EDITION as products, ALBUM_EDITION_SPECS as specs, albumProductsById as byId } from './src/escolher/albums';
      export { editions, stickersById } from './src/escolher/catalog';
      export { parsePurchaseList, mergePurchase } from './src/escolher/purchase-list';
      export { listEntries, formatRequest, rarityLabel, maxQuantity, isMercadoLivreChannel } from './src/escolher/selection';
      export const icons = ${JSON.stringify(iconsHTML)};
      export const photos = ${JSON.stringify(photos)};
    `
  },
  bundle: true, format: 'iife', globalName: 'AC', minify: true, charset: 'utf8', write: false,
  define: { 'import.meta.url': 'assetBase' },
  banner: { js: "// Gerado por preparar.mjs a partir do catálogo e parser locais.\nconst assetBase=new URL('../../../src/escolher/',document.baseURI).href;" }
});
writeFileSync(new URL('./amostra.js', import.meta.url), outputFiles[0].contents);
