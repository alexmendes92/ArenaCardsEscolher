'use strict'

// Demonstração local. Cada celular tem seu próprio histórico e sua própria lista.
const pages = [
  ['erro', 'Página 404'], ['guia', 'Como funciona'], ['origem', 'Originalidade'],
  ['envio', 'Envio'], ['privacidade', 'Privacidade'], ['lgpd', 'LGPD'], ['termos', 'Termos da cotação']
]
const onlyCopy = new URLSearchParams(location.search).get('canal')?.trim().toLowerCase() === 'ml'
const brand = document.querySelector('.studio .brand').outerHTML
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`
const src = path => window.embeddedImages?.[path] ?? path
const photo = (id, alt = '') => {
  const path = id === 'LM' ? 'public/fotos/2026-LM-ouro' : id === 'BRA14'
    ? 'public/fotos/destaques-2026/BRA14' : 'src/escolher/' + id
  return `<img src="${src('../../../' + path + '.webp')}" alt="${alt}" draggable="false">`
}
const button = (go, text, glyph = 'seta', style = 'primary') =>
  `<button class="${style}" data-go="${go}">${text}${icon(glyph)}</button>`
const row = (go, text, glyph) => `<button class="row" data-go="${go}">${icon(glyph)}${text}${icon('proxima')}</button>`
const rows = (...items) => `<div class="rows">${items.join('')}</div>`
const faq = (glyph, question, answer) => `<details><summary>${icon(glyph)}${question}${icon('mais')}</summary><p>${answer}</p></details>`
const point = (glyph, title, body) => `<div class="point"><span>${icon(glyph)}</span><div><h4>${title}</h4><p>${body}</p></div></div>`
const step = (number, title, body) => `<li><span>${number}</span><div><h4>${title}</h4><p>${body}</p></div></li>`
const tabs = (a, b, active, name) => `<div class="tabs" role="group" aria-label="${name}">
  ${[a,b].map(([glyph, title], i) => `<button data-tab="${i}" aria-pressed="${active === i}">${icon(glyph)}${title}</button>`).join('')}
</div>`

// Artes próprias dos cabeçalhos, combinadas às capas e aos cromos do catálogo.
const sparkles = `<i class="sparkles">${icon('estrela')}${icon('estrela')}${icon('estrela')}</i>`
const booklet = `<div class="booklet">${photo('album-2022')}${photo('album-2026')}</div>`
const player = id => `<div class="player ${id}">${photo(id)}<i class="glass"><span>${photo(id)}</span></i></div>`
const parcel = `<div class="parcel">${photo('packaging-trust')}</div><div class="route">
  <svg viewBox="0 0 230 44"><path d="M0 36Q49 12 79 28C125 51 152 32 143 21S123 36 166 28L226 10" stroke-dasharray="3 6"/></svg>${icon('pin')}</div>`
const shield = `<div class="shield">
  <span></span><i></i><b></b><div class="lock"></div>
</div>`
const credential = `<div class="credential">
  <div class="card-back"></div><div class="identity"><span></span><i></i><b></b><em></em></div>
  <div class="key"><i></i></div>
</div>`
const receipt = `<div class="receipt"><i></i><div>${icon('marca')}<b></b><b></b><b></b><span></span></div>
  <em class="pencil"></em></div>`
const art = content => `<div class="art" aria-hidden="true">${content}${sparkles}</div>`
const hero = (tag, title, illustration, subtitle='') => `<div class="hero">
  <div class="words"><span class="kicker">${tag}</span><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
  ${art(illustration)}</div>`
const ball = `<svg viewBox="0 0 100 100" class="ball"><circle cx="50" cy="50" r="50" fill="#fffef8"/>
  <g stroke="#899b90" stroke-width="1.15">
    <path d="M35 38 22 22M57 33 67 14M69 53 88 52M53 70 56 86M32 59 16 67M17 80 37 93 44 94M65 90 84 79 91 63M94 36 78 17M55 5 32 9M11 30 5 51"/>
  </g>
  <path fill="#15342c" d="M55 1Q69 2 79 10L78 17 66 19 54 10ZM7 24Q16 10 31 4L32 10 22 26 9 31ZM34 37 57 32 70 54 52 71 29 59ZM0 49 9 51 17 67 13 80Q-1 68 0 49ZM91 34 98 35Q102 50 97 64L90 67 83 52ZM40 93 55 83 71 89 69 96Q56 102 40 99Z"/>
