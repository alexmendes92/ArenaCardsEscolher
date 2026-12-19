// Execute na raiz: node docs/mockups/galeria/preparar.mjs
// Gera apenas as cascas HTML necessárias para isolar as pranchas antigas.
// As interações, estilos, imagens e dados continuam nos estudos originais.
import { readFileSync, writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as lucide from 'lucide-react';

const local = path => new URL(path, import.meta.url);
const fixed = ['boas-vindas','tela-principal','selecoes','por-grupo','especiais','legends','albuns-kits-lista','ajuda'];
for(const name of fixed){
  const source = readFileSync(local('../'+name+'/index.html'),'utf8');
  const page = source.replace(/(src|href)="(?!#|\.\.\/)([^"]+)"/g, '$1="../'+name+'/$2"')
    .replace('</head>', '  <link rel="stylesheet" href="visor.css">\n  <link rel="stylesheet" href="desktop.css">\n  <script defer src="visor.js"></script>\n</head>')
    .replace('<body', '<body data-base="'+name+'"')
    .replace('<!doctype html>', '<!doctype html>\n<!-- Gerado por preparar.mjs. Edite a prancha de origem. -->');
  if(name==='especiais'){
    // A série de 2026 usa uma pasta de fotos própria. Não duplicar as fotos.
    const js=readFileSync(local('../especiais/especiais.js'),'utf8');
    writeFileSync(local('especiais-base.js'),'// Gerado por preparar.mjs\n'+js.replace('fotos/2026/','../especiais/fotos/2026/'));
  }
  writeFileSync(local(name+'.html'),page.replace('src="../especiais/especiais.js"','src="especiais-base.js"'));
}
const first=readFileSync(local('../primeira-tela-mobile/tela.html'),'utf8');
writeFileSync(local('primeira-tela-mobile.html'), first
  .replace(/(src|href)="(?!#|\.\.\/)([^"]+)"/g,'$1="../primeira-tela-mobile/$2"')
  .replace('</head>','  <link rel="stylesheet" href="desktop.css">\n</head>')
  .replace('<body>', '<body data-base="primeira-tela-mobile">')
  .replace('<!doctype html>', '<!doctype html>\n<!-- Gerado por preparar.mjs. -->'));
const names = [
  'PanelLeft','Search','CircleHelp','X','ChevronDown','ChevronLeft','ChevronRight','Columns2','Monitor','Smartphone',
  'Maximize2','Minimize2','ArrowUpRight','RotateCcw','ZoomIn','Shrink','Info','Check','SlidersHorizontal','LayoutGrid','House',
  'Globe','GalleryVerticalEnd','Sparkles','Trophy','CupSoda','ScanSearch','BookOpen','ClipboardPaste','Paperclip','ListChecks',
  'Truck','Send','TicketCheck','UserRound','LockKeyhole','BookMarked','ShoppingBag','BookText','CircleAlert','Settings2',
  'Hand','Images','Layers','ArrowRight','Menu','ChevronsUpDown','FileSearch','ArrowLeftRight'
];
const icons=Object.fromEntries(names.map(k=>[k,renderToStaticMarkup(createElement(lucide[k],
  {size:18, strokeWidth:1.85, 'aria-hidden':true,focusable:false}))]));
writeFileSync(local('icones.js'),'// Gerado por preparar.mjs\nconst icons = '+JSON.stringify(icons)+';\n');

// Apenas cinco ilustrações pequenas referenciadas dinamicamente via src relativo.
for(const key of ['boas-vindas/bola','boas-vindas/taca','tela-principal/trofeu','tela-principal/estrellas','tela-principal/tampinha']){
  writeFileSync(local(key.split('/')[1]+'.svg'),readFileSync(local('../'+key+'.svg')));
}
