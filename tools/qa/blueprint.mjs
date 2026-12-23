// Executar a partir da raiz, após instalar as dependências da raiz e de tools/qa.
// Navegadores usam perfis descartáveis. Nenhuma API real ou sessão de cliente.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { createServer } from 'vite';
import { htmlDefines } from '../../scripts/vite-html.mjs';
import { launchBrowser } from './browser.mjs';

const output = await mkdtemp(join(tmpdir(), 'ac-blueprint-'));
console.log('QA_DIR=' + output);
const app = await createServer({
  configFile: false, envFile: false,
  server: { host: '127.0.0.1', port: 0, hmr: false },
  plugins: [{
    name: 'qa-offline',
    configureServer(server) {
      server.middlewares.use('/api/metricas-ux', (_req, res) => { res.statusCode = 204; res.end(); });
      server.middlewares.use('/fixtures-cdn', (_req, res) => {
        res.setHeader('Content-Type', 'image/svg+xml');
        res.end('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="200"><rect width="100%" height="100%" fill="#eee"/><text x="22" y="100">Amostra local</text></svg>');
      });
    },
    transform(code, id) {
      if (id.endsWith('/escolher/photos.ts')) return code.replace('https://imagens.arenacards.com.br', '/fixtures-cdn');
    },
  }],
  define: {
    ...htmlDefines,
    'import.meta.env.VITE_AC_UX_METRICS': '"true"',
    'import.meta.env.VITE_AC_COUNTS_ENABLED': '"true"',
  },
});
const prices = {
  version: 1, generatedAt: '2026-01-01T00:00:00Z', showPublicPrices: true,
  rules: { base: [800] }, items: { '2026-BRA1': 'base' },
};
const options = [
  { id: 'retirada', service: 'BALCAO', name: 'Retirada', deliveryDays: 0 },
  { id: 'pac', service: '03298', name: 'PAC', deliveryDays: 5 },
];
const profiles = [[390, 844], [1440, 900], [360, 800], [1366, 860]];
const preview = 'https://preview.pages.dev';
let base, browser;
const failures = [];

