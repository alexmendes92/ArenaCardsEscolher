function normText(value) {
  return String(value == null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function normCompact(value) {
  return normText(value).replace(/[\s-]+/g, '');
}

function cardCategoryText(c) {
  if (c.type === 'coca') return 'coca-cola coca';
  if (c.type === 'legend') return 'legend extra sticker legend';
  return 'selecoes selecao';
}

function matches(query, year) {
  var targetYear = String(year == null ? '' : year).trim();
  var rawQuery = normText(query).trim();
  var words = rawQuery.replace(/-/g, ' ').replace(/\b([a-z]{1,3})\s+(\d{1,2})\b/g, '$1$2').split(/\s+/).filter(Boolean);
  var compactQuery = rawQuery.replace(/[\s-]+/g, '');
  var exactCode = cards.some(c => normCompact(c.code) === compactQuery);

  var filtered = cards.filter(function (c) {
    if (targetYear && c.year !== targetYear) return false;
    if (!words.length) return true;
    if (exactCode) return normText(c.code) === compactQuery;

    var haystack = normText([
      c.code,
      c.name,
      c.color,
      cardCategoryText(c),
      c.team,
      'Copa ' + c.year
    ].join(' ')).replace(/-/g, ' ');

    var haystackCompact = haystack.replace(/\s+/g, '');

    return words.every(function (w) {
      if (/^[a-z]{1,3}\d{1,2}$/.test(w)) return normText(c.code) === w;
      return haystack.indexOf(w) !== -1;
    }) || (!/\d/.test(compactQuery) && haystackCompact.includes(compactQuery));
  });

  return filtered;
}

function toneVar(color) {
  var map = {
    'Lilás': '#b9a1dc',
    'Bronze': '#b87333',
    'Prata': '#9ea3ab',
    'Ouro': '#d4a62a'
  };
  return map[color] || '#837f70';
}

function groupLegends(items) {
  var groups = [];
  var indexByKey = {};
  for (var i = 0; i < items.length; i++) {
    var c = items[i];
    var key = c.year + '|' + c.code + '|' + c.name;
    if (indexByKey[key] === undefined) {
      indexByKey[key] = groups.length;
      groups.push([c]);
    } else {
      groups[indexByKey[key]].push(c);
    }
  }
  return groups;
}

function renderSuggestions(recent) {
  var shortcuts = ['BRA1', 'Brasil', 'Messi', 'Coca-Cola', 'Modrić'];
  var recentList = Array.isArray(recent) ? recent.filter(function (t) {
    return String(t == null ? '' : t).trim() !== '';
  }) : [];

  var recentHtml = recentList.length
    ? '<div class="suggestion-group">' +
        '<span class="suggestion-label">' + icon('relogio') + ' Recentes</span>' +
        '<div class="suggestion-chips">' +
          recentList.map(function (term) {
            var safe = esc(term);
            return '<button type="button" data-term="' + safe + '">' + safe + '</button>';
          }).join('') +
        '</div>' +
      '</div>'
    : '';

  var shortcutsHtml =
    '<div class="suggestion-group">' +
      '<span class="suggestion-label">' + icon('spark') + ' Atalhos</span>' +
      '<div class="suggestion-chips">' +
        shortcuts.map(function (term) {
          var safe = esc(term);
          return '<button type="button" data-term="' + safe + '">' + safe + '</button>';
        }).join('') +
      '</div>' +
    '</div>';

  return '<div class="suggestions">' + recentHtml + shortcutsHtml + '</div>';
}

function renderFastResults(list) {
  var out = [];
  var legendIndices = {};

  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    if (c.type === 'legend') {
      var key = c.year + '|' + c.code + '|' + c.name;
      if (legendIndices[key] === undefined) {
        legendIndices[key] = out.length;
        out.push({ kind: 'legend', items: [c] });
      } else {
        out[legendIndices[key]].items.push(c);
      }
    } else {
      out.push({ kind: 'single', item: c });
    }
  }

  return out.map(function (entry) {
    if (entry.kind === 'single') {
      var c = entry.item;
      return (
        '<div class="hit">' +
          '<button type="button" class="identity" data-zoom="' + esc(c.id) + '" aria-label="Ampliar ' + esc(c.code) + ' ' + esc(c.name) + '">' +
            photo(c) +
            '<span class="bio">' +
              '<strong>' + esc(c.name) + '</strong>' +
              '<span class="meta"><b>' + esc(c.code) + '</b> ' + flag(c) + ' ' + esc(c.team) + ' · ' + esc(c.year) + '</span>' +
            '</span>' +
          '</button>' +
          pick(c) +
        '</div>'
      );
    }

    var group = entry.items;
    var rep = group[0];
    var choicesHtml = group.map(function (variant) {
      return (
        '<div class="choice" style="--tone:' + toneVar(variant.color) + '">' +
          '<small>' + esc(variant.color) + '</small>' +
          pick(variant) +
        '</div>'
      );
    }).join('');

    return (
      '<div class="hit legend-hit">' +
        '<button type="button" class="identity" data-zoom="' + esc(rep.id) + '" aria-label="Ampliar ' + esc(rep.code) + ' ' + esc(rep.name) + '">' +
          photo(rep) +
          '<span class="bio">' +
            '<small class="legend-label">' + icon('crown') + ' Extra Sticker Legend</small>' +
            '<strong>' + esc(rep.name) + '</strong>' +
            '<span class="meta"><b>' + esc(rep.code) + '</b> ' + flag(rep) + ' ' + esc(rep.team) + ' · ' + esc(rep.year) + '</span>' +
          '</span>' +
        '</button>' +
        '<div class="choices">' + choicesHtml + '</div>' +
      '</div>'
    );
  }).join('');
}

function renderTile(c) {
  return (
    '<div class="tile">' +
      '<button type="button" data-zoom="' + esc(c.id) + '" aria-label="Ampliar ' + esc(c.code) + ' ' + esc(c.name) + '">' +
        photo(c) +
        '<span><b>' + esc(c.code) + '</b> ' + esc(c.year) + '</span>' +
        '<strong>' + esc(c.name) + '</strong>' +
      '</button>' +
      pick(c) +
    '</div>'
  );
}

function renderVisualResults(list) {
  var normals = [];
  var legends = [];
  var cocas = [];

  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    if (c.type === 'legend') legends.push(c);
    else if (c.type === 'coca') cocas.push(c);
    else normals.push(c);
  }

  var sections = [];

  if (normals.length) {
    sections.push(
      '<section class="shelf">' +
        '<h3>' + icon('bandeira') + ' Seleções</h3>' +
        '<div class="tiles">' + normals.map(renderTile).join('') + '</div>' +
      '</section>'
    );
  }

  if (legends.length) {
    var families = groupLegends(legends).map(function (group) {
      var rep = group[0];
      var choicesHtml = group.map(function (variant) {
        return (
          '<div class="choice" style="--tone:' + toneVar(variant.color) + '">' +
            '<button type="button" data-zoom="' + esc(variant.id) + '" aria-label="Ampliar ' + esc(variant.name) + ' ' + esc(variant.color) + '">' +
              photo(variant) +
              '<span>' + esc(variant.color) + '</span>' +
            '</button>' +
            pick(variant) +
          '</div>'
        );
      }).join('');

      return (
        '<div class="family">' +
          '<div class="family-head">' +
            '<strong>' + esc(rep.name) + '</strong>' +
            '<span>' + esc(rep.code) + ' · ' + esc(rep.year) + '</span>' +
          '</div>' +
          '<div class="choices">' + choicesHtml + '</div>' +
        '</div>'
      );
    }).join('');

    sections.push(
      '<section class="shelf">' +
        '<h3>' + icon('crown') + ' Extra Sticker Legend</h3>' +
        families +
      '</section>'
    );
  }

  if (cocas.length) {
    sections.push(
      '<section class="shelf">' +
        '<h3>' + icon('spark') + ' Série Coca-Cola</h3>' +
        '<div class="tiles">' + cocas.map(renderTile).join('') + '</div>' +
      '</section>'
    );
  }

  if (sections.length === 2 && normals.length <= 2 && legends.length && cocas.length <= 2) {
    return '<div class="shelf-pair">' + sections.join('') + '</div>';
  }
  return sections.join('');
}

