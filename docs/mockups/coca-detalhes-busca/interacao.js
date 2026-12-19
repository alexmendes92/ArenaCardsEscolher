const cocaState = { '2a': 2, '2b': 2 };

const detailState = {
  '3a': { i: 3, q: count(messi[3]) || 1, syncedCount: count(messi[3]) },
  '3b': { i: 3, q: count(messi[3]) || 1, syncedCount: count(messi[3]) }
};

const searchState = { query: 'Messi', year: '', recent: [] };

function isDialogOpen() {
  return Boolean(document.querySelector('dialog[open]'));
}

function getVisiblePhones(selector) {
  return Array.from(document.querySelectorAll(selector)).filter(
    (phone) => !phone.closest('article[hidden]')
  );
}

function syncDetail(state) {
  const cur = count(messi[state.i]);
  if (cur !== state.syncedCount) {
    state.syncedCount = cur;
    state.q = cur || 1;
  }
}

function getViewHtml(id) {
  const isB = id.endsWith('b');
  if (id === '2a' || id === '2b') {
    return cocaView(isB, cocaState[id]);
  }
  if (id === '3a' || id === '3b') {
    const state = detailState[id];
    syncDetail(state);
    return detailView(isB, state.i, state.q);
  }
  if (id === '4a' || id === '4b') {
    return searchView(isB, searchState.query, searchState.year, searchState.recent);
  }
  return '';
}

function captureFocus(phone) {
  const active = document.activeElement;
  if (!active || !phone.contains(active)) return null;
  if (active.matches('.query input')) {
    return {
      isInput: true,
      value: active.value,
      start: active.selectionStart,
      end: active.selectionEnd,
      dir: active.selectionDirection || 'none'
    };
  }
  const attrs = [];
  for (const attr of active.attributes) {
    if (attr.name.startsWith('data-')) {
      attrs.push('[' + attr.name + '="' + CSS.escape(attr.value) + '"]');
    }
  }
  return attrs.length ? { isInput: false, selector: attrs.join('') } : null;
}

function restoreFocus(phone, focusState) {
  if (!focusState) return;
  if (focusState.isInput) {
    const input = phone.querySelector('.query input');
    if (!input) return;
    if (input.value !== focusState.value) input.value = focusState.value;
    input.focus({ preventScroll: true });
    try {
      input.setSelectionRange(focusState.start, focusState.end, focusState.dir);
    } catch (_) {}
    return;
  }
  const target = phone.querySelector(focusState.selector);
  if (target?.disabled && target.hasAttribute('data-step')) {
    phone.querySelector('[data-step]:enabled')?.focus({ preventScroll: true });
  } else if (target) target.focus({ preventScroll: true });
}

function renderPhone(phone) {
  const id = phone.dataset.id;
  if (!id) return;
  const viewEl = phone.querySelector('.view');
  const resultsEl = phone.querySelector('.results');
  const viewScroll = viewEl ? viewEl.scrollTop : 0;
  const resultsScroll = resultsEl ? resultsEl.scrollTop : 0;
  const focusState = captureFocus(phone);

  phone.innerHTML = appBar() + '<div class="view">' + getViewHtml(id) + '</div>';

  const nextView = phone.querySelector('.view');
  const nextResults = phone.querySelector('.results');
  if (nextView) nextView.scrollTop = viewScroll;
  if (nextResults) nextResults.scrollTop = resultsScroll;

  restoreFocus(phone, focusState);
}

function refresh() {
  for (const phone of getVisiblePhones('article:not([hidden]) .phone')) {
    renderPhone(phone);
  }
}

function updateSearchInPlace(phone) {
  const id = phone.dataset.id;
  const isB = id.endsWith('b');
  const tmp = document.createElement('div');
  tmp.innerHTML = searchView(isB, searchState.query, searchState.year, searchState.recent);

  const liveResults = phone.querySelector('.results');
  const tmpResults = tmp.querySelector('.results');
  if (liveResults && tmpResults) {
    liveResults.innerHTML = tmpResults.innerHTML;
    liveResults.scrollTop = 0;
  }

  const otherId = id === '4a' ? '4b' : '4a';
  for (const other of getVisiblePhones('article:not([hidden]) .phone[data-id="' + otherId + '"]')) {
    renderPhone(other);
    other.querySelector('.results').scrollTop = 0;
  }
}

function focusSearchInput(phone, selectAll) {
  const input = phone.querySelector('.query input');
  if (!input) return;
  input.focus({ preventScroll: true });
  if (selectAll) {
    input.select();
  } else {
    const len = input.value.length;
    try {
      input.setSelectionRange(len, len);
    } catch (_) {}
  }
}

function recordRecent(term) {
  const clean = term.trim().slice(0, 60);
  if (!clean) return;
  searchState.recent = [clean, ...searchState.recent.filter((t) => t !== clean)].slice(0, 6);
}

const mainEl = document.querySelector('main');

