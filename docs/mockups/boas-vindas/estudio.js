// Galeria de protótipos. Só usa o acervo local, sem acessar dados da loja.
const main = document.querySelector('main');
const slides = [...document.querySelectorAll('article')];
const nav = [...document.querySelectorAll('nav button')];
const dialog = document.querySelector('dialog');
const content = document.querySelector('#content');
const resize = new ResizeObserver(entries => {
  for (const { target, contentRect } of entries) {
    if (contentRect.width) target.style.setProperty('--scale', contentRect.width / 390);
  }
});

for (const [index, slide] of slides.entries()) {
  const screen = slide.querySelector('.screen');
  if (!screen.querySelector('header')) screen.prepend(document.querySelector('#cabecalho').content.cloneNode(true));
  const label = document.createElement('button');
  label.className = 'label';
  label.innerHTML = '<span>' + (slide.dataset.variant || '0' + (index + 1)) + '</span>' + slide.getAttribute('aria-label')
    + '<svg aria-hidden="true"><use href="#abrir"/></svg>';
  label.onclick = () => {
    choose(main.classList.contains('single') ? 0 : index + 1);
    label.focus({ preventScroll: true });
    label.scrollIntoView({ block: 'nearest' });
  };
  slide.prepend(label);
  resize.observe(slide.querySelector('.frame'));
}

function choose(n) {
  main.classList.toggle('single', n !== 0);
  slides.forEach((slide, i) => {
    slide.hidden = n !== 0 && i + 1 !== n;
    const label = slide.querySelector('.label');
    label.title = n ? 'Voltar à comparação' : 'Ampliar';
    label.setAttribute('aria-label', label.title + ': ' + slide.getAttribute('aria-label'));
    label.querySelector('use').setAttribute('href', n ? '#fechar' : '#abrir');
  });
  nav.forEach((button, i) => button.setAttribute('aria-pressed', i === n));
}

nav.forEach((button, i) => button.onclick = () => choose(i));
choose(new URLSearchParams(location.search).has('voltar') ? 2 : matchMedia('(max-width: 560px)').matches ? 1 : 0);

document.addEventListener('keydown', e => {
  if (dialog.open || !main.classList.contains('single')) return;
  const current = slides.findIndex(slide => !slide.hidden);
  let n;
  if (e.key === 'ArrowLeft') n = (current + slides.length - 1) % slides.length + 1;
  if (e.key === 'ArrowRight') n = (current + 1) % slides.length + 1;
  if (e.key === 'Escape') n = 0;
  if (n !== undefined) {
    choose(n);
    nav[n].focus();
  }
});

const years = [...document.querySelectorAll('.years button')];
for (const option of years) {
  option.onclick = () => years.forEach(button => button.setAttribute('aria-pressed', button === option));
}

const players = [
  ['Lionel Messi', 'Argentina', 'ARG17'],
  ['Vinícius Júnior', 'Brasil', 'BRA14'],
  ['Cristiano Ronaldo', 'Portugal', 'POR15'],
  ['Kylian Mbappé', 'França', 'FRA20'],
];
const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
function examples(term) {
  const result = content.querySelector('[role="status"]');
  result.replaceChildren();
  for (const [name, country, code] of players) {
    if (!normalize([name, country, code].join(' ')).includes(normalize(term))) continue;
    const row = document.createElement('div');
    row.className = 'sample';
    row.innerHTML = '<span><strong>' + name + '</strong>' + code + ' · ' + country + '</span>';
    row.prepend(document.querySelector('[data-cromo="' + code + '"]').cloneNode());
    result.append(row);
  }
  if (!result.childElementCount) result.textContent = 'Sem resultado nesta amostra de quatro figurinhas.';
}

function preview(button) {
  if (button.closest('.books')) {
    location.search = '?copa=' + button.dataset.year;
    return;
  }
  const action = button.dataset.action;
  const title = document.querySelector('#title');
  const year = button.dataset.year || (button.closest('.match') ?
    years.find(item => item.getAttribute('aria-pressed') === 'true').textContent : '2026');
  if (action === 'ajuda') {
    title.textContent = 'Como funciona?';
    content.innerHTML = '<ol><li>Escolha a Copa do seu álbum.</li><li>Procure as figurinhas no catálogo ou cole uma lista de códigos.</li><li>Confira as quantidades e copie a lista quando terminar.</li></ol>';
  } else if (action === 'colar') {
    title.textContent = 'Colar minha lista';
    content.innerHTML = '<label>Códigos das figurinhas<textarea rows="4" placeholder="BRA14, ARG17, POR15"></textarea></label><p>Use códigos de exemplo. Nada será salvo ou enviado.</p>';
  } else if (action === 'busca') {
    title.textContent = 'Buscar na Copa 2026';
    content.innerHTML = '<label>Jogador, código ou seleção<input type="search" placeholder="Ex.: Brasil" autocomplete="off"></label><div role="status"></div>';
    content.querySelector('input').oninput = e => examples(e.target.value);
    examples('');
  } else if (action === 'jogador') {
    title.textContent = button.querySelector('img').alt;
    const img = button.querySelector('img').cloneNode();
    img.className = 'portrait';
    content.innerHTML = '<p>Extra Sticker Legend · ' + button.querySelector('small').textContent + ' · 2026</p>';
    content.prepend(img);
  } else {
    title.textContent = 'Catálogo · Copa ' + year;
    if (year === '2026') {
      content.innerHTML = '<p>Amostra de figurinhas desta edição</p><div role="status"></div>';
      examples('');
    } else {
      const cover = document.querySelector('[data-year="' + year + '"] img').cloneNode();
      cover.className = 'portrait';
      content.innerHTML = '<p>Prévia da edição selecionada</p>';
      content.prepend(cover);
    }
  }
  dialog.showModal();
  dialog.querySelector('input, textarea')?.focus();
}

document.querySelectorAll('[data-action]').forEach(button => button.onclick = () => preview(button));
dialog.querySelector('button').onclick = () => dialog.close();
dialog.addEventListener('close', () => content.replaceChildren());
dialog.onclick = event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
};
