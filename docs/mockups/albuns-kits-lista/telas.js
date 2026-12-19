'use strict';

const sections = {
  16: { title: 'Álbuns e kits', short: 'Álbuns', names: ['Vitrine', 'Por objetivo', 'Galeria', 'Lado a lado', 'Por capa'] },
  17: { title: 'Detalhes do álbum e kit', short: 'Detalhes', names: ['Em destaque', 'O que vem', 'Comparar opções'] },
  18: { title: 'Colar minha lista', short: 'Colar lista', names: ['Cola rápida', 'Passo a passo', 'Conferência', 'Por Copa', 'Prévia visual'] }
};
const example = '2x BRA1, BRA14, ARG17\nFRA20, BRA99\nCopa 2022: ARG1';
const finishes = { dura: 'Capa dura', brochura: 'Brochura', ouro: 'Ouro', prata: 'Prata', kit: 'Sem álbum' };
const types = { full: 'Álbum completo', kit: 'Kit de figurinhas', blank: 'Álbum vazio' };
const state = {
  group: document.body.dataset.inicio, active: {16: 0, 17: 0, 18: 0}, zoom: false,
  year: '2026', pick: '2026-COMP-DURA', qty: 1, list: {}, undo: null,
  purpose: 'full', filter: 'all', compare: 'dura', cover: 'ALB-OURO',
  draft: example, base: '2026', fixes: new Map(), review: false, byYear: 'all'
};

const icon = name => AC.icons[name];
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const button = (action, content, cls = '', label = '', attrs = '') =>
  `<button type="button" data-do="${esc(action)}" class="${cls}" ${label ? 'aria-label="' + esc(label) + '"' : ''} ${attrs}>${content}</button>`;
const pressed = yes => `aria-pressed="${yes}"`;
const brand = '<span class="brand"><svg aria-hidden="true"><use href="#marca"/></svg>ArenaCards</span>';
const products = () => AC.products[state.year];
const spec = () => AC.specs[state.year];
const picked = () => AC.byId.get(state.pick);
const type = p => !p.includesAlbum ? 'kit' : p.includesStickers ? 'full' : 'blank';
const ofType = key => products().filter(p => type(p) === key);
const label = p => finishes[p.finish];
const description = p => !p.includesAlbum ? 'Sem álbum' : !p.includesStickers ? 'Sem figurinhas' : 'Álbum + figurinhas';
const included = p => p.includesStickers ? p.stickerCount + ' figurinhas soltas' : 'Sem figurinhas';
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
const total = items => items.reduce((n, e) => n + e.quantity, 0);
const count = () => Object.values(state.list).reduce((n, q) => n + q, 0);
const arrow = () => icon('ChevronRight');
const stamp = text => `<span class="stamp">${text}</span>`;
const image = (src, cls = '', alt = '') => `<img class="${cls}" alt="${esc(alt)}" src="${esc(src)}" draggable="false">`;
const kicker = text => `<span class="kicker">${text}</span>`;
const choice = (action, text, selected) => button(action, text, 'choice', '', pressed(selected));

function samples(year) {
  const codes = {2026: ['ARG17','FRA20','BRA14'], 2022: ['BRA14','POR14','ARG1'], 2018: []};
  return codes[year].map(code => AC.stickersById.get(year + '-' + code)).filter(s => s && AC.photos[s.id]);
}
function fan(year = state.year) {
  const stickers = samples(year);
  if (!stickers.length) return image(AC.products[year].find(p => !p.includesAlbum).artwork, 'cromos');
  return `<span class="fan">${stickers.map(s =>
    image('../../../public/fotos/' + AC.photos[s.id])).join('')}</span>`;
}

function art(p) {
  const book = p.includesAlbum ? image(p.artwork, 'book') : '';
  return `<span class="art ${type(p)} ${p.finish}" aria-hidden="true">${book}${p.includesStickers ? fan() : ''}</span>`;
}

function stickerPic(s) {
  const src = AC.photos[s.id];
  return src ? image('../../../public/fotos/' + src, 'pic') :
    `<span class="pic nopicture" aria-hidden="true">${esc(s.teamCode)}<b>${esc(s.number)}</b></span>`;
}

function years(scope = 'year') {
  const field = scope === 'year' ? 'Copa da coleção' : 'Copa para códigos sem cabeçalho';
  return `<label class="years"><select data-field="${scope}" aria-label="${field}">${AC.editions.map(y =>
    `<option value="${y}" ${state[scope] === y ? 'selected' : ''}>Copa ${y}</option>`).join('')}</select>${icon('ChevronDown')}</label>`;
}

