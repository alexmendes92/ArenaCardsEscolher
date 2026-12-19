'use strict';

const main = document.querySelector('main');
const header = document.querySelector('.studio');
const footer = document.querySelector('footer');
const dialog = document.querySelector('dialog');
const narrow = matchMedia('(max-width: 680px)');
const solo = () => narrow.matches || state.zoom;
const current = () => sections[state.group];
const number = i => state.group + 'ABCDE'[i];
const announce = message => { document.querySelector('[role=status]').textContent = message; };
const scrolls = new Map();
let returnFocus;
let result;
let modal = '';

function controls() {
  const active = state.active[state.group];
  const nav = Object.entries(sections).map(([key, section]) =>
    button('go:' + key, `<b>${key}</b><span>${section.short}</span>`, '', section.title, pressed(key === state.group))).join('');
  const switcher = `<div class="switcher">
    ${button('prev', icon('ChevronLeft'), '', 'Proposta anterior')}
    <label><select aria-label="Proposta" data-field="variant">${current().names.map((name, i) =>
      `<option value="${i}" ${active === i ? 'selected' : ''}>${number(i)} · ${name}</option>`).join('')}</select>${icon('ChevronDown')}</label>
    ${button('next', arrow(), '', 'Próxima proposta')}</div>`;
  header.innerHTML = `<div class="identity">${brand}<span>Mockups</span></div>
    <nav aria-label="Fluxo">${nav}</nav>
    <div class="view">${solo() ? switcher : ''}${button(state.zoom ? 'compareAll' : 'zoom',
      state.zoom ? icon('LayoutGrid') + 'Comparar' : icon('Maximize2') + 'Ampliar', 'mode')}</div>`;
  footer.innerHTML = `<span>${AC.isMercadoLivreChannel(location.search) ? 'Canal ML · ' : ''}Protótipo interativo · Lista compartilhada só nesta página. Nada é enviado.</span>
    ${button('list', icon('ClipboardList') + 'Ver lista (' + count() + ')')}`;
}

function fit() {
  const cols = current().names.length;
  const gap = innerWidth >= 1500 ? 24 : 16;
  const width = main.clientWidth;
  const n = width >= cols * 226 + (cols - 1) * gap ? cols : Math.max(1, Math.floor((width + gap) / (254 + gap)));
  const factor = Math.min(1, (width - gap * (n - 1)) / (390 * n), Math.max(.65, (innerHeight - 201) / 844));
  main.style.setProperty('--scale', factor);
  main.style.setProperty('--cols', n);
  main.style.setProperty('--gap', gap + 'px');
}
function rememberScroll() {
  main.querySelectorAll('article').forEach(el => scrolls.set(el.id, el.querySelector('.paper').scrollTop));
}
function render(reset = false) {
  rememberScroll();
  const group = state.group;
  const active = state.active[group];
  const focus = document.activeElement;
  const selector = focus.dataset.do ? '[data-do="' + CSS.escape(focus.dataset.do) + '"]' :
    focus.dataset.field ? '[data-field="' + focus.dataset.field + '"]' : null;
  const origin = focus.closest('article')?.id;
  document.title = current().title + ' · ArenaCards';
  document.body.classList.toggle('solo', solo());
  controls();
  if (group === '18') result = parseDraft();
  main.innerHTML = `<h1 class="sr">${current().title}</h1>` + current().names.map((name, i) => {
    if (solo() && active !== i) return '';
    const id = number(i);
    const content = group === '16' ? shelf(i) : group === '17' ? detail(i) : paste(i, result);
    return `<article id="${id}" data-i="${i}" aria-label="${id} · ${name}">
      ${button('zoom:' + i, `<b>${id}</b>${name}${icon('Maximize2')}`, 'caption', 'Ampliar ' + id + ' · ' + name)}
      <div class="frame"><div class="phone g${group} v${i}">${content}</div></div></article>`;
  }).join('');
  fit();
  main.querySelectorAll('article').forEach(el => {
    el.querySelector('.paper').scrollTop = reset ? 0 : (scrolls.get(el.id) || 0);
  });
  const container = origin ? document.getElementById(origin) : header;
  if (selector && container && !dialog.open) {
    (container.querySelector(selector + ':enabled') || container.querySelector('.paper'))?.focus({ preventScroll: true });
  }
}

