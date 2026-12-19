// Protótipo isolado. Nenhuma leitura ou escrita na lista real do colecionador.
const $ = (s, base = document) => base.querySelector(s)
const params = new URLSearchParams(location.search)
const ml = params.getAll('canal').some(v => v.trim().toLowerCase() === 'ml')
const opcoes = [ml && 'canal=ml',params.has('desktop') && 'desktop'].filter(Boolean).join('&')
const nomes = ['Súmula por seleção', 'Álbum aberto', 'Repetidas primeiro', 'Bilhete por Copa', 'Uma por vez']
const v = [1, 2, 3, 4, 5].includes(+params.get('v')) ? +params.get('v') : 1
const dialog = $('dialog')
const toast = $('.toast')
const fmt = new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' })
const valor = centavos => fmt.format(centavos / 100)
const plural = (n, um, varios = um + 's') => n + ' ' + (n === 1 ? um : varios)
const codigos = itens => plural(itens.length, 'código')
const unidades = itens => plural(itens.reduce((s, i) => s + i.q, 0), 'unidade')
const resumo = itens => codigos(itens) + ' · ' + unidades(itens)
const total = itens => valor(itens.reduce((s, i) => s + i.q * i.preco, 0))
const ic = nome => icones[nome]
const foto = (i, cls = '') => `<img class="cromo ${cls}" alt="" src="../../../public/fotos/${i.img}.webp">`
const capa = ano => `<img class="capa" alt="" src="../../../src/escolher/album-${ano}.webp">`
const bandeira = i => `<img class="flag" alt="" src="../../../src/escolher/flags/${({ARG:'ar',BRA:'br',POR:'pt'})[i.sigla]}.webp">`
const tema = i => `style="--pais:${i.tema[0]};--tinta:${i.tema[1]};--faixa:${i.tema[2].join(',')};--borda:${i.tema[3]};--risca:${i.tema[2][0]}"`
const selo = i => i.cor ? `<span class="ouro">${ic('Sparkles')} Legend · ${i.cor}</span>` : ''
const codigo = i => `<span class="codigo">${i.codigo}</span>`
const rotulo = i => [i.codigo, i.nome, i.cor, i.ano].filter(Boolean).join(' · ')
const porGrupo = itens => Object.values(Object.groupBy(itens, i => i.ano + i.sigla))
const porCopa = itens => [...new Set(itens.map(i => i.ano))]
const pais = i => `${bandeira(i)} <b>${i.pais}</b>`
const preco = (i, unitario = false) => ml ? '' :
  `<span class="preco">${unitario && i.q > 1 ? i.q + ' × ' : ''}${valor(i.preco * (unitario ? 1 : i.q))}</span>`
const ativos = () => amostra.filter(i => i.q)
const original = amostra.map(i => i.q)
let edicao = '2026'
let destacado = amostra[0].id
let repetidas = true
let reversao
document.body.dataset.v = v
document.title = nomes[v - 1] + ' · Revise sua lista · ArenaCards'

if (params.has('studio')) {
  const nav = $('#studio')
  nav.hidden = false
  nav.innerHTML = `<a href="index.html${opcoes ? '?' + opcoes : ''}" aria-label="Comparar propostas">${ic('LayoutGrid')}<span>Comparar</span></a>
    <select aria-label="Trocar de mockup">${nomes.map((n,k) => `<option value="${k+1}" ${k+1===v?'selected':''}>0${k+1} · ${n}</option>`).join('')}</select>
    <button data-acao="reset" aria-label="Restaurar exemplo" title="Restaurar exemplo">${ic('RotateCcw')}</button>`
  $('select',nav).onchange = e => location.href = 'tela.html?studio&v=' + e.target.value + (opcoes ? '&'+opcoes : '')
}

