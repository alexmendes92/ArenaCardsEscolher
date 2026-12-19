#!/usr/bin/env node
/**
 * ArenaCards Escolher — Deterministic UI, UX, Accessibility & Performance Auditor
 * Zero dependencies (pure Node.js ESM). Runs in < 100ms from any working directory.
 *
 * Usage:
 *   node .agents/skills/ui-ux-arenacards/scripts/audit-ui-ux-perf.mjs
 *   node .agents/skills/ui-ux-arenacards/scripts/audit-ui-ux-perf.mjs --file src/escolher/style.css
 *   node .agents/skills/ui-ux-arenacards/scripts/audit-ui-ux-perf.mjs --json
 *   node .agents/skills/ui-ux-arenacards/scripts/audit-ui-ux-perf.mjs --strict
 *   node .agents/skills/ui-ux-arenacards/scripts/audit-ui-ux-perf.mjs --help
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const SCRIPT_FILE = fileURLToPath(import.meta.url);
const SCRIPT_DIR = dirname(SCRIPT_FILE);
const APP_ROOT = resolve(SCRIPT_DIR, '..', '..', '..', '..');

const ALLOWED_KEYFRAME_PROPS = new Set(['transform', 'opacity']);
const REPETITIVE_ANIMATIONS = new Set([
  'sticker-paste',
  'sticker-flap-seal',
  'pop',
  'score-up',
  'score-down',
]);
const TRANSITION_ONLY_SELECTED_ANIMS = /\b(sticker-paste|sticker-flap-seal|foil-sweep)\b/;
const FORBIDDEN_TRANSITION_PROPS =
  /(?<![-\w])(all|width|min-width|max-width|inline-size|height|min-height|max-height|block-size|top|left|right|bottom|inset(?:-[a-z-]+)?|margin(?:-[a-z-]+)?|padding(?:-[a-z-]+)?|box-shadow|grid-template(?:-[a-z-]+)?)(?![-\w])/i;

const HEX_EXEMPT_FILES = new Set(['legends.css', 'albums.css', 'welcome.css', 'country-themes.css']);

const CHECK_CATALOG = [
  {
    id: 'compositor/no-blur-backdrop',
    category: 'compositor-motion',
    title: 'Zero filter: blur() e zero backdrop-filter em CSS',
  },
  {
    id: 'compositor/no-external-import',
    category: 'compositor-motion',
    title: 'Zero @import externo (CDN / Google Fonts)',
  },
  {
    id: 'compositor/no-layout-paint-transition',
    category: 'compositor-motion',
    title: 'Zero transition em propriedades geométricas de layout ou box-shadow',
  },
  {
    id: 'compositor/keyframes-transform-opacity-only',
    category: 'compositor-motion',
    title: '@keyframes animam exclusivamente transform e opacity',
  },
  {
    id: 'motion/no-idle-infinite',
    category: 'compositor-motion',
    title: 'Zero animações infinite ociosas fora de [aria-busy="true"]',
  },
  {
    id: 'motion/duration-budget',
    category: 'compositor-motion',
    title: 'Orçamento temporal (<= 200ms repetitivas, <= 600ms total, gating data-just-selected)',
  },
  {
    id: 'motion/prefers-reduced-motion',
    category: 'compositor-motion',
    title: 'Cobertura obrigatória de @media (prefers-reduced-motion: reduce)',
  },
  {
    id: 'ios/input-font-size-16px',
    category: 'mobile-ergonomics-a11y',
    title: 'Inputs, textareas e selects com font-size >= 16px (sem auto-zoom iOS Safari)',
  },
  {
    id: 'a11y/img-alt-required',
    category: 'mobile-ergonomics-a11y',
    title: 'Todas as tags <img> em TSX possuem atributo alt explícito',
  },
  {
    id: 'ml-compliance/whatsapp-channel-guard',
    category: 'mobile-ergonomics-a11y',
    title: 'Links WhatsApp em TSX protegidos por guarda de canal (?canal=ml / onlyCopy)',
  },
  {
    id: 'ergonomics/touch-target-44px',
    category: 'mobile-ergonomics-a11y',
    title: 'Alvos interativos (button, .btn, .chip, .pill, .tab) com altura >= 44px',
  },
  {
    id: 'tokens/hardcoded-hex-hygiene',
    category: 'mobile-ergonomics-a11y',
    title: 'Higiene de tokens ArenaCards (--ac-* / --team-*) vs. hex literais sólidos',
  },
];

function printHelp() {
  const help = [
    'ArenaCards Escolher — Auditor Determinístico de UI, UX, Acessibilidade e Performance',
    '',
    'Uso:',
    '  node .agents/skills/ui-ux-arenacards/scripts/audit-ui-ux-perf.mjs [opções]',
    '',
    'Opções:',
    '  --file <caminho>  Filtra a auditoria para um único arquivo .css ou .tsx (em src/ ou rascunho)',
    '  --json            Emite saída JSON estruturada (summary, metrics, checks, findings)',
    '  --strict          Retorna exit code 1 também quando houver WARN (padrão: falha apenas em FAIL)',
    '  --help, -h        Exibe esta ajuda rápida',
    '',
    'Categorias auditadas:',
    '  [FAIL] Compositor & Motion: blur/backdrop-filter, @import externo, transition/@keyframes de layout,',
    '         infinite fora de [aria-busy="true"], durações > 600ms (> 200ms repetitivas) e reduced-motion.',
    '  [FAIL] Mobile, iOS, A11y & ML: input/textarea/select < 16px, <img> sem alt, wa.me sem guarda onlyCopy.',
    '  [WARN] Ergonomia & Tokens: controles interativos < 44px, <select> via classe < 16px e hex fora de tokens.',
    '  [INFO] Orçamento Visual: peso KB por arquivo CSS, fontes WOFF2 self-hosted e bundles compilados em dist/.',
  ].join('\n');
  process.stdout.write(help + '\n');
}

function parseArgs(argv) {
  const opts = {
    json: false,
    strict: false,
    help: false,
    file: null,
    error: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--strict') {
      opts.strict = true;
    } else if (arg === '--file') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        opts.error = 'A flag --file exige um caminho de arquivo (.css ou .tsx).';
        return opts;
      }
      opts.file = next;
      i += 1;
    } else if (arg.startsWith('--file=')) {
      const val = arg.slice('--file='.length).trim();
      if (!val) {
        opts.error = 'A flag --file= exige um caminho de arquivo (.css ou .tsx).';
        return opts;
      }
      opts.file = val;
    } else {
      opts.error = `Flag desconhecida: ${arg}. Use --help para ver as opções suportadas.`;
      return opts;
    }
  }
  return opts;
}

function toPosixPath(p) {
  return p.replace(/\\/g, '/');
}

function formatRelPath(absPath) {
  const rel = toPosixPath(relative(APP_ROOT, absPath));
  return rel.startsWith('..') ? toPosixPath(absPath) : rel;
}

function roundKb(bytes) {
  return Number((bytes / 1024).toFixed(2));
}

function buildLineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return starts;
}

function lineAt(lineStarts, offset) {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineStarts[mid] <= offset) lo = mid + 1;
    else hi = mid - 1;
  }
  return Math.max(1, lo);
}

function stripCssCommentsPreserveLines(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

/**
 * Strips JS/TS line and block comments while preserving string literals and exact line offsets.
 */
