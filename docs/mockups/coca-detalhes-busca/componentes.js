const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`
const esc = value => String(value).replace(/[&<>"']/g, char => '&#' + char.charCodeAt(0) + ';')
const flag = c => `<img class="flag" alt="" src="${c.flag}">`
const description = c => [c.code, c.color, c.name, 'Copa ' + c.year].filter(Boolean).join(' · ')
const photo = c => `<img class="card-photo" src="${c.src}" alt="${esc(description(c))}" data-code="${c.code}">`
const notice = message => { document.querySelector('#notice').textContent = message }
const brand = document.querySelector('.studio .brand').outerHTML
const appBar = () => `<header class="bar">${brand}<button data-list>${icon('lista')}Minha lista <b>${[...list.values()].reduce((s,q) => s+q, 0)}</b></button></header>`
function pick(c) {
  const added = count(c) > 0
  return `<button class="pick" data-pick="${c.id}" aria-pressed="${added}" aria-label="${added ? 'Remover' : 'Adicionar'} ${esc(description(c))}">${icon(added ? 'check' : 'mais')}</button>`
}
document.addEventListener('error', event => {
  const img = event.target
  if (img.matches?.('img.flag')) img.remove()
  if (img.matches?.('img.card-photo')) {
    const fallback = document.createElement('span')
    fallback.className = 'card-photo fallback'
    fallback.textContent = img.dataset.code
    fallback.setAttribute('aria-label', img.alt + ' · Foto indisponível')
    img.replaceWith(fallback)
  }
}, true)

const modal = document.querySelector('#modal')
let listChanged = false
function openModal(title, content) {
  modal.innerHTML = `<header class="modal-head"><h2 id="modal-title">${title}</h2><button data-close aria-label="Fechar">${icon('fechar')}</button></header><div class="modal-body">${content}</div>`
  if (!modal.open) modal.showModal()
}
function zoom(c) {
  const series = { normal: c.team, coca: 'Coca-Cola · ' + c.team, legend: 'Extra Sticker Legend · ' + c.color }
  openModal(c.code + ' · Copa ' + c.year, photo({...c, src: c.src.replace('fotos/md/', 'fotos/')}) + `<h3>${c.name}</h3><p>${series[c.type]}</p>`)
}
function showList() {
  const items = Array.from(list, ([id,q]) => {
    const c = byId(id)
    return `<div class="basket-row">${photo(c)}<span class="bio"><strong>${q} × ${c.name}</strong><small>${[c.code, c.color, c.year].filter(Boolean).join(' · ')}</small></span><button data-drop="${id}" aria-label="Remover ${esc(description(c))}">${icon('apagar')}</button></div>`
  })
  openModal('Minha lista', (items.join('') || '<p>Você ainda não adicionou figurinhas.</p>') + '<button class="primary" data-close>Continuar escolhendo</button>')
}
modal.addEventListener('click', e => {
  if (e.target.closest('[data-close]') || e.target === modal) return modal.close()
  const drop = e.target.closest('[data-drop]')
  if (!drop) return
  const index = [...modal.querySelectorAll('[data-drop]')].indexOf(drop)
  listChanged = list.delete(drop.dataset.drop) || listChanged
  showList()
  const buttons = modal.querySelectorAll('[data-drop]')
  ;(buttons[Math.min(index, buttons.length-1)] || modal.querySelector('.primary')).focus()
})
modal.addEventListener('close', () => {
  if (listChanged) refresh()
  listChanged = false
})