async function check([width, height], scenario, fn) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const errors = [], requests = [], orders = [], events = [];
  const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
  const checkLayout = async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, 'Overflow de ' + overflow + 'px');
  };
  const shot = async name => {
    await checkLayout();
    if (width === 390 || width === 1440) {
      await page.screenshot({ path: join(output, name + '-' + width + '.jpg'), quality: 78 });
    }
  };
  const go = async query => {
    await page.goto((scenario === 'pages' ? preview : base) + '/escolher/?' + query,
      { waitUntil: 'domcontentloaded', timeout: 30000 }); // O Vite prepara os módulos na primeira visita.
  };
  let pending = true;
  try {
    page.setDefaultTimeout(7000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text() + ' ' + message.location().url); });
    await page.addInitScript(scenario => {
      if (scenario === 'temporary') {
        Object.defineProperty(window, 'localStorage', { get() { throw new Error('indisponível'); } });
      } else if (scenario !== 'collection' && scenario !== 'collectionML') {
        localStorage.setItem('arenacards:lista-do-cliente:v1', JSON.stringify({ '2026-BRA1': 1 }));
      }
    }, scenario);
    // Neutraliza o WebSocket de desenvolvimento do Vite, inclusive no host simulado.
    await page.routeWebSocket('**/*', () => {});
    await page.route('**/*', async route => {
      const req = route.request();
      const { origin, hostname, pathname } = new URL(req.url());
      const json = (json, status = 200) => route.fulfill({ json, status });
      if (hostname === 'viacep.com.br') return json({ logradouro: 'Paulista', localidade: 'São Paulo', uf: 'SP' });
      const pages = origin === preview && scenario === 'pages';
      if (origin !== base && !pages) {
        errors.push('Solicitação externa bloqueada: ' + hostname);
        return route.abort();
      }
      if (!pathname.startsWith('/api/') && pathname !== '/precos.snapshot.json') {
        if (!pages) return route.continue();
        const url = new URL(req.url());
        const response = await route.fetch({ url: base + url.pathname + url.search, maxRedirects: 0 });
        return route.fulfill({ response });
      }
      requests.push(pathname);
      switch (pathname) {
        case '/precos.snapshot.json': return json(['fallback', 'pages'].includes(scenario) ? {} : prices);
        case '/api/precos': return json(prices);
        case '/api/metricas-ux': events.push(req.postDataJSON()); return json({});
        case '/api/prazo-entrega': return json({ success: true, fallback: scenario === 'fallback', cep: '01310100', options });
        case '/api/solicitar-contato':
          orders.push(req.postDataJSON());
          if (orders.length === 1) {
            if (width === 390) {
              // Espera pelo cancelamento do cliente: timeout real de 15 s.
              await page.waitForEvent('requestfailed', { predicate: request => request === req, timeout: 19000 }).catch(() => {});
              return route.abort().catch(() => {});
            }
            return json({ success: true });
          }
          return json({ success: true, id: 'local-id', protocol: 'LOCAL123', deduplicated: true });
        case '/api/conta/sair': return json({});
        case '/api/conta/eu': return json({ profile: scenario === 'customer' ? {
          name: 'Cliente Teste', phone: '11987654321', version: 1,
          addresses: [{ id: 'a', cep: '01310100', street: 'Paulista', number: '123',
            complement: '', neighborhood: 'Centro', city: 'São Paulo', uf: 'SP' },
          { id: 'b', cep: '01310100', street: 'Exemplo', number: '42', complement: '', neighborhood: '', city: 'São Paulo', uf: 'SP' }],
        } : null });
        case '/api/conta/solicitar': return json({}, 202);
        case '/api/admin/precos/me': return json({ authenticated: true, actor: 'teste' });
        case '/api/admin/precos/overview':
          return json({ settings: { showPublicPrices: true, catalogVersion: 1 },
            totals: { totalItems: 1, pricedItems: 1, quoteOnlyItems: 0, overriddenItems: 0, withCostItems: 0, withPromoItems: 0 },
            rules: [], snapshot: { state: pending ? 'pending' : 'current' } });
        case '/api/admin/precos/snapshot': pending = false; return json({ snapshot: { state: 'current' } });
        default: errors.push('API não prevista: ' + pathname); return json({});
      }
    });
    await fn({ page, go, shot, button, orders, events, requests });
    await checkLayout();
    assert.deepEqual(errors, []);
    console.log('OK', width, scenario);
  } catch (error) {
    const detail = await page.locator('body').innerText({ timeout: 1000 }).catch(() => '');
    console.error('ERRO', width, scenario, error.message.slice(0, 300), errors.slice(0, 2), detail.slice(-300));
    failures.push([width, scenario]);
  } finally {
    await page.close();
  }
}

async function delivery({ go, page, shot, button }) {
  await go('etapa=enviar&fase=entrega');
  await page.locator('.parcel-hero').waitFor();
  await shot('entrega-1');
  await button(/^Retirada/).click();
  await button('Continuar').click();
  await page.locator('[data-stage="2"]').waitFor();
  await button('Voltar').click();
  assert.equal(await button(/^Retirada/).getAttribute('aria-pressed'), 'true');
  await button('Continuar').click();
  await page.locator('#delivery-cep').fill('01310100');
  await page.locator('.delivery-calculate').click();
}