function stripTsxCommentsPreserveLines(source) {
  const len = source.length;
  const chunks = [];
  let copyStart = 0;
  let i = 0;
  let quote = '';

  while (i < len) {
    const ch = source[i];
    const next = i + 1 < len ? source[i + 1] : '';

    if (quote) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === quote) quote = '';
      i += 1;
      continue;
    }

    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '/') {
      if (i > copyStart) chunks.push(source.slice(copyStart, i));
      const cStart = i;
      while (i < len && source[i] !== '\n') i += 1;
      chunks.push(' '.repeat(i - cStart));
      copyStart = i;
      continue;
    }

    if (ch === '/' && next === '*') {
      if (i > copyStart) chunks.push(source.slice(copyStart, i));
      let spaces = 2;
      i += 2;
      while (i < len) {
        if (source[i] === '*' && i + 1 < len && source[i + 1] === '/') {
          spaces += 2;
          i += 2;
          break;
        }
        if (source[i] === '\n') {
          if (spaces > 0) chunks.push(' '.repeat(spaces));
          chunks.push('\n');
          spaces = 0;
        } else {
          spaces += 1;
        }
        i += 1;
      }
      if (spaces > 0) chunks.push(' '.repeat(spaces));
      copyStart = i;
      continue;
    }

    i += 1;
  }

  if (copyStart === 0) return source;
  if (copyStart < len) chunks.push(source.slice(copyStart));
  return chunks.join('');
}

function splitTopLevel(input, delimiterChar) {
  const parts = [];
  let paren = 0;
  let bracket = 0;
  let quote = '';
  let start = 0;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === '(') {
      paren += 1;
    } else if (ch === ')') {
      paren = Math.max(0, paren - 1);
    } else if (ch === '[') {
      bracket += 1;
    } else if (ch === ']') {
      bracket = Math.max(0, bracket - 1);
    } else if (ch === delimiterChar && paren === 0 && bracket === 0) {
      parts.push({ text: input.slice(start, i), offset: start });
      start = i + 1;
    }
  }
  parts.push({ text: input.slice(start), offset: start });
  return parts;
}

function splitDeclarationsWithOffsets(body, bodyOffset, lineStarts) {
  const decls = [];
  for (const part of splitTopLevel(body, ';')) {
    const raw = part.text;
    const leadWs = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const colon = trimmed.indexOf(':');
    if (colon === -1) continue;
    const prop = trimmed.slice(0, colon).trim().toLowerCase();
    const value = trimmed.slice(colon + 1).trim();
    const declOffset = bodyOffset + part.offset + leadWs;
    decls.push({
      prop,
      value,
      offset: declOffset,
      line: lineAt(lineStarts, declOffset),
    });
  }
  return decls;
}

function extractCssRules(cleanCss, lineStarts) {
  const rules = [];

  function walk(start, stopAtClose, atStack) {
    let i = start;
    let headerStart = start;

    while (i < cleanCss.length) {
      const ch = cleanCss[i];
      if (stopAtClose && ch === '}') {
        return i + 1;
      }
      if (ch === '{') {
        const rawHeader = cleanCss.slice(headerStart, i);
        const leadWs = rawHeader.length - rawHeader.trimStart().length;
        const header = rawHeader.trim();
        const headerOffset = headerStart + leadWs;

        if (
          header.startsWith('@media') ||
          header.startsWith('@supports') ||
          header.startsWith('@container') ||
          header.startsWith('@layer')
        ) {
          i = walk(i + 1, true, [...atStack, header]);
          headerStart = i;
          continue;
        }

        if (header.startsWith('@')) {
          let depth = 1;
          i += 1;
          while (i < cleanCss.length && depth > 0) {
            if (cleanCss[i] === '{') depth += 1;
            else if (cleanCss[i] === '}') depth -= 1;
            i += 1;
          }
          headerStart = i;
          continue;
        }

        const blockStart = i + 1;
        let depth = 1;
        i += 1;
        while (i < cleanCss.length && depth > 0) {
          if (cleanCss[i] === '{') depth += 1;
          else if (cleanCss[i] === '}') depth -= 1;
          i += 1;
        }
        const body = cleanCss.slice(blockStart, i - 1);
        rules.push({
          selector: header,
          selectorLine: lineAt(lineStarts, headerOffset),
          body,
          bodyOffset: blockStart,
          atRules: atStack,
          inReducedMotion: atStack.some((at) => /prefers-reduced-motion\s*:\s*reduce/i.test(at)),
        });
        headerStart = i;
        continue;
      }
      if (ch === ';') {
        const pending = cleanCss.slice(headerStart, i).trim();
        if (!stopAtClose || pending.startsWith('@')) {
          headerStart = i + 1;
        }
      }
      i += 1;
    }
    return i;
  }

  walk(0, false, []);
  return rules;
}

