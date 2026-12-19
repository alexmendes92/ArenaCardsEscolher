// Prancha local: estado descartável, independente do aplicativo.
(function studioApp(){
  'use strict'
  const root = '../../../src/escolher/'
  const imgRoot = '../../../public/fotos/'
  const years = ['2026','2022','2018']
  const featured = ['BRA','ARG','POR','FRA','ESP','GER']
  const labels = {t:'Seleções',s:'Especiais',l:'Legends',c:'Coca-Cola'}
  const tones = {base:'Lilás',bordo:'Bordô',bronze:'Bronze',prata:'Prata',ouro:'Ouro'}
  const faces = {
    2026:['BRA14','ARG17','POR15','FRA20','ESP15','GER14'],
    2022:['BRA17','ARG20','POR18','FRA19','ESP15','GER14']
  }
  const initial = ['2026-BRA1','2026-BRA14','2026-BRA19']
  const icon = name => `<svg aria-hidden="true" class="ico"><use href="#i-${name}"/></svg>`
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const clean = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
  const countText = n => `${n} figurinha${n===1?'':'s'}`
  const catalog = new Map()
  for (const y of years) {
    const db = acervo[y]
    db.items = db.items.map(([suffix,name,team,type,order,rarity,section,code])=>{
      const id = y+'-'+suffix
      const country = section || db.teams[team]?.[0] || team
      const title = name.replace(' (Extra Sticker Legend)','').replace(` (${code||suffix})`,'')
      const item = {id,y,code:code||suffix,name,title,country,team,type,order,rarity,
        keywords:clean([code||suffix,team,country,title,tones[rarity],type==='l'?'legend':''].join(' '))}
      catalog.set(id,item)
      return item
    })
  }
  const screens = [...document.querySelectorAll('.screen')]
  const dialog = document.querySelector('dialog')
  const board = document.querySelector('.board')
  const fresh = index => ({index,year:years[0],country:'BRA',list:false,page:0,cart:new Map(initial.map(id=>[id,1]))})
  let models = screens.map((_,i)=>fresh(i))
  let current, source, history = [], panel, single = -1
  const total = model => [...model.cart.values()].reduce((a,b)=>a+b,0)
  const teamItems = (m,code) => acervo[m.year].items.filter(x=>x.type==='t'&&x.team===code)
  const byType = (m,type) => acervo[m.year].items.filter(x=>x.type===type)
  const selected = (m,items) => items.filter(x=>m.cart.has(x.id)).length
  const categories = m => Object.keys(labels).filter(k=>k!=='l'||m.year!=='2018')
  function flag(y,key) {
    const file = acervo[y].teams[key]?.[2]
    if (!file) return ''
    return file.includes('.') ? `<img class="flag" src="${root}flags/${file}" alt="">` : `<i class="flag flag-${file}" aria-hidden="true"></i>`
  }
  function photo(id,large=false) {
    if (!fotos[id]) return ''
    const path = large && !fotos[id].startsWith('destaques') ? id : fotos[id]
    return `<img class="cromo" src="${imgRoot}${path}.webp" alt="">`
  }
  const cover = y => `<img class="cover" src="${root}album-${y}.webp" alt="">`
  const btn = (a,v,cls,html,label='',extra='') =>
    `<button type="button" data-action="${a}" data-value="${escape(v)}" class="${cls}" ${label?`aria-label="${escape(label)}"`:''} ${extra}>${html}</button>`
  const brand = `<div class="brand"><svg class="mark" aria-hidden="true"><use href="#marca"/></svg>ArenaCards</div>`
  const paste = () => btn('paste','','paste',icon('paste')+'Colar lista','Colar lista de códigos')
  const edition = (m,cls='') => btn('year','',`year ${cls}`,icon('cup')+`Copa ${m.year}`+icon('down'),`Trocar edição, Copa ${m.year}`)
  const search = full => btn('search','','search',icon('search')+(full?'Buscar jogador, código ou seleção':'Jogador ou código'),'Buscar por jogador, código ou seleção')
  const searchBar = () => `<div class="search-bar">${search(false)}${paste()}</div>`
  const logoBar = right => `<header class="appbar">${brand}${right}</header>`
  function catArt(m,k) {
    if(k==='t')return `<span class="flags" aria-hidden="true">${['ARG','FRA','BRA'].map(t=>flag(m.year,t)).join('')}</span>`
    return `<img class="illustration" alt="" src="${{s:'trofeu',l:'estrellas',c:'tampinha'}[k]}.svg">`
  }
  const tabs = (m,art=false) => `<nav class="tabs ${art?'illustrated':''}" aria-label="Categorias">${categories(m).map(k=>btn('cat',k,'',(art?catArt(m,k):'')+labels[k],'',`aria-pressed="${k==='t'}"`)).join('')}</nav>`
  function dock(m) {
    const n = total(m)
    if (!n) return ''
    const cards = [...m.cart.keys()].filter(k=>fotos[k]).slice(-2)
    return `<footer class="dock">
      <div class="cart-info"><span aria-hidden="true" class="mini">${cards.length?cards.map(id=>photo(id)).join(''):icon('layers')}</span>
        <div><small>Minha lista</small><strong>${countText(n)}</strong></div>
      </div>
      ${btn('review','','primary','Revisar lista'+icon('arrow'),`Revisar lista, ${countText(n)}`)}
    </footer>`
  }
  function gallery(m) {
    const sets = m.year==='2026' ? [['FRA20','BRA19','ESP15'],['BRA14','ARG17','POR15'],['ENG14','GER14','URU14']] :
      [['FRA19','BRA20','ESP15'],['BRA17','ARG20','POR18'],['ENG14','GER14','URU14']]
    const controls = ['back','next'].map((i,j)=>btn('slide',j?1:-1,'round',icon(i),j?'Próximos destaques':'Destaques anteriores')).join('')
    return `<div class="section-head"><h3>Em destaque</h3><div class="arrows">${controls}</div></div>
      <div class="gallery">${sets[m.page].map(k=>{
        const id = m.year+'-'+k, x=catalog.get(id), active=m.cart.has(id)
        return `<div class="feature">
          ${btn('zoom',id,'showcard',photo(id)+`<b>${x.code}</b><span>${x.title}</span>`,`Ampliar ${x.title}, ${x.code}`)}
          ${btn('toggle',id,'tick',icon(active?'check':'plus'),(active?'Retirar ':'Adicionar ')+x.code,`aria-pressed="${active}"`)}
        </div>`
      }).join('')}</div>`
  }
  function showcase(m) {
    const hero = faces[m.year]
    const fan = hero ? [1,2,0].map(i=>photo(m.year+'-'+hero[i])).join('') : cover(m.year)
    return `<div class="hero">${logoBar(paste())}
      <div class="headline">${edition(m)}<h3>Complete<br>seu <em>álbum</em></h3></div>
      <div class="fan" aria-hidden="true">${fan}</div>
      ${search(true)}
    </div>
    ${tabs(m,true)}
    <div class="shelf">
      <div class="section-head"><h3>Por seleção</h3>${btn('teams','','all','Ver todas'+icon('arrow'))}</div>
      <div class="shortcuts">${featured.map(k=>btn('country',k,'',flag(m.year,k)+k,acervo[m.year].teams[k][0])).join('')}</div>
      ${m.year==='2018'?`<div class="section-head"><h3>Brasil</h3>${btn('country','BRA','all','Ver seleção'+icon('arrow'))}</div>${rows(m,teamItems(m,'BRA'))}`:gallery(m)}
    </div>`
  }
  function grid(m,items) {
    return `<div class="codes">${items.map(x=>{
      const active=m.cart.has(x.id)
      const name=x.title.startsWith('Escudo ')?'Escudo':x.title.startsWith('Foto da seleção')?'Seleção':x.title
      return btn('toggle',x.id,'code',`<b>${x.code}</b><span>${name}</span>${active?icon('check'):''}`,`${x.code}, ${x.title}`,`aria-pressed="${active}"`)
    }).join('')}</div>`
  }
  function checklist(m) {
    const team=acervo[m.year].teams[m.country]
    const items=teamItems(m,m.country), n=selected(m,items), br=m.country==='BRA'
    return `${logoBar(edition(m))}${searchBar()}${tabs(m)}
      <div class="shelf">
        ${btn('teams','',`team-banner ${br?'brasil':''}`,
          `<span class="team-name">${flag(m.year,m.country)}${team[0]}${icon('down')}</span>
          <span class="team-group">Grupo ${team[1]} <i>·</i> ${countText(items.length)}</span>`,'Escolher seleção, '+team[0])}
        <div class="meter-line">
          <div><b>${n} de ${items.length}</b> na lista<div class="meter"><i style="width:${n*100/items.length}%"></i></div></div>
          <div class="switch" role="group" aria-label="Exibição">${['grid','list'].map((v,i)=>btn('layout',v,'',icon(v),i?'Lista':'Grade de códigos',`aria-pressed="${!!i===m.list}"`)).join('')}</div>
        </div>
        ${m.list?rows(m,items):grid(m,items)}
      </div>`
  }
  function teamsHome(m) {
    return `<div class="navy">${logoBar(edition(m))}${searchBar()}${tabs(m)}</div>
    <div class="shelf">
      <div class="section-head"><h3>Seleções</h3>${btn('teams','','all',`Ver todas (${Object.keys(acervo[m.year].teams).length})`+icon('arrow'))}</div>
      <div class="posters">${featured.map((k,i)=>{
        const n=selected(m,teamItems(m,k)), title=acervo[m.year].teams[k][0]
        const picture=faces[m.year]?photo(m.year+'-'+faces[m.year][i]):''
        return btn('country',k,'poster '+k,`<span class="print" aria-hidden="true"><span class="crest">${flag(m.year,k)}<b>${k}</b></span>${picture}</span>
          <span class="poster-name">${title}${n?`<small>${icon('check')}${n}</small>`:icon('next')}</span>`,title+(n?`, ${n} na lista`:''))
      }).join('')}</div>
    </div>`
  }
  function albumHome(m) {
    const cur=years.indexOf(m.year)
    const albumArt = [years[(cur+2)%3],years[(cur+1)%3],m.year].map(cover).join('')
    return `<div class="album-top">
      ${logoBar(paste())}
      <div class="stage">
        <div class="albums" aria-hidden="true">${albumArt}</div>
        ${btn('rotate',-1,'round',icon('back'),'Álbum anterior')}${btn('rotate',1,'round',icon('next'),'Próximo álbum')}
      </div>
      ${btn('year','','album-heading','Copa do Mundo '+m.year+icon('down'),'Trocar edição, Copa '+m.year)}
      ${search(true)}
    </div>
    <div class="shelf">
      <div class="section-head"><h3>Categorias</h3></div>
      <div class="series">${categories(m).map(k=>{
        const thumbs = m.year==='2026'?{t:['ARG17','BRA14'],s:['ARG1','BRA1'],l:['LM-prata','VJ-ouro']}:
          m.year==='2022'?{t:['ARG20','BRA17'],s:['ARG2','BRA2'],l:['EXTRA01-prata','EXTRA03-ouro']}:{}
        const pics=thumbs[k]? thumbs[k].map(c=>photo(m.year+'-'+c)).join(''):catArt(m,k)
        const count=k==='t'?Object.keys(acervo[m.year].teams).length+' países':countText(byType(m,k).length)
        return btn('cat',k,'series-row',`<span class="pair">${pics}</span><span><b>${labels[k]}</b><small>${count}</small></span>${icon('next')}`)
      }).join('')}</div>
    </div>`
  }
  const homes = [showcase,checklist,teamsHome,albumHome]
  function render(m) {
    const el=screens[m.index], scroll=el.firstElementChild?.scrollTop || 0
    const focus=el.contains(document.activeElement) ? document.activeElement.dataset : null
    el.innerHTML=`<div class="scroller" tabindex="0" aria-label="Catálogo da Copa ${m.year}">${homes[m.index](m)}</div>${dock(m)}`
    el.firstElementChild.scrollTop=scroll
    if (focus?.action) el.querySelector(`[data-action="${focus.action}"][data-value="${focus.value}"]`)?.focus({preventScroll:true})
  }
  function fit() {
    for(const screen of screens){
      const width=screen.parentElement.clientWidth
      screen.style.zoom=width && window.innerWidth>=720 ? Math.min(width/390,1):1
    }
  }
  function view(n) {
    single=n
    board.classList.toggle('single',n!==-1)
    screens.forEach((el,i)=>{
      const study=el.closest('.study')
      study.hidden=n!==-1&&n!==i
      const trigger=study.querySelector('.caption button')
      const title=n===-1?'Ampliar':'Voltar à comparação'
      trigger.title=title
      trigger.setAttribute('aria-label',title+' · '+study.querySelector('h2').innerText.slice(2).trim())
      trigger.innerHTML=icon(n===-1?'expand':'grid')
    })
    document.querySelectorAll('.tools nav button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n+1))
    fit()
  }
  function announce(msg) {
    const el=dialog.open?dialog.querySelector('.message'):document.getElementById('notice')
    el.textContent=msg
  }
  function quantity(m,id,n) {
    if(n>0)m.cart.set(id,Math.min(n,99))
    else m.cart.delete(id)
    render(m)
    announce(`${catalog.get(id).code}: ${m.cart.get(id)||0}. ${countText(total(m))} na lista.`)
  }
  function stepper(m,x) {
    const q=m.cart.get(x.id)||0
    return `<div class="stepper">${q?btn('minus',x.id,'',icon('minus'),'Diminuir '+x.code)+`<b>${q}</b>`:''}${btn('plus',x.id,'',icon('plus'),'Adicionar '+x.code,q===99?'disabled':'')}</div>`
  }
  function row(m,x,review=false) {
    const img=photo(x.id)
    const pic=img?btn('zoom',x.id,'thumbnail',img,'Ampliar '+x.title):''
    return `<div class="item">${pic}<span class="identity"><b>${x.code}${x.rarity?' · '+tones[x.rarity]:''}${review?' · '+x.y:''}</b>${escape(x.title)}</span>${stepper(m,x)}</div>`
  }
  function rows(m,items) {
    const legends=new Map(), normal=[]
    for(const x of items){
      if(!x.rarity){normal.push(x);continue}
      if(!legends.has(x.code))legends.set(x.code,[])
      legends.get(x.code).push(x)
    }
    return normal.map(x=>row(m,x)).join('')+[...legends.values()].map(list=>`<section class="legend"><h3>${list[0].title} · ${list[0].code}</h3><div>${list.map(x=>btn('toggle',x.id,'variant',photo(x.id)+tones[x.rarity]+(m.cart.has(x.id)?icon('check'):''),`${x.title} ${tones[x.rarity]}`,`aria-pressed="${m.cart.has(x.id)}"`)).join('')}</div></section>`).join('')
  }
  function results(m,query) {
    const q=clean(query)
    if(panel.key==='teams'){
      const teams=Object.entries(acervo[m.year].teams).sort((a,b)=>a[1][0].localeCompare(b[1][0],'pt-BR'))
      return teams.filter(([k,[name]])=>clean(name+' '+k).includes(q)).map(([k,[name,g]])=>btn('country',k,'country-row',`${flag(m.year,k)}${name}<small>Grupo ${g}</small>${icon('next')}`)).join('')||'<p>Nenhuma seleção encontrada.</p>'
    }
    let items
    if(!q)items=teamItems(m,'BRA').slice(0,5)
    else{
      const terms=q.split(/\s+/)
      items=acervo[m.year].items.filter(x=>terms.every(part=>x.keywords.includes(part)))
      items.sort((a,b)=>Number(clean(b.code)===q)-Number(clean(a.code)===q))
    }
    const group=items.slice(0,panel.limit)
    if(!items.length)return '<p>Nenhum resultado. Confira o código e a edição da Copa.</p>'
    return `<p>${q?countText(items.length):'Sugestões · Brasil'}</p>`+rows(m,group)+(items.length>group.length?btn('more','','more','Mostrar mais'):'')
  }
  function parseText(m,text) {
    const matches=new Map(), errors=[]
    const table=new Map()
    for(const x of acervo[m.year].items){
      table.set(clean(x.id.slice(5)),x.id)
      if(!table.has(clean(x.code)))table.set(clean(x.code),x.id)
    }
    for(const word of text.split(/[\s,;]+/).filter(Boolean)){
      const id=table.get(clean(word))
      if(!id || (m.cart.get(id)||0)+(matches.get(id)||0)>=99)errors.push(word)
      else matches.set(id,(matches.get(id)||0)+1)
    }
    return {matches,errors}
  }
  function preview() {
    const {matches,errors}=parseText(current,dialog.querySelector('textarea').value)
    dialog.querySelector('.preview').innerHTML=[...matches].map(([id,n])=>{
      const x=catalog.get(id)
      return `<p><b>${n}× ${x.code}</b> · ${escape(x.title)} ${tones[x.rarity]||''}</p>`
    }).join('')+(errors.length?`<p class="error">Não incluídos (código ou limite de 99): ${escape(errors.join(', '))}</p>`:'')
    dialog.querySelector('[data-action=apply]').disabled=!matches.size
  }
  function entries(m) {
    return [...m.cart.keys()].map(k=>catalog.get(k)).sort((x,y)=>y.y-x.y||x.country.localeCompare(y.country,'pt-BR')||x.order-y.order)
  }
  function message(m) {
    const lines=['Olá, ArenaCards! Gostaria de cotar estas figurinhas:','']
    for(const y of years) {
      const group=entries(m).filter(x=>x.y===y)
      if(!group.length) continue
      lines.push('Copa '+y+':')
      for(const x of group) {
        const q=m.cart.get(x.id)
        lines.push((q>1?q+'x ':'')+x.code+' — '+x.name+(x.rarity?' · '+tones[x.rarity]:''))
      }
      lines.push('')
    }
    return [...lines,'Podem confirmar disponibilidade e valor, por favor?'].join('\n')
  }
  function drawPanel(refresh=false) {
    const m=current, {key,value}=panel
    const old=dialog.querySelector('.panel-scroll')?.scrollTop||0
    const active=dialog.contains(document.activeElement)?document.activeElement.dataset:null
    let body='', title='',foot='', fixed=''
    if(key==='year'){
      title='Escolha a Copa'
      body=years.map(y=>btn('edition',y,'edition-row',cover(y)+'Copa do Mundo '+y+(m.year===y?icon('check'):''),'',`aria-pressed="${m.year===y}"`)).join('')
    } else if(key==='search'||key==='teams'){
      title=(key==='teams'?'Seleções':'Buscar')+' · '+m.year
      const text=key==='teams'?'Nome ou sigla da seleção':'Jogador, código ou seleção'
      fixed=`<label class="field">${icon('search')}<input type="search" aria-label="${text}" placeholder="${text}" value="${escape(panel.query)}" autocomplete="off"></label>`
      body=results(m,panel.query)
    } else if(key==='country'){
      const team=acervo[m.year].teams[value], items=teamItems(m,value)
      title=flag(m.year,value)+team[0]+' · '+m.year
      body=`<p>Grupo ${team[1]} · ${countText(items.length)}</p>`+rows(m,items)
    } else if(key==='cat'){
      title=labels[value]+' · '+m.year
      body=rows(m,byType(m,value))
    } else if(key==='zoom'){
      const x=catalog.get(value)
      title=x.code+' · '+x.y
      body=`<div class="zoom">${photo(value,true)}<h3>${x.title}${x.rarity?' · '+tones[x.rarity]:''}</h3>${stepper(m,x)}</div>`
    } else if(key==='paste'){
      title='Colar lista · '+m.year
      body=`<p>Separe os códigos por espaço, vírgula ou quebra de linha. Repita um código para pedir mais unidades.</p>
        <textarea rows="5" aria-label="Códigos da Copa ${m.year}" placeholder="${m.year==='2018'?'352, 353, 354':'BRA2, ARG17, POR15'}"></textarea><div class="preview" aria-live="polite"></div>`
      foot=btn('apply','','primary','Adicionar à lista'+icon('plus'),'','disabled')
    } else if(key==='review'){
      title='Minha lista'
      body=entries(m).map(x=>row(m,x,true)).join('')||'<p>A lista está vazia. Escolha uma figurinha para começar.</p>'
      if(panel.undo)body+=btn('undo','','more',icon('undo')+'Desfazer remoção')
      if(m.cart.size)foot=btn('copy','','primary',icon('copy')+'Copiar lista')+'<textarea hidden readonly aria-label="Lista para cópia manual" rows="5"></textarea>'
    }
    if(['search','cat','country','zoom'].includes(key)) foot=btn('done','','primary','Concluir · '+countText(total(m))+icon('check'))
    dialog.innerHTML=`<header>${history.length?btn('back','','',icon('back'),'Voltar'):''}<h2 id="dialog-title">${title}</h2>${btn('close','','',icon('close'),'Fechar')}</header>${fixed}
      <div class="panel-scroll">${body}</div><footer><p class="message" role="status"></p>${foot}</footer>`
    if(!dialog.open)dialog.showModal()
    const field=dialog.querySelector('input,textarea:not([readonly])')
    const keep=refresh&&active?.action?dialog.querySelector(`[data-action="${active.action}"][data-value="${active.value}"]`):null
    ;(keep||field||dialog.querySelector('header button')).focus({preventScroll:true})
    dialog.querySelector('.panel-scroll').scrollTop=refresh?old:panel.scroll
    if(refresh)announce(countText(total(m))+' na lista.')
  }
  function openPanel(key,value) {
    if(dialog.open){
      panel.scroll=dialog.querySelector('.panel-scroll').scrollTop
      history.push(panel)
    }
    panel={key,value,query:'',limit:40,scroll:0}
    drawPanel()
  }
  function goBack() {
    if(history.length){panel=history.pop();drawPanel()}
    else dialog.close()
  }
  function changeYear(y) {
    current.year=y
    current.country='BRA'
    current.page=0
    render(current)
    screens[current.index].firstElementChild.scrollTop=0
    if(dialog.open)dialog.close()
  }
  dialog.addEventListener('input',e=>{
    if(e.target.matches('input')){
      panel.query=e.target.value
      panel.limit=40
      const list=dialog.querySelector('.panel-scroll')
      list.innerHTML=results(current,panel.query)
      list.scrollTop=0
    } else if(panel.key==='paste')preview()
  })
  dialog.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    e.preventDefault()
    const input=dialog.querySelector('input')
    if(input?.value){input.value=''; input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()}
    else goBack()
  })
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return
    const box=dialog.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()
  })
  dialog.addEventListener('close',()=>{
    history=[]
    const el=screens[current.index]
    const candidate=el.querySelector(`[data-action="${source.action}"][data-value="${source.value}"]`)
    ;(candidate||el.querySelector('.scroller')).focus({preventScroll:true})
    announce(countText(total(current))+' na lista.')
  })
  document.addEventListener('click',async e=>{
    const trigger=e.target.closest('button[data-action]')
    if(!trigger)return
    const {action:a,value:v}=trigger.dataset
    if(a==='compare'||a==='solo'||a==='expand'){
      const n=a==='compare'||(a==='expand'&&single!==-1)?-1:Number(v)
      view(n)
      if(n===-1&&a==='expand')trigger.scrollIntoView({block:'center'})
      else if(window.innerWidth<720)window.scrollTo(0,0)
      return
    }
    if(a==='reset'){
      models=screens.map((_,i)=>fresh(i))
      models.forEach(m=>{render(m);screens[m.index].firstElementChild.scrollTop=0})
      announce('Demonstração reiniciada.')
      return
    }
    if(!dialog.open){
      current=models[screens.indexOf(trigger.closest('.screen'))]
      source={action:a,value:v}
    }
    const m=current
    switch(a){
      case 'done': case 'close':dialog.close();return
      case 'back':goBack();return
      case 'slide':m.page=(m.page+3+Number(v))%3;render(m);return
      case 'rotate':changeYear(years[(years.indexOf(m.year)+Number(v)+3)%3]);return
      case 'edition':changeYear(v);return
      case 'layout':m.list=v==='list';render(m);return
      case 'cat':if(v==='t')openPanel('teams','');else openPanel('cat',v);return
      case 'country':
        if(m.index===1){m.country=v;render(m);dialog.close()}
        else openPanel(a,v)
        return
      case 'toggle':case 'plus':case 'minus':{
        const q=m.cart.get(v)||0
        const n=a==='toggle'?(q?0:1):q+(a==='plus'?1:-1)
        if(dialog.open&&panel.key==='review')panel.undo=n?null:v
        quantity(m,v,n)
        if(dialog.open)drawPanel(true)
        return
      }
      case 'more':panel.limit+=40;drawPanel(true);return
      case 'undo':quantity(m,panel.undo,1);panel.undo=null;drawPanel(true);return
      case 'apply':{
        const {matches}=parseText(m,dialog.querySelector('textarea').value)
        for(const [id,q] of matches)m.cart.set(id,(m.cart.get(id)||0)+q)
        render(m);dialog.close();return
      }
      case 'copy':{
        const msg=message(m)
        const field=dialog.querySelector('textarea')
        try{
          await navigator.clipboard.writeText(msg)
          if(field.isConnected){field.hidden=true;announce('Lista copiada.')}
        }catch{
          if(!field.isConnected)return
          field.hidden=false;field.value=msg;field.focus();field.select()
          announce('Cópia automática indisponível. Copie o texto abaixo.')
        }
        return
      }
      default:openPanel(a,v)
    }
  })
  models.forEach(render)
  fit()
  new ResizeObserver(fit).observe(board)
  window.addEventListener('resize',fit)
})()