async function journey(args) {
  const { page, shot, button, orders, events } = args;
  await delivery(args);
  const pickup = page.locator('input[value="retirada"]');
  await pickup.focus();
  await pickup.press('Space');
  assert.ok(await pickup.isChecked());
  assert.equal(await page.locator('.checkout-disclosure:visible').count(), 0);
  await shot('retirada');
  await page.locator('#checkout-name').fill('Cliente Teste');
  await page.locator('#checkout-phone').fill('11987654321');
  await button('Conferir retirada').click();
  await page.getByText('Confira sua cotação', {exact:true}).waitFor();
  await page.waitForFunction(() => document.activeElement?.id === 'step-heading' && window.scrollY === 0);
  assert.equal(orders.length, 0);
  assert.ok(await page.locator('.quote-contact').boundingBox());
  if (page.viewportSize().width <= 390) {
    const first = await page.locator('.quote-contact').boundingBox();
    const last = await page.locator('.send-footer').boundingBox();
    assert.ok(first.y < last.y);
  }
  await shot('conferencia');
  const submit = button('Solicitar cotação');
  assert.ok((await submit.boundingBox()).height >= 44);
  await submit.click();
  const alert = page.getByRole('alert').filter({ hasText: 'Não recebemos o protocolo' });
  await alert.waitFor({ timeout: 20000 });
  await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'alert');
  await shot('tentar');
  assert.equal(orders.length, 1);
  await submit.click();
  await page.locator('.protocol-badge').filter({ hasText: 'LOCAL123' }).waitFor();
  assert.equal(orders.length, 2);
  assert.ok(orders[0].idempotencyKey);
  assert.deepEqual(orders[0], orders[1]);
  assert.deepEqual(orders[0].delivery, { serviceId: 'retirada', serviceName: 'Retirada presencial em São Paulo/SP · A combinar' });
  assert.doesNotMatch(orders[0].message, /Paulista|01310|postagem|frete/i);
  await shot('protocolo');
  if (page.viewportSize().width >= 1000) assert.ok((await page.locator('.confirmation-card').boundingBox()).width >= 480);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}));
  await button('Copiar protocolo').click();
  assert.equal(await page.locator('.protocol-manual textarea').inputValue(), 'LOCAL123');
  assert.ok(events.every(item => Object.keys(item).join() === 'event'));
  for (const event of ['pickup', 'contact_valid', 'submit_attempt', 'submit_failed', 'protocol']) {
    assert.equal(events.filter(item => item.event === event).length, 1, event);
  }
}