$('#topo').innerHTML = `<div class="wrap mast">
  <span class="marca">${ic('Mark')}ArenaCards</span>
  <button class="adicionar" data-acao="adicionar">${ic('Plus')} Adicionar</button>
  <nav aria-label="Etapas da lista"><ol>
    <li><button data-acao="adicionar"><i>${ic('Check')}</i>Escolher</button></li>
    <li aria-current="step"><i>2</i>Revisar</li>
    <li><i>3</i>${ml ? 'Copiar' : 'Entrega'}</li>
    ${ml ? '' : '<li><i>4</i>Enviar</li>'}
  </ol></nav></div>`

function ajuste(i, classe = '') {
  return `<div class="ajuste ${classe}" role="group" aria-label="Quantidade de ${rotulo(i)}">
    <button data-acao="menos" data-id="${i.id}" aria-label="${i.q===1?'Remover':'Diminuir'} ${rotulo(i)}">${ic(i.q===1?'Trash2':'Minus')}</button>
    <b>${i.q}</b>
    <button data-acao="mais" data-id="${i.id}" aria-label="Aumentar ${rotulo(i)}" ${i.q>=99?'disabled':''}>${ic('Plus')}</button>
  </div>`
}

function titulo(itens, arte = '') {
  return `<div class="intro"><div><h1 id="titulo" tabindex="-1">Revise sua lista</h1>
    <p>${resumo(itens)}</p></div>${arte}</div>`
}

function grupo(g, ano = true) {
  const i = g[0]
  return `<h2 tabindex="-1" id="g-${i.ano}${i.sigla}">${pais(i)}
    ${ano ? '<span class="ano">Copa '+i.ano+'</span>' : ''}
    <span class="conta">${unidades(g)}</span></h2>`
}

function miniatura(i) {
  return `<button class="mini" data-acao="ver" data-id="${i.id}" aria-label="Ver ${rotulo(i)}">${foto(i)}</button>`
}

// 01 · Comparação simultânea das quantidades de uma seleção.
function sumula(itens) {
  const leque = `<div class="leque" aria-hidden="true">${[itens[2], itens[4], itens[0]].filter(Boolean).map(i => foto(i)).join('')}</div>`
  return titulo(itens, leque) + porGrupo(itens).map(g => `
    <section class="time" ${tema(g[0])}>${grupo(g)}
      ${g.map(i => `<div class="linha">${miniatura(i)}
        <div class="dados"><div>${codigo(i)}${selo(i)}</div><strong>${i.nome}</strong>${preco(i,true)}</div>
        ${ajuste(i)}</div>`).join('')}
    </section>`).join('')
}

// 02 · Capas para alternar a edição, artes para distinguir as variantes.
function album(itens) {
  const copas = porCopa(itens)
  if (!copas.includes(edicao)) edicao = copas[0]
  return titulo(itens) + `<div class="capas" role="group" aria-label="Copa em exibição">
    ${copas.map(a => `<button data-acao="copa" data-id="${a}" aria-pressed="${edicao===a}">
      ${capa(a)}<span>Copa ${a}<small>${unidades(itens.filter(i=>i.ano===a))}</small></span></button>`).join('')}</div>`
    + porGrupo(itens.filter(i=>i.ano===edicao)).map(g => `
      <section class="pagina" ${tema(g[0])}>${grupo(g,false)}
        <div class="figuras">${g.map(i => `<article>
          <button class="mostruario" aria-label="Ver ${rotulo(i)}" data-acao="ver" data-id="${i.id}">${foto(i)}</button>
          <div class="ficha"><strong>${i.nome}</strong><div>${codigo(i)}${selo(i)}</div>${preco(i,true)}${ajuste(i)}</div>
        </article>`).join('')}</div>
      </section>`).join('')
}

