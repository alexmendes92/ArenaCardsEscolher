import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const escolherDir = join(import.meta.dirname, '..', 'src', 'escolher');
const cssFiles = readdirSync(escolherDir)
  .filter((name) => name.endsWith('.css'))
  .sort();

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function splitDeclarations(body: string): Array<{ prop: string; value: string }> {
  const result: Array<{ prop: string; value: string }> = [];
  for (const raw of body.split(';')) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const colon = trimmed.indexOf(':');
    if (colon === -1) continue;
    const prop = trimmed.slice(0, colon).trim().toLowerCase();
    const value = trimmed.slice(colon + 1).trim();
    result.push({ prop, value });
  }
  return result;
}

type RuleBlock = { selector: string; body: string };

function extractRules(css: string): RuleBlock[] {
  const clean = stripComments(css);
  const rules: RuleBlock[] = [];

  function walk(input: string, start: number, stopAtClose: boolean): number {
    let i = start;
    let headerStart = start;
    while (i < input.length) {
      const ch = input[i];
      if (stopAtClose && ch === '}') {
        return i + 1;
      }
      if (ch === '{') {
        const header = input.slice(headerStart, i).trim();
        if (header.startsWith('@media') || header.startsWith('@supports')) {
          i = walk(input, i + 1, true);
          headerStart = i;
          continue;
        }
        if (header.startsWith('@')) {
          let depth = 1;
          i += 1;
          while (i < input.length && depth > 0) {
            if (input[i] === '{') depth += 1;
            else if (input[i] === '}') depth -= 1;
            i += 1;
          }
          headerStart = i;
          continue;
        }
        const blockStart = i + 1;
        let depth = 1;
        i += 1;
        while (i < input.length && depth > 0) {
          if (input[i] === '{') depth += 1;
          else if (input[i] === '}') depth -= 1;
          i += 1;
        }
        const body = input.slice(blockStart, i - 1);
        rules.push({ selector: header, body });
        headerStart = i;
        continue;
      }
      if (ch === ';' && !stopAtClose) {
        headerStart = i + 1;
      } else if (ch === ';') {
        const pending = input.slice(headerStart, i);
        if (pending.trim().startsWith('@')) {
          headerStart = i + 1;
        }
      }
      i += 1;
    }
    return i;
  }

  walk(clean, 0, false);
  return rules;
}

function extractKeyframes(css: string): Array<{ name: string; props: string[] }> {
  const clean = stripComments(css);
  const found: Array<{ name: string; props: string[] }> = [];
  const pattern = /@keyframes\s+([a-zA-Z0-9_-]+)\s*\{/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(clean)) !== null) {
    const name = match[1];
    let i = match.index + match[0].length;
    let depth = 1;
    let frameStart = -1;
    const props: string[] = [];

    while (i < clean.length && depth > 0) {
      const ch = clean[i];
      if (ch === '{') {
        depth += 1;
        if (depth === 2) frameStart = i + 1;
      } else if (ch === '}') {
        if (depth === 2 && frameStart !== -1) {
          const frameBody = clean.slice(frameStart, i);
          for (const decl of splitDeclarations(frameBody)) {
            props.push(decl.prop);
          }
          frameStart = -1;
        }
        depth -= 1;
      }
      i += 1;
    }
    found.push({ name, props });
  }

  return found;
}

test('zero animações infinitas em estado ocioso', () => {
  const violations: string[] = [];

  for (const file of cssFiles) {
    const content = readFileSync(join(escolherDir, file), 'utf8');
    for (const rule of extractRules(content)) {
      for (const { prop, value } of splitDeclarations(rule.body)) {
        if ((prop === 'animation' || prop === 'animation-iteration-count') && /\binfinite\b/i.test(value)) {
          if (!rule.selector.includes('[aria-busy="true"]')) {
            violations.push(`${file} -> ${rule.selector} { ${prop}: ${value} }`);
          }
        }
      }
    }
  }

  assert.deepEqual(violations, []);
});

test('zero transições de propriedades geométricas de layout ou box-shadow', () => {
  const forbiddenProps = /(?<![-\w])(all|width|inline-size|height|block-size|top|left|right|bottom|inset|margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|box-shadow)(?![-\w])/i;
  const violations: string[] = [];

  for (const file of cssFiles) {
    const content = readFileSync(join(escolherDir, file), 'utf8');
    for (const rule of extractRules(content)) {
      for (const { prop, value } of splitDeclarations(rule.body)) {
        if (prop === 'transition' || prop === 'transition-property') {
          const hit = value.match(forbiddenProps);
          if (hit) {
            violations.push(`${file} -> ${rule.selector} { ${prop}: ${value} } (proibido: ${hit[1]})`);
          }
        }
      }
    }
  }

  assert.deepEqual(violations, []);
});

test('todos os @keyframes animam exclusivamente transform e opacity', () => {
  const allowed = new Set(['transform', 'opacity']);
  const violations: string[] = [];

  for (const file of cssFiles) {
    const content = readFileSync(join(escolherDir, file), 'utf8');
    for (const kf of extractKeyframes(content)) {
      for (const prop of kf.props) {
        if (!allowed.has(prop)) {
          violations.push(`${file} -> @keyframes ${kf.name} anima "${prop}"`);
        }
      }
    }
  }

  assert.deepEqual(violations, []);
});

