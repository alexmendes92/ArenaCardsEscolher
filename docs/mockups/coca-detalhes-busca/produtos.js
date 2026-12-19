function cocaView(b, i) {
  var idx = i === undefined ? 2 : Math.max(0, Math.min(cola.length - 1, Number(i) || 0));
  var c = cola[idx];

  if (!b) {
    var picked = 0;
    for (var k = 0; k < cola.length; k++) {
      if (count(cola[k]) > 0) picked++;
    }

    var players = cola.map(function (item) {
      return (
        '<div class="player">' +
          '<button type="button" class="identity" data-zoom="' + esc(item.id) + '" aria-label="Ampliar ' + esc(item.code) + ' ' + esc(item.name) + '">' +
            photo(item) +
            '<span class="bio">' +
              '<strong>' + esc(item.name) + '</strong>' +
              '<span class="meta"><b>' + esc(item.code) + '</b>' + flag(item) + '<span>' + esc(item.team) + '</span></span>' +
            '</span>' +
          '</button>' +
          pick(item) +
        '</div>'
      );
    }).join('');

    return (
      '<section class="coke-list">' +
        '<div class="soda">' +
          '<div class="copy">' +
            '<small>' + icon('cards') + 'Copa 2022</small>' +
            '<h2>Coca-Cola</h2>' +
            '<p>Série especial · 5 figurinhas</p>' +
          '</div>' +
          '<div class="fan" aria-hidden="true">' +
            photo(cola[1]) +
            photo(cola[3]) +
            photo(cola[2]) +
          '</div>' +
          '<svg class="wave" viewBox="0 0 390 100" preserveAspectRatio="none" aria-hidden="true">' +
            '<path fill="#ffffff" stroke="none" d="M0,64 C95,12 245,98 390,34 L390,100 L0,100 Z"></path>' +
          '</svg>' +
        '</div>' +
        '<div class="roster">' +
          '<div class="roster-head">' +
            '<h3>Figurinhas</h3>' +
            '<small>' + picked + ' de 5 na lista</small>' +
          '</div>' +
          players +
        '</div>' +
      '</section>'
    );
  }

  var active = count(c) > 0;
  var pos = (idx + 1 < 10 ? '0' : '') + (idx + 1) + ' / 05';

  var reel = cola.map(function (item, slideIdx) {
    return (
      '<button type="button" data-slide="' + slideIdx + '" aria-pressed="' + (slideIdx === idx) + '" aria-label="' + esc(item.code) + ' ' + esc(item.name) + (count(item) ? ', na lista' : '') + '">' +
        photo(item) +
        (count(item) ? '<i>' + icon('check') + '</i>' : '') +
        '<span>' + esc(item.code) + '</span>' +
      '</button>'
    );
  }).join('');

  return (
    '<section class="coke-stage">' +
      '<div class="poster">' +
        '<svg class="wave" viewBox="0 0 390 100" preserveAspectRatio="none" aria-hidden="true">' +
          '<path fill="#ffffff" stroke="none" d="M0,68 C110,18 250,96 390,32 L390,100 L0,100 Z"></path>' +
        '</svg>' +
        '<div class="poster-head">' +
          '<h2>Coca-Cola</h2>' +
          '<small>Copa 2022</small>' +
        '</div>' +
        '<div class="turntable">' +
          '<button type="button" data-turn="-1" aria-label="Figurinha anterior">' + icon('anterior') + '</button>' +
          '<button type="button" class="jumbo" data-zoom="' + esc(c.id) + '" aria-label="Ampliar ' + esc(c.code) + ' ' + esc(c.name) + '">' +
            photo(c) +
            '<i>' + icon('abrir') + '</i>' +
          '</button>' +
          '<button type="button" data-turn="1" aria-label="Próxima figurinha">' + icon('proxima') + '</button>' +
        '</div>' +
        '<div class="position">' + pos + '</div>' +
      '</div>' +
      '<div class="caption">' +
        '<b>' + esc(c.code) + '</b>' +
        '<h3>' + esc(c.name) + '</h3>' +
        '<p>' + flag(c) + '<span>' + esc(c.team) + '</span></p>' +
      '</div>' +
      '<div class="reel">' + reel + '</div>' +
      '<button type="button" class="primary" data-pick="' + esc(c.id) + '" aria-pressed="' + active + '">' +
        (active ? icon('apagar') + 'Remover da lista' : icon('mais') + 'Adicionar à lista') +
      '</button>' +
    '</section>'
  );
}

