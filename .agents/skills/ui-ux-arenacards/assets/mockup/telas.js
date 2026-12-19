'use strict';

// Três maneiras de escolher as mesmas versões. Apenas a lista é compartilhada.
(() => {
  const $ = s => document.querySelector(s);
  const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const colors = { base: 'Lilás', bronze: 'Bronze', prata: 'Prata', ouro: 'Ouro' };
  const selected = new Map();
  const dialog = $('dialog');
  const search = $('.busca input');
  const action = $('.acao');
  const normalize = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const idOf = (item, color) => '2026-' + item.code + (color === 'base' ? '' : '-' + color);
  const photo = (item, color, hd = false) =>
    `<img class="foto" alt="" src="../../../public/fotos/${hd ? '' : 'thumb/'}${idOf(item, color)}.webp">`;
  const flag = item => `<img class="bandeira" alt="" src="../../../src/escolher/flags/${item.flag}">`;
  const bio = item => `<span class="nome">${escape(item.name)}</span>
    <span class="meta">${flag(item)} ${item.country} · ${item.code}</span>`;
  const swatches = item => Object.entries(colors).map(([key, name]) => {
    const attrs = item ? `data-code="${item.code}" aria-label="${escape(item.name)}, ${name}"` : '';
    return `<button data-cor="${key}" ${attrs}><i></i>${name}</button>`;
  }).join('');

  document.addEventListener('error', event => {
    if (event.target.matches?.('.foto')) {
      event.target.style.visibility = 'hidden';
      event.target.parentElement.classList.add('sem-foto');
    }
  }, true);
  for (const mast of document.querySelectorAll('.mast')) {
    mast.innerHTML = `<span class="brand">${icon('marca')}ArenaCards</span>
      <button class="ver">${icon('lista')}Lista <b>0</b></button>`;
  }
  $('.leque').insertAdjacentHTML('beforeend',
    photo(cromos[0], 'prata', true) + photo(cromos[2], 'bronze', true) + photo(cromos[1], 'ouro', true));
  $('#album .cores').innerHTML = $('#craque .cores').innerHTML = swatches();
  $('.linhas').innerHTML = cromos.map(item => `
    <div class="linha">
      <div class="retrato">${photo(item, 'base')}</div>
      <div>${bio(item)}<div class="cores" role="group" aria-label="${escape(item.name)}">${swatches(item)}</div></div>
    </div>`).join('');

  // O mesmo atleta pode ter várias versões na lista. O botão de filtro não é um botão de compra.
  function refresh() {
    for (const count of document.querySelectorAll('.ver b')) count.textContent = selected.size;
    for (const button of document.querySelectorAll('[data-code]')) {
      const { code, cor } = button.dataset;
      const picked = selected.has(idOf({ code }, cor));
      button.setAttribute('aria-pressed', picked);
      if (button.matches('.cromo')) button.querySelector('.sinal').innerHTML = icon(picked ? 'ok' : 'mais');
      if (button.matches('.cores button')) button.querySelector('i').innerHTML = picked ? icon('ok') : '';
      if (button === action) button.innerHTML = picked
        ? icon('ok') + 'Remover · ' + colors[cor] : icon('mais') + 'Adicionar · ' + colors[cor];
    }
    $('.resumo').innerHTML = [...selected.values()].map(({ item, cor }) => `
      <div><span class="retrato">${photo(item, cor)}</span><div>${bio(item)}<b data-cor="${cor}"><i></i>${colors[cor]}</b></div>
      <button data-remove="${idOf(item, cor)}" aria-label="Remover ${escape(item.name)}, ${colors[cor]}">${icon('fechar')}</button></div>`
    ).join('') || '<p>Escolha uma versão para começar.</p>';
  }
  function indicate(group, color) {
    for (const button of $(group).children) {
      const active = button.dataset.cor === color;
      button.setAttribute('aria-pressed', active);
      button.querySelector('i').innerHTML = active ? icon('ok') : '';
    }
  }
  function filter(color) {
    indicate('#album .cores', color);
    $('.grade').innerHTML = cromos.map(item => `
      <button class="cromo" data-code="${item.code}" data-cor="${color}" aria-label="${escape(item.name)}, ${item.code}, ${colors[color]}">
        <span class="retrato">${photo(item, color)}<span class="sinal"></span></span>
        <span class="nome">${escape(item.name)}</span><span class="codigo">${flag(item)} ${item.code}</span>
      </button>`).join('');
    refresh();
  }
  let current = 0;
  function focusPlayer(index, color = action.dataset.cor || 'ouro') {
    current = (index + cromos.length) % cromos.length;
    const item = cromos[current];
    indicate('#craque .cores', color);
    $('#craque .phone').dataset.cor = color;
    $('.arte').classList.remove('sem-foto');
    $('.arte').innerHTML = photo(item, color, true);
    $('.indice').textContent = String(current + 1).padStart(2, '0') + ' / ' + String(cromos.length).padStart(2, '0');
    $('.jogador').innerHTML = bio(item);
    Object.assign(action.dataset, { code: item.code, cor: color });
    refresh();
  }

  document.querySelector('main').addEventListener('click', event => {
    const btn = event.target.closest('button');
    if (!btn) return;
    const { code, cor } = btn.dataset;
    if (btn.matches('.ver')) return dialog.showModal();
    if (btn.matches('.folhear button')) return focusPlayer(current + (btn.matches(':first-child') ? -1 : 1));
    if (btn.matches('#album .cores button')) return filter(cor);
    if (btn.matches('#craque .cores button')) return focusPlayer(current, cor);
    if (!code) return;
    const item = cromos.find(c => c.code === code);
    const id = idOf(item, cor);
    if (selected.has(id)) selected.delete(id);
    else selected.set(id, { item, cor });
    const portrait = btn.closest('.linha')?.querySelector('.retrato');
    if (portrait) {
      portrait.classList.remove('sem-foto');
      portrait.innerHTML = photo(item, cor);
    }
    refresh();
  });
  dialog.addEventListener('click', event => {
    const btn = event.target.closest('[data-remove]');
    if (!btn) return;
    const index = [...selected.keys()].indexOf(btn.dataset.remove);
    selected.delete(btn.dataset.remove);
    refresh();
    const remaining = dialog.querySelectorAll('[data-remove]');
    (remaining[index] ?? remaining[index - 1] ?? dialog.querySelector('form button')).focus();
  });
  search.oninput = () => {
    const query = normalize(search.value);
    const rows = [...document.querySelectorAll('.linha')];
    rows.forEach((row, i) => {
      const { name, code, country } = cromos[i];
      row.hidden = !normalize(`${name} ${code} ${country}`).includes(query);
    });
    $('.vazio').hidden = rows.some(row => !row.hidden);
  };
  $('.vazio button').onclick = () => {
    search.value = '';
    search.oninput();
    search.focus();
  };
  focusPlayer(0);
  filter('ouro');
})();
