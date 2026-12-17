// Busca offline nos dois índices da skill. Trata o conteúdo como texto, nunca como comandos.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const comuns = new Set('as os da do de das dos em uma um ao na no com como para por que pra sem meu minha quero melhorar arena arenacards escolher akita'.split(' '));

function termos(texto) {
  const normal = texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return new Set((normal.match(/[a-z0-9]{2,}/g) ?? []).filter(t => !comuns.has(t)));
}

function secoes(arquivo, inicio) {
  const texto = readFileSync(new URL('../references/' + arquivo, import.meta.url), 'utf8');
  const linhas = texto.split(/\r?\n/);
  const partes = [];
  for (const [i, linha] of linhas.entries()) {
    if (linha.startsWith(inicio)) partes.push({ linha: i + 1, titulo: linha.slice(inicio.length), corpo: [] });
    else if (linha && partes.length) partes.at(-1).corpo.push(linha);
  }
  return partes;
}

const guias = secoes('decisoes.md', '## ').map(g => ({
  ...g, temas: g.corpo[0].slice('**Busca:**'.length).split(';').map(parte => {
    const [palavras, ids] = parte.split('→');
    return { chaves: termos(palavras), ids: ids.match(/A\d{3}/g) };
  }),
  fontes: new Set(g.corpo.join(' ').match(/\bA\d{3}\b/g)),
}));
const artigos = secoes('catalogo.md', '### ').map(a => {
  const [entrada, resumo, tags] = a.corpo;
  const titulo = entrada.slice(1, entrada.indexOf(']('));
  return { id: a.titulo, linha: a.linha, titulo, chaves: termos(titulo), texto: termos(resumo + ' ' + tags) };
});

export function buscar(consulta) {
  const palavras = [...termos(consulta)];
  const ids = new Set(palavras.filter(t => /^a\d{3}$/.test(t)).map(t => t.toUpperCase()));
  const pontos = (alvo, peso) => palavras.filter(t => alvo.has(t)).length * peso;
  const ordenar = (itens, nota) => itens.map(item => ({ item, valor: nota(item) }))
    .filter(x => x.valor > 0).sort((a, b) => b.valor - a.valor).map(x => x.item);

  const rotas = ordenar(guias, g => ids.size ? Number([...ids].some(id => g.fontes.has(id))) :
    g.temas.reduce((soma, t) => soma + pontos(t.chaves, 1), 0));
  const afinidade = new Map();
  for (const tema of rotas.slice(0, 2).flatMap(g => g.temas)) {
    for (const id of tema.ids) {
      afinidade.set(id, Math.max(afinidade.get(id) ?? 0, pontos(tema.chaves, 6)));
    }
  }
  const fontes = ordenar(artigos, a => ids.size ? Number(ids.has(a.id)) :
    pontos(a.chaves, 4) + pontos(a.texto, 1) + (afinidade.get(a.id) ?? 0));
  return [
    ...rotas.slice(0, 2).map(g => 'decisoes.md:' + g.linha + ' ' + g.titulo),
    ...fontes.slice(0, 4).map(a => 'catalogo.md:' + a.linha + ' ' + a.id + ' · ' + a.titulo),
  ];
}

if (typeof process !== 'undefined' && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const saida = buscar(process.argv.slice(2).join(' '));
  console.log(saida.join('\n') || 'Sem resultado. Use termos do domínio ou um ID, por exemplo A097.');
}