function mast(back = false) {
  const left = back ? button('go:16', icon('ArrowLeft') + 'Álbuns e kits', 'back') : brand;
  return `<header class="mast">${left}${button('list', icon('ClipboardList') + 'Lista <b>' + count() + '</b>', 'list')}</header>`;
}

function title(text, select = true) {
  return `<div class="title"><h2>${text}</h2>${select ? years() : ''}</div>`;
}
const pasteLink = () => button('go:18', icon('ClipboardPaste') + 'Colar minha lista' + arrow(), 'pastelink');
const bar = content => `<div class="bar">${content}</div>`;
const paper = content => `<div class="paper" tabindex="0" role="region" aria-label="Conteúdo da proposta">${content}</div>`;
const cta = (p, text = 'Ver detalhes') => button('pick:' + p.id, text + icon('ArrowRight'), 'primary');

function productRow(p, name, meta, selected = false) {
  return button('pick:' + p.id, `<span class="thumb">${art(p)}</span>
    <span class="grow"><strong>${name}</strong><small>${meta}</small></span>${selected ? icon('Check') : arrow()}`, 'productrow');
}

function storefront() {
  const top = products()[0];
  return `<div class="pitch">${title('Álbuns e kits')}
    <div class="showcase">${art(top)}<div>${stamp('Capa dura')}<h3>Álbum<br>completo</h3>
      <p>Com ${top.stickerCount} figurinhas<br>soltas para colar.</p>${cta(top)}</div></div>
    </div><div class="pad"><h3>Mais opções</h3>
    ${products().slice(1).map(p => productRow(p, type(p) === 'kit' ? types.kit :
      (p.includesStickers ? 'Completo' : 'Vazio') + ' · ' + label(p), p.includesAlbum ? included(p) : p.stickerCount + ' soltas · sem álbum')).join('')}</div>`;
}

function byPurpose() {
  const options = [
    ['full', 'Quero começar do zero', 'Álbum + ' + spec().stickerCount + ' figurinhas soltas'],
    ['kit', 'Já tenho o álbum', 'Só as ' + spec().stickerCount + ' figurinhas'],
    ['blank', 'Já tenho as figurinhas', 'Só o álbum vazio']
  ];
  return `<div class="pad">${title('Álbuns e kits')}
    <div class="guide"><h3>O que você procura?</h3>${options.map(([key, text, meta]) =>
      button('purpose:' + key, art(ofType(key)[0]) + `<span class="grow"><strong>${text}</strong><small>${meta}</small></span><i>${icon('Check')}</i>`,
        'purpose', '', pressed(key === state.purpose))).join('')}</div>
    <h3>${state.purpose === 'kit' ? 'Kit completo' : 'Escolha a capa'}</h3>
    <div class="options">${ofType(state.purpose).map(p =>
      productRow(p, label(p), p.finish === 'kit' ? 'Sem repetidas, prontas para colar' : finishNote(p))).join('')}</div></div>`;
}

function finishNote(p) {
  return { dura: 'Rígida e resistente', brochura: 'Flexível e leve', ouro: 'Rígida · dourada metalizada',
    prata: 'Rígida · prateada metalizada', kit: 'Somente figurinhas' }[p.finish];
}

function gallery() {
  const filters = { all: 'Todos', full: 'Completos', blank: 'Vazios', kit: 'Kit' };
  const items = state.filter === 'all' ? products() : ofType(state.filter);
  return `<div class="pad">${title('Álbuns e kits')}<div class="segments">${Object.entries(filters)
    .map(([key, text]) => choice('filter:' + key, text, key === state.filter)).join('')}</div>
    <div class="gallery">${items.map(p => button('pick:' + p.id,
      `<span class="tile ${p.finish}">${art(p)}${icon('ArrowUpRight')}</span>
       <strong>${type(p) === 'kit' ? 'Kit completo' : label(p)}</strong>
       <small>${p.includesStickers ? p.stickerCount + ' figurinhas' : 'Álbum vazio'}${!p.includesAlbum ? ' · sem álbum' : ''}</small>`, 'card')).join('')}</div></div>`;
}