function openModal(key, title, html) {
  const last = document.activeElement;
  if (!dialog.open) returnFocus = last;
  const previous = modal;
  modal = key;
  const keep = previous === key && dialog.open ? dialog.scrollTop : 0;
  dialog.innerHTML = `<header><h2 id="dialog-title">${title}</h2>
    ${button('close', icon('X'), 'close', 'Fechar')}</header>${html}`;
  if (!dialog.open) dialog.showModal();
  const matching = last.dataset.do && dialog.querySelector('[data-do="' + CSS.escape(last.dataset.do) + '"]:enabled');
  (dialog.querySelector('input') || matching || dialog.querySelector('.close')).focus({preventScroll:true});
  dialog.scrollTop = keep;
}
function showList() {
  openModal('list', 'Minha lista (' + count() + ')', listContents());
}
function showPhoto(which) {
  const p = picked();
  const photos = [];
  if (p.includesAlbum) photos.push({ src:p.artwork, alt:'Álbum · ' + label(p) });
  if (p.includesStickers) {
    for (const s of samples(state.year)) photos.push({
      src:'../../../public/fotos/' + AC.photos[s.id], alt:s.code + ' · ' + s.name
    });
    if (!samples(state.year).length) photos.push({ src:ofType('kit')[0].artwork, alt:'Kit de figurinhas' });
  }
  const index = which === 'stickers' && p.includesAlbum ? 1 : Number(which) || 0;
  const active = photos[index];
  const nav = photos.length > 1 ? `<div class="photochoices">${photos.map((photo, i) =>
    button('photo:' + i, image(photo.src), '', photo.alt, pressed(i === index))).join('')}</div>` : '';
  openModal('photo', p.shortTitle, `<div class="photo">${image(active.src, '', active.alt)}</div>${nav}
    <p>${esc(active.alt)} · ${spec().label}</p><small>${p.subtitle}</small>`);
}
function fixItem(index, value) {
  state.fixes.set(index, value);
  dialog.close();
  render();
  announce(value ? 'Correção aplicada' : 'Trecho ignorado');
}
function choose(id) {
  state.pick = id;
  state.qty = 1;
}
function go(group, reset = false) {
  if (dialog.open) dialog.close();
  state.group = group;
  render(reset);
  const article = document.getElementById(number(state.active[group]));
  article.querySelector('.paper').focus({ preventScroll: true });
  if (!narrow.matches) article.scrollIntoView({block:'nearest'});
}
function setVariant(i) {
  const length = current().names.length;
  state.active[state.group] = (i + length) % length;
  render();
}
function resetChanges() {
  state.fixes.clear();
  state.byYear = 'all';
  state.review = false;
}
function updateDraft(value) {
  state.draft = value;
  resetChanges();
  render(true);
  main.querySelector(`article[data-i="${state.active[18]}"] textarea`)?.focus();
}

// Não substitui o campo em edição: preserva seleção, teclado virtual e desfazer nativo.
main.addEventListener('input', event => {
  const el = event.target;
  if (el.dataset.field !== 'draft') return;
  state.draft = el.value;
  state.active[18] = Number(el.closest('article').dataset.i);
  const wasReview = state.review;
  resetChanges();
  result = parseDraft();
  main.querySelectorAll('article').forEach(article => {
    const i = Number(article.dataset.i);
    if (wasReview && i === 1) {
      article.querySelector('.phone').innerHTML = paste(i, result);
      return;
    }
    const textarea = article.querySelector('textarea');
    if (textarea !== el) textarea.value = state.draft;
    article.querySelector('.preview').innerHTML = preview(i, result);
    article.querySelector('.bar').innerHTML = pasteBar(i, result);
  });
  announce(plural(total(result.items), 'figurinha') + ', ' + plural(result.pending.length, 'pendente'));
});

document.addEventListener('change', event => {
  const { dataset, value } = event.target;
  const panel = event.target.closest('article');
  if (panel) state.active[state.group] = Number(panel.dataset.i);
  switch (dataset.field) {
    case 'year':
      state.year = value;
      choose(products()[0].id);
      state.compare = 'dura';
      state.cover = value === '2026' ? 'ALB-OURO' : 'ALB-DURA';
      render(true);
      break;
    case 'product': choose(value); render(true); break;
    case 'variant': setVariant(Number(value)); break;
    case 'base': state.base = value; resetChanges(); render(); break;
  }
});