</svg>`
const errorArt = `<div class="errorArt" aria-hidden="true">
  <div class="digits"><b>4</b><i>${ball}</i><b>4</b></div>${sparkles}</div>`

function notFound() {
  return `${errorArt}<section class="body">
    <h2>Página não encontrada</h2>
    <p class="intro">O endereço pode estar incompleto ou a página pode ter mudado de lugar.</p>
    ${button('inicio','Voltar ao início','casa')}
    <h3>Atalhos úteis</h3>
    ${rows(row('guia','Como funciona','cards'),row('envio','Envio e retirada','caminhao'),row('central','Central de ajuda','ajuda'))}
  </section>`
}
function guide() {
  return `${hero('Passo a passo','Como<br>funciona',booklet)}
    <section class="body"><h3>Monte sua lista</h3>
      <ol class="steps">
        ${step(1, 'Escolha o álbum', 'Confira o ano da Copa na capa para abrir a edição certa.')}
        ${step(2, 'Encontre as figurinhas', 'Abra o país no grupo e marque os códigos que faltam. Nas Legends, escolha a cor.')}
        ${step(3, 'Revise as quantidades', 'Na sua lista, confira cada item e ajuste o número de cópias.')}
        ${step(4, onlyCopy ? 'Copie a lista' : 'Peça uma cotação', onlyCopy ? 'Copie o texto e cole na conversa da compra no Mercado Livre.' : 'Copie a lista ou solicite contato para confirmar estoque, valores e entrega.')}
      </ol>
      ${button('lista','Ver exemplo de lista')}
      ${button('termos','Termos da cotação','proxima','link')}
    </section>`
}
function originality({tab}) {
  const legend = tab === 1
  return `${hero('Colecionador','Originalidade',player(legend ? 'LM' : 'BRA14'),'O que conferir na sua figurinha')}
    <section class="body">
      ${tabs(['cards','Comum'],['crown','Legend'],tab,'Tipo de figurinha')}
      <div class="example">
        ${legend ? photo('LM','Lionel Messi, Legend Ouro') : photo('BRA14','Vini Jr., Brasil')}
        <div><small>Copa 2026</small><h3>${legend ? 'Lionel Messi' : 'Vini Jr.'}</h3><span>${legend ? 'LM · Legend Ouro' : 'BRA14 · Brasil'}</span></div>
      </div>
      <h3>Antes de escolher</h3>
      <div class="checks">
        ${point('lista','Edição e código',legend ? 'Confira a sigla LM e o selo Extra Sticker. Compare com a edição do seu álbum.' : 'Compare o código BRA14 com o espaço da seleção brasileira no seu álbum.')}
        ${point(legend?'spark':'lupa',legend?'Cor da Legend':'Frente e verso',legend?'Lilás, Bronze, Prata e Ouro são versões diferentes. A do exemplo é Ouro.' : 'Confira os detalhes da impressão, as bordas e as informações do verso.')}
      </div>
      ${faq('ajuda','A foto comprova a originalidade?', 'Não. A imagem ajuda a identificar a versão, mas não comprova a origem nem o estado da peça. Peça mais detalhes antes de decidir.')}
      ${button('guia','Como funciona','proxima','link')}
    </section>`
}
function shipping({tab}) {
  if (onlyCopy) return `${hero('Guia da loja','Envio',parcel)}<section class="body"><h3>Entrega pelo Mercado Livre</h3>
    <p>Consulte no anúncio as opções disponíveis para o seu CEP. Antes de concluir a compra, confira o endereço e o prazo no Mercado Livre.</p>
    ${button('guia','Como montar sua lista')}</section>`
  return `${hero('Guia da loja','Envio',parcel,'Entrega ou retirada')}
    <section class="body">
      ${tabs(['caminhao','Entrega'],['loja','Retirada'],tab,'Forma de recebimento')}
      ${tab === 0 ? `<h3>Como calcular o frete</h3>
        <div class="checks">
          ${point('pin','Informe o CEP','Use o CEP de destino. O frete também varia com o número de figurinhas.')}
          ${point('relogio','Compare valor e prazo','Confira as opções e os prazos em dias úteis. Se aparecer uma estimativa, o valor ainda precisa ser confirmado.')}
          ${point('caixa','Confirme a entrega','Combine o envio com a equipe antes de pagar. A cotação não inicia o envio.')}
        </div>
        ${faq('ajuda','E se o frete não aparecer?', 'Você pode copiar sua lista e pedir a confirmação do frete no atendimento. Confira se o CEP está correto.')}`
      : `<h3>Prefere retirar?</h3>
        <div class="checks">
          ${point('loja','Escolha retirada','Na revisão da lista, selecione a opção de retirada quando estiver disponível.')}
          ${point('lista','Confirme os itens','A equipe confere as figurinhas disponíveis e o valor da sua lista.')}
          ${point('pin','Combine onde e quando','Aguarde a confirmação do local e do horário antes de sair para buscar as figurinhas.')}
        </div>
        ${faq('ajuda','Posso ir assim que pedir a cotação?', 'Aguarde a confirmação da equipe. O envio da lista não reserva as figurinhas.')}`}
      ${button('termos','Termos da cotação','proxima','link')}
    </section>`
}
function privacy() {
  return `${hero('Seus dados','Privacidade',shield,'O que fica salvo e o que é enviado')}
    <section class="body">
      <h3>Neste navegador</h3>
      <p>Você não precisa de conta. Se o navegador permitir, ele salva duas listas separadas:</p>
      <div class="local">
        ${point('lista','Minha lista','Itens e quantidades para cotação.')}
        ${point('cards','Meu álbum','Figurinhas marcadas como coladas.')}
      </div>
      <h3>${onlyCopy ? 'Ao copiar' : 'Quando os dados são usados'}</h3>
      ${onlyCopy ? `<p>Copiar não envia a lista. Revise o texto antes de compartilhá-lo no Mercado Livre.</p>` :
        faq('caminhao','Ao calcular o frete','A consulta usa o CEP e a quantidade de itens. Para calcular opções de entrega, o serviço de frete pode receber esses dados.')+
        faq('balao','Ao pedir contato','Usamos seu nome, telefone e lista para responder à cotação. A solicitação pode incluir a forma de entrega e o endereço que você informar.')+
        faq('documento','Ao selecionar arquivos','A solicitação de contato inclui apenas os nomes dos arquivos, não as imagens. Evite dados pessoais nos nomes dos arquivos.')}
      ${faq('celular','Se eu limpar o navegador?', 'Limpar os dados do site pode apagar as listas salvas neste navegador. Isso não apaga solicitações que você já enviou.')}
      ${button('lgpd','Meus direitos pela LGPD')}
    </section>`
}
function rights() {
  return `${hero('Seus direitos','LGPD',credential,'Lei Geral de Proteção de Dados Pessoais')}
    <section class="body">
      <h3>O que posso solicitar?</h3>
      <p>Veja como consultar ou alterar seus dados. Selecione um direito para saber mais.</p>
      <div class="rights">
        ${faq('olho','Confirmação e acesso','Pergunte se a ArenaCards trata seus dados e solicite acesso a eles.')}
        ${faq('lapis','Correção de dados','Peça a correção de informações incompletas, incorretas ou desatualizadas.')}
        ${faq('pessoas','Compartilhamento','Pergunte com quais entidades públicas e privadas seus dados foram compartilhados.')}
        ${faq('apagar','Exclusão, bloqueio ou anonimização','Peça essas medidas para dados desnecessários, excessivos ou tratados em desacordo com a LGPD. Também é possível pedir a eliminação de dados tratados com consentimento, salvo as hipóteses legais de conservação.')}
        ${faq('rotacao','Revogação do consentimento','Quando o uso depender do seu consentimento, você pode retirá-lo. Também pode perguntar o que acontece se não consentir.')}
      </div>
      ${button('pedido','Preparar solicitação','lapis')}
      <p class="caption">O modelo é editável. Nada é enviado automaticamente.</p>
      <p class="source">Referência: LGPD, arts. 16 e 18 · Orientações da ANPD</p>
      ${button('privacidade','Ver privacidade','proxima','link')}
    </section>`
}
function terms() {
  return `${hero('Guia da loja','Termos da<br>cotação',receipt)}
    <section class="body">
      <div class="notice"><strong>${icon('lista')}Cotação não é compra</strong>
        <p>Pedir uma cotação não gera cobrança nem reserva as figurinhas.</p>
      </div>
      <h3>Antes de confirmar</h3>
      <div class="checks">
        ${point('cards','Disponibilidade','Estar no catálogo não garante estoque. Confirme cada item da lista.')}
        ${point('lista','Valores e quantidades','Revise códigos, cores das Legends e quantidades. Confira o valor final.')}
        ${point('caminhao','Entrega e pagamento',onlyCopy?'Confira o frete, o prazo e o pagamento no Mercado Livre.':'Combine a entrega ou a retirada e a forma de pagamento com a equipe.')}
      </div>
      ${faq('ajuda',onlyCopy?'Copiar a lista envia o pedido?':'O protocolo garante a reserva?',onlyCopy?'Não. A lista fica pronta para você colar na conversa da compra.':'Não. O protocolo identifica a solicitação de contato. A confirmação de estoque e valores vem depois.')}
      ${button('envio','Ver opções de envio','proxima','link')}
    </section>`
}

function hub() {
  return `<section class="body hub"><h2>Central de ajuda</h2><p>Escolha um assunto para continuar.</p>
    <h3>Guia da loja</h3>${rows(row('guia','Como funciona','cards'),row('origem','Originalidade','lupa'),row('envio','Envio e retirada','caminhao'))}
    <h3>Dados e termos</h3>${rows(row('privacidade','Privacidade','cadeado'),row('lgpd','Meus direitos pela LGPD','pessoas'),row('termos','Termos da cotação','documento'))}
    ${button('inicio','Voltar ao início','casa','link')}</section>`
}
function home() {
  return `${hero('ArenaCards','Complete<br>seu álbum',booklet)}
    <section class="body"><h3>Conheça a Copa 2026</h3>
      <p>Explore uma lista de exemplo com figurinhas da edição de 2026.</p>
      ${button('lista','Montar lista de exemplo')}
      <h3>Para começar</h3>${rows(row('guia','Como funciona','cards'),row('origem','Originalidade','lupa'),row('central','Central de ajuda','ajuda'))}
    </section>`
}
const reasons = [
  ['Acesso','confirmar se vocês tratam meus dados pessoais e solicitar acesso a eles'],
  ['Correção','saber como corrigir um dado incorreto no meu cadastro'],
  ['Compartilhamento','saber com quais entidades meus dados foram compartilhados'],
  ['Exclusão','solicitar a exclusão dos meus dados nos casos em que a LGPD permite e saber se algum dado precisa ser conservado'],
  ['Revogação','revogar meu consentimento para o uso de dados que dependa dessa autorização']
]
const template = index => `Olá, ArenaCards! Gostaria de ${reasons[index][1]}. Como posso confirmar minha identidade com segurança para seguir com a solicitação?`
const copyControl = label => `<label>${label}<textarea rows="6" spellcheck="false"></textarea></label>
  <button class="primary" data-copy>${icon('copia')}Copiar texto</button><p role="status"></p>`
function request(state) {
  return `<section class="body form"><h2>Preparar solicitação</h2><p>Escolha o assunto e revise a mensagem. Não inclua documentos ou dados sensíveis neste modelo.</p>
    <label>Assunto<select data-reason>${reasons.map(([name], i)=>`<option value="${i}" ${i===state.reason?'selected':''}>${name}</option>`).join('')}</select></label>
    ${copyControl('Mensagem')}
    <p class="caption">Copie e encaminhe pelo canal de privacidade da loja. O protótipo não envia solicitações.</p>
    ${button('privacidade','Ver privacidade','proxima','link')}</section>`
}
const items = [['BRA14', 'Vini Jr.', 'Brasil'], ['LM', 'Lionel Messi', 'Legend Ouro']]
const quote = counts => 'Olá, ArenaCards! Gostaria de cotar estas figurinhas:\n\nCopa 2026:\n' +
  counts.map((count, i) => (count>1 ? count+'x ' : '') + items[i][0] + ' — ' +
    (i ? 'Lionel Messi (Extra Sticker Legend) · Ouro' : 'Vinicius Júnior')).join('\n') +
  '\n\nPodem confirmar disponibilidade e valor, por favor?'
function example({counts}) {
  return `<section class="body form"><h2>Lista de exemplo</h2><p>Teste as quantidades sem alterar sua lista real.</p><h3>Copa 2026</h3>
    ${items.map(([id,name,desc], i)=>`<div class="line">
      ${photo(id)}<div><h4>${name}</h4><small>${id} · ${desc}</small></div>
      <div class="qty"><button data-count="${i}" data-step="-1" aria-label="Diminuir ${name}" ${counts[i]===1?'disabled':''}>${icon('menos')}</button>
      <strong>${counts[i]}</strong><button data-count="${i}" data-step="1" aria-label="Aumentar ${name}" ${counts[i]===99?'disabled':''}>${icon('mais')}</button></div>
    </div>`).join('')}
    ${copyControl('Prévia da cotação')}
    ${button('termos','Termos da cotação','proxima','link')}
  </section>`
}

const screens = { erro:notFound, guia:guide, origem:originality, envio:shipping, privacidade:privacy,
  lgpd:rights, termos:terms, central:hub, inicio:home, pedido:request, lista:example }
const main = document.querySelector('main')
const picker = document.querySelector('.picker select')
const groups = [...document.querySelectorAll('[data-group]')]
const mobile = matchMedia('(max-width:600px)')
const states = pages.map(([page]) => ({page, tab:0, reason:0, drafts:{}, counts:[1,1], stack:[]}))
const number = index => String(index+1).padStart(2,'0')
const groupOf = i => i < 4 ? 0 : 1
const resize = new ResizeObserver(records=>{
  for (const {target,contentRect} of records) if (contentRect.width) {
    target.style.setProperty('--scale',contentRect.width/390)
    target.style.setProperty('--height',(contentRect.height*390/contentRect.width)+'px')
  }
})
const frames = pages.map(([page, name], i)=>{
  const article = document.createElement('article')
  article.innerHTML = `<button class="label" data-zoom="${i}"><span>${number(i)}</span>${name}${icon('abrir')}</button>
    <div class="frame"><div class="phone" tabindex="-1" role="region" aria-label="${name}"></div></div>`
  main.append(article)
  resize.observe(article.querySelector('.frame'))
  return article
})

function render(i, {scroll=0, opened=[], focus='', initial=false}={}) {
  const state=states[i], {page, stack} = state
  const phone=frames[i].querySelector('.phone')
  const back=stack.length ? `<button data-back>${icon('esquerda')}Voltar</button>` :
    `<button data-go="central">${icon(page==='erro'?'ajuda':'esquerda')}Ajuda</button>`
  phone.dataset.page=page
  phone.innerHTML=`<header class="appbar">${back}${brand}</header>
    <div class="roll" tabindex="0">${screens[page](state)}</div>`
  frames[i].querySelector('.label').lastElementChild.outerHTML = icon(main.classList.contains('single')?'fechar':'abrir')
  const reset = frames[i].querySelector('.reset')
  if (stack.length && !reset) {
    const b = document.createElement('button')
    b.className='reset'
    b.setAttribute('aria-label','Reiniciar '+pages[i][1])
    b.innerHTML=icon('rotacao')
    frames[i].append(b)
  } else if (!stack.length) reset?.remove()
  const roll=phone.querySelector('.roll')
  opened.forEach(j=>{roll.querySelectorAll('details')[j].open=true})
  const textarea=roll.querySelector('textarea')
  if (page==='pedido') textarea.value=state.drafts[state.reason] ?? template(state.reason)
  if (page==='lista') {textarea.value=quote(state.counts);textarea.readOnly=true}
  roll.scrollTop=scroll
  if (!initial) (focus && phone.querySelector(focus) || phone).focus({preventScroll:true})
}
function snapshot(i) {
  const roll=frames[i].querySelector('.roll')
  return {page:states[i].page, tab:states[i].tab, scroll:roll.scrollTop,
    opened:[...roll.querySelectorAll('details')].flatMap((d,j)=>d.open?[j]:[])}
}
async function copy(phone) {
  const textarea=phone.querySelector('textarea'), status=phone.querySelector('[role=status]')
  if (!textarea.value.trim()) {status.textContent='Escreva uma mensagem antes de copiar.'; return}
  try {
    await navigator.clipboard.writeText(textarea.value)
    status.textContent='Texto copiado. Nada foi enviado.'
  } catch {
    textarea.focus(); textarea.select()
    status.textContent='Texto selecionado. Use a opção Copiar do seu dispositivo.'
  }
}
main.addEventListener('click', event=>{
  const button=event.target.closest('button')
  if (!button) return
  const i=frames.indexOf(button.closest('article')), state=states[i], data=button.dataset
  if ('zoom' in data) return show(i, !main.classList.contains('single'))
  if ('copy' in data) return copy(button.closest('.phone'))
  if (button.classList.contains('reset')) {
    Object.assign(state,{page:pages[i][0], tab:0, stack:[], counts:[1,1], reason:0, drafts:{}})
  } else if ('go' in data) {
    state.stack.push({...snapshot(i),focus:`[data-go="${data.go}"]`})
    state.page=data.go
    state.tab=0
  } else if ('back' in data) {
    const prev=state.stack.pop()
    state.page=prev.page
    state.tab=prev.tab
    return render(i,prev)
  } else if ('tab' in data) {
    if (state.tab===+data.tab) return
    state.tab=+data.tab
    return render(i,{scroll:snapshot(i).scroll,focus:`[data-tab="${state.tab}"]`})
  } else if ('count' in data) {
    const qty=state.counts[data.count]=Math.min(99,Math.max(1,state.counts[data.count]+Number(data.step)))
    const nextStep=qty===1?1:qty===99?-1:data.step
    return render(i,{scroll:snapshot(i).scroll,focus:`[data-count="${data.count}"][data-step="${nextStep}"]`})
  }
  render(i)
})
main.addEventListener('input',event=>{
  const field=event.target
  if (!field.matches('textarea,[data-reason]')) return
  const i=frames.indexOf(field.closest('article')), state=states[i]
  if (field.matches('textarea')) {
    state.drafts[state.reason]=field.value
    field.closest('.body').querySelector('[role=status]').textContent=''
  } else {
    state.reason=+field.value
    render(i,{scroll:snapshot(i).scroll,focus:'[data-reason]'})
  }
})
let current = Math.max(0, pages.findIndex(([name])=>location.hash==='#'+name))
let expanded = !!location.hash
function show(i,single) {
  current=i
  expanded=single
  const solo=single||mobile.matches
  const group=groupOf(i)
  main.classList.toggle('single',solo)
  main.dataset.group=group
  frames.forEach((frame,j)=>{
    frame.hidden=solo ? j!==i : groupOf(j)!==group
    const label=frame.querySelector('.label')
    label.lastElementChild.outerHTML=icon(solo?'fechar':'abrir')
    label.setAttribute('aria-label',(solo?'Comparar telas: ':'Ampliar: ')+pages[j][1])
  })
  groups.forEach((b,j)=>b.setAttribute('aria-pressed',!solo&&group===j))
  picker.innerHTML=(!mobile.matches?'<option value="-1">Comparar telas</option>':'')+
    pages.map(([,name],j)=>`<option value="${j}">${number(j)} · ${name}</option>`).join('')
  picker.value=solo?i:-1
  window.scrollTo(0,0)
}
groups.forEach(b=>b.onclick=()=>show(b.dataset.group==='0'?0:4,false))
document.querySelectorAll('[data-next]').forEach(b=>b.onclick=()=>show((current+Number(b.dataset.next)+pages.length)%pages.length,true))
picker.onchange=()=>show(+picker.value<0?current:+picker.value,+picker.value>=0)
mobile.onchange=()=>show(current,expanded)
window.addEventListener('hashchange',()=>show(Math.max(0,pages.findIndex(([name])=>location.hash==='#'+name)),!!location.hash))
window.addEventListener('keydown',event=>{if (event.key==='Escape' && expanded && !mobile.matches) show(current,false)})
frames.forEach((_,i)=>render(i,{initial:true}))
show(current,expanded)