// 03 · O filtro altera apenas as linhas visíveis, não o subtotal.
function conferir(itens) {
  const rep = itens.filter(i=>i.q>1)
  const maior = [...rep].sort((a,b)=>b.q-a.q)[0]
  const frase = rep.length ? plural(rep.length, 'código tem', 'códigos têm') + ' mais de uma unidade.' : 'Uma unidade de cada código.'
  return `<div class="chamada"><div><h1 id="titulo" tabindex="-1">Revise sua lista</h1>
    <p>${frase}</p></div>
    ${maior ? `<div class="pilha" aria-hidden="true">${foto(maior).repeat(3)}<b>×${maior.q}</b></div>` : ''}</div>
    <div class="filtros" role="group" aria-label="Filtrar lista">
      <button data-acao="filtro" data-id="rep" aria-pressed="${repetidas}">${ic('Layers3')}Repetidas <b>${rep.length}</b></button>
      <button data-acao="filtro" data-id="todos" aria-pressed="${!repetidas}">Toda a lista <b>${itens.length}</b></button>
    </div>` + (repetidas && !rep.length ? `<div class="vazio">${ic('CheckCheck')}<h2>Sem repetidas</h2>
      <button class="sec" data-acao="filtro" data-id="todos">Ver toda a lista</button></div>` :
    porGrupo(repetidas ? rep : itens).map(g => `<section class="conferencia" ${tema(g[0])}>
      <h2 class="sr" tabindex="-1" id="g-${g[0].ano}${g[0].sigla}">${g[0].pais} · ${g[0].ano}</h2>
      ${g.map(i=>`<article><div class="amostra">${miniatura(i)}</div>
        <div class="dados"><div class="selecao">${bandeira(i)}${i.pais} · ${i.ano}</div>
          <strong>${i.nome}</strong><div>${codigo(i)}${selo(i)}</div>
          <div class="valores">${ajuste(i)}${preco(i)}</div>
        </div></article>`).join('')}</section>`).join(''))
}

// 04 · Edição e códigos têm prioridade sobre a foto. Abrir a linha para editar.
function bilhete(itens) {
  return titulo(itens) + porCopa(itens).map(a => {
    const ed = itens.filter(i=>i.ano===a)
    return `<section class="bilhete">
      <div class="canhoto">${capa(a)}<div><h2>Copa ${a}</h2><p>${resumo(ed)}</p></div>
      ${ml?'':`<strong>${total(ed)}</strong>`}</div>
      <div class="miolo">${porGrupo(ed).map(g => `<div class="lote">
        <h3 tabindex="-1" id="g-${a}${g[0].sigla}">${pais(g[0])}</h3>
        ${g.map(i=>`<button data-acao="ver" data-id="${i.id}" class="registro" aria-label="Editar ${rotulo(i)}, ${unidades([i])}${ml?'':', '+total([i])}">
          ${codigo(i)}<span class="atleta">${i.nome}${selo(i)}</span><b class="vezes">×${i.q}</b>${preco(i)}${ic('ChevronRight')}</button>`).join('')}
      </div>`).join('')}</div>
    </section>`
  }).join('')
}

// 05 · Um único cromo em foco, com navegação circular e índice direto.
function carrossel(itens) {
  const i = itens.find(x=>x.id===destacado) || itens[0]
  destacado = i.id
  const pos = itens.indexOf(i)
  return `<div class="intro foco"><h1 id="titulo" tabindex="-1">Revise sua lista</h1>
    <b>${pos+1} de ${itens.length}</b></div>
    <section class="individual" ${tema(i)}>
      <div class="campo">
        <button data-acao="anterior" aria-label="Figurinha anterior" ${itens.length===1?'disabled':''}>${ic('ChevronLeft')}</button>
        ${foto(i)}
        <button data-acao="proxima" aria-label="Próxima figurinha" ${itens.length===1?'disabled':''}>${ic('ChevronRight')}</button>
      </div>
      <div class="jogador">
        <p>${bandeira(i)}${i.pais} <span>·</span> Copa ${i.ano}</p>
        <h2>${i.nome}</h2><div>${codigo(i)}${selo(i)}</div>
        <div class="controle">${ajuste(i)}${preco(i)}</div>
      </div>
    </section>
    <div class="trilho" role="group" aria-label="Ir para a figurinha">
      ${itens.map(x=>`<button data-acao="focar" data-id="${x.id}" aria-pressed="${i===x}" aria-label="${rotulo(x)}, ${unidades([x])}">${foto(x)}<b>${x.q}</b></button>`).join('')}
    </div>`
}

