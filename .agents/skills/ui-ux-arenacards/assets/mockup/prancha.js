'use strict';

// Moldura independente do conteúdo. A troca de modo não recria nenhuma tela.
(() => {
  const main = document.querySelector('main');
  const nav = document.querySelector('.studio nav');
  const picker = document.querySelector('.studio select');
  const panels = [...main.querySelectorAll(':scope > article')];
  const mobile = matchMedia('(max-width: 680px)');
  const single = new URLSearchParams(location.search).get('tela');
  const isolated = panels.some(panel => panel.id === single);
  document.body.classList.toggle('isolada', isolated);
  document.body.style.setProperty('--n', Math.min(5, panels.length));

  const scale = new ResizeObserver(entries => {
    for (const { target, contentRect } of entries) {
      target.style.setProperty('--escala', contentRect.width / 390);
    }
  });
  // Não usar o id puro: o salto de âncora esconderia a navegação da prancha.
  const current = () => location.hash.replace(/^#ver-/, '');
  function choose(id) {
    if (current() !== id) location.hash = id ? 'ver-' + id : '';
  }
  nav.firstElementChild.onclick = () => choose('');
  panels.forEach((panel, index) => {
    const title = panel.dataset.nome;
    const number = String(index + 1).padStart(2, '0');
    picker.add(new Option(number + ' · ' + title, panel.id));
    const button = document.createElement('button');
    button.textContent = index + 1;
    button.setAttribute('aria-label', number + ' · ' + title);
    button.onclick = () => choose(panel.id);
    nav.append(button);

    const label = document.createElement('button');
    label.className = 'legenda';
    label.innerHTML = `<span>${number}</span>${title}<svg aria-hidden="true"><use href="#ampliar"/></svg>`;
    label.onclick = () => {
      choose(panel.id);
      button.focus();
    };
    const frame = document.createElement('div');
    frame.className = 'frame';
    frame.append(panel.querySelector('.phone'));
    panel.append(label, frame);
    panel.setAttribute('aria-label', title);
    scale.observe(frame);
  });

  function show() {
    const id = isolated ? single : current();
    const active = panels.find(p => p.id === id) ?? (mobile.matches || panels.length === 1 ? panels[0] : null);
    main.classList.toggle('unica', !!active);
    panels.forEach((panel, i) => {
      panel.hidden = !!active && active !== panel;
      nav.children[i + 1].setAttribute('aria-pressed', panel === active);
    });
    nav.firstElementChild.setAttribute('aria-pressed', !active);
    picker.value = (active ?? panels[0]).id;
  }
  picker.onchange = () => choose(picker.value);
  mobile.addEventListener('change', show);
  window.addEventListener('hashchange', show);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !isolated && !mobile.matches && location.hash &&
        !document.querySelector('dialog[open]') && !event.target.matches('input,textarea,select')) {
      choose('');
      nav.firstElementChild.focus();
    }
  });
  show();
})();
