/*
 * ArenaCards · UI Capture
 * Ferramenta de navegador (bookmarklet) para apontar O QUE editar na página e descrever QUAL é a edição.
 * Gera um prompt Markdown pronto para o agente (Antigravity/Codex) com arquivo, linha, regras CSS e contexto.
 *
 * Esta é a fonte legível. Para gerar o bookmarklet: npm run capture:build
 * (o build injeta o índice de componentes/classes do projeto no marcador INDEX abaixo).
 */
(() => {
  'use strict';

  const VERSION = '1.0.0';
  const INDEX = /*__INDEX__*/ null;
  const IDX = INDEX || { builtAt: null, files: [], comps: {}, classes: {} };
  const NS = '__acCap';

  const previous = window[NS];
  if (previous && previous.version === VERSION && typeof previous.activate === 'function') {
    previous.activate();
    return;
  }
  if (previous && typeof previous.destroy === 'function') {
    try {
      previous.destroy();
    } catch (err) {
      console.warn('[ACCap] Falha ao encerrar instância anterior:', err);
    }
  }

  // ---------------------------------------------------------------------------
  // Configuração do projeto
  // ---------------------------------------------------------------------------
  const REPO_URL = './';
  const APP_LIST_KEY = 'arenacards:lista-do-cliente:v1';
  const IS_DEV = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.)/.test(location.hostname);
  const ROUTE = location.pathname.replace(/\/+$/, '') || '/';
  const STORE_KEY = `acCap:v1:${IS_DEV ? 'dev' : location.hostname}:${ROUTE}`;
  const HAS_INDEX = Object.keys(IDX.comps || {}).length > 0;

  const CATS = {
    visual: {
      label: '🎨 Visual / CSS',
      short: 'Visual',
      color: '#f97316',
      subs: ['Layout / Grid', 'Espaçamento 4/8px', 'Cores / Tokens --ac-*', 'Tipografia', 'Mobile 390px', 'Desktop ≥1024px', 'Tema da seleção (--team-*)', 'Legends / Raridades', 'Álbuns', 'Animação'],
      quick: [
        ['🎨 Cor / token', 'Ajustar a cor usando os tokens --ac-* (ou aliases curtos) de src/escolher/style.css, sem cor solta: '],
        ['📏 Espaçamento', 'Ajustar padding/margin/gap deste bloco no ritmo de 4/8px: '],
        ['🔠 Tipografia', 'Ajustar tamanho/peso/altura de linha (Space Grotesk só em títulos; Plus Jakarta Sans no corpo): '],
        ['📱 Mobile', 'Corrigir quebra/densidade em 390×844 sem afetar o desktop (≥1024px): '],
        ['🖥️ Desktop', 'Ajustar no layout desktop (≥1024px, aside.summary de 340px): '],
        ['↔️ Mover', 'Mover este elemento para: '],
        ['➕ Adicionar', 'Adicionar ao lado deste elemento: '],
        ['🗑️ Remover', 'Remover este elemento da interface e limpar o CSS/código que ficar sem uso.'],
      ],
    },
    texto: {
      label: '✏️ Texto / Copy',
      short: 'Texto',
      color: '#eab308',
      subs: ['Título', 'Botão / CTA', 'Ajuda / Dica', 'Mensagem de erro', 'Anúncio sr-only / Toast', 'Texto exportado (formatRequest)'],
      quick: [
        ['✏️ Trocar texto', 'Trocar o texto deste elemento para: '],
        ['✂️ Encurtar', 'Encurtar este texto mantendo o sentido (caber em 1 linha no mobile): '],
        ['🔊 Leitor de tela', 'Atualizar também o texto anunciado (role="status") e o aria-label correspondente: '],
      ],
    },
    fluxo: {
      label: '⚙️ Fluxo / Estado',
      short: 'Fluxo',
      color: '#3b82f6',
      logic: true,
      subs: ['Lista (localStorage)', 'Passos 1→2→3', 'Busca / Filtros', 'Importar (IntakeDialog)', 'Copiar / Enviar pedido', 'Prazo / CEP (API)', 'Toast / Desfazer'],
      quick: [
        ['⚡ Feedback', 'Adicionar estado de carregamento/desabilitado e feedback (toast + anúncio sr-only) para: '],
        ['💾 Persistência', "Ajustar a persistência preservando a chave 'arenacards:lista-do-cliente:v1' e o try/catch de readSelection/saveSelection: "],
        ['📋 Texto do pedido', 'Ajustar formatRequest (src/escolher/selection.ts) mantendo o contrato textual: '],
      ],
    },
    dados: {
      label: '🗂️ Catálogo / Dados',
      short: 'Dados',
      color: '#8b5cf6',
      logic: true,
      data: true,
      subs: ['Figurinha / Código', 'Seleção / Time', 'Legends', 'Especiais 2026', 'Fotos (photos.ts ?v=)', 'Parser de códigos'],
      quick: [
        ['🏷️ Corrigir item', 'Corrigir nome/código/ordem deste item do catálogo: '],
        ['🖼️ Foto', 'Trocar/atualizar a foto (incrementar ?v= em photos.ts ao regerar): '],
        ['🧩 Parser', 'Ajustar o reconhecimento de códigos em src/lib/parser.ts: '],
      ],
    },
    a11y: {
      label: '♿ Acessibilidade',
      short: 'A11y',
      color: '#10b981',
      subs: ['Teclado / Foco', 'Contraste AA', 'ARIA / Rótulos', 'Alvo de toque 44px', 'Movimento reduzido'],
      quick: [
        ['⌨️ Teclado', 'Garantir uso por teclado com :focus-visible (outline 3px var(--ac-focus-ring)): '],
        ['🌗 Contraste', 'Elevar o contraste para WCAG 2.2 AA: '],
        ['🏷️ ARIA', 'Adicionar rótulo/estado acessível (aria-label, aria-pressed, role): '],
        ['👆 Toque 44px', 'Garantir alvo de toque mínimo de 44px (48px em CTA): '],
      ],
    },
    canal: {
      label: '🛡️ Canal ML',
      short: 'Canal ML',
      color: '#06b6d4',
      subs: ['Link externo', 'WhatsApp / telefone', 'Preço fora do ML'],
      quick: [
        ['🛡️ Ocultar no ML', 'Em ?canal=ml (onlyCopy), ocultar 100% deste conteúdo (links externos, WhatsApp, telefone, Pix, preço fora do ML): '],
      ],
    },
    bug: {
      label: '🐛 Bug',
      short: 'Bug',
      color: '#ef4444',
      logic: true,
      subs: ['Erro no console', 'Falha de API', 'Estado inconsistente', 'Layout quebrado'],
      quick: [
        ['🐛 Corrigir', 'Investigar a causa raiz e corrigir este comportamento: '],
        ['🔌 Erro de API', 'Tratar a falha de forma visível ao cliente, com mensagem útil e opção de tentar de novo: '],
      ],
    },
  };

  function autoCat(cap) {
    const t = String(cap.com || '').toLowerCase();
    if (/canal\s*=?\s*ml|whats|wa\.me|telefone|\bpix\b|link externo|fora do ml/.test(t)) return 'canal';
    if (/\bbug\b|\berro\b|error|falha|quebr|crash|n[aã]o funciona|trava|exception|undefined|\bnan\b/.test(t)) return 'bug';
    if (/acessib|a11y|aria|leitor de tela|teclado|\bfoco\b|focus|contraste|wcag|toque|44px/.test(t)) return 'a11y';
    if (/cat[aá]logo|c[oó]digo da figurinha|figurinha errad|\bfoto|imagem|parser|especiais 2026|teams-|specials/.test(t)) return 'dados';
    if (/localstorage|estado|salv|persist|\bpasso|etapa|enviar|copiar|formatrequest|frete|\bcep\b|prazo|\bapi\b|fetch|toast|desfazer|importar|filtro/.test(t)) return 'fluxo';
    if (cap.styleTry || /\bcor\b|negrito|tamanho|maior|menor|espa[cç]|alinh|margem|padding|\bgap\b|borda|sombra|fundo|layout|grid|coluna|mover|remover/.test(t)) return 'visual';
    if (cap.textAfter !== null && cap.textAfter !== undefined) return 'texto';
    if (/\btexto\b|copy|r[oó]tulo|label|t[ií]tulo|frase|escrever|renomear/.test(t)) return 'texto';
    return 'visual';
  }
  const catKey = (cap) => cap.cat || autoCat(cap);
  const catOf = (cap) => CATS[catKey(cap)] || CATS.visual;

  // ---------------------------------------------------------------------------
  // Captura passiva de erros (console, JS, fetch)
  // ---------------------------------------------------------------------------
  const errs = [];
  const reqs = [];
  function pushLimited(list, msg, max = 8) {
    if (!msg || list.includes(msg)) return;
    list.push(msg);
    if (list.length > max) list.shift();
    scheduleRender();
  }
  function stringifyArgs(args) {
    return args
      .map((a) => {
        if (typeof a === 'string') return a;
        if (a instanceof Error) return a.message || String(a);
        try {
          return JSON.stringify(a);
        } catch {
          return String(a);
        }
      })
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 220);
  }
  const onWinError = (e) => {
    const msg = e.message || (e.error && e.error.message) || 'Erro JS não tratado';
    const where = e.filename ? ` (${e.filename.split('/').pop()}:${e.lineno || 0})` : '';
    pushLimited(errs, `${String(msg).slice(0, 180)}${where}`);
  };
  const onRejection = (e) => {
    const r = e.reason;
    pushLimited(errs, `UnhandledRejection: ${String(r && r.message ? r.message : r).replace(/\s+/g, ' ').slice(0, 180)}`);
  };
  const origConsoleError = console.error;
  console.error = function patchedConsoleError(...args) {
    try {
      const msg = stringifyArgs(args);
      if (msg && !msg.startsWith('[ACCap]')) pushLimited(errs, `console.error: ${msg}`);
    } catch {
      /* não interfere no console original */
    }
    return origConsoleError.apply(this, args);
  };
  const origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function patchedFetch(...args) {
      const input = args[0];
      const init = args[1] || {};
      let url = '';
      let method = 'GET';
      if (typeof input === 'string') url = input;
      else if (input instanceof URL) url = input.href;
      else if (input && typeof input === 'object') {
        url = String(input.url || '');
        if (input.method) method = String(input.method);
      }
      if (init.method) method = String(init.method);
      method = method.toUpperCase();
      const short = url.replace(location.origin, '').split('?')[0] || url || 'request';
      return origFetch.apply(this, args).then(
        (res) => {
          if (!res.ok && res.status >= 400) {
            const head = `${method} ${short} → HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}`;
            const type = (res.headers && res.headers.get('content-type')) || '';
            if (/json|text/i.test(type)) {
              res
                .clone()
                .text()
                .then((body) => {
                  const b = body.replace(/\s+/g, ' ').trim().slice(0, 140);
                  pushLimited(reqs, b ? `${head} · ${b}` : head);
                })
                .catch(() => pushLimited(reqs, head));
            } else pushLimited(reqs, head);
          }
          return res;
        },
        (err) => {
          pushLimited(reqs, `${method} ${short} → Rede: ${err && err.message ? err.message : String(err)}`);
          throw err;
        },
      );
    };
  }
  window.addEventListener('error', onWinError, true);
  window.addEventListener('unhandledrejection', onRejection, true);

  // ---------------------------------------------------------------------------
  // Estado
  // ---------------------------------------------------------------------------
  let caps = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();
  let cur = caps.length ? 0 : null;
  let picking = false;
  let minimized = false;
  let compact = false;
  let hoverEl = null;
  const live = new Map(); // id -> Element
  const previews = new Map(); // id -> { el, style, texts }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(caps));
    } catch {
      /* armazenamento indisponível: segue só em memória */
    }
  }
  const uid = (p) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  // ---------------------------------------------------------------------------
  // Contexto da página
  // ---------------------------------------------------------------------------
  function viewportInfo() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const bp = w < 680 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop';
    const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100;
    return `${w}×${h} (${bp} · DPR ${dpr})`;
  }
  function appCtx() {
    const q = new URLSearchParams(location.search);
    const text = (sel) => {
      const n = document.querySelector(sel);
      const raw = n ? n.innerText || n.textContent || '' : '';
      return raw ? raw.replace(/\s+/g, ' ').trim().slice(0, 80) : null;
    };
    const ctx = {
      canalMl: q.get('canal') === 'ml',
      step: text('[aria-current="step"]'),
      edition: (document.querySelector('main[data-edition]') || { getAttribute: () => null }).getAttribute('data-edition'),
      heading: text('#result-heading') || text('#step-heading'),
      list: null,
    };
    try {
      const sel = JSON.parse(localStorage.getItem(APP_LIST_KEY) || '{}');
      if (sel && typeof sel === 'object') {
        const values = Object.values(sel).filter((v) => typeof v === 'number');
        const units = values.reduce((s, v) => s + v, 0);
        if (values.length) ctx.list = `${values.length} figurinha(s) · ${units} unidade(s)`;
      }
    } catch {
      /* lista do cliente ilegível: apenas omite */
    }
    return ctx;
  }

  // ---------------------------------------------------------------------------
  // React 19 (dev): componentes, _debugStack e source map
  // ---------------------------------------------------------------------------
  const SKIP_COMPS = new Set(['Fragment', 'Suspense', 'StrictMode', 'Profiler', 'Provider', 'Consumer', 'Anonymous']);
  function fiberOf(el) {
    for (let n = el, d = 0; n && d < 6; n = n.parentElement, d++) {
      const key = Object.keys(n).find((k) => k.startsWith('__reactFiber$'));
      if (key) return n[key];
    }
    return null;
  }
  function compName(f) {
    const t = f.elementType || f.type;
    let n = null;
    if (typeof t === 'function') n = t.displayName || t.name;
    else if (t && typeof t === 'object') {
      n = t.displayName || (t.type && (t.type.displayName || t.type.name)) || (t.render && (t.render.displayName || t.render.name));
    }
    if (!n || n.length < 2 || !/^[A-Z]/.test(n) || SKIP_COMPS.has(n)) return null;
    if (HAS_INDEX && !IDX.comps[n]) return null;
    return n;
  }
  function parseStack(stack) {
    if (!stack) return null;
    for (const line of String(stack).split('\n')) {
      if (/node_modules|\/@vite\/|\/@react-refresh/.test(line)) continue;
      const m = line.match(/(https?:\/\/[^\s()]+?\/(src\/[^\s?():]+))(\?[^\s():]*)?:(\d+):(\d+)/);
      if (!m) continue;
      const fn = (line.match(/at\s+([\w$.<>]+)\s+\(/) || line.match(/^\s*([\w$.<>]+)@/) || [])[1] || null;
      return { url: m[1] + (m[3] || ''), path: m[2], line: Number(m[4]), col: Number(m[5]), fn };
    }
    return null;
  }
  function reactInfo(el, withFrame = true) {
    const out = { comps: [], frame: null, portal: false };
    try {
      let f = fiberOf(el);
      let steps = 0;
      while (f && steps < 80 && out.comps.length < 6) {
        if (f.tag === 4) out.portal = true;
        if (withFrame && !out.frame && f._debugStack) out.frame = parseStack(f._debugStack.stack || String(f._debugStack));
        const name = compName(f);
        if (name && !out.comps.includes(name)) out.comps.push(name);
        f = f.return;
        steps++;
      }
    } catch {
      /* fiber indisponível (produção) */
    }
    return out;
  }

  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const B64MAP = {};
  for (let i = 0; i < B64.length; i++) B64MAP[B64[i]] = i;
  function decodeVLQ(str) {
    const out = [];
    let value = 0;
    let shift = 0;
    for (const ch of str) {
      let digit = B64MAP[ch];
      if (digit === undefined) return out;
      const more = digit & 32;
      digit &= 31;
      value += digit << shift;
      if (more) shift += 5;
      else {
        out.push(value & 1 ? -(value >>> 1) : value >>> 1);
        value = 0;
        shift = 0;
      }
    }
    return out;
  }
  const mapCache = new Map();
  async function loadSourceMap(url) {
    const res = await origFetch.call(window, url, { cache: 'force-cache' });
    if (!res.ok) return null;
    const code = await res.text();
    const inline = code.match(/\/\/# sourceMappingURL=data:application\/json;(?:charset=[^;,]+;)?base64,([A-Za-z0-9+/=]+)\s*$/m);
    let json = null;
    if (inline) {
      const bin = atob(inline[1]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      json = JSON.parse(new TextDecoder().decode(bytes));
    } else {
      const ext = code.match(/\/\/# sourceMappingURL=(\S+)\s*$/m);
      if (!ext) return null;
      const mapRes = await origFetch.call(window, new URL(ext[1], url).href);
      if (!mapRes.ok) return null;
      json = await mapRes.json();
    }
    return { sources: json.sources || [], lines: String(json.mappings || '').split(';') };
  }
  async function mapPosition(frame) {
    if (!mapCache.has(frame.url)) mapCache.set(frame.url, loadSourceMap(frame.url).catch(() => null));
    const map = await mapCache.get(frame.url);
    if (!map) return null;
    const line0 = frame.line - 1;
    const col0 = frame.col - 1;
    let src = 0;
    let sLine = 0;
    let sCol = 0;
    let best = null;
    let firstOnLine = null;
    for (let i = 0; i <= line0 && i < map.lines.length; i++) {
      let gCol = 0;
      for (const seg of map.lines[i] ? map.lines[i].split(',') : []) {
        if (!seg) continue;
        const v = decodeVLQ(seg);
        gCol += v[0] || 0;
        if (v.length >= 4) {
          src += v[1];
          sLine += v[2];
          sCol += v[3];
          if (i === line0) {
            const pos = { src, line: sLine + 1, col: sCol + 1 };
            if (!firstOnLine) firstOnLine = pos;
            if (gCol <= col0) best = pos;
          }
        }
      }
    }
    const pos = best || firstOnLine;
    if (!pos) return null;
    const raw = String(map.sources[pos.src] || '').replace(/\\/g, '/');
    const at = raw.lastIndexOf('/src/');
    const path = at >= 0 ? raw.slice(at + 1) : raw.startsWith('src/') ? raw : frame.path;
    return { path, line: pos.line };
  }
  function resolveOwner(capId, frame) {
    mapPosition(frame)
      .then((pos) => {
        const cap = caps.find((c) => c.id === capId);
        if (!cap || !pos) return;
        cap.owner = { comp: (cap.owner && cap.owner.comp) || frame.fn || null, path: pos.path, line: pos.line, exact: true };
        save();
        scheduleRender();
      })
      .catch(() => {
        /* sem source map: mantém a linha aproximada */
      });
  }

  // ---------------------------------------------------------------------------
  // Índice estático (classes -> arquivos) e regras CSS ativas
  // ---------------------------------------------------------------------------
  const fileAt = (i) => (IDX.files && IDX.files[i]) || null;
  function classFiles(el) {
    const tsx = new Map();
    const css = new Map();
    let node = el;
    for (let depth = 0; node && node.nodeType === 1 && node !== document.body && depth < 4; depth++, node = node.parentElement) {
      for (const cls of Array.from(node.classList || [])) {
        const entry = IDX.classes && IDX.classes[cls];
        if (!entry) continue;
        const why = depth ? `ancestral .${cls}` : `.${cls}`;
        for (const [fi, line] of entry.t || []) {
          const path = fileAt(fi);
          if (path && !tsx.has(path)) tsx.set(path, { path, line, why, depth });
        }
        for (const [fi, line] of entry.c || []) {
          const path = fileAt(fi);
          const key = `${path}:${cls}`;
          if (path && !css.has(key) && css.size < 8) css.set(key, { path, line, why, depth });
        }
      }
    }
    const byDepth = (a, b) => a.depth - b.depth;
    return { tsx: [...tsx.values()].sort(byDepth).slice(0, 5), css: [...css.values()].sort(byDepth).slice(0, 6) };
  }
  function sheetSource(sheet) {
    const owner = sheet.ownerNode;
    const devId = owner && owner.getAttribute && owner.getAttribute('data-vite-dev-id');
    if (devId) {
      const p = devId.replace(/\\/g, '/');
      const at = p.lastIndexOf('/src/');
      return at >= 0 ? p.slice(at + 1) : p.split('/').pop();
    }
    if (sheet.href) return sheet.href.replace(location.origin, '').split('?')[0];
    return 'inline';
  }
  function matchedRules(el) {
    const found = [];
    const walk = (rules, src, media) => {
      for (const rule of Array.from(rules || [])) {
        if (rule.selectorText) {
          const sel = rule.selectorText;
          if (/[.#[]/.test(sel) && !/:root|^\*$/.test(sel)) {
            let ok = false;
            try {
              ok = el.matches(sel);
            } catch {
              ok = false;
            }
            if (ok) {
              const decl = rule.style && rule.style.cssText ? rule.style.cssText.replace(/\s+/g, ' ').trim() : '';
              found.push({ sel: sel.length > 120 ? `${sel.slice(0, 120)}…` : sel, src, media, decl: decl.length > 160 ? `${decl.slice(0, 160)}…` : decl });
            }
          }
        } else if (rule.cssRules) {
          const cond = rule.conditionText || (rule.media && rule.media.mediaText) || null;
          if (typeof CSSMediaRule !== 'undefined' && rule instanceof CSSMediaRule && cond && !window.matchMedia(cond).matches) continue;
          walk(rule.cssRules, src, cond || media);
        }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      let rules = null;
      try {
        rules = sheet.cssRules;
      } catch {
        continue; // folha cross-origin
      }
      walk(rules, sheetSource(sheet), null);
    }
    return found.slice(-8).reverse();
  }

  // ---------------------------------------------------------------------------
  // Descrição do elemento
  // ---------------------------------------------------------------------------
  const cssEsc = (v) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(v) : String(v).replace(/([^\w-])/g, '\\$1'));
  const isAutoId = (id) => /^(?::r|«r|_r_|radix-|base-ui-)/.test(id);
  function buildSelector(el) {
    const unique = (s) => {
      try {
        return document.querySelectorAll(s).length === 1;
      } catch {
        return false;
      }
    };
    const tag = el.tagName.toLowerCase();
    if (el.id && !isAutoId(el.id) && unique(`#${cssEsc(el.id)}`)) return { sel: `#${cssEsc(el.id)}`, unique: true };
    for (const attr of ['data-testid', 'name', 'aria-label']) {
      const v = el.getAttribute(attr);
      if (v) {
        const s = `${tag}[${attr}=${JSON.stringify(v)}]`;
        if (unique(s)) return { sel: s, unique: true };
      }
    }
    const parts = [];
    let n = el;
    while (n && n !== document.body && n !== document.documentElement && parts.length < 5) {
      if (n.id && !isAutoId(n.id)) {
        parts.unshift(`#${cssEsc(n.id)}`);
        break;
      }
      let part = n.tagName.toLowerCase();
      const classes = Array.from(n.classList || []).filter((c) => !/[:/[\]!]/.test(c)).slice(0, 2);
      if (classes.length) part += `.${classes.map(cssEsc).join('.')}`;
      if (n.parentElement) {
        const same = Array.from(n.parentElement.children).filter((c) => c.tagName === n.tagName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(n) + 1})`;
      }
      parts.unshift(part);
      const s = parts.join(' > ');
      if (unique(s)) return { sel: s, unique: true };
      n = n.parentElement;
    }
    const s = parts.join(' > ') || tag;
    return { sel: s, unique: unique(s) };
  }
  function statesOf(el) {
    const out = [];
    if (el.disabled || el.hasAttribute('disabled')) out.push('disabled');
    for (const attr of ['aria-pressed', 'aria-current', 'aria-expanded', 'aria-selected', 'aria-checked', 'aria-invalid', 'role', 'type', 'href', 'data-edition', 'data-dir', 'inert']) {
      const v = el.getAttribute(attr);
      if (v !== null) out.push(v === '' ? attr : `${attr}=${JSON.stringify(v.length > 60 ? `${v.slice(0, 60)}…` : v)}`);
    }
    return out;
  }
  const CSS_PROPS = ['display', 'position', 'width', 'height', 'padding', 'margin', 'gap', 'background-color', 'color', 'font-family', 'font-size', 'font-weight', 'line-height', 'border-radius', 'border', 'flex-direction', 'align-items', 'justify-content', 'grid-template-columns', 'z-index'];
  const CSS_SKIP = new Set(['none', 'normal', 'auto', 'rgba(0, 0, 0, 0)', 'static', '0px', '0px none rgb(0, 0, 0)', 'row', 'visible']);
  function computedOf(el) {
    try {
      const cs = getComputedStyle(el);
      const out = {};
      for (const p of CSS_PROPS) {
        const v = cs.getPropertyValue(p);
        if (v && !CSS_SKIP.has(v)) out[p] = v.length > 90 ? `${v.slice(0, 90)}…` : v;
      }
      return out;
    } catch {
      return {};
    }
  }
  function htmlOf(el, max = 1400) {
    try {
      const clone = el.cloneNode(true);
      clone.querySelectorAll('svg').forEach((svg) => {
        const name = svg.getAttribute('class') || svg.getAttribute('aria-label') || 'icon';
        svg.replaceWith(document.createComment(` svg:${name} `));
      });
      clone.querySelectorAll('img').forEach((img) => {
        if (img.src && img.src.startsWith('data:')) img.setAttribute('src', 'data:…');
      });
      const html = clone.outerHTML || '';
      return html.length > max ? `${html.slice(0, max)}\n<!-- …HTML truncado -->` : html;
    } catch {
      return (el.outerHTML || '').slice(0, 800);
    }
  }
  const textOf = (el) => (el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 220);
  function labelOf(el, info) {
    const cut = (s) => (s.length > 36 ? `${s.slice(0, 36)}…` : s);
    const aria = el.getAttribute('aria-label');
    if (aria) return cut(aria);
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      const v = (el.value || el.placeholder || '').trim();
      if (v) return cut(v);
    }
    const txt = textOf(el);
    if (txt && txt.length <= 60) return cut(txt);
    if (info.comps.length) return `<${info.comps[0]} />`;
    const cls = Array.from(el.classList || [])[0];
    if (cls) return `${el.tagName.toLowerCase()}.${cls}`;
    if (txt) return cut(txt);
    return `<${el.tagName.toLowerCase()}>`;
  }
  function pickable(target) {
    if (!target || target === document.body || target === document.documentElement) return null;
    if (target instanceof SVGElement && target.tagName.toLowerCase() !== 'svg') return target.closest('svg') || target;
    return target;
  }
  function textNodesOf(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const out = [];
    let n = walker.nextNode();
    while (n) {
      if (n.data.trim()) out.push(n);
      n = walker.nextNode();
    }
    return out;
  }
  function canPreviewText(el) {
    if (!el || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return false;
    const count = textNodesOf(el).length;
    return count > 0 && count <= 6;
  }

  function snapshot(el, base) {
    const rect = el.getBoundingClientRect();
    const info = reactInfo(el);
    const { sel, unique } = buildSelector(el);
    const files = classFiles(el);
    const id = base ? base.id : uid('c');
    const editionHost = el.closest('[data-edition]');
    const cap = {
      id,
      isPage: false,
      lbl: labelOf(el, info),
      tag: el.tagName.toLowerCase(),
      sel,
      unique,
      comps: info.comps,
      portal: info.portal,
      owner: info.frame ? { comp: info.frame.fn || info.comps[0] || null, path: info.frame.path, line: info.frame.line, exact: false } : null,
      compFiles: info.comps
        .map((c) => IDX.comps[c])
        .filter(Boolean)
        .map(([fi, line]) => ({ path: fileAt(fi), line }))
        .filter((f) => f.path),
      files: files.tsx,
      cssFiles: files.css,
      rules: matchedRules(el),
      cls: typeof el.className === 'string' ? el.className.trim() : Array.from(el.classList || []).join(' '),
      txt: textOf(el),
      states: statesOf(el),
      edition: editionHost ? editionHost.getAttribute('data-edition') : null,
      rect: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) },
      css: computedOf(el),
      html: htmlOf(el),
      cat: base ? base.cat : null,
      sub: base ? base.sub : null,
      com: base ? base.com : '',
      textAfter: null,
      styleTry: '',
    };
    live.set(id, el);
    if (info.frame) resolveOwner(id, info.frame);
    return cap;
  }
  function liveEl(cap) {
    if (!cap || cap.isPage) return null;
    let el = live.get(cap.id);
    if (el && el.isConnected) return el;
    try {
      el = cap.sel ? document.querySelector(cap.sel) : null;
    } catch {
      el = null;
    }
    if (el && el.isConnected) {
      live.set(cap.id, el);
      return el;
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Prévias ao vivo (texto e CSS) — sempre reversíveis
  // ---------------------------------------------------------------------------
  function previewState(cap, el) {
    let pv = previews.get(cap.id);
    if (!pv || pv.el !== el) {
      if (pv) revertPreview(cap.id);
      pv = { el, style: el.getAttribute('style'), texts: null };
      previews.set(cap.id, pv);
    }
    return pv;
  }
  function applyTextPreview(cap) {
    const el = liveEl(cap);
    if (!el || !canPreviewText(el)) return;
    const pv = previewState(cap, el);
    if (!pv.texts) pv.texts = textNodesOf(el).map((n) => [n, n.data]);
    if (cap.textAfter === null) {
      pv.texts.forEach(([n, d]) => {
        n.data = d;
      });
      return;
    }
    pv.texts.forEach(([n, d], i) => {
      const lead = d.match(/^\s*/)[0];
      const trail = d.match(/\s*$/)[0];
      n.data = i === 0 ? `${lead}${cap.textAfter}${trail}` : '';
    });
  }
  function applyCssPreview(cap) {
    const el = liveEl(cap);
    if (!el) return;
    const pv = previewState(cap, el);
    const value = String(cap.styleTry || '').trim();
    if (!value) {
      if (pv.style === null) el.removeAttribute('style');
      else el.setAttribute('style', pv.style);
      return;
    }
    const base = pv.style ? `${pv.style.replace(/;?\s*$/, '')}; ` : '';
    el.setAttribute('style', `${base}${value}`);
  }
  function revertPreview(id) {
    const pv = previews.get(id);
    if (!pv) return;
    previews.delete(id);
    try {
      (pv.texts || []).forEach(([n, d]) => {
        n.data = d;
      });
      if (pv.el.isConnected) {
        if (pv.style === null) pv.el.removeAttribute('style');
        else pv.el.setAttribute('style', pv.style);
      }
    } catch {
      /* nó já substituído pelo React */
    }
  }

  // ---------------------------------------------------------------------------
  // Prompt Markdown
  // ---------------------------------------------------------------------------
  const fileLink = (path, line) => `[\`${path}${line ? `:${line}` : ''}\`](${REPO_URL}${path}${line ? `#L${line}` : ''})`;
  function requestLine(cap) {
    const parts = [];
    const com = String(cap.com || '').trim();
    if (com) parts.push(com);
    if (cap.textAfter !== null && cap.textAfter !== undefined) parts.push(`Texto: «${cap.txt || '(vazio)'}» → «${cap.textAfter}»`);
    if (cap.styleTry) parts.push(`CSS testado ao vivo no navegador: \`${cap.styleTry.trim()}\``);
    return parts.length ? parts.join(' · ') : '_(descrever a edição)_';
  }
  function buildPrompt() {
    if (!caps.length && !errs.length && !reqs.length) return '';
    const L = [];
    const multi = caps.length > 1;
    const first = caps[0];
    const firstCat = first ? catOf(first) : CATS.bug;
    const ctx = appCtx();
    L.push(`# 🛠️ ${firstCat.label}${first && first.sub ? ` > ${first.sub}` : ''} — Edição em \`ArenaCardsEscolher\``);
    L.push(`> Stack: Vite 8 + React 19.2 + TypeScript strict + CSS puro · Capturado em ${new Date().toLocaleString('pt-BR')} · Modo ${compact ? 'compacto' : 'completo'}`);
    L.push('');
    L.push(`- **URL:** \`${location.pathname}${location.search}\` (${location.href})`);
    L.push(`- **Canal:** ${ctx.canalMl ? '`?canal=ml` ATIVO (modo cópia: sem links externos, WhatsApp, telefone ou Pix)' : 'site direto (sem `?canal=ml`)'}`);
    L.push(`- **Viewport:** \`${viewportInfo()}\` · matriz de referência 390×844 e 1366×860`);
    if (ctx.step) L.push(`- **Passo atual:** ${ctx.step}`);
    if (ctx.edition) L.push(`- **Edição ativa:** Copa ${ctx.edition}`);
    if (ctx.heading) L.push(`- **Seção:** ${ctx.heading}`);
    if (ctx.list) L.push(`- **Lista do cliente:** ${ctx.list}`);
    L.push(`- **Entrada da SPA:** ${fileLink('src/escolher/main.tsx')} · estilos globais ${fileLink('src/escolher/style.css')}`);
    L.push('');

    if (caps.length) {
      L.push('## 🎯 O QUE EDITAR');
      if (multi) {
        caps.forEach((cap, i) => {
          const cat = catOf(cap);
          const comp = cap.comps && cap.comps.length ? ` \`<${cap.comps[0]} />\`` : '';
          L.push(`${i + 1}. **[${cat.short}${cap.sub ? ` / ${cap.sub}` : ''}]**${comp} \`${cap.lbl}\` → ${requestLine(cap)}`);
        });
      } else {
        L.push(`> ${requestLine(first)}`);
      }
      L.push('');
      L.push('## 🔍 ONDE ESTÁ');
      caps.forEach((cap, i) => {
        const cat = catOf(cap);
        L.push(`### Item ${i + 1}: \`${cap.lbl}\` (${cat.label}${cap.sub ? ` > ${cap.sub}` : ''})`);
        if (multi) L.push(`> ${requestLine(cap)}`);
        if (cap.owner) {
          const how = cap.owner.exact ? 'exato via source map' : 'aproximado, código transformado';
          L.push(`- **JSX que renderiza o elemento (${how}):** ${fileLink(cap.owner.path, cap.owner.line)}${cap.owner.comp ? ` em \`${cap.owner.comp}\`` : ''}`);
        }
        if (cap.comps && cap.comps.length) L.push(`- **Componentes React:** \`${cap.comps.join(' ◂ ')}\`${cap.portal ? ' _(portal)_' : ''}`);
        if (cap.compFiles && cap.compFiles.length) L.push(`- **Definição dos componentes:** ${cap.compFiles.slice(0, 3).map((f) => fileLink(f.path, f.line)).join(' · ')}`);
        if (cap.files && cap.files.length) L.push(`- **className no TSX:** ${cap.files.map((f) => `${fileLink(f.path, f.line)} (${f.why})`).join(' · ')}`);
        if (cap.cssFiles && cap.cssFiles.length) L.push(`- **Classe definida no CSS:** ${cap.cssFiles.map((f) => `${fileLink(f.path, f.line)} (${f.why})`).join(' · ')}`);
        if (cap.isPage) {
          L.push('- **Escopo:** página inteira (sem elemento específico)');
        } else {
          L.push(`- **Seletor:** \`${cap.sel}\` ${cap.unique ? '_(único ✓)_' : '_(não único — use classe/texto como âncora no `rg`)_'}`);
          if (cap.cls) L.push(`- **Classes (âncora para \`rg\`):** \`${cap.cls}\``);
          if (cap.txt) L.push(`- **Texto visível:** ${JSON.stringify(cap.txt)}`);
          if (cap.states && cap.states.length) L.push(`- **Estados/atributos:** \`${cap.states.join('`, `')}\``);
          if (cap.edition) L.push(`- **Edição (data-edition):** Copa ${cap.edition}`);
          L.push(`- **Geometria:** ${cap.rect.w}×${cap.rect.h}px em (${cap.rect.x}, ${cap.rect.y})`);
          if (cap.rules && cap.rules.length) {
            L.push('');
            L.push('**Regras CSS ativas (mais prioritária primeiro):**');
            cap.rules.slice(0, compact ? 3 : 8).forEach((r) => {
              const media = r.media ? ` _@media ${r.media}_` : '';
              L.push(`- \`${r.sel}\` — \`${r.src}\`${media}${!compact && r.decl ? `: \`${r.decl}\`` : ''}`);
            });
          }
          if (!compact && cap.css && Object.keys(cap.css).length) {
            L.push('');
            L.push('**Estilos computados:**');
            Object.entries(cap.css).forEach(([k, v]) => L.push(`- \`${k}\`: \`${v}\``));
          }
          if (cap.html) {
            const html = compact && cap.html.length > 500 ? `${cap.html.slice(0, 500)}\n<!-- …modo compacto -->` : cap.html;
            L.push('');
            L.push('**Trecho do DOM:**');
            L.push('```html');
            L.push(html);
            L.push('```');
          }
        }
        L.push('');
      });
    }

    if (errs.length || reqs.length) {
      L.push('## 🐛 ERROS CAPTURADOS NA SESSÃO');
      errs.forEach((e) => L.push(`- JS: \`${e}\``));
      reqs.forEach((r) => L.push(`- HTTP: \`${r}\``));
      L.push('');
    }

    const keys = caps.map(catKey);
    const needsLogic = keys.some((k) => CATS[k] && CATS[k].logic) || errs.length > 0 || reqs.length > 0;
    const touchesData = keys.includes('dados');
    const touchesCanal = keys.includes('canal') || ctx.canalMl;
    let n = 1;
    L.push('## ⚡ REGRAS DE EXECUÇÃO (`AGENTS.md` + `GEMINI.md`)');
    L.push(`${n++}. **Localize e leia:** use \`rg\` pelas classes/texto acima dentro de \`src\`; leia o arquivo alvo inteiro (≤ 800 linhas) antes de editar. Faça a mudança mínima pedida.`);
    L.push(`${n++}. **Stack isolada:** CSS puro com Custom Properties (\`src/escolher/style.css\` e CSS do módulo). Proibido Tailwind, \`next/*\`, \`'use client'\` e novas libs de UI. Execute ferramentas somente pelos scripts do pacote com \`npm run\`.`);
    L.push(`${n++}. **Design system:** cores via tokens \`--ac-*\`/aliases; não tocar \`--team-*\`, bandeiras, camisas e raridades; alvos ≥ 44px; inputs com \`font-size: 16px\`; respeitar \`prefers-reduced-motion\` e \`:focus-visible\`.`);
    if (touchesCanal) L.push(`${n++}. **Compliance \`?canal=ml\`:** com \`onlyCopy\` ativo, nada de links externos, \`https://wa.me/\`, telefone, Pix ou preço fora do ML.`);
    if (needsLogic) L.push(`${n++}. **Estado e contratos:** preservar \`'arenacards:lista-do-cliente:v1'\` (quantidades 1..99, IDs \`2026-LM\`/\`2026-LM-ouro\`), o try/catch de \`readSelection\`/\`saveSelection\`, o fallback de cópia manual e o texto de \`formatRequest\`.`);
    if (touchesData) L.push("Confirme o catálogo local e os testes de seleção com npm run catalog:check.");
    L.push(`${n++}. **Validação:** \`npm run check\`, \`run catalog:check\` e \`run build\`; depois inspecione \`http://localhost:3201/escolher/\` e \`?canal=ml\` em 390×844 e 1366×860.`);
    return L.join('\n');
  }

  // ---------------------------------------------------------------------------
  // UI (Shadow DOM isolado do CSS da página)
  // ---------------------------------------------------------------------------
  const STYLE = `
:host{all:initial}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
.root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:12px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--tx);
--bg:#0b1d16;--pan:#0f281e;--card:#133426;--hov:#1b4232;--bd:#24493a;--bd2:#33614d;--tx:#f6f4ec;--tx2:#b9cbbf;--mu:#86a093;
--ac:#cce854;--acInk:#0f3527;--acBg:rgba(204,232,84,.14);--ok:#34d399;--err:#f87171;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
button,input,textarea{font:inherit;color:inherit;margin:0}
.hl{position:fixed;display:none;border:2px solid var(--ac);background:var(--acBg);border-radius:6px;box-shadow:0 0 0 1px rgba(15,53,39,.7),0 0 14px rgba(204,232,84,.35);transition:all 40ms ease-out}
.hl.flash{animation:flash .55s ease 2}
@keyframes flash{50%{box-shadow:0 0 0 6px var(--ac)}}
.hl-tag{position:absolute;left:-2px;top:-24px;padding:2px 8px;border-radius:4px;background:var(--ac);color:var(--acInk);font:700 11px/1.4 var(--mono);white-space:nowrap;max-width:min(520px,90vw);overflow:hidden;text-overflow:ellipsis}
.hl.below .hl-tag{top:auto;bottom:-24px}
.pin{position:fixed;width:22px;height:22px;border-radius:50%;border:0;padding:0;color:#fff;font:700 10.5px/22px var(--mono);text-align:center;pointer-events:auto;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.5),0 0 0 2px rgba(255,255,255,.9);transition:transform .12s}
.pin.on{transform:scale(1.2);box-shadow:0 2px 8px rgba(0,0,0,.5),0 0 0 3px #fff}
.pin:hover{transform:scale(1.28)}
.panel{position:fixed;right:16px;bottom:16px;width:460px;max-width:calc(100vw - 16px);max-height:calc(100vh - 32px);display:flex;flex-direction:column;pointer-events:auto;background:var(--bg);border:1px solid var(--bd2);border-radius:14px;box-shadow:0 24px 48px rgba(0,0,0,.55),0 6px 18px rgba(0,0,0,.35);overflow:hidden}
.head{display:flex;align-items:center;gap:8px;padding:9px 10px 9px 12px;background:var(--pan);border-bottom:1px solid var(--bd);cursor:grab;user-select:none;touch-action:none}
.head.drag{cursor:grabbing}
.dot{width:9px;height:9px;border-radius:50%;background:var(--ac);flex:none}
.dot.live{animation:pulse 1.1s ease-in-out infinite}
@keyframes pulse{50%{opacity:.35;transform:scale(.8)}}
.title{flex:1;font-weight:700;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.chip{font:600 10px/1.3 var(--mono);color:var(--tx2);background:var(--bg);border:1px solid var(--bd);padding:2px 7px;border-radius:10px;white-space:nowrap}
.chip.err{cursor:pointer;color:#fecaca;background:rgba(248,113,113,.15);border-color:rgba(248,113,113,.5)}
.icon{width:26px;height:26px;border:0;border-radius:6px;background:transparent;color:var(--tx2);cursor:pointer;font-size:14px;line-height:1}
.icon:hover{background:var(--hov);color:var(--tx)}
.body{display:flex;flex-direction:column;gap:10px;padding:12px;overflow-y:auto;flex:1;min-height:0}
.panel.min .body,.panel.min .foot{display:none}
.hint{margin:0;color:var(--tx2);font-size:11px}
.lbl{font-size:10.5px;font-weight:700;color:var(--mu);text-transform:uppercase;letter-spacing:.04em;display:flex;align-items:center;gap:6px}
.row-between{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.list-wrap{display:flex;flex-direction:column;gap:5px}
.list{display:flex;flex-direction:column;gap:4px;max-height:124px;overflow-y:auto}
.item{display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:6px;border:1px solid var(--bd);background:var(--card);cursor:pointer;font-size:11.5px;text-align:left;width:100%}
.item:hover{background:var(--hov)}
.item.on{border-color:var(--ac);background:var(--acBg)}
.num{width:18px;height:18px;border-radius:50%;color:#fff;font:700 10px/18px var(--mono);text-align:center;flex:none}
.tag{padding:1px 5px;border-radius:4px;font:700 9px/1.3 var(--mono);flex:none;background:rgba(255,255,255,.08)}
.name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.state{font-size:10px;flex:none;color:var(--mu)}
.state.done{color:var(--ac)}
.x{border:0;background:transparent;color:var(--mu);cursor:pointer;padding:0 3px;font-size:12px}
.x:hover{color:var(--err)}
.editor{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--bd);border-radius:10px;background:var(--card)}
.target{font:700 11px/1.3 var(--mono);color:var(--ac);background:var(--acBg);padding:3px 8px;border-radius:5px;max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.loc{font:500 10px/1.3 var(--mono);color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.nav{display:flex;gap:4px;flex-wrap:wrap}
.nav button,.mini{padding:3px 8px;border-radius:5px;border:1px solid var(--bd2);background:var(--bg);color:var(--tx2);cursor:pointer;font-size:10.5px;font-weight:600;text-transform:none;letter-spacing:0}
.nav button:hover,.mini:hover{background:var(--hov);color:var(--tx)}
.chips{display:flex;flex-wrap:wrap;gap:5px}
.subs{padding-top:6px;border-top:1px dashed var(--bd2)}
.c{padding:4px 8px;border-radius:5px;border:1px solid var(--bd2);background:var(--bg);color:var(--tx2);cursor:pointer;font-size:10.5px;font-weight:600}
.c:hover{background:var(--hov);color:var(--tx)}
.c.on{color:#fff}
.c.q{border-style:dashed;font-weight:500}
textarea,input{width:100%;padding:8px 10px;border:1px solid var(--bd2);border-radius:8px;background:var(--bg);color:var(--tx);outline:none;font-size:12px;line-height:1.45}
textarea{resize:vertical;min-height:64px}
textarea:focus,input:focus{border-color:var(--ac);box-shadow:0 0 0 2px var(--acBg)}
.previews{display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:1px dashed var(--bd2)}
.pv{display:flex;flex-direction:column;gap:4px}
.mono{font-family:var(--mono)}
.mu{color:var(--mu)}
.out{height:110px;color:var(--tx2);font-size:11px}
.link{border:0;background:transparent;color:var(--mu);cursor:pointer;text-decoration:underline;font-size:11px;padding:0;align-self:flex-start}
.link:hover{color:var(--tx)}
.foot{display:flex;flex-direction:column;gap:7px;padding:10px 12px;background:var(--pan);border-top:1px solid var(--bd)}
.row{display:flex;gap:7px}
.btn{flex:1;padding:8px 10px;border-radius:8px;border:1px solid var(--bd2);background:var(--card);color:var(--tx);cursor:pointer;font-weight:600;font-size:12px;display:flex;align-items:center;justify-content:center;gap:5px}
.btn:hover:not(:disabled){background:var(--hov)}
.btn.primary{background:var(--ac);color:var(--acInk);border-color:transparent}
.btn.primary:hover:not(:disabled){background:#b8d936}
.btn.danger,.btn.danger:hover:not(:disabled){background:var(--err);color:#fff;border-color:transparent}
.btn.ok,.btn.ok:hover:not(:disabled){background:var(--ok);color:#06281b}
.btn.sm{padding:6px 8px;font-size:11px;font-weight:500;color:var(--tx2);background:var(--bg)}
.btn:disabled{opacity:.45;cursor:not-allowed}
button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.toast{position:fixed;left:50%;top:16px;transform:translateX(-50%);padding:8px 14px;border-radius:8px;background:var(--pan);border:1px solid var(--bd2);color:var(--tx);font-weight:600;opacity:0;transition:opacity .15s;pointer-events:none}
.toast.show{opacity:1}
@media (max-width:600px){.panel{right:8px;bottom:8px;max-height:62vh}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

  const MARKUP = `
<div class="root">
  <div class="pins" data-r="pins"></div>
  <div class="hl" data-r="hl"><span class="hl-tag" data-r="hlTag"></span></div>
  <section class="panel" data-r="panel" role="dialog" aria-label="ArenaCards UI Capture">
    <header class="head" data-r="head">
      <span class="dot" data-r="dot"></span>
      <strong class="title">ArenaCards · UI Capture</strong>
      <button class="chip err" data-r="errBadge" hidden title="Erros de console/API capturados — clique para limpar"></button>
      <span class="chip" data-r="count">0 itens</span>
      <button class="icon" data-r="min" title="Minimizar / restaurar">−</button>
      <button class="icon" data-r="close" title="Encerrar (desfaz as prévias)">✕</button>
    </header>
    <div class="body">
      <p class="hint" data-r="hint"></p>
      <div class="list-wrap" data-r="listWrap" hidden>
        <div class="row-between"><span class="lbl">Elementos marcados</span><button class="link" data-r="clearAll">Limpar tudo</button></div>
        <div class="list" data-r="list"></div>
      </div>
      <div class="editor" data-r="editor" hidden>
        <div class="row-between"><span class="target" data-r="target"></span><span class="loc" data-r="loc"></span></div>
        <div class="nav" data-r="nav">
          <button data-nav="parent" title="Selecionar o elemento pai">↑ Pai</button>
          <button data-nav="child" title="Selecionar o primeiro filho">↓ Filho</button>
          <button data-nav="prev" title="Irmão anterior">←</button>
          <button data-nav="next" title="Próximo irmão">→</button>
          <button data-nav="locate" title="Rolar até o elemento e destacar">👁 Localizar</button>
        </div>
        <div class="row-between"><span class="lbl">Tipo de edição</span><span class="mono mu" data-r="catMode"></span></div>
        <div class="chips" data-r="cats"></div>
        <div class="chips subs" data-r="subs"></div>
        <span class="lbl">Ações rápidas</span>
        <div class="chips" data-r="quick"></div>
        <label class="lbl" for="acc-com">Qual é a edição?</label>
        <textarea id="acc-com" data-r="com" rows="3" placeholder="Ex.: deixar este botão verde-limão, aumentar o espaço entre as figurinhas, trocar o texto para “Revisar lista”…"></textarea>
        <div class="previews">
          <div class="pv" data-r="pvTextWrap">
            <label class="lbl" for="acc-text">Texto novo · prévia ao vivo</label>
            <input id="acc-text" data-r="pvText" placeholder="Digite como o texto deve ficar">
          </div>
          <div class="pv">
            <label class="lbl" for="acc-css">CSS de teste · prévia ao vivo</label>
            <input id="acc-css" class="mono" data-r="pvCss" placeholder="gap: 12px; color: var(--ac-brand-primary)">
          </div>
          <button class="link" data-r="pvReset">Desfazer prévias deste item</button>
        </div>
      </div>
      <div class="row-between"><span class="lbl">Prompt para o agente <button class="mini" data-r="mode" title="Completo inclui estilos computados e HTML; compacto é mais curto"></button></span><span class="mono mu" data-r="stats"></span></div>
      <textarea class="out mono" data-r="out" readonly placeholder="Marque um elemento para gerar o prompt…"></textarea>
    </div>
    <footer class="foot">
      <div class="row"><button class="btn" data-r="pick"></button><button class="btn primary" data-r="copy">📋 Copiar prompt (Ctrl+Enter)</button></div>
      <div class="row"><button class="btn sm" data-r="page" title="Registrar a página atual sem um elemento específico">📄 Página inteira</button><button class="btn sm" data-r="md">💾 Baixar .md</button><button class="btn sm" data-r="json">📦 Copiar JSON</button></div>
    </footer>
  </section>
  <div class="toast" data-r="toast" role="status" aria-live="polite"></div>
</div>`;

  const host = document.createElement('ac-ui-capture');
  host.setAttribute('style', 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483647;');
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<style>${STYLE}</style>${MARKUP}`;
  const $ = {};
  shadow.querySelectorAll('[data-r]').forEach((n) => {
    $[n.getAttribute('data-r')] = n;
  });
  const h = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const isOurs = (node) => node === host || (node && host.contains(node));

  // Mantém o painel utilizável quando há <dialog> modal aberto (top layer + inert).
  function ensureLayer() {
    let modal = null;
    try {
      modal = document.querySelector('dialog:modal');
    } catch {
      modal = Array.from(document.querySelectorAll('dialog[open]')).pop() || null;
    }
    const parent = modal || document.body;
    if (host.parentNode !== parent) parent.appendChild(host);
  }

  let toastTimer = 0;
  function toast(msg) {
    $.toast.textContent = msg;
    $.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $.toast.classList.remove('show'), 1600);
  }

  // ---------------------------------------------------------------------------
  // Renderização
  // ---------------------------------------------------------------------------
  let rafId = 0;
  function scheduleRender() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      render();
    });
  }
  function renderPins() {
    $.pins.replaceChildren();
    caps.forEach((cap, i) => {
      const el = liveEl(cap);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if ((r.width === 0 && r.height === 0) || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return;
      const pin = h('button', `pin${i === cur ? ' on' : ''}`, String(i + 1));
      pin.style.left = `${Math.max(4, Math.min(window.innerWidth - 26, r.left))}px`;
      pin.style.top = `${Math.max(4, r.top - 11)}px`;
      pin.style.background = catOf(cap).color;
      pin.title = `${cap.lbl} — clique para editar`;
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        cur = i;
        setMinimized(false);
        render();
        $.com.focus();
      });
      $.pins.appendChild(pin);
    });
  }
  function renderList() {
    $.count.textContent = `${caps.length} ${caps.length === 1 ? 'item' : 'itens'}`;
    $.listWrap.hidden = caps.length === 0;
    $.list.replaceChildren();
    caps.forEach((cap, i) => {
      const cat = catOf(cap);
      const done = Boolean(String(cap.com || '').trim() || cap.textAfter !== null || cap.styleTry);
      const row = h('div', `item${i === cur ? ' on' : ''}`);
      row.setAttribute('role', 'button');
      row.tabIndex = 0;
      const num = h('span', 'num', String(i + 1));
      num.style.background = cat.color;
      const tag = h('span', 'tag', cat.short);
      tag.style.color = cat.color;
      const name = h('span', 'name', cap.lbl);
      const state = h('span', `state${done ? ' done' : ''}`, done ? '● descrito' : '○ falta descrever');
      const x = h('button', 'x', '✕');
      x.title = 'Remover este item';
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        removeCap(i);
      });
      const select = () => {
        cur = i;
        render();
        $.com.focus();
      };
      row.addEventListener('click', select);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select();
        }
      });
      row.append(num, tag, name, state, x);
      $.list.appendChild(row);
    });
  }
  function renderEditor() {
    const cap = cur !== null ? caps[cur] : null;
    $.editor.hidden = !cap;
    if (!cap) return;
    const el = liveEl(cap);
    $.target.textContent = cap.lbl;
    $.target.title = cap.sel;
    const where = cap.owner ? `${cap.owner.path}:${cap.owner.line}${cap.owner.exact ? '' : ' ~'}` : (cap.files && cap.files[0] && cap.files[0].path) || cap.sel;
    $.loc.textContent = where;
    $.loc.title = where;
    $.nav.hidden = cap.isPage;
    const key = catKey(cap);
    const cat = CATS[key];
    $.catMode.textContent = cap.cat ? 'escolhido' : `auto: ${cat.short}`;
    $.cats.replaceChildren();
    Object.entries(CATS).forEach(([k, c]) => {
      const on = cap.cat === k;
      const b = h('button', `c${on ? ' on' : ''}`, c.label);
      if (on) {
        b.style.background = c.color;
        b.style.borderColor = c.color;
      }
      b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => {
        cap.cat = on ? null : k;
        cap.sub = null;
        save();
        render();
      });
      $.cats.appendChild(b);
    });
    $.subs.replaceChildren();
    cat.subs.forEach((s) => {
      const on = cap.sub === s;
      const b = h('button', `c${on ? ' on' : ''}`, s);
      if (on) {
        b.style.background = cat.color;
        b.style.borderColor = cat.color;
      }
      b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => {
        cap.sub = on ? null : s;
        save();
        render();
      });
      $.subs.appendChild(b);
    });
    $.quick.replaceChildren();
    cat.quick.forEach(([label, text]) => {
      const b = h('button', 'c q', label);
      b.title = text;
      b.addEventListener('click', () => {
        const curText = String(cap.com || '').trim();
        cap.com = curText ? `${curText}\n${text}` : text;
        $.com.value = cap.com;
        save();
        render();
        $.com.focus();
        $.com.setSelectionRange($.com.value.length, $.com.value.length);
      });
      $.quick.appendChild(b);
    });
    const active = shadow.activeElement;
    if (active !== $.com && $.com.value !== cap.com) $.com.value = cap.com || '';
    $.pvTextWrap.hidden = cap.isPage || !el || !canPreviewText(el);
    if (active !== $.pvText) $.pvText.value = cap.textAfter === null || cap.textAfter === undefined ? '' : cap.textAfter;
    $.pvText.placeholder = cap.txt ? `Atual: ${cap.txt.slice(0, 60)}` : 'Digite como o texto deve ficar';
    $.pvCss.disabled = cap.isPage || !el;
    if (active !== $.pvCss) $.pvCss.value = cap.styleTry || '';
    $.pvReset.hidden = !(cap.textAfter !== null && cap.textAfter !== undefined) && !cap.styleTry;
  }
  function renderPrompt() {
    const text = buildPrompt();
    if ($.out.value !== text) $.out.value = text;
    $.stats.textContent = text ? `${text.length.toLocaleString('pt-BR')} chars · ~${Math.round(text.length / 3.8)} tok` : '';
    $.copy.disabled = !text;
    $.md.disabled = !text;
    $.json.disabled = !caps.length;
  }
  function renderChrome() {
    $.dot.classList.toggle('live', picking);
    $.pick.textContent = picking ? '✕ Cancelar (Esc)' : caps.length ? '➕ Marcar outro' : '🎯 Marcar elemento';
    $.pick.classList.toggle('danger', picking);
    $.hint.textContent = picking
      ? 'Passe o mouse e clique no que quer editar · Shift+clique marca vários · ↑↓←→ navega no DOM · Esc cancela'
      : caps.length
        ? 'Escolha o tipo, descreva a edição (ou teste texto/CSS ao vivo) e copie com Ctrl+Enter · Alt+C marca outro'
        : 'Clique em “Marcar elemento” (Alt+C) e aponte o que precisa mudar.';
    $.mode.textContent = compact ? '⚡ Compacto' : '🔍 Completo';
    const total = errs.length + reqs.length;
    $.errBadge.hidden = total === 0;
    $.errBadge.textContent = `🐛 ${total}`;
    $.panel.classList.toggle('min', minimized);
    $.min.textContent = minimized ? '＋' : '−';
  }
  function render() {
    renderPins();
    renderList();
    renderEditor();
    renderPrompt();
    renderChrome();
  }

  // ---------------------------------------------------------------------------
  // Ações
  // ---------------------------------------------------------------------------
  function removeCap(i) {
    const cap = caps[i];
    if (!cap) return;
    revertPreview(cap.id);
    live.delete(cap.id);
    caps.splice(i, 1);
    if (cur === i) cur = caps.length ? Math.min(i, caps.length - 1) : null;
    else if (cur !== null && cur > i) cur--;
    save();
    render();
  }
  function captureEl(el, keepPicking) {
    try {
      caps.push(snapshot(el));
      cur = caps.length - 1;
      save();
      if (!keepPicking) {
        stopPick();
        setTimeout(() => $.com.focus(), 30);
      }
      toast(`Item ${caps.length} marcado`);
      render();
    } catch (err) {
      console.warn('[ACCap] Falha na captura:', err);
      stopPick();
      render();
    }
  }
  function capturePage() {
    caps.push({
      id: uid('p'),
      isPage: true,
      lbl: `📄 Página ${location.pathname}`,
      tag: 'page',
      sel: 'document',
      unique: true,
      comps: [],
      owner: null,
      compFiles: [],
      files: [{ path: 'src/escolher/main.tsx', line: null, why: 'entrada da SPA', depth: 0 }],
      cssFiles: [],
      rules: [],
      cls: '',
      txt: document.title || '',
      states: [],
      edition: null,
      rect: { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight },
      css: {},
      html: '',
      cat: errs.length || reqs.length ? 'bug' : null,
      sub: null,
      com: '',
      textAfter: null,
      styleTry: '',
    });
    cur = caps.length - 1;
    save();
    stopPick();
    render();
    setTimeout(() => $.com.focus(), 30);
  }
  function navigate(dir) {
    const cap = cur !== null ? caps[cur] : null;
    const el = liveEl(cap);
    if (!el) {
      toast('Elemento não encontrado na página');
      return;
    }
    if (dir === 'locate') {
      locate(el);
      return;
    }
    const next = dir === 'parent' ? el.parentElement : dir === 'child' ? el.firstElementChild : dir === 'prev' ? el.previousElementSibling : el.nextElementSibling;
    if (!next || next === document.body || next === document.documentElement || isOurs(next)) {
      toast('Não há elemento nessa direção');
      return;
    }
    revertPreview(cap.id);
    caps[cur] = snapshot(next, cap);
    save();
    render();
    locate(next);
  }
  function locate(el) {
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch {
      el.scrollIntoView();
    }
    setTimeout(() => {
      showHighlight(el);
      $.hl.classList.add('flash');
      setTimeout(() => {
        $.hl.classList.remove('flash');
        if (!picking) showHighlight(null);
      }, 1150);
    }, 350);
  }
  function copyText(text, onOk, onFail) {
    const fallback = () => {
      try {
        const ta = h('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;top:-9999px;opacity:0;';
        $.panel.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        if (ok) onOk();
        else onFail();
      } catch {
        onFail();
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(onOk, fallback);
    else fallback();
  }
  function flashButton(btn, text, cls, original) {
    btn.textContent = text;
    btn.classList.add(cls);
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove(cls);
    }, 1500);
  }
  function copyPrompt() {
    const text = buildPrompt();
    if (!text) return;
    const original = '📋 Copiar prompt (Ctrl+Enter)';
    copyText(
      text,
      () => flashButton($.copy, '✅ Copiado!', 'ok', original),
      () => flashButton($.copy, '❌ Falha ao copiar — selecione o texto', 'danger', original),
    );
  }
  function copyJson() {
    if (!caps.length) return;
    const data = {
      tool: 'arenacards-ui-capture',
      version: VERSION,
      indexBuiltAt: IDX.builtAt,
      url: location.href,
      viewport: viewportInfo(),
      context: appCtx(),
      captures: caps,
      runtimeErrors: errs,
      failedRequests: reqs,
    };
    copyText(
      JSON.stringify(data, null, 2),
      () => flashButton($.json, '✅ JSON copiado', 'ok', '📦 Copiar JSON'),
      () => flashButton($.json, '❌ Falha', 'danger', '📦 Copiar JSON'),
    );
  }
  function downloadMd() {
    const text = buildPrompt();
    if (!text) return;
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const a = h('a');
    a.href = URL.createObjectURL(blob);
    a.download = `arenacards-edicao-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.md`;
    $.panel.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function setMinimized(v) {
    minimized = v;
    renderChrome();
  }

  // ---------------------------------------------------------------------------
  // Modo de marcação
  // ---------------------------------------------------------------------------
  function showHighlight(el) {
    if (!el) {
      $.hl.style.display = 'none';
      return;
    }
    const r = el.getBoundingClientRect();
    Object.assign($.hl.style, { display: 'block', top: `${r.top}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${r.height}px` });
    $.hl.classList.toggle('below', r.top < 28);
    const info = reactInfo(el, false);
    const cls = Array.from(el.classList || []).slice(0, 2).join('.');
    const name = info.comps.length ? `<${info.comps[0]} /> · ` : '';
    $.hlTag.textContent = `${name}${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} · ${Math.round(r.width)}×${Math.round(r.height)}`;
  }
  function onMove(e) {
    if (isOurs(e.target)) {
      showHighlight(null);
      hoverEl = null;
      return;
    }
    hoverEl = pickable(e.target);
    showHighlight(hoverEl);
  }
  function blockEvent(e) {
    if (isOurs(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  }
  function onPickClick(e) {
    if (isOurs(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    const el = hoverEl || pickable(e.target);
    if (el) captureEl(el, e.shiftKey);
  }
  const BLOCKED = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick', 'auxclick'];
  function startPick() {
    picking = true;
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onPickClick, true);
    BLOCKED.forEach((t) => document.addEventListener(t, blockEvent, true));
    ensureLayer();
    renderChrome();
  }
  function stopPick() {
    picking = false;
    hoverEl = null;
    showHighlight(null);
    document.removeEventListener('mousemove', onMove, true);
    document.removeEventListener('click', onPickClick, true);
    BLOCKED.forEach((t) => document.removeEventListener(t, blockEvent, true));
    renderChrome();
  }
  const togglePick = () => (picking ? stopPick() : startPick());

  function onKey(e) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyC') {
      e.preventDefault();
      e.stopPropagation();
      setMinimized(false);
      togglePick();
      render();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && (isOurs(e.target) || picking)) {
      if (!$.out.value) return;
      e.preventDefault();
      copyPrompt();
      return;
    }
    if (e.key === 'Escape' && picking) {
      e.preventDefault();
      e.stopPropagation();
      stopPick();
      render();
      return;
    }
    if (!picking || !hoverEl) return;
    const typing = isOurs(e.target) || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
    if (typing) return;
    const k = e.key;
    let next = null;
    if (k === 'ArrowUp') next = hoverEl.parentElement;
    else if (k === 'ArrowDown') next = hoverEl.firstElementChild;
    else if (k === 'ArrowLeft') next = hoverEl.previousElementSibling;
    else if (k === 'ArrowRight') next = hoverEl.nextElementSibling;
    else if (k === 'Enter') {
      e.preventDefault();
      captureEl(hoverEl, e.shiftKey);
      return;
    }
    if (next && next !== document.body && next !== document.documentElement && !isOurs(next)) {
      e.preventDefault();
      hoverEl = next;
      showHighlight(next);
    }
  }

  // ---------------------------------------------------------------------------
  // Ligações de eventos do painel
  // ---------------------------------------------------------------------------
  // Teclas digitadas no painel não chegam aos atalhos da página (ex.: "/" da busca).
  ['keydown', 'keyup', 'keypress'].forEach((t) => $.panel.addEventListener(t, (e) => e.stopPropagation()));
  $.pick.addEventListener('click', () => {
    togglePick();
    render();
  });
  $.copy.addEventListener('click', copyPrompt);
  $.page.addEventListener('click', capturePage);
  $.md.addEventListener('click', downloadMd);
  $.json.addEventListener('click', copyJson);
  $.min.addEventListener('click', () => setMinimized(!minimized));
  $.mode.addEventListener('click', () => {
    compact = !compact;
    render();
  });
  $.errBadge.addEventListener('click', (e) => {
    e.stopPropagation();
    errs.length = 0;
    reqs.length = 0;
    render();
  });
  $.clearAll.addEventListener('click', () => {
    if (!caps.length || !window.confirm(`Remover os ${caps.length} itens marcados nesta rota (as prévias serão desfeitas)?`)) return;
    caps.forEach((c) => revertPreview(c.id));
    caps = [];
    cur = null;
    live.clear();
    save();
    render();
  });
  $.nav.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-nav]');
    if (btn) navigate(btn.getAttribute('data-nav'));
  });
  $.com.addEventListener('input', () => {
    const cap = caps[cur];
    if (!cap) return;
    const before = catKey(cap);
    cap.com = $.com.value;
    save();
    if (catKey(cap) !== before) renderEditor();
    renderList();
    renderPins();
    renderPrompt();
    $.catMode.textContent = cap.cat ? 'escolhido' : `auto: ${catOf(cap).short}`;
  });
  $.pvText.addEventListener('input', () => {
    const cap = caps[cur];
    if (!cap) return;
    const before = catKey(cap);
    cap.textAfter = $.pvText.value === '' ? null : $.pvText.value;
    applyTextPreview(cap);
    save();
    if (catKey(cap) !== before) renderEditor();
    renderList();
    renderPrompt();
    $.pvReset.hidden = cap.textAfter === null && !cap.styleTry;
  });
  $.pvCss.addEventListener('input', () => {
    const cap = caps[cur];
    if (!cap) return;
    const before = catKey(cap);
    cap.styleTry = $.pvCss.value;
    applyCssPreview(cap);
    save();
    if (catKey(cap) !== before) renderEditor();
    renderList();
    renderPrompt();
    $.pvReset.hidden = cap.textAfter === null && !cap.styleTry;
  });
  $.pvReset.addEventListener('click', () => {
    const cap = caps[cur];
    if (!cap) return;
    revertPreview(cap.id);
    cap.textAfter = null;
    cap.styleTry = '';
    save();
    render();
  });
  $.close.addEventListener('click', () => destroy());

  // Arrastar o painel pelo cabeçalho.
  let drag = null;
  $.head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = $.panel.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, left: r.left, top: r.top };
    $.head.classList.add('drag');
    $.head.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  $.head.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const maxL = Math.max(8, window.innerWidth - $.panel.offsetWidth - 8);
    const maxT = Math.max(8, window.innerHeight - 48);
    $.panel.style.left = `${Math.max(8, Math.min(maxL, drag.left + e.clientX - drag.x))}px`;
    $.panel.style.top = `${Math.max(8, Math.min(maxT, drag.top + e.clientY - drag.y))}px`;
    $.panel.style.right = 'auto';
    $.panel.style.bottom = 'auto';
  });
  const endDrag = () => {
    drag = null;
    $.head.classList.remove('drag');
  };
  $.head.addEventListener('pointerup', endDrag);
  $.head.addEventListener('pointercancel', endDrag);

  const onViewport = () => scheduleRender();
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('scroll', onViewport, { capture: true, passive: true });
  window.addEventListener('resize', onViewport, { passive: true });
  const ticker = setInterval(() => {
    ensureLayer();
    if (caps.length) renderPins();
  }, 700);

  function destroy() {
    stopPick();
    caps.forEach((c) => revertPreview(c.id));
    previews.forEach((_, id) => revertPreview(id));
    clearInterval(ticker);
    clearTimeout(toastTimer);
    if (rafId) cancelAnimationFrame(rafId);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('scroll', onViewport, true);
    window.removeEventListener('resize', onViewport);
    window.removeEventListener('error', onWinError, true);
    window.removeEventListener('unhandledrejection', onRejection, true);
    console.error = origConsoleError;
    if (origFetch) window.fetch = origFetch;
    host.remove();
    live.clear();
    delete window[NS];
  }

  const api = {
    version: VERSION,
    activate: () => {
      if (minimized) {
        setMinimized(false);
        return;
      }
      togglePick();
      render();
    },
    destroy,
    get captures() {
      return caps.slice();
    },
    prompt: () => buildPrompt(),
  };
  window[NS] = api;

  ensureLayer();
  // Reaplica prévias salvas quando os elementos ainda existem.
  caps.forEach((cap) => {
    if (cap.textAfter !== null && cap.textAfter !== undefined) applyTextPreview(cap);
    if (cap.styleTry) applyCssPreview(cap);
  });
  if (!caps.length) startPick();
  render();
})();