test('zero blur/backdrop-filter decorativo, zero confete DOM e prefers-reduced-motion global ativo', () => {
  const blurViolations: string[] = [];
  for (const file of cssFiles) {
    const content = stripComments(readFileSync(join(escolherDir, file), 'utf8'));
    if (/filter\s*:[^;}]*blur\(/i.test(content)) {
      blurViolations.push(`${file}: usa filter blur()`);
    }
    if (/(?:-webkit-)?backdrop-filter\s*:/i.test(content)) {
      blurViolations.push(`${file}: usa backdrop-filter`);
    }
  }
  assert.deepEqual(blurViolations, []);

  const sendCss = stripComments(readFileSync(join(escolherDir, 'send.css'), 'utf8'));
  const sendHeroTsx = readFileSync(join(escolherDir, 'OrderConfirmation.tsx'), 'utf8');
  const styleCss = stripComments(readFileSync(join(escolherDir, 'style.css'), 'utf8'));

  assert.equal(sendCss.includes('.send-confetti'), false, 'send.css não deve manter .send-confetti');
  assert.equal(sendHeroTsx.includes('send-confetti'), false, 'OrderConfirmation.tsx não deve renderizar .send-confetti');

  assert.match(styleCss, /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/);
  assert.match(styleCss, /animation\s*:\s*none\s*!important/);
  assert.match(styleCss, /transition\s*:\s*none\s*!important/);
});

function parseTimeMs(token: string): number | null {
  const m = token.trim().match(/^(\d*\.?\d+)(ms|s)$/i);
  if (!m) return null;
  const num = Number(m[1]);
  return m[2].toLowerCase() === 's' ? num * 1000 : num;
}

function parseAnimationTotalMs(value: string): { name: string; durationMs: number; totalMs: number } | null {
  const clean = value.replace(/!important/gi, '').trim();
  if (!clean || /^none$/i.test(clean)) return null;

  // Extrai calc(base + var(--i, 0) * step) assumindo pior caso i = 4 (FAN_LIMIT = 5).
  let delayFromCalc = 0;
  const withoutCalc = clean.replace(
    /calc\(\s*([\d.]+(?:ms|s))\s*\+\s*var\(--i,\s*0\)\s*\*\s*([\d.]+(?:ms|s))\s*\)/gi,
    (_m, baseStr: string, stepStr: string) => {
      delayFromCalc = (parseTimeMs(baseStr) ?? 0) + 4 * (parseTimeMs(stepStr) ?? 0);
      return '';
    },
  );

  // Remove cubic-bezier(...) para não confundir tokens.
  const tokens = withoutCalc
    .replace(/cubic-bezier\([^)]*\)/gi, '')
    .split(/\s+/)
    .filter(Boolean);

  const times: number[] = [];
  let name = '';
  const keywords = new Set([
    'ease', 'ease-in', 'ease-out', 'ease-in-out', 'linear',
    'both', 'forwards', 'backwards', 'none', 'normal', 'reverse', 'alternate',
    'infinite', 'running', 'paused',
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

test('orçamento de duração de animações (<= 200ms repetitivas, <= 600ms total)', () => {
  const repetitiveNames = new Set(['sticker-paste', 'sticker-flap-seal', 'pop', 'score-up', 'score-down']);
  const violations: string[] = [];

  for (const file of cssFiles) {
    const content = readFileSync(join(escolherDir, file), 'utf8');
    for (const rule of extractRules(content)) {
      if (rule.selector.includes('[aria-busy="true"]')) continue;
      for (const { prop, value } of splitDeclarations(rule.body)) {
        if (prop !== 'animation') continue;
        const parsed = parseAnimationTotalMs(value);
        if (!parsed) continue;
        if (repetitiveNames.has(parsed.name) && parsed.durationMs > 200) {
          violations.push(`${file} -> ${rule.selector}: ${parsed.name} excede 200ms (${parsed.durationMs}ms)`);
        }
        if (parsed.totalMs > 600) {
          violations.push(`${file} -> ${rule.selector}: ${parsed.name} excede 600ms (${parsed.totalMs}ms)`);
        }
      }
    }
  }

  assert.deepEqual(violations, []);
});

test('Colar o Cromo e foil-sweep restritos à transição data-just-selected e pílula do topo mascarada', () => {
  const violations: string[] = [];
  const transitionOnly = /\b(sticker-paste|sticker-flap-seal|foil-sweep)\b/;

  for (const file of cssFiles) {
    const content = readFileSync(join(escolherDir, file), 'utf8');
    for (const rule of extractRules(content)) {
      for (const { prop, value } of splitDeclarations(rule.body)) {
        if (prop === 'animation' && transitionOnly.test(value)) {
          if (!rule.selector.includes('[data-just-selected="true"]')) {
            violations.push(`${file} -> ${rule.selector} anima ${value} sem [data-just-selected="true"]`);
          }
        }
      }
    }
  }

  const styleCss = readFileSync(join(escolherDir, 'style.css'), 'utf8');
  const styleRules = extractRules(styleCss);
  const topPill = styleRules.find((r) => r.selector === '.top-list b');
  assert.ok(topPill, '.top-list b deve existir em style.css');
  assert.match(topPill.body, /overflow\s*:\s*hidden/i, '.top-list b deve mascarar o dígito com overflow: hidden');

  const topPillDirectScore = styleRules.filter(
    (r) => r.selector.startsWith('.top-list b[data-dir'),
  );
  assert.deepEqual(
    topPillDirectScore.map((r) => r.selector),
    [],
    '.top-list b não deve animar data-dir na pílula inteira (use .score-digit interno)',
  );

  assert.deepEqual(violations, []);
});
