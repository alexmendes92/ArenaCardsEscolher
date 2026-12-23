#!/usr/bin/env node
// Exercita HTML local ou dist/ num contexto novo. Nenhuma rota repassa requisições à rede.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { board, scratch } from './estudio.mjs';
import { launchBrowser } from '../../../../tools/qa/browser.mjs';
import { root } from './cores.mjs';

const { values: options } = parseArgs({ options: {
  prancha: { type: 'boolean' }, capturas: { type: 'boolean' }, minimo: { type: 'boolean' },
  browser: { type: 'string' }, mockup: { type: 'string' }, help: { type: 'boolean' },
}});
if (options.help) {
  console.log('qa-visual.mjs [--prancha | --mockup caminho/index.html] [--capturas] [--minimo] [--browser msedge|chrome|chromium]\n' +
    'Padrão: testa dist/ após npm run build. --prancha: amostra didática. --mockup: galeria da base estudio e suas telas. --minimo: inclui 320 px.');
  process.exit(0);
}

const origin = 'http://localhost:3201';
const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
if (options.minimo) viewports.push({ width: 320, height: 640 });
const dist = join(root, 'dist');
const output = options.capturas && scratch('qa-visual');
if (output) console.log('Capturas: ' + output);

async function inspect(page, label, ml, capture = true) {
  await page.evaluate(() => document.fonts.ready);
  const state = await page.evaluate(mockup => {
    const visible = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const controls = [...document.querySelectorAll('button, input:not([type=hidden]), select, textarea, a[href]')]
      .filter(visible);
    const txt = [document.body.innerText, ...controls.map(e => [
      e.getAttribute('aria-label'), e.getAttribute('title'), e.placeholder,
      e instanceof HTMLTextAreaElement ? e.value : '',
    ].join(' '))].join(' ');
    const external = [...document.querySelectorAll('a[href]')].some(a => a.origin !== location.origin);
    const leak = /whats\s*app|wa\.me|\bpix\b|R\s*\$|\b(?:telefone|celular)\b|(?:\+55\s*)?\(?\d{2}\)?\s*9?\d{4}[- ]\d{4}/i.test(txt);
    const phones = mockup ? [...document.querySelectorAll('.phone')].filter(visible) : [];
    const overflow = Math.max(document.documentElement.scrollWidth - window.innerWidth,
      ...phones.map(e => e.scrollWidth - e.clientWidth));
    // O botão de detalhes usa ::after para estender o alvo de toque por toda a linha.
    const targetHeight = e => {
      // A comparação reduz a janela inteira. Meça o controle antes da escala.
      if (mockup && e.closest('.phone')) return e.offsetHeight;
      const area = getComputedStyle(e, '::after');
      const extended = area.position === 'absolute' && area.pointerEvents !== 'none' &&
        area.content !== 'none' && area.inset === '0px' ? parseFloat(area.height) : 0;
      return Math.max(e.getBoundingClientRect().height, extended || 0);
    };
    const small = controls.filter(e => targetHeight(e) < 43.9 &&
      !e.matches('[type=checkbox],[type=radio],.skip')).map(e => e.tagName + '.' + e.classList[0]);
    return { overflow, leak, external, small: [...new Set(small)].slice(0, 4) };
  }, Boolean(options.mockup));
  assert(state.overflow <= 1, label + ': overflow horizontal de ' + state.overflow + 'px');
  if (ml) assert(!state.leak && !state.external, label + ': revisar contato, preço, Pix ou link externo no canal ML');
  if (state.small.length) console.warn('  REVER ' + label + ' · altura <44 px: ' + state.small.join(', '));
  if (capture && output) await page.screenshot({ path: join(output, label + '.png'), animations: 'disabled' });
}