function searchView(b, query, year, recent) {
  var isVisual = Boolean(b);
  var q = String(query == null ? '' : query);
  var y = String(year == null ? '' : year).trim();
  var list = matches(q, y);
  var inList = list.reduce(function (sum, c) {
    return sum + Number(count(c) > 0);
  }, 0);

  var title = isVisual ? 'Busca por coleção' : 'Buscar figurinhas';
  var modeClass = isVisual ? 'visual' : 'fast';
  var countLabel = list.length === 1 ? '1 figurinha' : list.length + ' figurinhas';

  var headHtml =
    '<div class="find-head">' +
      '<h2>' + title + '</h2>' +
      '<div class="query">' +
        '<label class="field">' +
          icon('lupa') +
          '<input type="text" aria-label="Buscar por nome, código ou seleção" placeholder="Nome, código ou time" value="' + esc(q) + '" autocomplete="off">' +
        '</label>' +
        '<button type="button" data-clear aria-label="Limpar busca">' + icon('fechar') + '</button>' +
      '</div>' +
      '<div class="filters">' +
        '<button type="button" data-year="" aria-pressed="' + (y === '' ? 'true' : 'false') + '">Todas</button>' +
        '<button type="button" data-year="2026" aria-pressed="' + (y === '2026' ? 'true' : 'false') + '">Copa 2026</button>' +
        '<button type="button" data-year="2022" aria-pressed="' + (y === '2022' ? 'true' : 'false') + '">Copa 2022</button>' +
      '</div>' +
      (isVisual ? '' : '<p class="key-hint"><kbd>Ctrl K</kbd> Buscar · <kbd>↓</kbd> Navegar</p>') +
    '</div>';

  var suggestionsHtml = q.trim() === '' ? renderSuggestions(recent) : '';

  var bodyHtml = list.length === 0
    ? '<div class="no-results"><p>Nenhuma figurinha encontrada</p><button type="button" data-reset-search>Recomeçar busca</button></div>'
    : (isVisual ? renderVisualResults(list) : renderFastResults(list));

  var resultsHtml =
    '<div class="results" role="region" aria-label="Resultados">' +
      suggestionsHtml +
      '<div class="summary">' +
        '<h3 aria-live="polite">' + countLabel + '</h3>' +
        '<small>' + inList + ' na lista</small>' +
      '</div>' +
      bodyHtml +
    '</div>';

  return '<section class="find ' + modeClass + '">' + headHtml + resultsHtml + '</section>';
}