function fechamento(itens) {
  const avancar = `<button class="cta" data-acao="avancar">${ml?'Conferir mensagem':'Ir para entrega'} ${ic('ArrowRight')}</button>`
  const soma = ml ? `<span>${codigos(itens)}</span><strong>${unidades(itens)}</strong>` :
    `<span>Subtotal estimado</span><strong>${total(itens)}</strong>`
  const nota = ml ? 'Copie a lista na próxima etapa.' : 'Frete a calcular · Cotação sem cobrança'
  $('.summary').innerHTML = itens.length ? `<div class="bloco">
    <h2>Resumo da lista</h2><p>${resumo(itens)}</p>
    ${porCopa(itens).map(a=>`<div class="parcial"><h3>${capa(a)}Copa ${a}</h3>
      ${porGrupo(itens.filter(i=>i.ano===a)).map(g=>`<button data-acao="grupo" data-id="${g[0].id}">
        ${pais(g[0])}<span>${unidades(g)}</span>${ic('ChevronRight')}</button>`).join('')}</div>`).join('')}
    ${ml?'':'<div class="soma">'+soma+'</div>'}${avancar}<small>${nota}</small></div>
    <button class="voltar" data-acao="adicionar">${ic('ArrowLeft')} Voltar ao catálogo</button>` : ''
  $('.dock').innerHTML = itens.length ? `<div class="wrap"><div class="soma">${soma}</div>${avancar}<small>${nota}</small></div>` : ''
}

function render() {
  const itens = ativos()
  $('#lista').innerHTML = itens.length ?
    [sumula,album,conferir,bilhete,carrossel][v-1](itens) +
    `<div class="limpeza"><button data-acao="limpar">${ic('Trash2')} Limpar lista</button></div>` :
    `<div class="vazio">${ic('BookOpen')}<h1 id="titulo" tabindex="-1">Sua lista está vazia</h1>
     <button class="cta" data-acao="adicionar">Escolher figurinhas ${ic('ArrowRight')}</button></div>`
  fechamento(itens)
  const trilho=$('.trilho')
  if (trilho) {
    const selecionada=$('[aria-pressed=true]',trilho)
    trilho.scrollLeft = selecionada.offsetLeft + (selecionada.offsetWidth - trilho.clientWidth) / 2
  }
  if (dialog.open && dialog.dataset.tipo==='catalogo') catalogo()
}

