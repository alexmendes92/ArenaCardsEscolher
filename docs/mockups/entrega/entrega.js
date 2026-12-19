// Estudo isolado: o contato só existe no formulário. A lista de exemplo é independente.
const $ = selector => document.querySelector(selector)
const onlyCopy = new URLSearchParams(location.search).get('canal')?.trim().toLowerCase() === 'ml'
const message = $('#message')
$('#items p').textContent = message.value
$('#see').onclick = () => $('#items').showModal()
async function copyList() {
  try {
    await navigator.clipboard.writeText(message.value)
    $('#copy span').textContent = 'Copiar novamente'
    $('#status').textContent = 'Lista copiada. Cole na conversa do pedido.'
  } catch {
    message.focus()
    message.select()
    $('#status').textContent = 'Use a opção Copiar no texto selecionado.'
  }
}
$('#copy').onclick = copyList
if (onlyCopy) {
  $('h1').textContent = 'Copie sua lista'
  $('#copyView').hidden = false
} else {
  $('#panel').append($('#direct').content.cloneNode(true))
  $('#modes').hidden = false
  const form = $('#request'), buyer = $('#buyer'), phone = $('#phone')
  const modes = { steps: 'guiado', single: 'expresso', visual: 'visual' }
  let single = false
  let page = 'contact'
  const [opening, list, closing] = message.defaultValue.split('\n\n')
  const [edition, ...items] = list.split('\n')
  const rows = items.map(item => {
    const label = document.createElement('label')
    const check = document.createElement('input')
    check.type = 'checkbox'
    check.defaultChecked = true
    label.append(check, item)
    $('#rows').append(label)
    return check
  })
  $('#items p').hidden = $('#listForm').hidden = false
  $('#items p').textContent = 'Marque as figurinhas que quer manter.'
  $('#listForm').onchange = () => { $('#listForm button').disabled = !rows.some(r => r.checked) }
  $('#see').onclick = () => {
    $('#listForm').reset()
    $('#listForm button').disabled = false
    $('#items').showModal()
  }
  function updateList() {
    const selected = items.filter((item, i) => rows[i].defaultChecked)
    $('aside strong').textContent = selected.length === 1 ? '1 figurinha' : selected.length + ' figurinhas'
    message.value = [opening, [edition, ...selected].join('\n'), closing].join('\n\n')
    $('#status').textContent = ''
    $('#copy span').textContent = 'Copiar lista'
  }
  $('#listForm').onsubmit = event => {
    event.preventDefault()
    rows.forEach(row => { row.defaultChecked = row.checked })
    updateList()
    $('#items').close()
  }

  function number() {
    const digits = phone.value.replace(/\D/g, '')
    return digits.length > 11 ? digits.replace(/^55/, '') : digits
  }
  function maskPhone() {
    const digits = number()
    if (!digits && /^[\s().-]+$/.test(phone.value)) phone.value = ''
    if (!digits || digits.length > 11 || /[^\d\s()+.-]/.test(phone.value)) return
    const left = phone.value.slice(0, phone.selectionStart).replace(/\D/g, '').length
    const end = phone.selectionStart === phone.value.length
    const split = digits.length > 10 ? 7 : 6
    let formatted = '(' + digits.slice(0, 2)
    if (digits.length > 2) formatted += ') ' + digits.slice(2, split)
    if (digits.length > split) formatted += '-' + digits.slice(split)
    phone.value = formatted
    if (!end) {
      const pos = Array.from(formatted.matchAll(/\d/g))[left - 1]?.index ?? -1
      phone.setSelectionRange(pos + 1, pos + 1)
    }
  }
  function validPhone() {
    return /^[+()\d.\s-]+$/.test(phone.value) && /^[1-9]\d(?:[2-5]\d{7}|9\d{8})$/.test(number())
  }
  function validate(show = false) {
    const nameOk = /\p{L}/u.test(buyer.value.trim())
    const phoneOk = validPhone()
    for (const [field, ok, error] of [[buyer, nameOk, 'Digite seu nome.'], [phone, phoneOk, 'Use o DDD e o número com 8 ou 9 dígitos.']]) {
      if (show || ok || field.hasAttribute('aria-invalid')) {
        field.setAttribute('aria-invalid', String(!ok))
        $('#' + field.id + 'Error').textContent = ok ? '' : error
      }
    }
    const valid = nameOk && phoneOk
    $('#delivery').disabled = !valid
    $('#hint').hidden = valid || !single
    $('.action').hidden = single && !valid && page !== 'contact'
    for (const row of document.querySelectorAll('.choice')) row.hidden = !valid
    const choosing = valid && (single || page === 'delivery')
    const route = choosing && form.elements.route.value
    $('#next span').textContent = !choosing ? 'Ver opções de entrega' : route === 'ml' ? 'Copiar minha lista' : route === 'combine' ? 'Revisar solicitação' : 'Continuar'
    $('#forward').hidden = route === 'ml'
    $('#clipboard').hidden = route !== 'ml'
    if (show && !valid) (nameOk ? phone : buyer).focus()
    return valid
  }
  function display(next, focus = true) {
    page = next
    const choosing = next === 'delivery'
    const editing = choosing || next === 'contact'
    const visual = document.body.dataset.mode === 'visual'
    const first = buyer.value.trim().split(/\s+/)[0]
    const greeting = first.length <= 18 ? 'Tudo certo, ' + first + '!' : 'Tudo certo!'
    $('#progress').hidden = single || visual || !editing
    $('#one').textContent = choosing ? '✓' : '1'
    $(choosing ? '#one' : '#two').removeAttribute('aria-current')
    $(choosing ? '#two' : '#one').setAttribute('aria-current', 'step')
    form.hidden = !editing
    $('#contact').hidden = choosing
    $('#intro').hidden = single
    $('#delivery').hidden = !single && !choosing
    $('#contactLine').hidden = !choosing
    $('#contactLine span').textContent = phone.value
    $('label[for=buyer]').textContent = single ? 'Seu nome' : 'Como podemos te chamar?'
    $('#summary').textContent = buyer.value.trim() + '\n' + phone.value
    $('#delivery').setAttribute('aria-labelledby', 'question')
    $('#copyView').hidden = next !== 'copy'
    $('#review').hidden = next !== 'review'
    $('#done').hidden = next !== 'done'
    $('#back').hidden = editing || next === 'done'
    $('#status').textContent = $('#optionError').textContent = ''
    $('h1').textContent = {
      contact: single ? 'Contato e entrega' : visual ? 'Quem vai receber?' : 'Vamos finalizar sua lista?',
      delivery: greeting, copy: 'Lista para o Mercado Livre',
      review: 'Confira sua solicitação', done: 'Simulação concluída'
    }[next]
    validate()
    if (focus) $('h1').focus()
  }
  $('#panel').oninput = event => {
    if (event.target === phone) maskPhone()
    validate()
    $('#optionError').textContent = ''
  }
  const editor = $('#editor')
  const contact = $('#contact')
  let previous
  $('#edit').onclick = $('#editReview').onclick = () => {
    previous = [buyer.value, phone.value]
    $('#changes').prepend(contact)
    contact.hidden = false
    $('#intro').hidden = true
    editor.showModal()
    buyer.focus()
  }
  $('#changes').onsubmit = event => {
    event.preventDefault()
    if (validate(true)) editor.close('saved')
  }
  $('#cancel').onclick = () => editor.close('cancel')
  editor.onclose = () => {
    if (editor.returnValue !== 'saved') [buyer.value, phone.value] = previous
    editor.returnValue = ''
    form.prepend(contact)
    display(page, false)
  }
  form.onsubmit = event => {
    event.preventDefault()
    if (!validate(true)) return
    if (!single && page === 'contact') return display('delivery')
    const route = form.elements.route.value
    if (!route) {
      $('#optionError').textContent = 'Escolha uma das opções para continuar.'
      $('input[type=radio]').focus()
      return
    }
    if (route === 'ml') {
      display('copy')
      copyList()
      return
    }
    display('review')
  }
  $('#back').onclick = () => display(single || page === 'delivery' ? 'contact' : 'delivery')
  function switchMode(id, focus = true) {
    single = id === 'single'
    document.body.dataset.mode = modes[id]
    for (const key of Object.keys(modes)) $('#' + key).setAttribute('aria-pressed', String(key === id))
    display(!single && validate() ? 'delivery' : 'contact', focus)
  }
  for (const id of Object.keys(modes)) $('#' + id).onclick = () => switchMode(id)
  $('#simulate').onclick = () => display('done')
  $('#restart').onclick = () => {
    form.reset()
    rows.forEach(row => { row.defaultChecked = true })
    updateList()
    display('contact')
  }
  const initial = { '#unica': 'single', '#expresso': 'single', '#visual': 'visual' }
  switchMode(initial[location.hash] || 'steps', false)
}