async function exerciseBoard(page, name) {
  await page.route('**/*', route => route.abort());
  await page.setContent(await board());
  await page.locator('.card').first().waitFor();
  const cards = page.locator('.card');
  const picked = page.locator('.card[aria-pressed=true]');
  assert.equal(await cards.count(), 20);
  assert.equal(await picked.count(), 4);
  await inspect(page, name + '-album');
  for (const layout of ['grid', 'list', 'photos']) {
    await page.locator('[data-layout=' + layout + ']').click();
    await page.getByRole('button', { name: /^BRA1,/ }).click();
    assert.equal(await picked.count(), layout === 'list' ? 4 : 5);
    assert.equal(await page.getByRole('button', { name: /^BRA10,/ }).getAttribute('aria-pressed'), 'false');
    await inspect(page, name + '-' + layout, false, false);
  }
  await page.locator('#blind').check();
  assert.equal(await page.locator('.pic img:visible').count(), 0);
  await page.locator('#review').click();
  assert.match(await page.locator('dialog[open] #codes').innerText(), /\bBRA1\b/);
  await page.keyboard.press('Escape');
  await page.locator('[data-count="0"]').click();
  assert(await page.locator('#review').isDisabled());
  await page.locator('[data-count="20"]').click();
  assert.equal(await picked.count(), 20);
  await page.locator('[data-view=guide]').click();
  const count = await page.locator('#surface option').count();
  assert(count >= 10);
  for (let i = 0; i < count; ++i) {
    await page.locator('#surface').selectOption({ index: i });
    assert.equal(await page.locator('#plan article').count(), 3);
    await inspect(page, name + '-roteiro-' + i, false, false);
  }
  await page.locator('[data-view=colors]').click();
  assert(await page.locator('#pairs article').count() > 0);
  await inspect(page, name + '-contraste', false, false);
  await page.locator('[data-view=art]').click();
  const art = page.locator('#gallery button');
  await art.first().click();
  await art.nth(1).click();
  await page.locator('#compare').click();
  assert.equal(await page.locator('#proof article:visible').count(), 2);
  await page.evaluate(() => Promise.all([...document.querySelectorAll('#gallery img')].map(img => img.decode())));
  await inspect(page, name + '-acervo', false, false);
  await page.locator('#compare').click();
  assert(await page.locator('#gallery button:visible').count() > 2);
}

const channels = {
  direto: '',
  ml: '?canal=ml',
  normalizado: '?canal=%20ML%20',
};

// A base estudio mantém uma moldura estável mesmo quando mudam assunto, telas e interações.
async function exerciseMockup(page, name, channel) {
  const base = pathToFileURL(resolve(root, options.mockup)).href + channels[channel];
  const failures = [];
  await page.route(/^https?:/, route => route.abort());
  page.on('requestfailed', request => failures.push(request.resourceType()));
  await page.goto(base);
  const ids = await page.locator('main > article[data-nome]:has(> .frame > .phone)').evaluateAll(nodes => nodes.map(n => n.id));
  assert(ids.length && ids.every(Boolean) && new Set(ids).size === ids.length,
    'Esperada a galeria da base estudio com IDs únicos. Para bases históricas, use o roteiro manual.');
  await inspect(page, name + '-galeria', channel !== 'direto');
  for (const [i, id] of ids.entries()) {
    await page.goto(base + (channels[channel] ? '&' : '?') + 'tela=' + encodeURIComponent(id));
    const active = page.locator('body.isolada main > article:visible');
    assert.equal(await active.getAttribute('id'), id, 'Tela isolada não corresponde à proposta');
    await inspect(page, name + '-' + String(i + 1).padStart(2, '0'), channel !== 'direto');
  }
  assert.equal(failures.length, 0, 'Recursos ausentes ou rede bloqueada: ' + [...new Set(failures)].join(', '));
}