function extractKeyframes(cleanCss, lineStarts) {
  const found = [];
  const pattern = /@keyframes\s+([a-zA-Z0-9_-]+)\s*\{/g;
  let match;

  while ((match = pattern.exec(cleanCss)) !== null) {
    const name = match[1];
    const kfLine = lineAt(lineStarts, match.index);
    let i = match.index + match[0].length;
    let depth = 1;
    let frameStart = -1;
    const decls = [];

    while (i < cleanCss.length && depth > 0) {
      const ch = cleanCss[i];
      if (ch === '{') {
        depth += 1;
        if (depth === 2) frameStart = i + 1;
      } else if (ch === '}') {
        if (depth === 2 && frameStart !== -1) {
          const frameBody = cleanCss.slice(frameStart, i);
          for (const decl of splitDeclarationsWithOffsets(frameBody, frameStart, lineStarts)) {
            decls.push(decl);
          }
          frameStart = -1;
        }
        depth -= 1;
      }
      i += 1;
    }
    found.push({ name, line: kfLine, decls });
  }
  return found;
}

function parseTimeMs(token) {
  const m = token.trim().match(/^(\d*\.?\d+)(ms|s)$/i);
  if (!m) return null;
  const num = Number(m[1]);
  return m[2].toLowerCase() === 's' ? num * 1000 : num;
}

function parseAnimationSegmentMs(segment) {
  const clean = segment.replace(/!important/gi, '').trim();
  if (!clean || /^none$/i.test(clean)) return null;

  let delayFromCalc = 0;
  const withoutCalc = clean.replace(
    /calc\(\s*([\d.]+(?:ms|s))\s*\+\s*var\(--i,\s*0\)\s*\*\s*([\d.]+(?:ms|s))\s*\)/gi,
    (_m, baseStr, stepStr) => {
      delayFromCalc = (parseTimeMs(baseStr) ?? 0) + 4 * (parseTimeMs(stepStr) ?? 0);
      return '';
    },
  );

  const tokens = withoutCalc
    .replace(/cubic-bezier\([^)]*\)/gi, '')
    .replace(/steps\([^)]*\)/gi, '')
    .split(/\s+/)
    .filter(Boolean);

  const times = [];
  let name = '';
  const keywords = new Set([
    'ease',
    'ease-in',
    'ease-out',
    'ease-in-out',
    'linear',
    'both',
    'forwards',
    'backwards',
    'none',
    'normal',
    'reverse',
    'alternate',
    'alternate-reverse',
    'infinite',
    'running',
    'paused',
  ]);

  for (const tok of tokens) {
    const ms = parseTimeMs(tok);
    if (ms !== null) {
      times.push(ms);
    } else if (!name && !keywords.has(tok.toLowerCase()) && !/^\d+$/.test(tok)) {
      name = tok;
    }
  }

  const durationMs = times[0] ?? 0;
  const delayMs = delayFromCalc || (times[1] ?? 0);
  return { name, durationMs, totalMs: durationMs + delayMs };
}

function parseTransitionMaxMs(value) {
  const clean = value.replace(/!important/gi, '').trim();
  if (!clean || /^none$/i.test(clean)) return 0;

  let maxTotal = 0;
  for (const part of splitTopLevel(clean, ',')) {
    const tokens = part.text
      .replace(/cubic-bezier\([^)]*\)/gi, '')
      .replace(/steps\([^)]*\)/gi, '')
      .split(/\s+/)
      .filter(Boolean);
    const times = [];
    for (const tok of tokens) {
      const ms = parseTimeMs(tok);
      if (ms !== null) times.push(ms);
    }
    const total = (times[0] ?? 0) + (times[1] ?? 0);
    if (total > maxTotal) maxTotal = total;
  }
  return maxTotal;
}

/**
 * Strips :has(...) and :not(...) balanced parenthetical groups so we inspect only the styled subject.
 */
function stripRelationalPseudos(selector) {
  let out = '';
  let i = 0;
  while (i < selector.length) {
    const rest = selector.slice(i);
    const m = rest.match(/^:(?:has|not)\(/i);
    if (m) {
      let depth = 1;
      i += m[0].length;
      while (i < selector.length && depth > 0) {
        if (selector[i] === '(') depth += 1;
        else if (selector[i] === ')') depth -= 1;
        i += 1;
      }
      continue;
    }
    out += selector[i];
    i += 1;
  }
  return out;
}

/**
 * Extracts the rightmost compound selector (the actual element styled by a selector branch).
 */
function extractSubjectCompound(selectorBranch) {
  const stripped = stripRelationalPseudos(selectorBranch).trim();
  if (!stripped) return '';
  let paren = 0;
  let bracket = 0;
  let lastBreak = -1;

  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped[i];
    if (ch === '(') paren += 1;
    else if (ch === ')') paren = Math.max(0, paren - 1);
    else if (ch === '[') bracket += 1;
    else if (ch === ']') bracket = Math.max(0, bracket - 1);
    else if (paren === 0 && bracket === 0 && (ch === ' ' || ch === '>' || ch === '+' || ch === '~' || ch === '\n' || ch === '\t')) {
      lastBreak = i;
    }
  }
  return stripped.slice(lastBreak + 1).trim();
}