function compareShelf() {
  const items = products().filter(p => p.finish === state.compare || !p.includesAlbum);
  return `<div class="pad">${title('Álbuns e kits')}
    <div class="league">${kicker('Guia da coleção')}<h3>O que muda?</h3>
    <p>Compare o que vem em cada opção.</p>${art(items[0])}</div>
    <div class="segments">${ofType('blank').map(p => choice('compare:' + p.finish, label(p), state.compare === p.finish)).join('')}</div>
    <div class="table"><div class="tablehead"><span>Opção</span><span>Álbum</span><span>Figurinhas</span></div>
    ${items.map(p => button('pick:' + p.id, `<span>${art(p)}<strong>${type(p) === 'full' ? 'Completo' : type(p) === 'kit' ? 'Só kit' : 'Vazio'}</strong></span>
      <span>${p.includesAlbum ? icon('CircleCheck') + '<span class="sr">Sim</span>' : 'Não'}</span><span>${p.includesStickers ? p.stickerCount : 'Não'}</span>${arrow()}`, 'tableline')).join('')}</div>
    <p class="note">${icon('Info')}${items.length === 3 ? 'As figurinhas vêm soltas, sem repetidas. O kit não inclui álbum.' : 'A capa ' + label(items[1]) + ' só vem no álbum vazio. Para completar, escolha também o kit.'}</p></div>`;
}

function coverShelf() {
  const p = products().find(p => p.code === state.cover);
  const siblings = ofType('blank');
  const index = siblings.indexOf(p);
  const next = d => 'cover:' + siblings[(index + d + siblings.length) % siblings.length].code;
  return `<div class="premium">${title('Álbuns e kits')}
    <div class="turn">${button(next(-1), icon('ChevronLeft'), 'round', 'Capa anterior')}
      ${button('pick:' + p.id, art(p), 'display', 'Ver detalhes: ' + label(p))}
      ${button(next(1), arrow(), 'round', 'Próxima capa')}</div>
    ${kicker('Álbum vazio · ' + (index + 1) + ' / ' + siblings.length)}
    <h3>${p.finish === 'ouro' || p.finish === 'prata' ? 'Capa dura ' + label(p) : label(p)}</h3><p>${finishNote(p)} · sem figurinhas</p>
    <div class="swatches">${siblings.map(item => button('cover:' + item.code, `<i class="${item.finish}"></i>${label(item)}`,
      'swatch', '', pressed(item === p))).join('')}</div>${cta(p, 'Ver álbum vazio')}</div>
    <div class="pad"><h3>Com figurinhas</h3>${ofType('full').concat(ofType('kit')).map(q =>
      productRow(q, q.includesAlbum ? 'Completo · ' + label(q) : 'Só figurinhas', included(q))).join('')}</div>`;
}

function shelf(i) {
  return mast() + paper([storefront, byPurpose, gallery, compareShelf, coverShelf][i]()) + bar(pasteLink());
}

