'use strict';
// Acrescentar por último mantém válidos os links numerados das pranchas anteriores.
(()=>{
  const restrito=(typeof canalRestrito==='boolean'&&canalRestrito)||
    new URLSearchParams(location.search).getAll('canal').some(v=>v.trim().toLowerCase()==='ml');
  if(restrito)return;
  const studies={
    importar:['Prévia visual da lista','Leitor de cromos','Conferência por linha'],
    anexos:['Pasta de anexos','Cabine de áudio','Caixa de entrada'],
    revisao:['Lista por edição','Peça por peça','Grade de cromos'],
    entrega:['Opções ilustradas','Entrega em duas etapas','Formulário expresso']
  };
  for(const [key,titles] of Object.entries(studies)){
    const area=library.find(a=>a.id===key);
    if(!area)continue;
    area.featured=area.versions.length;
    titles.forEach((title,i)=>{
      const url=`central-da-lista/index.html?tela=${key}&v=${i+1}`;
      area.versions.push({name:'Animado · '+title,phone:url,desktop:url,source:url});
    });
  }
})();
