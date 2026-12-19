// Três estudos da segunda tela. O ensaio nunca lê ou grava a lista da loja.
(function renderEdition(){
  const params = new URLSearchParams(location.search);
  const year = params.get('copa') || (params.has('voltar') ? '' : document.body.dataset.start);
  const editions = {
    2026: { host: 'Canadá, México e EUA', total: '48 seleções · 980 figurinhas', stars: ['BRA14','ARG17','FRA20','POR15','ESP15','GER14'], legends: ['LM','VJ','KM'], trophy: 'FWC8' },
    2022: { host: 'Catar', total: '32 seleções · 670 figurinhas', stars: ['BRA17','ARG20','FRA19','POR18','ESP15','GER14'], legends: ['EXTRA01','EXTRA03','EXTRA04'], trophy: 'FWC2' },
    2018: { host: 'Rússia', total: '32 seleções · 682 figurinhas', stars: ['371','288','209','130','146','441'] },
  };
  if (!Object.hasOwn(editions, year)) return;
  const meta = editions[year];
  const countries = {
    BRA: ['Brasil', 'br.webp', 352], ARG: ['Argentina', 'ar.webp', 272],
    FRA: ['França', 'fr.svg', 192], POR: ['Portugal', 'pt.webp', 112],
    ESP: ['Espanha', 'es.webp', 132], GER: ['Alemanha', 'de.svg', 432],
  };
  const codes = Object.keys(countries);
  const teams = Object.values(nomesPorCopa[year]).flatMap((players, i) => players.map((name, j) => ({
    name, team: codes[i], code: year === '2018' ? String(countries[codes[i]][2] + j) : codes[i] + (j + 1),
  })));
  const featured = meta.stars.map(code => teams.find(item => item.code === code));
  const legends = year === '2018'
    ? [{code:'680', name:'Pelé'}, {code:'681', name:'Miroslav Klose'}]
    : meta.legends.map((code, i) => ({
      code: code + '-ouro', name: [featured[1],featured[0],featured[2]][i].name + ' · Ouro',
    }));
  const specials = year === '2018'
    ? [{code:'2', name:'Troféu da Copa'}, {code:'7', name:'Bola oficial'}, {code:'13', name:'Estádio Luzhniki'}]
    : [{code:'FWC2', name: year === '2026' ? 'Emblema oficial' : 'Troféu oficial'},
       {code:'FWC3', name: year === '2026' ? 'Mascotes oficiais' : 'Troféu oficial'},
       {code:'FWC5', name: year === '2026' ? 'Bola oficial' : 'Mascote oficial'}];
  const all = [...teams, ...legends, ...specials];
  // A versão HTML portátil inclui os mesmos arquivos dentro do documento.
  const artist = name => window.albumImages?.[name] || name;
  const photo = name => artist('../../../public/fotos/' + name + '.webp');
  const cover = artist('../../../src/escolher/album-' + year + '.webp');
  const flag = team => `<img class="flag" alt="" src="${artist('../../../src/escolher/flags/' + countries[team][1])}">`;
  const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
  const pict = (src, cls = '') => `<img class="${cls}" alt="" src="${src}">`;
  const shirt = team => `<svg class="shirt" viewBox="0 0 110 105" aria-hidden="true" fill="none">
    <path d="M36 8 21 13 3 40l18 12 8-11-2 54q28 6 56 0l-2-54 8 11 18-12-18-27-15-5q-19 14-38 0Z" fill="var(--kit)" stroke="#142b30" stroke-width="1.8"/>
    <path d="M35 9q19 24 40 0M7 36l17 12m62 0 17-12" stroke="var(--trim)" stroke-width="5"/>
    <path d="M29 42 22 15m59 27 7-27M29 91q26 5 52 0" stroke="#101a151f" stroke-width="2"/>
    <text x="55" y="65" fill="var(--trim)" stroke="none" text-anchor="middle" font-size="21" letter-spacing="-1" font-family="Space Grotesk">${team}</text>
  </svg>`;
  function sticker(item) {
    if (year === '2018') return `<span class="shirt-card" data-team="${item.team}">${flag(item.team)}${shirt(item.team)}</span>`;
    return pict(photo((year === '2026' ? 'destaques-2026/' : '2022-') + item.code));
  }
  const selected = new Set();
  let activeTeam = 'BRA';
  const albums = `<button data-do="albums" class="return">${icon('proxima')}Álbuns</button>`;
  const mark = document.querySelector('.studio .brand').outerHTML;
  const list = `<button class="counter" data-do="review">${icon('lista')}Lista <span data-count>0</span></button>`;
  const bar = `<header class="album-bar">${albums}${mark}${list}</header>`;
  const search = `<div class="find-bar"><button data-do="find">${icon('lupa')}Jogador ou código</button>
    <button data-do="paste">${icon('lista')}Colar lista</button></div>`;
  const sparkle = icon('estrela');
  const teamTiles = codes.map(c => {
    const line = teams.filter(item => item.team === c);
    return `<button data-do="team" data-team="${c}">${flag(c)}
      <span>${countries[c][0]}<small>${line[0].code}–${line.at(-1).code}</small></span>${icon('proxima')}</button>`;
  }).join('');
  const legendArt = year === '2018' ? pict(artist('taca.svg')) :
    [0,1].map(i => pict(photo('md/' + year + '-' + legends[i].code))).join('');
  const trophyArt = year === '2018' ? pict(artist('bola.svg')) :
    pict(photo(year === '2026' ? 'destaques-2026/FWC8' : '2022-FWC2'));
  const landing = `${bar}<div class="stadium-mini">
    <div class="field-lines"></div>
    <h2>Copa <em>${year}</em></h2><p>${meta.host}</p>
    <div class="fans" aria-hidden="true">${[1,3,0].map(i => sticker(featured[i])).join('')}${sparkle}${sparkle}</div>
    ${search}</div>
    <div class="catalog-body"><h3>Por seleção</h3>
      <div class="team-tiles">${teamTiles}</div>
      <h3>Além das seleções</h3>
      <div class="extras">
        <button data-do="legends"><span>${year === '2018' ? 'Lendas' : 'Legends'}${icon('seta')}</span><i>${legendArt}</i></button>
        <button data-do="specials"><span>Especiais${icon('seta')}</span><i>${trophyArt}</i></button>
      </div>
    </div>`;
  const tabs = {featured:'Destaques', team:'Seleções', legends:year === '2018' ? 'Lendas' : 'Legends', specials:'Especiais'};
  const shelf = `${bar}<div class="shelf-head">
      <span class="cover">${pict(cover)}</span>
      <div><small>${meta.host}</small><h2>Copa ${year}</h2><p>${meta.total}</p></div>
    </div>
    ${search}
    <div class="shelf-tabs">${Object.entries(tabs).map(([key,title]) =>
      `<button data-tab="${key}" aria-pressed="${key === 'featured'}">${title}</button>`).join('')}</div>
    <div class="shelf-cards"></div>`;
  const checklist = `${bar}<div class="compact-head">
      ${pict(artist('bola.svg'), 'soccer')}
      <b class="kicker">Copa ${year}</b><h2>Quais faltam?</h2>
      <button class="direct-search" data-do="find">${icon('lupa')}Buscar jogador, código ou seleção</button>
    </div>
    <div class="team-strip" role="group" aria-label="Seleção">${codes.map(c =>
      `<button data-switch="${c}" aria-label="${countries[c][0]}">${flag(c)}${c}</button>`).join('')}</div>
    <div class="code-info"><h3></h3><span></span></div>
    <div class="code-grid"></div>
    <button class="quick-review primary" data-do="paste">${icon('lista')}Colar minha lista</button>`;

  const body = document.body;
  body.dataset.edition = year;
  document.title = `Copa ${year} · Após escolher o álbum · ArenaCards`;
  const studio = document.querySelector('.studio');
  studio.querySelector('h1').textContent = 'Após escolher o álbum';
  const tools = studio.querySelector('nav');
  const switcher = document.createElement('div');
  switcher.className = 'ed-switch';
  switcher.setAttribute('role', 'group');
  switcher.setAttribute('aria-label', 'Copa em exibição');
  switcher.innerHTML = ['2026','2022','2018'].map(y =>
    `<button data-year="${y}" aria-pressed="${year === y}">${y}</button>`).join('');
  studio.insertBefore(switcher, tools);
  switcher.onclick = e => {
    if (e.target.dataset.year && e.target.dataset.year !== year) location.search = '?copa=' + e.target.dataset.year;
  };
  tools.innerHTML = '<button aria-pressed="true">Comparar</button>' +
    ['A','B','C'].map(letter=>`<button aria-label="Proposta 02${letter}">${letter}</button>`).join('');
  const main = document.querySelector('main');
  main.innerHTML = [
    ['A', 'Por seleção', 'by-team', landing],
    ['B', 'Vitrine de craques', 'by-photo', shelf],
    ['C', 'Grade de códigos', 'by-code', checklist],
  ].map(([letter, title, cls, html])=>`<article data-variant="02${letter}" aria-label="${title}">
    <div class="frame"><section class="screen ${cls}">${html}</section></div></article>`).join('');

  const modal = document.querySelector('dialog');
  const area = modal.querySelector('#content');
  const title = modal.querySelector('h2');
  const review = document.querySelector('.quick-review');
  const grid = document.querySelector('.code-grid');
  const panel = document.querySelector('.shelf-cards');
  let mode;
  function itemButton(item, face) {
    return `<button data-pick="${item.code}" aria-label="${item.code}, ${item.name}" aria-pressed="${selected.has(item.code)}">${face}</button>`;
  }
  function setShelf(tab) {
    document.querySelectorAll('[data-tab]').forEach(button => button.setAttribute('aria-pressed', button.dataset.tab === tab));
    if (tab === 'team') {
      panel.innerHTML = `<div class="team-tiles">${teamTiles}</div>`;
    } else if (tab === 'featured') {
      panel.innerHTML = `<div class="player-cards">${featured.map(item => itemButton(item,
        `<span class="player-art">${sticker(item)}<i></i></span><strong>${item.code}</strong><small>${item.name}</small>`)).join('')}</div>`;
    } else {
      panel.innerHTML = rows(tab === 'legends' ? legends : specials);
    }
  }
  function showTeam(team) {
    activeTeam = team;
    document.querySelectorAll('[data-switch]').forEach(button => button.setAttribute('aria-pressed', button.dataset.switch === team));
    document.querySelector('.code-info h3').textContent = countries[team][0];
    grid.innerHTML = teams.filter(item => item.team === team).map(item =>
      itemButton(item, `<strong>${item.code}</strong><span>${item.name.replace('Marc-André ter Stegen', 'M. ter Stegen')}</span>`)).join('');
    update();
  }
  function update() {
    const size = selected.size;
    document.querySelectorAll('[data-count]').forEach(el => el.textContent = size);
    document.querySelectorAll('[data-pick]').forEach(el => el.setAttribute('aria-pressed', selected.has(el.dataset.pick)));
    document.querySelector('.code-info span').textContent =
      teams.filter(item => item.team === activeTeam && selected.has(item.code)).length + '/20 na lista';
    review.dataset.do = size ? 'review' : 'paste';
    review.innerHTML = size ? `Revisar lista (${size}) ${icon('seta')}` : `${icon('lista')}Colar minha lista`;
  }
  function rows(items) {
    return `<div class="result-rows">${items.map(item => {
      let graphic = item.team ? flag(item.team) : '';
      if (item.code.endsWith('-ouro')) graphic = pict(photo('md/' + year + '-' + item.code));
      return itemButton(item, `${graphic}<span><strong>${item.name}</strong><small>${item.code}</small></span><i></i>`);
    }).join('')}</div>`;
  }
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  function filter(text) {
    const term = normalize(text);
    const hits = term ? all.filter(i => normalize([i.code,i.name,i.team,countries[i.team]?.[0]].join(' ')).includes(term)) : featured;
    area.querySelector('.hits').innerHTML = hits.length ? rows(hits) : '<p>Não encontramos esse item na amostra.</p>';
  }
  function pasteCodes() {
    const input = area.querySelector('textarea');
    const tokens = input.value.toUpperCase().split(/[\s,;]+/).filter(Boolean);
    const unknown = tokens.filter(token => !all.some(item => item.code.toUpperCase() === token));
    if (!tokens.length || unknown.length) {
      area.querySelector('[role="status"]').textContent = tokens.length ?
        'Há códigos fora da amostra. Confira a edição ou use os exemplos acima.' : 'Cole pelo menos um código.';
      return;
    }
    for (const token of tokens) selected.add(all.find(item => item.code.toUpperCase() === token).code);
    update();
    modal.close();
  }
  function open(action, button) {
    mode = action;
    title.textContent = ({
      find:'Buscar na Copa ' + year, paste:'Colar minha lista', review:'Minha lista · ' + year,
      legends:tabs.legends, specials:'Especiais', team:countries[button.dataset.team]?.[0],
    })[action];
    if (action === 'find') {
      area.innerHTML = '<label>Jogador, código ou seleção<input type="search" autocomplete="off" placeholder="Ex.: Brasil"></label><div class="hits"></div>';
      area.querySelector('input').oninput = e => filter(e.target.value);
      filter('');
    } else if (action === 'paste') {
      const example = featured.slice(0,3).map(i=>i.code).join(', ');
      area.innerHTML = `<label>Códigos da Copa ${year}<textarea rows="3" placeholder="${example}"></textarea></label>
        <p>Exemplo: ${example}. Use apenas códigos de teste.</p>
        <p role="status"></p><button class="primary apply">Adicionar à lista</button>`;
      area.querySelector('.apply').onclick = pasteCodes;
    } else if (action === 'review') {
      area.innerHTML = selected.size ? '<p>Toque em um item para remover.</p>' + rows(all.filter(item => selected.has(item.code)))
        : '<p>Sua lista está vazia. Escolha uma figurinha para começar.</p>';
    } else {
      area.innerHTML = rows(action === 'team' ? teams.filter(i=>i.team === button.dataset.team) : action === 'legends' ? legends : specials);
    }
    area.insertAdjacentHTML('beforeend','<small class="local-note">Amostra de seis seleções. A lista é temporária e não será enviada.</small>');
    if (!modal.open) modal.showModal();
    area.querySelector('input, textarea')?.focus();
  }
  function interact(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.do === 'albums') location.search = '?voltar=2';
    else if (d.do) open(d.do, b);
    else if (d.tab) setShelf(d.tab);
    else if (d.switch) showTeam(d.switch);
    else if (d.pick) {
      if (selected.has(d.pick)) selected.delete(d.pick);
      else selected.add(d.pick);
      update();
      if (modal.open && mode === 'review') {
        open('review', b);
        (area.querySelector('button') || modal.querySelector('button')).focus();
      }
    }
  }
  main.addEventListener('click', interact);
  area.addEventListener('click', interact);
  setShelf('featured');
  showTeam('BRA');
})();