// Detalhes: a mesma escolha em três leituras e um único contador.
function stepper(qty, max, context = '', title = 'Quantidade') {
  return `<div class="stepper" role="group" aria-label="${esc(title)}">
    ${button('minus:' + context, icon('Minus'), '', 'Diminuir', qty <= 1 ? 'disabled' : '')}
    <b>${qty}</b>${button('plus:' + context, icon('Plus'), '', 'Aumentar', qty >= max ? 'disabled' : '')}</div>`;
}
function productTitle(p) {
  return `<div class="headline">${kicker(spec().label + ' · ' + p.code)}<h2>${types[type(p)]}</h2>
    <p>${p.includesAlbum ? label(p) + ' · ' + included(p) : included(p) + ' · sem álbum'}</p></div>`;
}
function artButton(p, cls) {
  return button('photo', art(p) + `<span>${icon('ZoomIn')}</span>`, 'zoomart ' + cls, 'Ampliar imagem de ' + p.shortTitle);
}
function productSelect(p) {
  return `<label class="selectline">Produto<select aria-label="Trocar produto" data-field="product">
    ${products().map(q => `<option value="${q.id}" ${p === q ? 'selected' : ''}>${q.shortTitle}</option>`).join('')}
    </select>${icon('ChevronDown')}</label>`;
}
function whatsInside(p) {
  return `<ul class="ticks">${p.highlights.map(t => `<li>${icon('Check')}${esc(t)}</li>`).join('')}</ul>`;
}
function extras(p) {
  if (!p.includesStickers) return '';
  const note = spec().extrasNote?.split(' — ')[0];
  return note ? `<p class="note">${icon('Info')}${esc(note.replace(/\.$/, ''))}.</p>` : '';
}
function detailHero(p) {
  const alternatives = ofType(type(p));
  return `${artButton(p, 'pitch')}<div class="pad">${productTitle(p)}
    ${alternatives.length > 1 ? `<div class="segments">${alternatives.map(q =>
      choice('product:' + q.id, label(q), q === p)).join('')}</div>` : ''}
    <h3>O que vem</h3>${whatsInside(p)}${extras(p)}${productSelect(p)}</div>`;
}
function detailParts(p) {
  return `<div class="pad">${productTitle(p)}
    <div class="receipt">${kicker('Conteúdo por unidade')}
    ${p.includesAlbum ? button('photo', art(ofType('blank').find(q => q.finish === p.finish)) +
      `<span class="grow"><strong>1 álbum · ${label(p)}</strong><small>${finishNote(p)}</small></span>${icon('ZoomIn')}`, 'part') : ''}
    ${p.includesStickers ? button('photo:stickers', art(ofType('kit')[0]) +
      `<span class="grow"><strong>${p.stickerCount} figurinhas</strong><small>Soltas e sem repetidas</small></span>${icon('ZoomIn')}`, 'part') : ''}
    <div class="subtotal">${icon('PackageOpen')}<span>Para ${plural(state.qty,'unidade')}: <b>${[p.includesAlbum && plural(state.qty,'álbum','álbuns'),
       p.includesStickers && plural(state.qty * p.stickerCount,'figurinha')].filter(Boolean).join(' + ')}</b></span></div></div>
    ${productSelect(p)}<h3>Antes de escolher</h3><p>${p.subtitle}</p>${extras(p)}</div>`;
}
function detailCompare(p) {
  return `<div class="pad"><div class="duo">${artButton(p, 'mini')}${productTitle(p)}</div>
    <h3>Qual levar?</h3><div class="alternatives">${products().map(q => button('product:' + q.id,
      `<i>${icon('Check')}</i><span class="grow"><strong>${q.includesAlbum ? label(q) : 'Kit completo'}</strong>
      <small>${q.includesAlbum ? description(q) : 'Só as ' + q.stickerCount + ' figurinhas'}</small></span>${art(q)}`,
      'alternative', '', pressed(p === q))).join('')}</div><p class="note">${icon('Info')}${p.subtitle}</p>${extras(p)}</div>`;
}
function detail(i) {
  const p = picked();
  const available = AC.maxQuantity - (state.list[p.id] || 0);
  const add = button('add', icon('Plus') + 'Adicionar à lista', 'primary', '', available ? '' : 'disabled');
  return mast(true) + paper([detailHero, detailParts, detailCompare][i](p)) +
    bar(`${available < AC.maxQuantity ? '<small>' + state.list[p.id] + ' na lista · limite de 99 unidades</small>' : ''}
      <div class="flex">${stepper(state.qty, available)}${add}</div>`);
}

// Reconhecimento compartilhado. Cada ajuste vale para uma ocorrência,
// nunca para todas as ocorrências de um mesmo código ambíguo.
function parseDraft() {
  const result = AC.parsePurchaseList(state.draft, state.base, state.list);
  const entries = new Map(result.items.map(e => [e.sticker.id, e]));
  const limits = new Set(result.limits);
  const pending = [];
  result.unrecognized.forEach((token, index) => {
    if (!state.fixes.has(index)) {
      pending.push({ index, token, suggestions: result.suggestions.filter(s => s.token === token) });
      return;
    }
    const fix = state.fixes.get(index);
    if (!fix) return;
    const id = fix.sticker.id;
    const quantity = (entries.get(id)?.quantity || 0) + fix.quantity;
    const room = AC.maxQuantity - (state.list[id] || 0);
    if (quantity > room) limits.add(id);
    if (room > 0) entries.set(id, { ...fix, quantity: Math.min(quantity, room) });
  });
  return { pending, items: [...entries.values()], limits: [...limits] };
}

