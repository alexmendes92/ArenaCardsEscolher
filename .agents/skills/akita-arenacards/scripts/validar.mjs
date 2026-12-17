// Execute com Node a partir de qualquer diretório. Não acessa o app, a rede ou a pasta Temp.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buscar } from './buscar.mjs';

const ler = arquivo => readFileSync(new URL('../references/' + arquivo, import.meta.url), 'utf8');
const catalogo = ler('catalogo.md');
const guias = ler('decisoes.md').split(/^## /m).slice(1);
const artigos = [...catalogo.matchAll(/^### (A\d{3})\r?\n\r?\n\[.+?\]\((https:\/\/www\.akitaonrails\.com\/[^)]+)\)/gm)];
assert.equal(artigos.length, 209);
assert.equal(new Set(artigos.map(a => a[2])).size, artigos.length);
const linhas = catalogo.split(/\r?\n/);
for (const [i, [, id]] of artigos.entries()) {
  assert.equal(id, 'A' + String(i + 1).padStart(3, '0'));
  const hits = buscar(id).filter(l => l.startsWith('catalogo.md:'));
  assert.equal(hits.length, 1, id);
  assert.equal(linhas[Number(hits[0].split(/[: ]/)[1]) - 1], '### ' + id);
}

const aplicados = new Set();
for (const guia of guias) {
  const links = new Set();
  for (const [, id, destino] of guia.matchAll(/\[(A\d{3})\]\(catalogo\.md#(a\d{3})\)/g)) {
    assert.equal(destino, id.toLowerCase());
    assert.ok(catalogo.includes('### ' + id + '\n') || catalogo.includes('### ' + id + '\r\n'), id);
    links.add(id);
    aplicados.add(id);
  }
  for (const id of guia.split(/\r?\n/)[1].match(/A\d{3}/g) ?? []) {
    assert.ok(links.has(id), 'Precedente sem explicação na seção: ' + id);
  }
}

const casos = [
  ['layout do catálogo', '01', 'A066'],
  ['clean code', '02', 'A102'],
  ['RAG embeddings', '03', 'A156'],
  ['migracao backend', '04', 'A209'],
  ['timeout no envio', '05', 'A063'],
  ['revisão de PR', '06', 'A163'],
  ['OCR custo', '07', 'A073'],
  ['parser Legends', '08', 'A207'],
];
assert.equal(guias.length, casos.length);
for (const [consulta, secao, id] of casos) {
  const resultado = buscar(consulta);
  assert.ok(resultado[0].includes(' ' + secao + ' ·'), consulta);
  assert.ok(resultado.some(l => l.includes(' ' + id + ' ·')), consulta);
}
assert.match(buscar('Frank Yomik')[0], / A079 /);
assert.deepEqual(buscar('A999'), []);
assert.deepEqual(buscar(''), []);
console.log(artigos.length + ' artigos, ' + aplicados.size + ' aplicados, ' + guias.length + ' seções e busca OK.');