if (mainEl) {
  mainEl.addEventListener('click', (e) => {
    if (isDialogOpen() || e.target.closest('dialog')) return;
    const btn = e.target.closest('button');
    if (!btn) return;
    const phone = btn.closest('.phone');
    if (!phone) return;

    const pid = phone.dataset.id;

    if (btn.hasAttribute('data-list')) {
      showList();
      return;
    }

    if (btn.hasAttribute('data-zoom')) {
      const card = byId(btn.dataset.zoom);
      if (card) zoom(card);
      return;
    }

    if (btn.hasAttribute('data-pick')) {
      const id = btn.dataset.pick;
      const card = byId(id);
      if (list.has(id)) {
        list.delete(id);
        notice(card ? card.code + ' removida da lista.' : 'Item removido da lista.');
      } else {
        list.set(id, 1);
        if (pid === '4a' || pid === '4b') recordRecent(searchState.query);
        notice(card ? card.code + ' adicionada à lista.' : 'Item adicionado à lista.');
      }
      refresh();
      return;
    }

    if (btn.hasAttribute('data-turn') && (pid === '2a' || pid === '2b')) {
      const step = Number(btn.dataset.turn) || 0;
      cocaState[pid] = (cocaState[pid] + step + 5) % 5;
      refresh();
      return;
    }

    if (btn.hasAttribute('data-slide') && (pid === '2a' || pid === '2b')) {
      const slide = Number(btn.dataset.slide);
      if (!Number.isNaN(slide)) {
        cocaState[pid] = ((slide % 5) + 5) % 5;
        refresh();
      }
      return;
    }

    if (btn.hasAttribute('data-color') && (pid === '3a' || pid === '3b')) {
      const idx = Math.max(0, Math.min(3, Number(btn.dataset.color) || 0));
      const state = detailState[pid];
      state.i = idx;
      state.syncedCount = count(messi[idx]);
      state.q = state.syncedCount || 1;
      refresh();
      return;
    }

    if (btn.hasAttribute('data-step') && (pid === '3a' || pid === '3b')) {
      const state = detailState[pid];
      const delta = Number(btn.dataset.step) || 0;
      state.q = Math.max(1, Math.min(99, state.q + delta));
      refresh();
      return;
    }

    if (btn.hasAttribute('data-save') && (pid === '3a' || pid === '3b')) {
      const id = btn.dataset.save;
      const state = detailState[pid];
      const card = byId(id);
      if (list.get(id) === state.q) {
        list.delete(id);
        notice(card ? card.code + ' removida da lista.' : 'Item removido da lista.');
      } else {
        list.set(id, state.q);
        notice(card ? state.q + 'x ' + card.code + ' na lista.' : 'Quantidade atualizada.');
      }
      state.syncedCount = count(messi[state.i]);
      state.q = state.syncedCount || 1;
      refresh();
      return;
    }

    if (btn.matches('[data-year], [data-term], [data-clear], [data-reset-search]')) {
      for (const results of mainEl.querySelectorAll('.results')) results.scrollTop = 0;
    }

    if (btn.hasAttribute('data-year')) {
      searchState.year = btn.dataset.year || '';
      refresh();
      return;
    }

    if (btn.hasAttribute('data-clear')) {
      searchState.query = '';
      refresh();
      focusSearchInput(phone, false);
      return;
    }

    if (btn.hasAttribute('data-reset-search')) {
      searchState.query = '';
      searchState.year = '';
      refresh();
      focusSearchInput(phone, false);
      return;
    }

    if (btn.hasAttribute('data-term')) {
      searchState.query = btn.dataset.term || '';
      refresh();
      focusSearchInput(phone, false);
    }
  });

  mainEl.addEventListener('input', (e) => {
    if (isDialogOpen() || e.target.closest('dialog')) return;
    const input = e.target.closest('.query input');
    if (!input) return;
    const phone = input.closest('.phone');
    if (!phone) return;
    searchState.query = input.value;
    updateSearchInPlace(phone);
  });

  mainEl.addEventListener('keydown', (e) => {
    if (isDialogOpen() || e.target.closest('dialog')) return;
    const phone = e.target.closest('.phone');
    if (!phone) return;
    const pid = phone.dataset.id;
    if (pid !== '4a' && pid !== '4b') return;

    const input = phone.querySelector('.query input');
    const picks = Array.from(phone.querySelectorAll('.results [data-pick]'));

    if (e.target === input) {
      if (e.key === 'ArrowDown' && picks.length) {
        e.preventDefault();
        picks[0].focus();
      } else if (e.key === 'ArrowUp' && picks.length) {
        e.preventDefault();
        picks[picks.length - 1].focus();
      } else if (e.key === 'Enter' && picks.length) {
        e.preventDefault();
        picks[0].click();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (input.value !== '') {
          searchState.query = '';
          input.value = '';
          updateSearchInPlace(phone);
        } else {
          input.blur();
        }
      }
      return;
    }

    const pickBtn = e.target.closest('.results [data-pick]');
    if (pickBtn) {
      const idx = picks.indexOf(pickBtn);
      if (idx === -1) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        picks[(idx + 1) % picks.length].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (idx > 0) {
          picks[idx - 1].focus();
        } else if (input) {
          input.focus();
        }
      } else if (e.key === 'Escape' && input) {
        e.preventDefault();
        input.focus();
      }
    }
  });
}

document.addEventListener('keydown', (e) => {
  if (isDialogOpen()) return;
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
    const searchPhones = getVisiblePhones(
      'article:not([hidden]) .phone[data-id="4a"], article:not([hidden]) .phone[data-id="4b"]'
    );
    if (!searchPhones.length) return;
    e.preventDefault();
    focusSearchInput(searchPhones[0], true);
  }
});