function editor(variant) {
  return `<div class="editor"><div class="edit-head"><b>${variant === 3 ? 'Copa padrão' : 'Códigos'}</b>${years('base')}</div>
    <textarea data-field="draft" aria-label="Códigos de figurinhas" autocapitalize="characters" spellcheck="false"
      placeholder="Ex.: 2x BRA1, BRA14, ARG17">${esc(state.draft)}</textarea>
    <div class="tools">${button('sample', icon('FileText') + 'Usar exemplo')}${button('clear', icon('Trash2') + 'Limpar')}</div></div>`;
}
function pendingRows(r) {
  const fixed = state.fixes.size ? button('restore', icon('Undo2') + 'Desfazer ajustes (' + state.fixes.size + ')', 'restore') : '';
  const limits = r.limits.length ? `<p class="note warning">${icon('Info')}<span>Limite de 99 por item. Só entra o que couber: ${r.limits.map(id => esc(id)).join(', ')}.</span></p>` : '';
  return `${r.pending.length ? `<div class="pending">${r.pending.map(({token, index, suggestions}) =>
    button('fix:' + index, icon('CircleAlert') + `<span class="grow"><b>${esc(token)}</b>
      <small>${suggestions.length ? 'Conferir Copa' : 'Não reconhecido'}</small></span>Corrigir ${icon('Pencil')}`)).join('')}</div>` : ''}${fixed}${limits}`;
}
function stickerName(s) {
  return esc(s.name.replace(' (Extra Sticker Legend)', '')) + (s.rarity ? ' · ' + AC.rarityLabel(s.rarity) : '');
}
function line({sticker: s, quantity: n}, withPhoto = false) {
  return `<div class="readline">${withPhoto ? stickerPic(s) : icon('CircleCheck')}<span class="grow"><b>${esc(s.code)}</b>
    <small>${stickerName(s)} · ${s.edition}</small></span><b>×${n}</b></div>`;
}
function parsedByYear(r) {
  const years = AC.editions.filter(year => r.items.some(e => e.sticker.edition === year));
  const active = years.includes(state.byYear) ? state.byYear : 'all';
  return `<h3>Conferir por Copa</h3><div class="segments">${['all', ...years].map(year =>
    choice('byYear:' + year, year === 'all' ? 'Todas' : year, active === year)).join('')}</div>
    ${years.filter(y => active === 'all' || y === active).map(y => {
      const entries = r.items.filter(e => y === e.sticker.edition);
      return `<div class="yeargroup">${image(AC.specs[y].artwork)}<div class="grow"><strong>Copa ${y} · ${total(entries)}</strong>
        <div class="codes">${entries.map(({sticker: s, quantity: q}) => `<span title="${stickerName(s)}">${esc(s.code)}${q > 1 ? ' ×' + q : ''}</span>`).join('')}</div></div></div>`;
    }).join('')}${active !== 'all' ? '<small>O botão adiciona todas as Copas.</small>' : ''}`;
}
function visualPreview(r) {
  return `<h3>Suas figurinhas</h3><div class="photoGrid">${r.items.map(({ sticker: s, quantity: n }) =>
    `<div>${stickerPic(s)}<b>${esc(s.code)}</b><small>${stickerName(s)} · ${s.edition}</small><em>×${n}</em></div>`).join('')}</div>`;
}
function preview(i, r) {
  const n = total(r.items);
  const amount = plural(n, 'figurinha');
  const status = `<div class="status">${icon('CheckCheck')}${amount}${r.pending.length ?
    `<span>${plural(r.pending.length, 'pendente')}</span>` : '<b>Tudo certo</b>'}</div>`;
  if (!state.draft.trim()) return `<div class="empty">${icon('ClipboardPaste')}<h3>Cole seus códigos acima</h3>
    <p>Use vírgulas, espaços ou uma linha por seleção. Para repetir, escreva 2x antes do código.</p></div>`;
  if (i === 1 && !state.review) return `<div class="tips">${kicker('Como escrever')}<p><b>2x BRA1</b> para pedir duas iguais.</p>
    <p><b>Copa 2022:</b> em uma nova linha para trocar de edição.</p><p>Só entram figurinhas. Escolha os álbuns e kits no catálogo.</p></div>`;
  if (!r.items.length) return pendingRows(r) + '<p class="empty">Nenhuma figurinha para adicionar. Confira os códigos e a Copa.</p>';
  const rows = r.items.map(e => line(e, i === 1)).join('');
  const errors = pendingRows(r);
  if (i === 2) return `<div class="tally"><div><b>${r.items.length}</b> códigos</div><div><b>${n}</b> figurinhas</div>
    <div class="${r.pending.length ? 'bad' : ''}"><b>${r.pending.length}</b> a revisar</div></div>${errors}${rows}`;
  if (i === 3) return errors + parsedByYear(r);
  if (i === 4) return errors + visualPreview(r);
  return status + errors + rows;
}
function pasteBar(i, r) {
  const count = total(r.items);
  if (i === 1 && !state.review) return button('review', 'Conferir códigos' + icon('ArrowRight'), 'primary', '', state.draft.trim() ? '' : 'disabled');
  if (r.pending.length) return button('fix:' + r.pending[0].index,
    icon('Pencil') + 'Revisar ' + plural(r.pending.length, 'código'), 'primary');
  return button('import', icon('Plus') + (count ? 'Adicionar ' + plural(count, 'figurinha') : 'Adicionar à lista'), 'primary', '', count ? '' : 'disabled');
}
function paste(i, r) {
  const title = '<h2>Colar minha lista</h2>';
  const intro = [
    `${title}<p>Cole os códigos das figurinhas que faltam.</p>`,
    `<div class="steps">${kicker(state.review ? 'Passo 2 de 2' : 'Passo 1 de 2')}<i></i><i class="${state.review ? '' : 'off'}"></i></div>
      <h2>${state.review ? 'Confira sua lista' : 'Cole seus códigos'}</h2>`,
    `<div class="scan">${icon('ScanLine')}<div>${title}<p>Confira os códigos antes de incluir.</p></div></div>`,
    `${title}<p>Use <b>Copa 2022:</b> em uma nova linha para mudar de edição. Sem título, vale a Copa padrão.</p>`,
    `<div class="stripe">${fan(state.base)}${kicker('Figurinhas avulsas')}<h2>Colar minha<br>lista</h2></div>`
  ][i];
  return mast(true) + paper(`<div class="pad">${intro}
    ${i === 1 && state.review ? button('edit', icon('Pencil') + 'Editar códigos', 'restore') : editor(i)}
    <div class="preview">${preview(i, r)}</div></div>`) + bar(pasteBar(i, r));
}