async function exerciseApp(page, name, channel) {
  const ml = channel !== 'direto';
  let priceRequests = 0;
  const blocked = new Set();
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (path === '/api/precos' || path === '/precos.snapshot.json') ++priceRequests;
    if (request.method() !== 'GET') {
      blocked.add(request.method());
      return route.abort();
    }
    if (url.origin !== origin) {
      if (request.resourceType() !== 'image') blocked.add('origem externa: ' + request.resourceType());
      return route.abort();
    }
    if (path === '/api/precos') return route.fulfill({ status: 503, body: '' });
    if (path.startsWith('/api/')) {
      blocked.add('API inesperada');
      return route.abort();
    }
    const file = path === '/escolher/' ? 'escolher/index.html' : path.slice(1);
    if (!/^[a-z0-9_.\/-]+$/i.test(file) || file.includes('..') || !/\.(html|js|css|woff2|webp|svg|png|ico|webmanifest|json)$/i.test(file)) {
      return route.abort();
    }
    const target = join(dist, file);
    return existsSync(target) ? route.fulfill({ path: target }) : route.fulfill({ status: 404, body: '' });
  });
  await page.addInitScript(() => {
    localStorage.setItem('arenacards:lista-do-cliente:v1', JSON.stringify({ '2026-BRA1': 1, '2026-BRA10': 2 }));
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  const base = origin + '/escolher/' + channels[channel];
  await page.goto(base);
  await page.locator('#catalog-heading').waitFor();
  await inspect(page, name + '-inicio', ml);
  await page.reload();
  const trigger = page.locator('.shop-search:visible');
  await trigger.waitFor();
  await inspect(page, name + '-catalogo', ml);
  await trigger.focus();
  await page.waitForFunction(() => document.activeElement?.matches('.shop-search'));
  await page.keyboard.press('Enter');
  const input = page.locator('dialog[open] input[type=search]');
  await input.waitFor();
  await page.waitForFunction(() => document.activeElement?.matches('dialog[open] input[type=search]'));
  await input.fill('BRA1');
  await page.locator('dialog[open]').getByText('BRA1', { exact: true }).first().waitFor();
  await inspect(page, name + '-busca', ml);
  // No campo preenchido, o primeiro Escape limpa; só o segundo fecha a busca.
  await input.press('Escape');
  await page.waitForFunction(() => document.querySelector('dialog[open] input[type=search]')?.value === '');
  assert.equal(await input.inputValue(), '', 'Escape deve limpar o termo sem fechar o dialog');
  await page.keyboard.press('Escape');
  await page.locator('dialog[open]').waitFor({ state: 'hidden' });
  // Aguarde também a restauração assíncrona do histórico, não só o fechamento nativo.
  await page.waitForFunction(() => history.state?.focus === 'catalog-search' &&
    document.activeElement?.id === 'catalog-search');
  await page.getByRole('button', { name: /^Revisar lista/ }).click();
  await page.locator('.review-shell #step-heading').waitFor();
  await inspect(page, name + '-revisao', ml);
  const button = label => page.getByRole('button', { name: label, exact: true });
  await button(ml ? 'Conferir mensagem' : 'Ir para entrega').click();
  if (ml) {
    await button('Copiar lista').waitFor();
    assert.equal(await page.locator('.send-shell').count(), 0);
    await button('Copiar lista').click();
  } else {
    const next = button('Continuar');
    await next.waitFor();
    await inspect(page, name + '-entrega', false);
    await next.click();
    await inspect(page, name + '-dados', false);
    await button('Continuar sem endereço').click();
    await button('Solicitar cotação').waitFor();
    await inspect(page, name + '-contato', false);
    await button('Copiar mensagem').click();
  }

  // O navegador não fornece clipboard. A cópia não deve depender de conta, CEP ou envio.
  const manual = page.locator(ml ? 'textarea.journey-copy[readonly]' : '#manual-list-copy[readonly]');
  await manual.waitFor();
  const message = await manual.inputValue();
  assert.match(message, /\bBRA1\b/);
  assert.match(message, /\b2x BRA10\b/);
  await inspect(page, name + '-envio', ml);
  if (ml) assert.equal(priceRequests, 0, 'O canal ML requisitou preços');
  assert.equal(blocked.size, 0, 'Requisições inesperadas bloqueadas: ' + [...blocked].join(', '));
}

async function run() {
  if (options.mockup !== undefined) {
    if (options.prancha) throw new Error('Escolha --prancha ou --mockup, não ambos.');
    if (!options.mockup || !existsSync(resolve(root, options.mockup))) throw new Error('Indique o index.html da base estudio.');
  } else if (!options.prancha && !existsSync(join(dist, 'escolher', 'index.html'))) throw new Error('Rode npm run build no app antes do QA.');
  const browser = await launchBrowser(options.browser);
  try {
    for (const viewport of viewports) {
      for (const channel of options.prancha ? ['prancha'] : Object.keys(channels)) {
        const name = viewport.width + '-' + channel;
        const context = await browser.newContext({ viewport, locale: 'pt-BR', reducedMotion: 'reduce',
          serviceWorkers: 'block', hasTouch: viewport.width < 600 });
        try {
          const page = await context.newPage();
          const errors = [];
          page.on('pageerror', err => errors.push(err.message));
          page.setDefaultTimeout(6000);
          if (options.prancha) await exerciseBoard(page, name);
          else if (options.mockup) await exerciseMockup(page, name, channel);
          else await exerciseApp(page, name, channel);
          assert.deepEqual(errors, [], 'Erro de execução: ' + errors.join('; '));
          console.log('OK ' + name);
        } catch (err) {
          console.error('FAIL ' + name + ' · ' + err.message.slice(0, 640));
          process.exitCode = 1;
        } finally { await context.close(); }
      }
    }
  } finally { await browser.close(); }
}

run().catch(err => { console.error(err.message); process.exitCode = 2; });