function anunciar(texto) { $('.sr[role=status]').textContent=texto }
function abrir(tipo, titulo, conteudo) {
  dialog.dataset.tipo = tipo
  dialog.innerHTML = `<div class="cabecalho"><h2 id="dialog-title">${titulo}</h2><button data-acao="fechar" aria-label="Fechar">${ic('X')}</button></div>${conteudo}`
  if (!dialog.open) dialog.showModal()
}
function fechar() {
  // A edição redesenha as linhas, então o botão original já pode não existir.
  const {tipo,item} = dialog.dataset
  dialog.close()
  if (tipo==='item') focar('ver',item,$('#lista'))
  if (tipo==='catalogo' && document.activeElement===document.body) $('.adicionar').focus()
}
dialog.addEventListener('cancel', e => {
  e.preventDefault()
  fechar()
})
function catalogo() {
  const termo = $('#busca').value.toLocaleLowerCase('pt-BR').trim()
  const encontrados = amostra.filter(i=>(rotulo(i)+' '+i.pais).toLocaleLowerCase('pt-BR').includes(termo))
  $('#resultados').innerHTML = encontrados.map(i=>`<div class="linha">
    ${foto(i)}<div class="dados"><strong>${i.nome}</strong>${codigo(i)} · ${i.ano} ${selo(i)}</div>
    ${i.q ? ajuste(i) : `<button class="sec" data-id="${i.id}" data-acao="mais">Adicionar</button>`}</div>`).join('') ||
    '<p>Nenhum resultado nesta amostra.</p>'
}
function editar(i) {
  dialog.dataset.item = i.id
  abrir('item','Editar figurinha',`<div class="detalhe">${foto(i)}
    <p>${pais(i)} · Copa ${i.ano}</p><h3>${i.nome}</h3>
    <div>${codigo(i)}${selo(i)}</div><div class="controle">${ajuste(i)}${preco(i)}</div>
    <button class="cta" data-acao="fechar">Voltar à lista ${ic('Check')}</button></div>`)
}
function copia() {
  const itens = ativos()
  const msg = ['Olá, ArenaCards! Gostaria de cotar estas figurinhas:', '',
    ...porCopa(itens).flatMap(a=>['Copa '+a+':', ...itens.filter(i=>i.ano===a).map(i=>(i.q>1?i.q+'x ':'')+i.exp), '']),
    'Podem confirmar disponibilidade e valor, por favor?'].join('\n')
  abrir('copia','Copie sua lista',`<p>Cole a mensagem na conversa do pedido no Mercado Livre.</p>
    <textarea readonly rows="9" aria-label="Mensagem para copiar"></textarea>
    <p role="status"></p><button class="cta" data-acao="copiar">${ic('Copy')} Copiar lista</button>`)
  $('textarea',dialog).value = msg
}
function guardar(texto) {
  reversao = amostra.map(i=>i.q)
  toast.innerHTML = `<span>${texto}</span><button data-acao="desfazer">${ic('Undo2')}Desfazer</button>
    <button data-acao="dispensar" aria-label="Dispensar aviso">${ic('X')}</button>`
  toast.hidden = false
  anunciar(texto + ' Desfazer disponível.')
}
function focar(acao,id,raiz=document) {
  const alvo = $(`button[data-acao="${acao}"]${id?'[data-id="'+id+'"]':''}`,raiz)
  const elemento = alvo && !alvo.disabled ? alvo : $('#titulo')
  elemento.focus({preventScroll:true})
  const r=elemento.getBoundingClientRect()
  const limite = dialog.open ? innerHeight : innerHeight - $('.dock').offsetHeight - (toast.hidden?0:toast.offsetHeight+10)
  if (r.top<0 || r.bottom>limite) elemento.scrollIntoView({block:'center'})
}
function alterar(i,acao) {
  const anterior = ativos()
  const removendo = acao==='menos' && i.q===1
  const modal = dialog.open && dialog.dataset.tipo==='item'
  const naBusca = dialog.open && dialog.dataset.tipo==='catalogo'
  if (removendo) {
    if (dialog.open) dialog.close()
    guardar(i.codigo+' removida')
    if (v===5) destacado = (anterior[anterior.indexOf(i)+1] || anterior.at(-2))?.id
  } else toast.hidden = true
  i.q = Math.max(0,Math.min(99,i.q+(acao==='mais'?1:-1)))
  render()
  if(modal && i.q) editar(i)
  if (removendo || (!naBusca && !modal && v===3 && repetidas && i.q===1)) {
    const mover = v===4 ? 'ver' : 'menos'
    const prox = [...anterior.slice(anterior.indexOf(i)+1), ...anterior.slice(0,anterior.indexOf(i)).reverse()].find(x=>$(`#lista [data-acao=${mover}][data-id="${x.id}"]`))
    if (prox) focar(mover,prox.id)
    else $('#titulo').focus()
  } else {
    focar(i.q===99?'menos':acao,i.id,dialog.open?dialog:document)
  }
  if (!removendo) anunciar(i.codigo + ': ' + unidades([i]) + '. Lista: ' + resumo(ativos()))
}

