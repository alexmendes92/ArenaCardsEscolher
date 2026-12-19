const sections = {
  2: ['Por jogador', 'Um por vez', 'Adicione C3 na lista de jogadores e procure a mesma figurinha nas miniaturas. Toque na foto para ampliar.'],
  3: ['Em destaque', 'Versões lado a lado', 'Compare o Messi Ouro com o Prata. Escolha uma cor e ajuste a quantidade antes de adicionar.'],
  4: ['Busca rápida', 'Por coleção', 'Busque “BRA 1”, “Modric” ou “Messi ouro”. A pesquisa e os filtros se aplicam às duas telas.']
}
const mobile = document.querySelector('.mobile')
const compact = matchMedia('(max-width: 740px)')
const solo = new URLSearchParams(location.search).get('tela')
const isolated = /^[234][ab]$/.test(solo)
const fit = new ResizeObserver(entries => {
  for (const {target, contentRect} of entries) {
    if (contentRect.width) target.style.setProperty('--scale', contentRect.width / 390)
  }
})
for (const [group, [a, b]] of Object.entries(sections)) {
  const title = document.querySelector(`[data-group="${group}"] span`).textContent
  const options = document.createElement('optgroup')
  options.label = title
  mobile.append(options)
  for (const [variant, label] of [['A', a], ['B', b]]) {
    const id = group + variant.toLowerCase()
    const name = `${title} · ${variant} · ${label}`
    options.append(new Option(`${group}${variant} · ${label}`, id))
    mainEl.insertAdjacentHTML('beforeend', `<article hidden>
      <button class="label" data-expand="${id}" aria-label="Alternar visualização: ${name}"><b>${variant}</b><span>${label}</span>${icon('abrir')}</button>
      <div class="frame"><section class="phone" data-id="${id}" aria-label="${name}"></section></div>
    </article>`)
    fit.observe(mainEl.lastElementChild.querySelector('.frame'))
  }
}
function displayStudio() {
  const route = isolated ? solo : /^[234][ab]?$/.test(location.hash.substring(1)) ? location.hash.substring(1) : '2'
  const group = route[0]
  const mode = route[1] || (compact.matches ? 'a' : '')
  document.body.classList.toggle('solo', isolated)
  document.body.classList.toggle('single', !!mode)
  for (const btn of document.querySelectorAll('[data-group]')) btn.setAttribute('aria-pressed', btn.dataset.group === group)
  for (const btn of document.querySelectorAll('[data-mode]')) btn.setAttribute('aria-pressed', btn.dataset.mode === mode)
  for (const phone of mainEl.querySelectorAll('.phone')) {
    phone.closest('article').hidden = !phone.dataset.id.startsWith(group + mode)
  }
  document.querySelector('.tip p').textContent = sections[group][2]
  mobile.value = group + (mode || 'a')
  if (modal.open) modal.close()
  refresh()
}
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-group], [data-mode], [data-expand]')
  if (!btn) return
  const group = mobile.value[0]
  const {group: next, mode, expand} = btn.dataset
  location.hash = next || (expand ? (document.body.classList.contains('single') ? group : expand) : group + mode)
})
mobile.addEventListener('change', () => { location.hash = mobile.value })
compact.addEventListener('change', displayStudio)
window.addEventListener('hashchange', displayStudio)
displayStudio()