const cases = {
  collection: async ({ page, go, shot, button }) => {
    const capture = async (name, selector) => {
      await page.locator(selector).first().waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].filter(img => img.width && img.getBoundingClientRect().top < innerHeight)
          .map(img => img.decode().catch(() => {})));
      });
      await shot(name);
    };
    await go('');
    await capture('arquibancada', '.grandstand');
    await button('Explorar figurinhas').click();
    await capture('por-selecao', '#all-nations');
    await page.locator('#all-nations').click();
    await capture('grupos', '#nation-BRA');
    assert.equal(new URL(page.url()).searchParams.get('secao'), 'paises');
    const group = page.locator('.album-groups section').first();
    assert.equal(await group.locator('button').count(), 4);
    await page.getByLabel('Buscar país ou sigla').fill('bra');
    await page.locator('#nation-BRA').click();
    await capture('regulares', '.squad');
    assert.equal(await page.locator('.squad-peer').count(), 4);
    await button('Filtros e exibição').click();
    const views = page.getByRole('group', { name: 'Exibição' });
    for (const [view, mode] of [['Grade', 'grid'], ['Códigos', 'codes'], ['Lista', 'list']]) {
      await views.getByRole('button', { name: view }).click();
      await page.locator('#shop-products.as-' + mode).waitFor();
    }
    await button('Filtros e exibição').click();
    await page.getByLabel('Nome ou código', { exact: true }).fill('BRA14');
    assert.equal(await page.locator('.as-list .single-item').count(), 1);
    await page.locator('.single-add').click();
    await page.locator('.shop-logo').click();
    await button('Especiais').click();
    await capture('especiais', '.split-emblem');
    await button('Adicionar FWC2').click();
    await page.locator('.shop-logo').click();
    await button('Legends').click();
    await capture('quatro-versoes', '.legend-options');
    assert.ok(await page.locator('.catalog-legends .legend-options').count() > 1);
    const first = page.locator('.catalog-legends .legend-gallery').first();
    const photos = await first.locator('.legend-preview').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
    assert.equal(photos.length, 4);
    assert.ok(Math.max(...photos) - Math.min(...photos) < 2);
    assert.ok((await first.locator('.legend-heading').boundingBox()).y < photos[0]);
    const card = first.locator('[data-rarity=ouro] .legend-preview');
    await card.click();
    assert.equal(await card.getAttribute('aria-pressed'), 'true');
    await card.click();
    await page.locator('.shop-logo').click();
    await button('Coca-Cola').click();
    await page.getByLabel('Edição da Copa', { exact: true }).selectOption('2022');
    await capture('por-jogador', '.as-list .player-nation');
    assert.equal(await page.locator('.player-nation').first().innerText(), 'Alemanha');
    await button('Busca inteligente').click();
    await page.fill('.palette-input', 'Messi');
    await capture('busca-previa', '.palette-list .legend-gallery');
    if (page.viewportSize().width >= 820) {
      const bronze = page.locator('.palette-list .legend-choice[data-rarity=bronze]').first();
      await bronze.locator('.legend-preview').focus();
      await page.locator('.exact-preview').filter({ hasText: 'Bronze' }).waitFor();
      await page.locator('.preview-add').click();
      assert.equal(await bronze.locator('.legend-count').innerText(), '1');
      await bronze.locator('.legend-adjust button').first().click();
    }
    await button('Fechar busca').click();
    await page.locator('.shop-logo').click();
    await page.locator('#open-kits').click();
    await capture('monte-seu-kit', '.kit-choices');
    await button('Comparar').click();
    assert.equal(await page.locator('.kit-compare tbody tr').count(), 3);
    await button('Comparar').click();
    await button('Só o álbum').click();
    await page.locator('.desk-purchase .primary').click();
    const list = await page.evaluate(() => JSON.parse(localStorage.getItem('arenacards:lista-do-cliente:v1')));
    assert.equal(list['2026-BRA14'], 1);
    assert.equal(list['2026-FWC2'], 1);
    assert.equal(Object.keys(list).length, 3);
  },
  collectionML: async ({ page, go, button, requests }) => {
    for (const channel of ['ml', '%20ML%20']) {
      await go('canal=' + channel);
      await button('Colar minha lista').click();
      await page.locator('#pasted-list').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#pasted-list').waitFor({ state: 'hidden' });
      await page.locator('#all-nations').click();
      await page.locator('#nation-BRA').click();
      await page.locator('.squad').waitFor();
      await page.goBack();
      await page.locator('#nation-BRA').waitFor();
      await page.locator('.shop-logo').click();
      await page.locator('#open-kits').click();
      await page.locator('.kit-choices').waitFor();
      await button('Comparar').click();
      assert.equal(await page.locator('.shop-account,.item-price,a[href^="http"]').count(), 0);
      assert.doesNotMatch(await page.locator('body').innerText(), /WhatsApp|wa\.me|\bPix\b|R\s*\$|telefone/i);
    }
    assert.deepEqual(requests, []);
  },
  mlCatalog: async ({ page, go, button, requests }) => {
    await go('canal=%20ML%20');
    const mobile = page.viewportSize().width <= 760;
    if (mobile) {
      await page.locator('.shop-paste').click();
      const field = page.locator('#pasted-list');
      await field.fill('Copa 2026: BRA1, ABC999');
      await page.locator('.pending-tokens button').filter({ hasText: 'ABC999' }).click();
      assert.equal(await field.evaluate(el => el === document.activeElement && el.value.slice(el.selectionStart, el.selectionEnd)), 'ABC999');
      await page.keyboard.press('Escape');
      await field.waitFor({ state: 'hidden' });
      const first = page.locator('.single-photo').first();
      await first.click();
      await page.locator('.shop-checkout .shop-undo').click();
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('arenacards:lista-do-cliente:v1'))), { '2026-BRA1': 1 });
    }
    await page.locator('#catalog-search').click();
    await page.locator('.palette-input').fill('Messi');
    const editions = page.locator('.search-editions');
    await editions.getByRole('button', { name: 'Todas', exact: true }).click();
    await page.locator('.search-total').filter({ hasText: /^11 figurinhas$/ }).waitFor();
    for (const year of ['2022', '2026']) {
      const choice = editions.getByRole('button', { name: year, exact: true });
      await choice.click();
      assert.equal(await choice.getAttribute('aria-pressed'), 'true');
    }
    const mobileFilters = page.viewportSize().width < 820;
    const refine = page.locator('#search-refine');
    assert.equal(await refine.isVisible(), !mobileFilters);
    if (mobileFilters) {
      const toggle = editions.locator('.search-settings');
      await toggle.click();
      assert.equal(await refine.isVisible(), true);
      await toggle.click();
      assert.equal(await refine.isVisible(), false);
    }
    const searchSeries = page.locator('.palette-list .legend-gallery').first();
    await searchSeries.waitFor();
    assert.equal(await searchSeries.locator('.legend-preview:visible').count(), 4);
    const gold = searchSeries.locator('[data-rarity="ouro"]');
    await gold.locator('.legend-adjust button').click();
    assert.equal(await gold.locator('.legend-count').innerText(), '1');
    await gold.locator('.legend-adjust button').first().click();
    assert.equal(await gold.locator('.legend-count').count(), 0);
    await page.keyboard.press('Escape');
    await page.locator('.palette-input').waitFor({ state: 'hidden' });
    await button('Legends').click();
    const add = button('Adicionar Lionel Messi Ouro');
    await add.waitFor();
    const variants = page.locator('.legend-options').first();
    assert.equal(await variants.locator('.legend-preview:visible').count(), 4);
    const batch = page.locator('.series-cta button').first();
    await batch.click();
    assert.equal(await variants.locator('[data-selected=true]').count(), 4);
    await page.locator(mobile ? '.shop-undo' : '.toast-wrap button:has-text("Desfazer")').first().click();
    assert.equal(await variants.locator('[data-selected=true]').count(), 0);
    const search = page.getByPlaceholder('Buscar jogador ou seleção');
    await search.fill('Messi');
    assert.equal(await page.locator('.catalog-legends .legend-options').count(), 1);
    await search.clear();
    assert.ok(await page.locator('.catalog-legends .legend-options').count() > 1);
    await add.waitFor();
    const height = mobile && (await variants.boundingBox()).height;
    await add.click();
    if (mobile) {
      await page.locator('.shop-undo').waitFor();
      assert.equal((await variants.boundingBox()).height, height);
      assert.equal(await page.locator('.toast-wrap').count(), 0);
    }
    assert.equal(await page.locator('.shop-account, .item-price, a[href^="http"]').count(), 0);
    await page.locator('.shop-list').click();
    await page.locator('.review-shell').waitFor();
    if (mobile) {
      assert.equal(await page.locator('.toast-wrap, .shop-undo').count(), 0);
      assert.equal(await page.locator('.review-fan').count(), 1);
    }
    assert.doesNotMatch(await page.locator('body').innerText(), /R\$|WhatsApp/i);
    assert.deepEqual(requests, []);
  },
  pages: async ({ page, go, requests }) => {
    const response = page.waitForResponse(r => r.url().endsWith('/precos.snapshot.json'));
    await go('precos=live');
    await response;
    await page.locator('.single-add').first().waitFor();
    await page.waitForLoadState('networkidle');
    assert.ok(requests.length > 0 && requests.every(x => x === '/precos.snapshot.json'));
    assert.equal(await page.locator('.shop-account,.item-price').count(), 0);
  },
  shipping: async ({ go, page, button, orders }) => {
    await go('etapa=enviar&fase=entrega');
    await button(/^Receber/).click();
    await button('Continuar').click();
    await page.locator('#delivery-cep').fill('01310100');
    await page.locator('.delivery-calculate').click();
    await page.locator('input[value="pac"]').check();
    await button('Preencher endereço (opcional)').click();
    await button('Confirmar endereço e continuar').click();
    await page.locator('input[name=number][aria-invalid=true]').waitFor();
    await page.locator('input[name=number]').fill('123');
    await button('Confirmar endereço e continuar').click();
    await page.locator('.delivery-summary-copy').filter({ hasText: /Paulista/ }).waitFor();
    await button('Rever entrega').click();
    await button(/^Combinar/).click();
    await button('Continuar').click();
    await button('Continuar sem endereço').click();
    await page.locator('.quote-inventory').waitFor();
    assert.doesNotMatch(await page.locator('.quote-sheet').innerText(), /Paulista|01310/);
    assert.equal(orders.length, 0);
  },
  listFlow: async ({ go, page, shot, button }) => {
    await go('');
    await page.locator('.shop-paste').click();
    await button('Exemplo').click();
    await page.locator('.intake-preview button').first().waitFor();
    await page.fill('#pasted-list', 'Copa 2026: BRA14, 2x ARG17, BRA19, BRA10\nCopa 2022: BRA10, BRA14');
    await page.locator('.intake-preview li:nth-child(6)').waitFor();
    await shot('previa-lista');
    await page.locator('.intake-preview button').first().click();
    await button('Adicionar 6 unidades e revisar').click();
    const tabs = page.locator('.review-filter-bar');
    await tabs.getByRole('button', { name: /2022/ }).click();
    assert.equal(await page.locator('.review-list .sticker-row').count(), 2);
    await tabs.getByRole('button', { name: /Repetidas/ }).click();
    assert.equal(await page.locator('.review-list .sticker-row').count(), 1);
    await tabs.getByRole('button', { name: /Todas/ }).click();
    await shot('por-edicao');
    await page.locator('.review-extras summary').click();
    await button(/Imagem ou PDF/i).first().click();
    await page.locator('.attachment-folder').waitFor();
    await shot('pasta');
    await button('Gravar áudio').click();
    await page.locator('.intake-audio').waitFor();
    await shot('audio');
    await page.keyboard.press('Escape');
    await page.locator('.intake-dialog').waitFor({ state:'hidden' });
  },
  book: async ({ go, page, shot, button }) => {
    await go('');
    const storage = key => page.evaluate(k => localStorage.getItem(k), key);
    const listKey = 'arenacards:lista-do-cliente:v1';
    const albumKey = 'arenacards:meu-album:v1';
    const before = await storage(listKey);
    const openBook = async () => {
      await button('Menu da coleção').click();
      await page.locator('dialog[open]').getByRole('button', {name:'Meu Álbum'}).click();
    };
    await openBook();
    const year = page.getByLabel('Copa do meu álbum');
    await year.selectOption('2026');
    await page.locator('#slot-2026-BRA1').click();
    await button('Marcar como colada').click();
    await page.locator('#slot-2026-BRA1').click();
    await button('Adicionar repetida').click();
    await button('Voltar ao álbum').click();
    await button('Repetidas').click();
    assert.equal(await page.locator('.album-slot').count(), 1);
    await page.locator('.album-tools').getByRole('button', { name:'Todas' }).click();
    await shot('coladas');
    await button('Ir à próxima falta').click();
    await page.locator('#slot-2026-BRA2:focus').waitFor();
    await year.selectOption('2022');
    await page.reload({waitUntil:'domcontentloaded'});
    await openBook();
    assert.equal(await year.inputValue(), '2022');
    await year.selectOption('2026');
    assert.equal(JSON.parse(await storage(albumKey)).counts['2026-BRA1'], 2);
    // Marcações de teste: 1 espaço livre e 1 repetida. Dados locais, sem serviço.
    await page.evaluate(async key => {
      const { albumSlots } = await import('/src/escolher/physical-album.ts');
      const counts = Object.fromEntries(albumSlots('2026').map(s => [s.id, 1]));
      counts['2026-BRA1'] = 2;
      delete counts['2026-BRA2'];
      localStorage.setItem(key, JSON.stringify({edition:'2026', counts}));
    }, albumKey);
    await page.reload({waitUntil:'domcontentloaded'});
    await openBook();
    await button('Ir à próxima falta').click();
    await page.locator('#slot-2026-BRA2:focus').press('Enter');
    await button('Marcar como colada').click();
    await page.getByText('Álbum completo!', { exact:true }).waitFor();
    await button(/Desfazer · BRA2/).click();
    await page.reload({waitUntil:'domcontentloaded'});
    await openBook();
    await page.getByText(/Falta 1 figurinha · 1 repetida/).waitFor();
    assert.equal(await storage(listKey), before);
  },
  customer: async ({ go, page, button, shot, requests }) => {
    await go('etapa=enviar&fase=entrega');
    await button('Minha conta').first().click();
    await page.locator('.account-scope-note').waitFor();
    await page.locator('.wallet-switch button').last().click();
    await page.locator('.destination-card').filter({hasText:'Exemplo, 42'}).waitFor();
    await shot('carteira');
    await button('Escolher para entrega').click();
    await page.locator('.wallet-switch button').first().click();
    assert.equal(await button('Confirmar entrega neste endereço').count(), 0);
    await button('Escolher para entrega').click();
    await button('Confirmar entrega neste endereço').click();
    await page.locator('.toast-wrap.above-bar').waitFor();
    const notice = await page.locator('.toast-wrap.above-bar').boundingBox();
    const action = await button('Continuar').boundingBox();
    if (page.viewportSize().width <= 390) assert.ok(notice.y + notice.height < action.y);
    await button('Continuar').click();
    await page.waitForFunction(() => document.querySelector('#delivery-cep')?.value.includes('01310'));
    await button('Minha conta').first().click();
    await button('Sair').click();
    await page.waitForFunction(() => document.querySelector('#delivery-cep')?.value === '');
    assert.ok(requests.includes('/api/conta/sair'));
  },
  mlManual: async ({ page, go, button, requests }) => {
    await go('canal=ml&etapa=revisar&fase=copiar');
    await page.locator('.journey-copy').waitFor();
    assert.equal(await page.locator('.journey-bar li').count(), 3);
    assert.equal(await page.locator('.review-extras, .item-price, .shop-account').count(), 0);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async () => { throw new Error('bloqueado'); } },
    }));
    await button('Copiar lista').click();
    const manual = page.getByLabel('Mensagem para copiar');
    assert.match(await manual.inputValue(), /BRA\s*1/i);
    await page.waitForFunction(() => {
      const field = document.querySelector('.journey-copy');
      return field && field.selectionStart === 0 && field.selectionEnd === field.value.length;
    });
    assert.deepEqual(requests, []);
  },
  ml: async ({ page, go, button, requests }) => {
    await go('canal=direto&canal=%20ML%20&etapa=revisar&fase=copiar');
    await button('Copiar lista').waitFor();
    assert.equal(await page.locator('a[href*="wa.me"], .shop-account, .item-price').count(), 0);
    assert.doesNotMatch(await page.locator('body').innerText(), /R\$|WhatsApp/i);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.testCopied = text; } },
    }));
    // O cenário offline começa após carregar a tela, inclusive o ícone do navegador.
    await page.waitForLoadState('networkidle');
    await page.context().setOffline(true);
    await button('Copiar lista').click();
    assert.match(await page.evaluate(() => window.testCopied), /BRA\s*1/i);
    assert.deepEqual(requests, []);
  },
  guest: async ({ page, go, shot, button }) => {
    await go('');
    await page.locator('.single-add').first().waitFor();
    await button('Minha conta').first().click();
    await page.locator('dialog input[type=tel]').waitFor();
    await shot('autenticacao');
    await page.locator('dialog input[type=tel]').fill('11987654321');
    await button('Solicitar código pelo WhatsApp').click();
    await page.getByText(/Solicitação registrada/).waitFor();
    await shot('conta');
    await button('Continuar cotação sem entrar').click();
    assert.equal(await page.locator('dialog:visible').count(), 0);
  },
  fallback: async args => {
    await delivery(args);
    await args.page.getByText(/Não foi possível calcular/).waitFor();
    assert.equal(await args.page.locator('[name=delivery-option]').count(), 0);
    assert.ok(args.requests.includes('/api/precos'));
    await args.button('Continuar sem endereço').click();
    await args.page.locator('#checkout-name').waitFor();
  },
  temporary: async ({ go, page }) => {
    await go('');
    await page.getByRole('button', { name: 'Explorar figurinhas' }).click();
    await page.getByRole('alert').filter({ hasText: 'Não foi possível salvar neste navegador' }).waitFor();
    await page.locator('.skip').focus();
    assert.ok((await page.locator('.skip').boundingBox()).height >= 44);
    await page.locator('.single-add').first().click();
    await page.locator('.shop-header .shop-list').click();
    await page.getByText(/Modo temporário/).first().waitFor();
  },
  intakeReview: async ({ page, go, button }) => {
    await go('');
    for (const method of ['Escrever texto', 'Imagem ou PDF']) {
      await page.locator('.shop-paste').click();
      await button(method).click();
      if (method === 'Escrever texto') {
        await page.fill('#intake-note', 'Lista de teste');
        await button('Adicionar texto').click();
      } else {
        await page.locator('.file-picker').setInputFiles({
          name: 'lista.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4'),
        });
        await button('Adicionar 1 arquivo').click();
      }
      await page.locator('.review-message').filter({ hasText: 'Lista de teste' }).waitFor();
      if (method === 'Imagem ou PDF') await page.getByText('lista.pdf', { exact: true }).waitFor();
      assert.equal(new URL(page.url()).searchParams.get('etapa'), 'revisar');
      await page.goBack();
      await page.locator('.shop-paste').waitFor();
      assert.equal(await page.locator('dialog[open]').count(), 0);
    }
  },
  attachments: async ({ page, go, button }) => {
    const warned = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));
    await go('etapa=revisar');
    assert.equal(await page.locator('.journey-bar li').count(), 4);
    await page.locator('.review-extras summary').click();
    await button(/Imagem ou PDF/i).first().click();
    assert.equal(await warned(), false);
    await page.locator('input[type=file]').first().setInputFiles({
      name: 'privado.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4'),
    });
    await button('Adicionar 1 arquivo').click();
    await page.waitForFunction(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify(localStorage)), /privado.pdf/);
  },
  admin: async ({ page, shot, requests }) => {
    await page.goto(base + '/admin/precos/');
    const warning = page.locator('.admin-publication');
    await warning.waitFor();
    await shot('admin');
    await warning.getByRole('button').click();
    await warning.waitFor({ state: 'detached' });
    assert.equal(requests.filter(path => path.endsWith('/snapshot')).length, 1);
  },
  photos: async ({ page, go }) => {
    await go('');
    await page.locator('.single-add').first().waitFor();
    const photos = await page.evaluate(async () => {
      const sample = Array.from(document.images);
      for (let start = 0; start < sample.length; start += 80) {
        const batch = sample.slice(start, start + 80);
        for (const img of batch) img.loading = 'eager';
        await Promise.all(batch.map(img => img.decode().catch(() => {})));
      }
      return { count: sample.length, broken: sample.filter(img => !img.naturalWidth).length };
    });
    assert.ok(photos.count > 0 && photos.broken === 0, JSON.stringify(photos));
    console.log('Imagens locais decodificadas:', photos.count);
  },
};

try {
  await app.listen();
  base = 'http://127.0.0.1:' + app.httpServer.address().port;
  browser = await launchBrowser();
  await check([320, 700], 'collection', cases.collection);
  await check([320, 700], 'listFlow', cases.listFlow);
  await check([320, 700], 'book', cases.book);
  await Promise.all(profiles.map(async (size, i) => {
    await check(size, 'pickup', journey);
    if (i < 2) for (const [name, fn] of Object.entries(cases)) await check(size, name, fn);
  }));
  if (process.argv[2]) {
    const { stdout } = await promisify(execFile)(process.execPath,
      [process.argv[2], base + '/escolher/', '--wait', '2000', '--out-dir', output]);
    console.log(stdout);
  }
  assert.deepEqual(failures, []);
} finally {
  await browser?.close();
  await app.close();
}