function detailView(b, i, q) {
  var idx = i === undefined ? 0 : Math.max(0, Math.min(messi.length - 1, Number(i) || 0));
  var qty = q === undefined ? 1 : Math.max(1, Math.min(99, Math.round(Number(q) || 1)));
  var c = messi[idx];
  var atual = count(c);

  var tones = {
    'Lilás': '#b9a1dc',
    'Bronze': '#b87333',
    'Prata': '#9ea3ab',
    'Ouro': '#c9972c'
  };

  var athlete = (
    '<div class="athlete">' +
      '<small>' + icon('crown') + 'Extra Sticker Legend</small>' +
      '<h2>' + esc(c.name) + '</h2>' +
      '<span class="meta">' + flag(c) + '<span>' + esc(c.team) + '</span> · Copa ' + esc(c.year) + ' · <b>' + esc(c.code) + '</b></span>' +
    '</div>'
  );

  var saveLabel = atual === 0 ? 'Adicionar à lista' : (qty === atual ? 'Remover da lista' : 'Atualizar lista');
  var saveIcon = atual === 0 ? icon('mais') : (qty === atual ? icon('apagar') : icon('check'));

  var purchase = (
    '<div class="purchase">' +
      '<div class="quantity">' +
        '<div class="quantity-label">' +
          '<span>Quantidade</span>' +
          '<small>' + esc(c.color) + (atual > 0 ? ' · ' + atual + ' na lista' : '') + '</small>' +
        '</div>' +
        '<div class="counter">' +
          '<button type="button" data-step="-1" aria-label="Diminuir quantidade"' + (qty <= 1 ? ' disabled' : '') + '>' + icon('menos') + '</button>' +
          '<output>' + qty + '</output>' +
          '<button type="button" data-step="1" aria-label="Aumentar quantidade"' + (qty >= 99 ? ' disabled' : '') + '>' + icon('mais') + '</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="primary' + (qty === atual ? ' remove' : '') + '" data-save="' + esc(c.id) + '">' +
        saveIcon + saveLabel +
      '</button>' +
    '</div>'
  );

  if (!b) {
    var swatches = messi.map(function (v, colorIdx) {
      var selected = colorIdx === idx;
      var tone = tones[v.color] || '#b9a1dc';
      return (
        '<button type="button" data-color="' + colorIdx + '" aria-pressed="' + selected + '">' +
          '<span class="tone" style="--tone:' + tone + '"></span>' +
          '<i>' + (selected ? icon('check') : '') + '</i>' +
          '<span>' + esc(v.color) + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<section class="detail focused">' +
        '<div class="showcase">' +
          '<i class="ornaments" aria-hidden="true">' + icon('estrela') + icon('estrela') + icon('estrela') + '</i>' +
          '<button type="button" class="jumbo" data-zoom="' + esc(c.id) + '" aria-label="Ampliar ' + esc(c.code) + ' ' + esc(c.name) + ' ' + esc(c.color) + '">' +
            photo(c) +
            '<i>' + icon('abrir') + '</i>' +
          '</button>' +
        '</div>' +
        '<div class="sheet">' +
          athlete +
          '<h3>Escolha a versão</h3>' +
          '<div class="swatches">' + swatches + '</div>' +
          purchase +
        '</div>' +
      '</section>'
    );
  }

  var variants = messi.map(function (v, colorIdx) {
    var selected = colorIdx === idx;
    return (
      '<button type="button" data-color="' + colorIdx + '" aria-pressed="' + selected + '">' +
        photo(v) +
        '<span>' + esc(v.color) + '</span>' +
        (selected ? '<i>' + icon('check') + '</i>' : '') +
      '</button>'
    );
  }).join('');

  return (
    '<section class="detail compare">' +
      '<div class="compare-head">' +
        athlete +
        '<button type="button" class="zoom-chip" data-zoom="' + esc(c.id) + '" aria-label="Ampliar ' + esc(c.code) + ' ' + esc(c.name) + ' ' + esc(c.color) + '">' +
          icon('abrir') + '<span>' + esc(c.color) + '</span>' +
        '</button>' +
      '</div>' +
      '<div class="variants">' + variants + '</div>' +
      purchase +
    '</section>'
  );
}