function parseFontSizePx(prop, value) {
  const clean = value.replace(/!important/gi, '').trim();
  if (!clean || /^(inherit|initial|unset|revert)$/i.test(clean)) return null;

  const toPx = (num, unit) => {
    const u = unit.toLowerCase();
    if (u === 'px') return num;
    if (u === 'rem' || u === 'em') return num * 16;
    if (u === 'pt') return (num * 96) / 72;
    return null;
  };

  const clampMatch = clean.match(/clamp\(\s*(\d*\.?\d+)(px|rem|em|pt)\b/i);
  if (clampMatch) {
    return toPx(Number(clampMatch[1]), clampMatch[2]);
  }

  if (prop === 'font-size') {
    const m = clean.match(/^(\d*\.?\d+)(px|rem|em|pt)\b/i);
    if (!m) return null;
    return toPx(Number(m[1]), m[2]);
  }

  if (prop === 'font') {
    const m = clean.match(/(?:^|\s)(\d*\.?\d+)(px|rem|em|pt)(?=\s|\/|$)/i);
    if (!m) return null;
    return toPx(Number(m[1]), m[2]);
  }

  return null;
}

function parseLengthPx(value) {
  const clean = value.replace(/!important/gi, '').trim();
  const m = clean.match(/^(\d*\.?\d+)(px|rem)$/i);
  if (!m) return null;
  const num = Number(m[1]);
  return m[2].toLowerCase() === 'rem' ? num * 16 : num;
}

function selectorTargetsFormFieldTag(selector) {
  for (const part of splitTopLevel(selector, ',')) {
    const branch = part.text.trim();
    if (!branch || branch.includes('::')) continue;
    const subject = extractSubjectCompound(branch);
    if (!subject || subject.includes('::')) continue;
    if (/(?:^|[(,\s])(input|textarea|select)(?=$|[\s.:#\[),])/i.test(subject)) {
      return true;
    }
  }
  return false;
}

const DECORATIVE_PILL_OR_BADGE =
  /(?:^|[.-])(admin-pill|count-pill|price-pill|badge|count|dot|mark|icon|flag|line|track|bar|sep|ribbon)(?:$|[.:\[\s-])/i;

function selectorTargetsInteractiveControl(selector) {
  for (const part of splitTopLevel(selector, ',')) {
    const branch = part.text.trim();
    if (!branch || branch.includes('::')) continue;
    const subject = extractSubjectCompound(branch);
    if (!subject || subject.includes('::')) continue;
    if (DECORATIVE_PILL_OR_BADGE.test(subject)) continue;

    if (
      /(?:^|[(,\s])button(?=$|[\s.:#\[),])/i.test(subject) ||
      /\[role\s*=\s*['"]?tab['"]?\s*\]/i.test(subject) ||
      /\.[a-z0-9_-]*(?:btn|button|chip|pill|tab)(?=$|[^a-z0-9_-])/i.test(subject)
    ) {
      return true;
    }
  }
  return false;
}

function collectFormFieldClassesFromTsx(tsxFiles) {
  const map = new Map();
  for (const absPath of tsxFiles) {
    if (!existsSync(absPath)) continue;
    const raw = readFileSync(absPath, 'utf8');
    const clean = stripTsxCommentsPreserveLines(raw);
    const tagPattern = /<(input|textarea|select)(?=\s|\/|>)/g;
    let m;
    while ((m = tagPattern.exec(clean)) !== null) {
      const tagName = m[1].toLowerCase();
      const end = findJsxOpeningTagEnd(clean, m.index + m[0].length);
      if (end === -1) continue;
      const tagText = clean.slice(m.index, end + 1);
      const classMatch = tagText.match(/\bclassName\s*=\s*["']([^"']+)["']/);
      if (!classMatch) continue;
      for (const cls of classMatch[1].split(/\s+/).filter(Boolean)) {
        if (!map.has(cls)) map.set(cls, { tagName, file: formatRelPath(absPath) });
      }
    }
  }
  return map;
}

function findJsxOpeningTagEnd(cleanTsx, startIdx) {
  let i = startIdx;
  let braceDepth = 0;
  let quote = '';

  while (i < cleanTsx.length) {
    const ch = cleanTsx[i];
    if (quote) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === quote) quote = '';
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
    } else if (ch === '{') {
      braceDepth += 1;
    } else if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
    } else if (ch === '>' && braceDepth === 0) {
      return i;
    }
    i += 1;
  }
  return -1;
}

function listDirFilesByExt(dirPath, extensions, skipDirs = new Set()) {
  if (!existsSync(dirPath)) return [];
  const results = [];

  function walk(current) {
    const entries = readdirSync(current, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) {
          walk(join(current, entry.name));
        }
      } else if (entry.isFile() && extensions.has(extname(entry.name).toLowerCase())) {
        results.push(join(current, entry.name));
      }
    }
  }

  walk(dirPath);
  return results;
}

function hasEscolherGlobalReducedMotion() {
  const stylePath = join(APP_ROOT, 'src', 'escolher', 'style.css');
  if (!existsSync(stylePath)) return false;
  const clean = stripCssCommentsPreserveLines(readFileSync(stylePath, 'utf8'));
  return (
    /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i.test(clean) &&
    /animation\s*:\s*none\s*!important/i.test(clean) &&
    /transition\s*:\s*none\s*!important/i.test(clean)
  );
}

function countSolidHexOutsideTokens(relFile, rules, lineStarts) {
  const base = basename(relFile).toLowerCase();
  if (HEX_EXEMPT_FILES.has(base)) return { count: 0, samples: [] };

  let count = 0;
  const samples = [];
  const colorTargetProps = new Set([
    'color',
    'background',
    'background-color',
    'border',
    'border-color',
    'border-top',
    'border-bottom',
    'border-left',
    'border-right',
    'border-top-color',
    'border-bottom-color',
    'border-left-color',
    'border-right-color',
    'outline',
    'outline-color',
    'fill',
    'stroke',
  ]);

  for (const rule of rules) {
    if (rule.selector.includes(':root')) continue;
    for (const decl of splitDeclarationsWithOffsets(rule.body, rule.bodyOffset, lineStarts)) {
      if (decl.prop.startsWith('--')) continue;
      if (!colorTargetProps.has(decl.prop)) continue;

      // Remove var(--team-*, #fallback) / var(--ac-*, #fallback) / var(--edition-*, #fallback)
      const withoutTokenFallbacks = decl.value.replace(
        /var\(\s*--(?:ac|team|edition|send|dot|ring)[a-z0-9_-]*\s*,\s*#[0-9a-fA-F]{3,8}\s*\)/gi,
        '',
      );

      const hexMatches = withoutTokenFallbacks.match(/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})(?![0-9a-fA-F])/g);
      if (!hexMatches) continue;

      for (const hex of hexMatches) {
        const lower = hex.toLowerCase();
        if (lower === '#fff' || lower === '#ffffff' || lower === '#000' || lower === '#000000') {
          continue;
        }
        count += 1;
        if (samples.length < 4) {
          samples.push({ line: decl.line, hex, prop: decl.prop });
        }
      }
    }
  }

  return { count, samples };
}

function auditCssFile(absPath, ctx) {
  const relFile = formatRelPath(absPath);
  const raw = readFileSync(absPath, 'utf8');
  const clean = stripCssCommentsPreserveLines(raw);
  const lineStarts = buildLineIndex(clean);
  const rules = extractCssRules(clean, lineStarts);
  const keyframes = extractKeyframes(clean, lineStarts);
  const findings = [];

  const isEscolherSubsheet =
    toPosixPath(absPath).startsWith(toPosixPath(join(APP_ROOT, 'src', 'escolher')) + '/') &&
    basename(absPath).toLowerCase() !== 'style.css';

  // 1. External @import
  const importRegex = /@import\s+(?:url\(\s*)?['"]?\s*(?:https?:|\/\/|[^'"\s);]*fonts\.googleapis\.com)[^;\n]*/gi;
  let impMatch;
  while ((impMatch = importRegex.exec(clean)) !== null) {
    findings.push({
      severity: 'FAIL',
      category: 'compositor-motion',
      rule: 'compositor/no-external-import',
      file: relFile,
      line: lineAt(lineStarts, impMatch.index),
      message: `@import externo proibido: "${impMatch[0].trim()}".`,
      suggestion: 'Hospede fontes WOFF2 localmente em public/fonts/ (Space Grotesk / Plus Jakarta Sans) sem CDN.',
    });
  }

  // 2. filter: blur(...) and backdrop-filter
  const backdropRegex = /(?<![-\w])(?:-webkit-)?backdrop-filter\s*:[^;{}]*/gi;
  let bdMatch;
  while ((bdMatch = backdropRegex.exec(clean)) !== null) {
    findings.push({
      severity: 'FAIL',
      category: 'compositor-motion',
      rule: 'compositor/no-blur-backdrop',
      file: relFile,
      line: lineAt(lineStarts, bdMatch.index),
      message: `Uso proibido de backdrop-filter ("${bdMatch[0].trim()}").`,
      suggestion: 'Remova backdrop-filter para preservar fill-rate mobile; use superfície sólida var(--ac-surface) ou overlay translúcido simples.',
    });
  }

  const filterBlurRegex = /(?<![-\w])filter\s*:[^;{}]*\bblur\s*\([^)]*\)/gi;
  let fbMatch;
  while ((fbMatch = filterBlurRegex.exec(clean)) !== null) {
    findings.push({
      severity: 'FAIL',
      category: 'compositor-motion',
      rule: 'compositor/no-blur-backdrop',
      file: relFile,
      line: lineAt(lineStarts, fbMatch.index),
      message: `Uso proibido de filter: blur() ("${fbMatch[0].trim()}").`,
      suggestion: 'Remova filter: blur(); use opacidade/gradiente estático compositor-friendly.',
    });
  }

  // 3. @keyframes must only animate transform and opacity
  for (const kf of keyframes) {
    for (const decl of kf.decls) {
      if (!ALLOWED_KEYFRAME_PROPS.has(decl.prop)) {
        findings.push({
          severity: 'FAIL',
          category: 'compositor-motion',
          rule: 'compositor/keyframes-transform-opacity-only',
          file: relFile,
          line: decl.line,
          selector: `@keyframes ${kf.name}`,
          message: `@keyframes ${kf.name} anima propriedade de layout/paint proibida "${decl.prop}".`,
          suggestion: 'Anime exclusivamente transform (ex.: scaleX, translate3d, scale) e opacity em @keyframes.',
        });
      }
    }
  }

  let declaresMotion = false;
  let declaresImportantMotion = false;
  const reportedSmallTouchRules = new Set();

  // 4. Rule-level inspections
  for (const rule of rules) {
    const decls = splitDeclarationsWithOffsets(rule.body, rule.bodyOffset, lineStarts);
    const hasBusyGuard = rule.selector.includes('[aria-busy="true"]');
    const isLegacyAdminSpin =
      relFile === 'src/admin/admin.css' && rule.selector.trim() === '.admin-spin';

    const targetsFormTag = selectorTargetsFormFieldTag(rule.selector);
    const targetsInteractive = selectorTargetsInteractiveControl(rule.selector);

    // Check if selector directly targets a known TSX <input>/<select>/<textarea> class
    let matchedTsxFieldClass = null;
    if (!targetsFormTag && !rule.selector.includes('::')) {
      for (const part of splitTopLevel(rule.selector, ',')) {
        const subject = extractSubjectCompound(part.text);
        const classHits = subject.match(/\.[a-zA-Z0-9_-]+/g) ?? [];
        for (const rawCls of classHits) {
          const clsName = rawCls.slice(1);
          const info = ctx.formFieldClasses.get(clsName);
          if (info && subject === `.${clsName}`) {
            matchedTsxFieldClass = { clsName, ...info };
            break;
          }
        }
      }
    }

    for (const decl of decls) {
      const { prop, value, line } = decl;

      // Track whether file declares real motion outside prefers-reduced-motion: reduce
      if (
        !rule.inReducedMotion &&
        (prop === 'animation' ||
          prop === 'animation-name' ||
          prop === 'transition' ||
          prop === 'transition-property') &&
        !/^none(\s*!important)?$/i.test(value.trim())
      ) {
        declaresMotion = true;
        if (/!important/i.test(value)) declaresImportantMotion = true;
      }

      // 4a. Forbidden layout/paint transition properties + transition duration > 600ms
      if (!rule.inReducedMotion && (prop === 'transition' || prop === 'transition-property')) {
        const hit = value.match(FORBIDDEN_TRANSITION_PROPS);
        if (hit) {
          findings.push({
            severity: 'FAIL',
            category: 'compositor-motion',
            rule: 'compositor/no-layout-paint-transition',
            file: relFile,
            line,
            selector: rule.selector,
            message: `Transição proibida de layout/paint ("${hit[1]}") em "${rule.selector} { ${prop}: ${value} }".`,
            suggestion:
              'Substitua por transform (ex.: scaleX para barras com transform-origin: left), opacity ou cores diretas (background-color, border-color, color).',
          });
        }
        if (prop === 'transition' && !hasBusyGuard) {
          const maxTransMs = parseTransitionMaxMs(value);
          if (maxTransMs > 600) {
            findings.push({
              severity: 'FAIL',
              category: 'compositor-motion',
              rule: 'motion/duration-budget',
              file: relFile,
              line,
              selector: rule.selector,
              message: `Transição excede orçamento de 600ms (${maxTransMs}ms) em "${rule.selector}".`,
              suggestion: 'Reduza a duração total (duration + delay) para <= 200ms em ações repetitivas e <= 600ms no máximo.',
            });
          }
        }
      }

      if (!rule.inReducedMotion && prop === 'transition-duration' && !hasBusyGuard) {
        for (const part of splitTopLevel(value.replace(/!important/gi, ''), ',')) {
          const ms = parseTimeMs(part.text);
          if (ms !== null && ms > 600) {
            findings.push({
              severity: 'FAIL',
              category: 'compositor-motion',
              rule: 'motion/duration-budget',
              file: relFile,
              line,
              selector: rule.selector,
              message: `transition-duration excede 600ms (${ms}ms) em "${rule.selector}".`,
              suggestion: 'Mantenha transições <= 200ms em interações frequentes e <= 600ms no máximo.',
            });
          }
        }
      }

      // 4b. Infinite animations outside [aria-busy="true"]
      if (
        !rule.inReducedMotion &&
        (prop === 'animation' || prop === 'animation-iteration-count') &&
        /\binfinite\b/i.test(value) &&
        !hasBusyGuard
      ) {
        if (isLegacyAdminSpin) {
          findings.push({
            severity: 'WARN',
            category: 'compositor-motion',
            rule: 'motion/no-idle-infinite',
            file: relFile,
            line,
            selector: rule.selector,
            message: `Animação infinite em "${rule.selector}" depende de montagem condicional JSX sem [aria-busy="true"] no seletor.`,
            suggestion: 'Qualifique spinners com [aria-busy="true"] no seletor CSS para garantir 0% GPU idle por contrato.',
          });
        } else {
          findings.push({
            severity: 'FAIL',
            category: 'compositor-motion',
            rule: 'motion/no-idle-infinite',
            file: relFile,
            line,
            selector: rule.selector,
            message: `Animação infinite proibida fora de [aria-busy="true"] em "${rule.selector} { ${prop}: ${value} }".`,
            suggestion: 'Restrinja animações contínuas a seletores com [aria-busy="true"] para manter 0% GPU em repouso.',
          });
        }
      }

      // 4c. Animation duration budgets (<= 200ms repetitive, <= 600ms total) & data-just-selected gating
      if (!rule.inReducedMotion && prop === 'animation') {
        if (
          TRANSITION_ONLY_SELECTED_ANIMS.test(value) &&
          !rule.selector.includes('[data-just-selected="true"]')
        ) {
          findings.push({
            severity: 'FAIL',
            category: 'compositor-motion',
            rule: 'motion/duration-budget',
            file: relFile,
            line,
            selector: rule.selector,
            message: `Animação de seleção ("${value}") sem guarda [data-just-selected="true"] em "${rule.selector}".`,
            suggestion: 'Use useJustSelected e restrinja sticker-paste, sticker-flap-seal e foil-sweep a [data-just-selected="true"].',
          });
        }

        if (!hasBusyGuard && !isLegacyAdminSpin) {
          for (const seg of splitTopLevel(value, ',')) {
            const parsed = parseAnimationSegmentMs(seg.text);
            if (!parsed) continue;
            if (REPETITIVE_ANIMATIONS.has(parsed.name) && parsed.durationMs > 200) {
              findings.push({
                severity: 'FAIL',
                category: 'compositor-motion',
                rule: 'motion/duration-budget',
                file: relFile,
                line,
                selector: rule.selector,
                message: `Micro-interação repetitiva "${parsed.name}" excede 200ms (${parsed.durationMs}ms) em "${rule.selector}".`,
                suggestion: 'Mantenha animações de marcação/placar repetitivas <= 200ms (ex.: 160ms–190ms).',
              });
            }
            if (parsed.totalMs > 600) {
              findings.push({
                severity: 'FAIL',
                category: 'compositor-motion',
                rule: 'motion/duration-budget',
                file: relFile,
                line,
                selector: rule.selector,
                message: `Animação "${parsed.name || value}" excede orçamento total de 600ms (${parsed.totalMs}ms) em "${rule.selector}".`,
                suggestion: 'Garanta que duration + delay assente em <= 600ms (exceto estados [aria-busy="true"]).',
              });
            }
          }
        }
      }

      if (!rule.inReducedMotion && prop === 'animation-duration' && !hasBusyGuard && !isLegacyAdminSpin) {
        for (const part of splitTopLevel(value.replace(/!important/gi, ''), ',')) {
          const ms = parseTimeMs(part.text);
          if (ms !== null && ms > 600) {
            findings.push({
              severity: 'FAIL',
              category: 'compositor-motion',
              rule: 'motion/duration-budget',
              file: relFile,
              line,
              selector: rule.selector,
              message: `animation-duration excede 600ms (${ms}ms) em "${rule.selector}".`,
              suggestion: 'Reduza animation-duration para <= 600ms fora de [aria-busy="true"].',
            });
          }
        }
      }

      // 4d. iOS Safari auto-zoom prevention: input / textarea / select font-size >= 16px
      if (prop === 'font-size' || prop === 'font') {
        const px = parseFontSizePx(prop, value);
        if (px !== null && px < 16) {
          if (targetsFormTag) {
            findings.push({
              severity: 'FAIL',
              category: 'mobile-ergonomics-a11y',
              rule: 'ios/input-font-size-16px',
              file: relFile,
              line,
              selector: rule.selector,
              message: `Campo de formulário com ${prop}: ${value} (${Number(px.toFixed(2))}px < 16px) em "${rule.selector}" dispara auto-zoom no iOS Safari.`,
              suggestion: 'Defina font-size: 16px (ou >= 1rem) em input, textarea e select.',
            });
          } else if (matchedTsxFieldClass) {
            findings.push({
              severity: 'WARN',
              category: 'mobile-ergonomics-a11y',
              rule: 'ios/input-font-size-16px',
              file: relFile,
              line,
              selector: rule.selector,
              message: `Classe ".${matchedTsxFieldClass.clsName}" (usada em <${matchedTsxFieldClass.tagName}> em ${matchedTsxFieldClass.file}) define ${prop}: ${value} (< 16px).`,
              suggestion: 'Considere elevar font-size para 16px no elemento <select>/<input> para evitar auto-zoom no iOS Safari.',
            });
          }
        }
      }

      // 4e. Interactive touch targets < 44px
      if (targetsInteractive && (prop === 'height' || prop === 'min-height')) {
        const px = parseLengthPx(value);
        const key = `${rule.selectorLine}:${rule.selector}`;
        if (px !== null && px > 1 && px < 44 && !reportedSmallTouchRules.has(key)) {
          reportedSmallTouchRules.add(key);
          findings.push({
            severity: 'WARN',
            category: 'mobile-ergonomics-a11y',
            rule: 'ergonomics/touch-target-44px',
            file: relFile,
            line,
            selector: rule.selector,
            message: `Controle interativo "${rule.selector}" com ${prop}: ${value} (${px}px < 44px WCAG/Fitts).`,
            suggestion: 'Garanta min-height: 44px em controles tocáveis e >= 48px em CTAs primários/busca.',
          });
        }
      }
    }
  }

  // 5. File-level prefers-reduced-motion check
  if (declaresMotion) {
    const hasLocalReducedMotion = /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i.test(clean);
    if (!hasLocalReducedMotion) {
      if (isEscolherSubsheet && ctx.escolherGlobalReducedMotion && !declaresImportantMotion) {
        // Covered at runtime by src/escolher/style.css universal *, *::before, *::after !important guard
      } else {
        findings.push({
          severity: 'FAIL',
          category: 'compositor-motion',
          rule: 'motion/prefers-reduced-motion',
          file: relFile,
          line: 1,
          message: `Arquivo CSS declara animation/transition mas não possui bloco @media (prefers-reduced-motion: reduce).`,
          suggestion:
            'Adicione @media (prefers-reduced-motion: reduce) desativando animation e transition (ou garanta cobertura global em style.css sem !important conflitante).',
        });
      }
    }
  }

  // 6. Token hygiene (hardcoded solid hex outside :root, exempt content sheets, and --ac-*/--team-* fallbacks)
  const hexStats = countSolidHexOutsideTokens(relFile, rules, lineStarts);
  if (hexStats.count > 0) {
    const sampleStr = hexStats.samples.map((s) => `L${s.line} ${s.hex}`).join(', ');
    findings.push({
      severity: 'WARN',
      category: 'mobile-ergonomics-a11y',
      rule: 'tokens/hardcoded-hex-hygiene',
      file: relFile,
      line: hexStats.samples[0].line,
      message: `${hexStats.count} cor(es) hex literal(is) fora de :root e tokens --ac-*/--team-* (ex.: ${sampleStr}).`,
      suggestion: 'Prefira tokens semânticos var(--ac-*) para superfícies/marca, preservando hex apenas em cores de conteúdo/temas.',
    });
  }

  return {
    relFile,
    bytes: Buffer.byteLength(raw, 'utf8'),
    findings,
    hardcodedHexCount: hexStats.count,
  };
}

function auditTsxFile(absPath) {
  const relFile = formatRelPath(absPath);
  const raw = readFileSync(absPath, 'utf8');
  const clean = stripTsxCommentsPreserveLines(raw);
  const lineStarts = buildLineIndex(clean);
  const findings = [];

  // 1. <img> without alt attribute
  const imgPattern = /<img(?=\s|\/|>)/g;
  let imgMatch;
  while ((imgMatch = imgPattern.exec(clean)) !== null) {
    const end = findJsxOpeningTagEnd(clean, imgMatch.index + imgMatch[0].length);
    if (end === -1) continue;
    const tagText = clean.slice(imgMatch.index, end + 1);
    const hasAlt = /\balt\s*=/.test(tagText);
    const hasSpread = /\{\s*\.\.\./.test(tagText);
    if (!hasAlt && !hasSpread) {
      findings.push({
        severity: 'FAIL',
        category: 'mobile-ergonomics-a11y',
        rule: 'a11y/img-alt-required',
        file: relFile,
        line: lineAt(lineStarts, imgMatch.index),
        message: 'Tag <img> sem atributo alt explícito.',
        suggestion: 'Adicione alt="descrição" para imagens informativas ou alt="" para artes puramente decorativas.',
      });
    }
  }

  // 2. Mercado Livre compliance: wa.me / api.whatsapp.com links without channel guard (onlyCopy / canal)
  const isAdminTsx = relFile.startsWith('src/admin/');
  if (!isAdminTsx) {
    const waPattern = /(?:wa\.me|api\.whatsapp\.com)/g;
    const hasChannelGuard = /\b(?:onlyCopy|isMercadoLivreChannel|canal)\b/.test(clean);
    let waMatch;
    while ((waMatch = waPattern.exec(clean)) !== null) {
      if (!hasChannelGuard) {
        findings.push({
          severity: 'FAIL',
          category: 'mobile-ergonomics-a11y',
          rule: 'ml-compliance/whatsapp-channel-guard',
          file: relFile,
          line: lineAt(lineStarts, waMatch.index),
          message: `Link externo WhatsApp ("${waMatch[0]}") em arquivo sem guarda de canal (?canal=ml / onlyCopy).`,
          suggestion: 'Oculte 100% de links externos/WhatsApp quando onlyCopy (isMercadoLivreChannel) for verdadeiro.',
        });
      }
    }
  }

  return { relFile, findings };
}

function collectVisualWeightMetrics(cssResults) {
  const cssFilesMetric = cssResults
    .map((r) => ({ file: r.relFile, bytes: r.bytes, kb: roundKb(r.bytes) }))
    .sort((a, b) => b.bytes - a.bytes);
  const totalCssBytes = cssFilesMetric.reduce((acc, f) => acc + f.bytes, 0);

  // Fonts in public/fonts
  const fontsDir = join(APP_ROOT, 'public', 'fonts');
  const woff2Paths = listDirFilesByExt(fontsDir, new Set(['.woff2']));
  const fontFiles = woff2Paths.map((p) => {
    const size = statSync(p).size;
    return { name: basename(p), bytes: size, kb: roundKb(size) };
  });
  const totalFontBytes = fontFiles.reduce((acc, f) => acc + f.bytes, 0);

  // Compiled bundles in dist/ (skipping dist/fotos to stay sub-10ms)
  const distDir = join(APP_ROOT, 'dist');
  let distMetric;
  if (!existsSync(distDir)) {
    distMetric = {
      exists: false,
      note: 'dist ausente (rode npm run build para medir bundle)',
    };
  } else {
    const bundlePaths = listDirFilesByExt(distDir, new Set(['.js', '.css']), new Set(['fotos']));
    const jsBundles = [];
    const cssBundles = [];
    for (const p of bundlePaths) {
      const size = statSync(p).size;
      const item = {
        file: toPosixPath(relative(distDir, p)),
        bytes: size,
        kb: roundKb(size),
      };
      if (p.toLowerCase().endsWith('.js')) jsBundles.push(item);
      else cssBundles.push(item);
    }
    jsBundles.sort((a, b) => b.bytes - a.bytes);
    cssBundles.sort((a, b) => b.bytes - a.bytes);

    const totalJsBytes = jsBundles.reduce((acc, f) => acc + f.bytes, 0);
    const totalDistCssBytes = cssBundles.reduce((acc, f) => acc + f.bytes, 0);
    distMetric = {
      exists: true,
      jsChunkCount: jsBundles.length,
      cssChunkCount: cssBundles.length,
      totalJsKb: roundKb(totalJsBytes),
      totalCssKb: roundKb(totalDistCssBytes),
      topJs: jsBundles.slice(0, 5),
      topCss: cssBundles.slice(0, 5),
    };
  }

  const byFileHex = {};
  let totalHardcodedHex = 0;
  for (const r of cssResults) {
    if (r.hardcodedHexCount > 0) {
      byFileHex[r.relFile] = r.hardcodedHexCount;
      totalHardcodedHex += r.hardcodedHexCount;
    }
  }

  return {
    css: {
      fileCount: cssFilesMetric.length,
      totalBytes: totalCssBytes,
      totalKb: roundKb(totalCssBytes),
      files: cssFilesMetric,
    },
    fonts: {
      dir: 'public/fonts',
      woff2Count: fontFiles.length,
      totalBytes: totalFontBytes,
      totalKb: roundKb(totalFontBytes),
      files: fontFiles,
    },
    dist: distMetric,
    tokenHygiene: {
      totalHardcodedHex,
      byFile: byFileHex,
    },
  };
}

function resolveTargetFile(fileArg, allCss, allTsx) {
  const candidates = isAbsolute(fileArg)
    ? [resolve(fileArg)]
    : [resolve(process.cwd(), fileArg), resolve(APP_ROOT, fileArg)];

  for (const c of candidates) {
    if (existsSync(c) && statSync(c).isFile()) {
      return c;
    }
  }

  const normalized = toPosixPath(fileArg).replace(/^\.\//, '');
  const pool = [...allCss, ...allTsx];
  const suffixHit = pool.find((p) => toPosixPath(p).endsWith('/' + normalized) || basename(p) === normalized);
  return suffixHit ?? null;
}

function printHumanReport(report) {
  const lines = [];
  const { summary, metrics, checks, findings } = report;

  lines.push(
    `=== ArenaCards UI/UX & Perf Audit [escopo: ${report.scope}] (${summary.filesScanned.css} CSS, ${summary.filesScanned.tsx} TSX · ${report.elapsedMs}ms) ===`,
  );

  const fails = findings.filter((f) => f.severity === 'FAIL');
  const warns = findings.filter((f) => f.severity === 'WARN');
  const passes = checks.filter((c) => c.status === 'PASS');

  lines.push('');
  if (fails.length === 0) {
    lines.push('FAIL (0): Nenhuma violação bloqueante encontrada.');
  } else {
    lines.push(`FAIL (${fails.length}):`);
    for (const f of fails) {
      lines.push(`  [FAIL] ${f.file}:${f.line} (${f.rule}) — ${f.message}`);
      lines.push(`         -> Correção: ${f.suggestion}`);
    }
  }

  lines.push('');
  if (warns.length === 0) {
    lines.push('WARN (0): Nenhum aviso de atenção.');
  } else {
    lines.push(`WARN (${warns.length}):`);
    for (const w of warns) {
      lines.push(`  [WARN] ${w.file}:${w.line} (${w.rule}) — ${w.message}`);
      lines.push(`         -> Sugestão: ${w.suggestion}`);
    }
  }

  lines.push('');
  lines.push(`PASS (${passes.length}/${checks.length} regras):`);
  for (const p of passes) {
    lines.push(`  [PASS] ${p.id} — ${p.title}`);
  }

  lines.push('');
  lines.push('MÉTRICAS DE ORÇAMENTO VISUAL:');
  const cssBreakdown = metrics.css.files.map((f) => `${basename(f.file)} ${f.kb}KB`).join(', ');
  lines.push(
    `  • CSS fonte (${metrics.css.fileCount} arq): ${metrics.css.totalKb} KB total${cssBreakdown ? ` [${cssBreakdown}]` : ''}`,
  );
  lines.push(
    `  • Fontes WOFF2 (${metrics.fonts.dir}): ${metrics.fonts.woff2Count} arquivo(s), ${metrics.fonts.totalKb} KB total`,
  );
  if (!metrics.dist.exists) {
    lines.push(`  • Bundles compilados: ${metrics.dist.note}`);
  } else {
    const topJsStr = metrics.dist.topJs.map((b) => `${b.file} (${b.kb}KB)`).join(', ');
    const topCssStr = metrics.dist.topCss.map((b) => `${b.file} (${b.kb}KB)`).join(', ');
    lines.push(
      `  • dist/ JS (${metrics.dist.jsChunkCount} chunks, ${metrics.dist.totalJsKb} KB): ${topJsStr || 'nenhum'}`,
    );
    lines.push(
      `  • dist/ CSS (${metrics.dist.cssChunkCount} chunks, ${metrics.dist.totalCssKb} KB): ${topCssStr || 'nenhum'}`,
    );
  }

  lines.push('');
  const strictTag = summary.strict ? ' [modo --strict]' : '';
  lines.push(
    `RESULTADO: ${summary.status}${strictTag} (${summary.counts.fail} FAIL, ${summary.counts.warn} WARN, ${summary.counts.pass} PASS) · exit ${summary.exitCode}`,
  );

  process.stdout.write(lines.join('\n') + '\n');
}

function main() {
  const t0 = performance.now();
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  if (opts.error) {
    if (opts.json) {
      process.stdout.write(JSON.stringify({ error: opts.error }, null, 2) + '\n');
    } else {
      process.stderr.write(`Erro: ${opts.error}\n`);
    }
    process.exit(1);
  }

  const allCss = [
    ...listDirFilesByExt(join(APP_ROOT, 'src', 'escolher'), new Set(['.css'])),
    ...listDirFilesByExt(join(APP_ROOT, 'src', 'admin'), new Set(['.css'])),
  ];
  const allTsx = [
    ...listDirFilesByExt(join(APP_ROOT, 'src', 'escolher'), new Set(['.tsx'])),
    ...listDirFilesByExt(join(APP_ROOT, 'src', 'admin'), new Set(['.tsx'])),
  ];

  let targetCss = allCss;
  let targetTsx = allTsx;
  let scopeLabel = 'all';

  if (opts.file) {
    const resolved = resolveTargetFile(opts.file, allCss, allTsx);
    if (!resolved) {
      const msg = `Arquivo não encontrado para --file: "${opts.file}".`;
      if (opts.json) {
        process.stdout.write(JSON.stringify({ error: msg }, null, 2) + '\n');
      } else {
        process.stderr.write(`Erro: ${msg}\n`);
      }
      process.exit(1);
    }
    const ext = extname(resolved).toLowerCase();
    if (ext !== '.css' && ext !== '.tsx') {
      const msg = `Extensão não suportada em --file ("${ext}"). Informe um arquivo .css ou .tsx.`;
      if (opts.json) {
        process.stdout.write(JSON.stringify({ error: msg }, null, 2) + '\n');
      } else {
        process.stderr.write(`Erro: ${msg}\n`);
      }
      process.exit(1);
    }
    scopeLabel = formatRelPath(resolved);
    targetCss = ext === '.css' ? [resolved] : [];
    targetTsx = ext === '.tsx' ? [resolved] : [];
  }

  const ctx = {
    escolherGlobalReducedMotion: hasEscolherGlobalReducedMotion(),
    formFieldClasses: collectFormFieldClassesFromTsx(allTsx),
  };

  const cssResults = targetCss.map((f) => auditCssFile(f, ctx));
  const tsxResults = targetTsx.map((f) => auditTsxFile(f));

  const findings = [
    ...cssResults.flatMap((r) => r.findings),
    ...tsxResults.flatMap((r) => r.findings),
  ];

  const rulesBySeverity = new Map();
  for (const f of findings) {
    const prev = rulesBySeverity.get(f.rule);
    if (f.severity === 'FAIL' || !prev) {
      rulesBySeverity.set(f.rule, f.severity);
    }
  }

  const checks = CHECK_CATALOG.map((c) => ({
    id: c.id,
    category: c.category,
    title: c.title,
    status: rulesBySeverity.get(c.id) ?? 'PASS',
  }));

  const failCount = findings.filter((f) => f.severity === 'FAIL').length;
  const warnCount = findings.filter((f) => f.severity === 'WARN').length;
  const passCount = checks.filter((c) => c.status === 'PASS').length;

  const shouldFail = failCount > 0 || (opts.strict && warnCount > 0);
  const exitCode = shouldFail ? 1 : 0;
  const status = failCount > 0 ? 'FAIL' : opts.strict && warnCount > 0 ? 'FAIL' : 'PASS';

  const metrics = collectVisualWeightMetrics(cssResults);
  const elapsedMs = Math.round(performance.now() - t0);

  const report = {
    tool: 'audit-ui-ux-perf',
    root: toPosixPath(APP_ROOT),
    scope: scopeLabel,
    elapsedMs,
    summary: {
      status,
      strict: opts.strict,
      exitCode,
      filesScanned: {
        css: targetCss.length,
        tsx: targetTsx.length,
      },
      counts: {
        pass: passCount,
        warn: warnCount,
        fail: failCount,
      },
      checksSummary: {
        total: checks.length,
        pass: passCount,
        warn: checks.filter((c) => c.status === 'WARN').length,
        fail: checks.filter((c) => c.status === 'FAIL').length,
      },
    },
    metrics,
    checks,
    findings,
  };

  if (opts.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    printHumanReport(report);
  }

  process.exit(exitCode);
}

main();