function correction(entry) {
  const { index, token, suggestions } = entry;
  const year = token.match(/^Copa (\d{4}):/)?.[1] || state.base;
  const raw = token.replace(/^Copa \d{4}:\s*/, '');
  return `<p>Confira <strong>${esc(token)}</strong>. ${suggestions.length ? 'Qual destas figurinhas você quer?' : 'Digite um código válido ou ignore este trecho.'}</p>
   ${suggestions.map(({item: e}, i) => button('suggest:' + index + ':' + i, line(e, true) + arrow(), 'suggest')).join('')}
   <form data-fix="${index}"><div class="fixrow"><label>Copa<select name="year">${AC.editions.map(y =>
      `<option ${year === y ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
      <label>Código<input name="code" autocomplete="off" value="${esc(raw)}" required></label></div>
    <div role="alert"></div>
    <button class="primary" type="submit">${icon('Check')}Aplicar correção</button></form>
    ${button('ignore:' + index, 'Ignorar este trecho', 'ignore')}`;
}
function listContents() {
  const entries = AC.listEntries(state.list);
  const conflicts = AC.editions.filter(y => entries.some(({sticker: s}) => s.edition === y && AC.byId.get(s.id)?.includesStickers)
    && entries.some(({sticker: s}) => s.edition === y && ['specials','teams'].includes(s.collection)));
  return `${state.undo ? `<div class="feedback">${icon('CircleCheck')}${state.undo.message}${button('undo', 'Desfazer')}</div>` : ''}
    ${conflicts.length ? `<p class="note warning">${icon('Info')}O conjunto de ${conflicts.join(', ')} já inclui as figurinhas da coleção principal. Confira as avulsas.</p>` : ''}
    ${entries.map(({sticker: s, quantity: n}) => {
      const album = AC.byId.get(s.id);
      return `<div class="listrow">${album ? art(album) : stickerPic(s)}<div class="grow">
        <strong>${album ? album.shortTitle : stickerName(s)}</strong><small>${esc(s.code)} · Copa ${s.edition}</small>
        ${stepper(n, AC.maxQuantity, s.id, 'Quantidade de ' + s.code)}</div>
        ${button('remove:' + s.id, icon('Trash2'), 'remove', 'Remover ' + s.code)}</div>`;
    }).join('')}
    ${entries.length ? `<div class="copyarea">${button('copy', icon('Copy') + 'Copiar lista', 'primary')}</div>` :
      '<p class="empty">Sua lista está vazia. Escolha um álbum ou cole os códigos das figurinhas.</p>'}
    <div class="listlinks">${button('go:16', icon('BookOpen') + 'Álbuns e kits')}${button('go:18', icon('ClipboardPaste') + 'Colar lista')}</div>
    <small>Lista de teste. Nada é enviado ou salvo na loja.</small>`;
}