dialog.addEventListener('close', () => {
  modal = '';
  if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  else if (returnFocus?.dataset.do && !document.activeElement.closest('main')) {
    const panel = document.getElementById(number(state.active[state.group]));
    (panel.querySelector('[data-do="' + CSS.escape(returnFocus.dataset.do) + '"]:enabled') || panel.querySelector('.paper')).focus({preventScroll:true});
  }
});
dialog.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const { year, code } = form.elements;
  const parsed = AC.parsePurchaseList('Copa ' + year.value + ':\n' + code.value, year.value);
  if (parsed.unrecognized.length || parsed.items.length !== 1 || parsed.limits.length) {
    form.querySelector('[role=alert]').textContent = 'Informe um único código de figurinha da Copa escolhida, com quantidade de 1 a 99.';
    code.focus();
    return;
  }
  fixItem(Number(form.dataset.fix), parsed.items[0]);
});

function changeList(list, message, imported = false) {
  const opener = !dialog.open && document.activeElement;
  state.undo = { list: state.list, message, imported, draft: state.draft, base: state.base, fixes: state.fixes };
  state.list = list;
  if (imported) {
    state.draft = '';
    state.fixes = new Map();
    state.review = false;
    state.byYear = 'all';
  }
  state.qty = 1;
  render(imported);
  showList();
  if (opener) returnFocus = opener;
}
function adjust(id, delta) {
  if (!id) {
    state.qty = Math.max(1, Math.min(state.qty + delta, AC.maxQuantity - (state.list[state.pick] || 0)));
    render();
    announce(plural(state.qty, 'unidade'));
    return;
  }
  const next = { ...state.list };
  if (!delta) delete next[id];
  else next[id] = Math.min(AC.maxQuantity, Math.max(1, next[id] + delta));
  changeList(next, delta ? 'Quantidade alterada' : 'Item removido');
}
async function copyList() {
  const content = AC.formatRequest(AC.listEntries(state.list));
  const area = dialog.querySelector('.copyarea');
  try {
    await navigator.clipboard.writeText(content);
    area.innerHTML = '<div class="feedback" role="status">' + icon('Check') + 'Lista copiada</div>';
  } catch {
    area.innerHTML = `<label>Copie o texto selecionado:<textarea readonly>${esc(content)}</textarea></label>`;
    area.querySelector('textarea').select();
  }
}

document.addEventListener('click', event => {
  const target = event.target.closest('button[data-do]');
  if (!target) return;
  const [action, value, option] = target.dataset.do.split(':');
  const panel = target.closest('article');
  if (panel) state.active[state.group] = Number(panel.dataset.i);
  switch (action) {
    case 'go': go(value); break;
    case 'zoom': state.zoom = true; setVariant(value === undefined ? state.active[state.group] : Number(value)); header.querySelector('select').focus(); break;
    case 'compareAll': state.zoom = false; render(); document.getElementById(number(state.active[state.group])).querySelector('.caption').focus(); break;
    case 'prev': setVariant(state.active[state.group] - 1); break;
    case 'next': setVariant(state.active[state.group] + 1); break;
    case 'pick': choose(value); go('17', true); break;
    case 'product': choose(value); render(); break;
    case 'purpose': case 'filter': case 'compare': case 'cover': case 'byYear':
      state[action] = value; render(); break;
    case 'plus': case 'minus': case 'remove': adjust(value, action === 'plus' ? 1 : action === 'minus' ? -1 : 0); break;
    case 'photo': showPhoto(value); break;
    case 'list': showList(); break;
    case 'close': dialog.close(); break;
    case 'copy': copyList(); break;
    case 'add': changeList(AC.mergePurchase(state.list, [{sticker:picked().item, quantity:state.qty}]), 'Produto adicionado'); break;
    case 'sample': state.base = '2026'; updateDraft(example); break;
    case 'clear': updateDraft(''); break;
    case 'review': case 'edit': state.review = action === 'review'; render(true); break;
    case 'fix': openModal('fix', 'Revisar código', correction(result.pending.find(e => e.index === Number(value)))); break;
    case 'ignore': fixItem(Number(value), null); break;
    case 'suggest': fixItem(Number(value), result.pending.find(e => e.index === Number(value)).suggestions[option].item); break;
    case 'restore': state.fixes.clear(); render(); break;
    case 'import':
      if (!result.pending.length && result.items.length) changeList(AC.mergePurchase(state.list, result.items), 'Figurinhas adicionadas', true);
      break;
    case 'undo': {
      const undo = state.undo;
      state.list = undo.list;
      state.undo = null;
      if (undo.imported && !state.draft) {
        state.base = undo.base;
        state.draft = undo.draft;
        state.fixes = undo.fixes;
      }
      render();
      showList();
      break;
    }
  }
});

narrow.addEventListener('change', () => render());
window.addEventListener('resize', fit);
render();