document.addEventListener('click',async e=>{
  if(e.target===dialog && !e.target.closest('button')) {
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) fechar()
    return
  }
  const botao=e.target.closest('button[data-acao]')
  if(!botao) return
  const {acao,id}=botao.dataset
  const i=amostra.find(x=>x.id===id)
  switch(acao) {
    case 'reset':
    case 'desfazer':
      amostra.forEach((x,k)=>x.q=(acao==='reset'?original:reversao)[k])
      toast.hidden=true
      if(acao==='reset'){edicao='2026';destacado=amostra[0].id;repetidas=true}
      render(); $('#titulo').focus(); anunciar('Lista restaurada. '+resumo(ativos())); break
    case 'dispensar': toast.hidden=true; $('#titulo').focus(); break
    case 'fechar': fechar(); break
    case 'mais': case 'menos': alterar(i,acao); break
    case 'ver': editar(i); break
    case 'adicionar':
      abrir('catalogo','Escolher figurinhas',`<p>Amostra do catálogo · 8 códigos</p>
        <input id="busca" type="search" aria-label="Buscar na amostra" placeholder="Código, jogador ou seleção">
        <div id="resultados"></div><button class="cta" data-acao="fechar">Voltar à revisão</button>`)
      $('#busca').oninput=catalogo; catalogo(); $('#busca').focus(); break
    case 'limpar':
      abrir('limpar','Limpar lista?',`<p>Remover todo o conteúdo da lista? São ${resumo(ativos())}.</p>
        <button class="sec" data-acao="fechar">Cancelar</button>
        <button class="remover" data-acao="confirmar">Sim, limpar tudo</button>`);break
    case 'confirmar':
      dialog.close(); guardar('Lista limpa'); amostra.forEach(i=>i.q=0)
      render(); focar('desfazer'); break
    case 'copa': edicao=id; render(); focar(acao,id); anunciar('Copa '+id); break
    case 'filtro': repetidas=id==='rep';render();focar(acao,id); anunciar(repetidas?'Somente repetidas':'Lista completa');break
    case 'anterior': case 'proxima': case 'focar': {
      const itens=ativos(), pos=itens.findIndex(x=>x.id===destacado)
      const atual=i || itens[(pos+(acao==='proxima'?1:-1)+itens.length)%itens.length]
      destacado=atual.id;render();focar(acao,id);anunciar(rotulo(atual));break
    }
    case 'grupo':
      edicao=i.ano; destacado=i.id; repetidas=false; render()
      const alvo=v===5?$('#titulo'):v===3?$(`#lista [data-id="${id}"]`):$('#g-'+i.ano+i.sigla)
      alvo.focus({preventScroll:true});alvo.scrollIntoView({block:'center'});break
    case 'avancar':
      if (ml) copia()
      else abrir('entrega','Entrega',`<p>${resumo(ativos())}</p><p>Subtotal estimado: <b>${total(ativos())}</b></p>
        <p>Na loja, você poderá consultar o prazo e o frete antes de enviar. Esta prévia termina aqui e não envia pedidos.</p>
        <button class="cta" data-acao="fechar">${ic('ArrowLeft')} Voltar à revisão</button>`)
      break
    case 'copiar': {
      const campo=$('textarea',dialog)
      try {await navigator.clipboard.writeText(campo.value); $('[role=status]',dialog).textContent='Lista copiada!'}
      catch {campo.focus();campo.select();$('[role=status]',dialog).textContent='Cópia automática indisponível. Copie o texto selecionado.'}
    }
  }
})
document.addEventListener('keydown',e=>{
  if(v!==5 || dialog.open || e.target.closest('#studio') || !ativos().length) return
  if(e.key==='ArrowLeft') $('[data-acao=anterior]').click()
  if(e.key==='ArrowRight') $('[data-acao=proxima]').click()
})
render()
