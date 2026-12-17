import type { StickerItem, CopaEdition, LegendRarity } from '../types/sticker';
import { findStickerByCode } from '../data/index';
import { RARITY_PRICING } from '../data/legends-catalog';

export interface ParsedItem {
  sticker: StickerItem;
  quantity: number;
  originalToken: string;
  rarity?: LegendRarity;
  unitPrice?: number;
}

export interface ParseResult {
  items: ParsedItem[];
  unrecognized: string[];
  totalQuantity: number;
}

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  BRASIL: 'BRA',
  BRAZIL: 'BRA',
  ARGENTINA: 'ARG',
  FRANCA: 'FRA',
  FRANÇA: 'FRA',
  ALEMANHA: 'GER',
  GERMANY: 'GER',
  ESPANHA: 'ESP',
  SPAIN: 'ESP',
  PORTUGAL: 'POR',
  INGLATERRA: 'ENG',
  ENGLAND: 'ENG',
  HOLANDA: 'NED',
  NETHERLANDS: 'NED',
  PAISESBAIXOS: 'NED',
  BELGICA: 'BEL',
  BÉLGICA: 'BEL',
  ITALIA: 'ITA',
  ITÁLIA: 'ITA',
  CROACIA: 'CRO',
  CROÁCIA: 'CRO',
  URUGUAI: 'URU',
  URUGUAY: 'URU',
  MEXICO: 'MEX',
  MÉXICO: 'MEX',
  ESTADOSUNIDOS: 'USA',
  EUA: 'USA',
  CANADA: 'CAN',
  CANADÁ: 'CAN',
  JAPAO: 'JPN',
  JAPÃO: 'JPN',
  COREIA: 'KOR',
  COREIADOSUL: 'KOR',
  MARROCOS: 'MAR',
  SENEGAL: 'SEN',
  COLOMBIA: 'COL',
  COLÔMBIA: 'COL',
  EQUADOR: 'ECU',
  SUECIA: 'SWE',
  SUÉCIA: 'SWE',
  SUICA: 'SUI',
  SUÍÇA: 'SUI',
  TURQUIA: 'TUR',
  NORUEGA: 'NOR',
  EGITO: 'EGY',
  GANA: 'GHA',
  CATAR: 'QAT',
  QATAR: 'QAT',
  ARABIA: 'KSA',
  ARÁBIA: 'KSA',
  ARABIASAUDITA: 'KSA',
  CHILE: 'CHI',
  PARAGUAI: 'PAR',
  AUSTRALIA: 'AUS',
  AUSTRÁLIA: 'AUS',
  HAITI: 'HAI',
  ESCOCIA: 'SCO',
  ESCÓCIA: 'SCO',
  CURACAO: 'CUW',
  CURAÇAO: 'CUW',
  CURAÇAU: 'CUW',
  COSTADOMARFIM: 'CIV',
  TUNISIA: 'TUN',
  TUNÍSIA: 'TUN',
  NOVAZELANDIA: 'NZL',
  NOVAZELÂNDIA: 'NZL',
  CABOVERDE: 'CPV',
  IRAQUE: 'IRQ',
  ARGELIA: 'ALG',
  ARGÉLIA: 'ALG',
  AUSTRIA: 'AUT',
  ÁUSTRIA: 'AUT',
  JORDANIA: 'JOR',
  JORDÂNIA: 'JOR',
  CONGO: 'COD',
  RDCONGO: 'COD',
  UZBEQUISTAO: 'UZB',
  UZBEQUISTÃO: 'UZB',
  PANAMA: 'PAN',
  PANAMÁ: 'PAN',
  BOSNIA: 'BIH',
  BÓSNIA: 'BIH',
  TCHEQUIA: 'CZE',
  TCHÉQUIA: 'CZE',
  REPUBLICATCHECA: 'CZE',
  AFRICADOSUL: 'RSA',
  ÁFRICADOSUL: 'RSA',
};

const SUPERSTAR_ALIASES: Record<string, { code2026: string; legendCode2026?: string; code2022: string; legendCode2022?: string }> = {
  MESSI: { code2026: 'ARG17', legendCode2026: 'LM', code2022: 'ARG20', legendCode2022: 'EXTRA01' },
  LIONELMESSI: { code2026: 'ARG17', legendCode2026: 'LM', code2022: 'ARG20', legendCode2022: 'EXTRA01' },
  CR7: { code2026: 'POR15', legendCode2026: 'CR', code2022: 'POR18', legendCode2022: 'EXTRA02' },
  CRISTIANO: { code2026: 'POR15', legendCode2026: 'CR', code2022: 'POR18', legendCode2022: 'EXTRA02' },
  CRISTIANORONALDO: { code2026: 'POR15', legendCode2026: 'CR', code2022: 'POR18', legendCode2022: 'EXTRA02' },
  VINI: { code2026: 'BRA14', legendCode2026: 'VJ', code2022: 'BRA20' },
  VINIJR: { code2026: 'BRA14', legendCode2026: 'VJ', code2022: 'BRA20' },
  VINICIUS: { code2026: 'BRA14', legendCode2026: 'VJ', code2022: 'BRA20' },
  VINICIUSJR: { code2026: 'BRA14', legendCode2026: 'VJ', code2022: 'BRA20' },
  VINICIUSJUNIOR: { code2026: 'BRA14', legendCode2026: 'VJ', code2022: 'BRA20' },
  NEYMAR: { code2026: 'BRA17', code2022: 'BRA17', legendCode2022: 'EXTRA03' },
  NEYMARJR: { code2026: 'BRA17', code2022: 'BRA17', legendCode2022: 'EXTRA03' },
  MBAPPE: { code2026: 'FRA20', legendCode2026: 'KM', code2022: 'FRA20', legendCode2022: 'EXTRA04' },
  KYLIANMBAPPE: { code2026: 'FRA20', legendCode2026: 'KM', code2022: 'FRA20', legendCode2022: 'EXTRA04' },
  HAALAND: { code2026: 'NOR15', legendCode2026: 'EH', code2022: 'NOR15' },
  ERLINGHAALAND: { code2026: 'NOR15', legendCode2026: 'EH', code2022: 'NOR15' },
  YAMAL: { code2026: 'ESP15', legendCode2026: 'LY', code2022: 'ESP15' },
  LAMINEYAMAL: { code2026: 'ESP15', legendCode2026: 'LY', code2022: 'ESP15' },
  LAMINE: { code2026: 'ESP15', legendCode2026: 'LY', code2022: 'ESP15' },
  BELLINGHAM: { code2026: 'ENG11', legendCode2026: 'JB', code2022: 'ENG11', legendCode2022: 'EXTRA15' },
  JUDEBELLINGHAM: { code2026: 'ENG11', legendCode2026: 'JB', code2022: 'ENG11', legendCode2022: 'EXTRA15' },
  SALAH: { code2026: 'EGY17', legendCode2026: 'MS', code2022: 'EGY17' },
  MOHAMEDSALAH: { code2026: 'EGY17', legendCode2026: 'MS', code2022: 'EGY17' },
  WIRTZ: { code2026: 'GER11', legendCode2026: 'FW', code2022: 'GER11' },
  FLORIANWIRTZ: { code2026: 'GER11', legendCode2026: 'FW', code2022: 'GER11' },
  MODRIC: { code2026: 'CRO15', legendCode2026: 'LMO', code2022: 'CRO17', legendCode2022: 'EXTRA05' },
  LUKAMODRIC: { code2026: 'CRO15', legendCode2026: 'LMO', code2022: 'CRO17', legendCode2022: 'EXTRA05' },
  KANE: { code2026: 'ENG18', code2022: 'ENG19' },
  HARRYKANE: { code2026: 'ENG18', code2022: 'ENG19' },
  DEBRUYNE: { code2026: 'BEL14', code2022: 'BEL14', legendCode2022: 'EXTRA07' },
  ESTEVAO: { code2026: 'BRA20', code2022: 'BRA20' },
  ESTÊVÃO: { code2026: 'BRA20', code2022: 'BRA20' },
  ALISSON: { code2026: 'BRA2', code2022: 'BRA2' },
};

const RARITY_MAP: Record<string, LegendRarity> = {
  OURO: 'ouro',
  GOLD: 'ouro',
  PRATA: 'prata',
  SILVER: 'prata',
  BRONZE: 'bronze',
  BORDO: 'bordo',
  BORDÔ: 'bordo',
  BURGUNDY: 'bordo',
  BASE: 'base',
};

const STOPWORDS = new Set([
  'E',
  'DE',
  'DO',
  'DA',
  'DOS',
  'DAS',
  'AS',
  'OS',
  'O',
  'A',
  'FIGURINHA',
  'FIGURINHAS',
  'CROMO',
  'CROMOS',
  'COPA',
  'NUMERO',
  'NÚMERO',
  'EXTRA',
  'EXTRAS',
  'STICKER',
  'STICKERS',
  'LEGEND',
  'LEGENDS',
  'ROOKIE',
  'ROOKIES',
  'OURO',
  'PRATA',
  'BRONZE',
  'BORDO',
  'BORDÔ',
  'BASE',
  'GOLD',
  'SILVER',
]);

function normalizeString(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

/**
 * Expande ranges numéricos como "BRA 10-14", "FWC 1 a 5", "BRA 1 ao 5"
 */
function expandTextRanges(text: string): string {
  let result = text;

  // Enumeração encadeada com 2+ hífens (ex: "FWC3-5-8" -> "FWC3 FWC5 FWC8"): não confundir com range.
  result = result.replace(
    /\b(EXTRA|[A-Z]{2,4})\s*0*(\d{1,2})((?:\s*-\s*0*\d{1,2}){2,})\b/gi,
    (_match, prefix: string, first: string, rest: string) => {
      const nums = [first, ...rest.split('-').map((s) => s.trim()).filter(Boolean)];
      return nums.map((n) => `${prefix}${Number.parseInt(n, 10)}`).join(' ');
    },
  );

  // Range prefixado: PREFIXO START (a|ate|ao|aos|-) END (ex: FWC 1 a 5, BRA 10-14, CC 1 a 4, EXTRA01-05)
  const rangePattern = /\b(EXTRA|[A-Z]{2,4})\s*0*(\d{1,2})\s*(?:A|ATE|ATÉ|AO|AOS|-)\s*0*(\d{1,2})\b/gi;
  result = result.replace(rangePattern, (_match, prefix, startStr, endStr) => {
    const start = Number.parseInt(startStr, 10);
    const end = Number.parseInt(endStr, 10);
    if (start <= end && end - start <= 30) {
      const expanded: string[] = [];
      for (let i = start; i <= end; i++) {
        expanded.push(`${prefix}${i}`);
      }
      return expanded.join(' ');
    }
    return _match;
  });

  return result;
}

export function parseStickerInput(rawText: string, edition: CopaEdition = '2026'): ParseResult {
  if (!rawText || !rawText.trim()) {
    return { items: [], unrecognized: [], totalQuantity: 0 };
  }

  // 1. Substituição prévia de nomes de países por códigos oficiais (ex: "Brasil" -> "BRA")
  let cleanInput = rawText;
  for (const [countryName, code] of Object.entries(COUNTRY_NAME_TO_CODE)) {
    const regex = new RegExp(`\\b${countryName}\\b`, 'gi');
    cleanInput = cleanInput.replace(regex, code);
  }

  // 1.2 Identificar e extrair exclusões explícitas ("sem BRA 1", "menos ARG 5", "sem 5")
  const exclusions = new Set<string>();
  const negativePattern = /\b(?:sem|menos|tirar?|remover?|excluir?|n[aã]o\s+quero)\s+([A-Za-z0-9\s,\-]+)/gi;
  let negMatch: RegExpExecArray | null;
  while ((negMatch = negativePattern.exec(cleanInput)) !== null) {
    const segment = negMatch[1];
    if (segment) {
      // Códigos com prefixo (ex: BRA 5, FWC 2, EXTRA01)
      const codes = segment.match(/\b(?:EXTRA|[A-Za-z]{2,4})\s*\d{1,2}\b/gi) || [];
      for (const c of codes) {
        exclusions.add(c.replace(/\s+/g, '').toUpperCase());
      }
      // Números avulsos quando precedidos por país no texto
      const bareNums = segment.match(/\b\d{1,2}\b/g) || [];
      const priorCountryMatch = cleanInput.slice(0, negMatch.index).match(/\b([A-Z]{2,4})\b/g);
      if (priorCountryMatch && priorCountryMatch.length > 0) {
        const lastPrefix = priorCountryMatch[priorCountryMatch.length - 1].toUpperCase();
        for (const num of bareNums) {
          exclusions.add(`${lastPrefix}${Number.parseInt(num, 10)}`);
        }
      }
    }
  }

  cleanInput = cleanInput.replace(negativePattern, ' ');

  // 1.8 Normalização de FW para FWC quando seguido por número (ex: "FW 01" -> "FWC1", "FW 1" -> "FWC1")
  cleanInput = cleanInput.replace(/\bFW\s*[:\-/]?\s*0*(\d{1,2})\b/gi, ' FWC$1 ');
  cleanInput = cleanInput.replace(/\bFW0*(\d{1,2})\b/gi, ' FWC$1 ');

  // 1.9 Normalização de zeros à esquerda em códigos (ex: "BRA 01" -> "BRA 1", "FWC 02" -> "FWC 2")
  cleanInput = cleanInput.replace(/\b([A-Za-z]{2,4})\s*0+(\d+)\b/g, '$1 $2');

  // 2. Normalizar e expandir ranges
  let processed = normalizeString(cleanInput);
  processed = expandTextRanges(processed);

  // 3. Normalizar variações de FWC 00 e Logo Panini
  processed = processed.replace(/\b(?:FWC\s*00|FWC\s*0|00|LOGO\s*PANINI|PANINI\s*LOGO)\b/gi, ' 00 ');

  // 4. Normalizar Coca-Cola (C 1..14 -> CC1..14 em 2026)
  if (edition === '2026') {
    processed = processed.replace(/\b(?:COCA|COCA-COLA|COCACOLA|CC|C)\s*[:\-/]?\s*0*(\d{1,2})\b/gi, ' CC$1 ');
  } else {
    processed = processed.replace(/\b(?:COCA|COCA-COLA|COCACOLA|C)\s*[:\-/]?\s*0*(\d{1,2})\b/gi, ' C$1 ');
  }

  // 4.5 Unificar multiplicadores (1..99, prefixados e sufixados) e rejeitar quantidades inválidas (0 ou >= 100)
  // sem degradar silenciosamente o item para 1 unidade.
  const MAX_MULTIPLIER = 99;
  const unrecognized: string[] = [];

  processed = processed.replace(
    /\b(0|\d{3,})\s*[X*]\s*((?:EXTRA|[A-Z]{1,4})\s*\d{1,2}|00|[A-Z]{2,20}(?:\s+(?:OURO|GOLD|PRATA|SILVER|BRONZE|BORDO|BASE))?)\b/g,
    (match) => {
      unrecognized.push(match.trim());
      return ' ';
    },
  );

  processed = processed.replace(
    /\b([A-Z]{2,20})\s+(OURO|GOLD|PRATA|SILVER|BRONZE|BORDO|BASE)\s*[X*]\s*(0|\d{3,})\b/g,
    (match) => {
      unrecognized.push(match.trim());
      return ' ';
    },
  );

  processed = processed.replace(
    /\b((?:EXTRA|[A-Z]{2,4})\s*\d{1,2}|00)\s*[X*]\s*(0|\d{3,})\b/g,
    (match) => {
      unrecognized.push(match.trim());
      return ' ';
    },
  );

  processed = processed.replace(
    /\b([A-Z]{2,20})\s+[X*]\s*(0|\d{3,})\b/g,
    (match, target: string) => {
      if (RARITY_MAP[target] || STOPWORDS.has(target)) return match;
      unrecognized.push(match.trim());
      return ' ';
    },
  );

  processed = processed.replace(
    /\b([A-Z]{2,20})\s+(OURO|GOLD|PRATA|SILVER|BRONZE|BORDO|BASE)\s*[X*]\s*([1-9]\d?)\b/g,
    (_m, target: string, rarity: string, qtyStr: string) => `${qtyStr}X${target} ${rarity}`,
  );

  processed = processed.replace(
    /\b((?:EXTRA|[A-Z]{2,4})\s*\d{1,2}|00)\s*[X*]\s*([1-9]\d?)\b/g,
    (_m, target: string, qtyStr: string) => `${qtyStr}X${target.replace(/\s+/g, '')}`,
  );

  processed = processed.replace(
    /\b([A-Z]{2,20})\s+[X*]\s*([1-9]\d?)\b/g,
    (match, target: string, qtyStr: string) => {
      if (RARITY_MAP[target] || STOPWORDS.has(target)) return match;
      return `${qtyStr}X${target}`;
    },
  );

  processed = processed.replace(
    /\b([1-9]\d?)\s*[X*]\s*(EXTRA|[A-Z]{1,4})\s*(\d{1,2})\b/g,
    (match, qtyStr: string, prefix: string, num: string) => {
      const qty = Number.parseInt(qtyStr, 10);
      return qty >= 1 && qty <= MAX_MULTIPLIER ? `${qty}X${prefix}${num}` : match;
    },
  );

  processed = processed.replace(
    /\b([1-9]\d?)\s*[X*]\s*([A-Z0-9]+)\b/g,
    (match, qtyStr: string, code: string) => {
      const qty = Number.parseInt(qtyStr, 10);
      return qty >= 1 && qty <= MAX_MULTIPLIER ? `${qty}X${code}` : match;
    },
  );

  // 5. Tokenizar mantendo conectores e contexto de país (pipe "|" separa blocos exportados por apps de álbum)
  const lines = processed.split(/[\n\r;|]+/);
  const quantitiesMap = new Map<string, { sticker: StickerItem; quantity: number; originalToken: string; rarity?: LegendRarity; unitPrice?: number }>();

  for (const line of lines) {
    if (!line.trim()) continue;

    // Detecta padrão de cabeçalho de país (ex: "BRA: 1 ao 5, 8, 10" ou "ARG - 1, 7, 10")
    const headerMatch = line.match(/^\s*([A-Z]{2,4})\s*[:\-]\s*(.+)$/);
    if (headerMatch) {
      const prefix = headerMatch[1].toUpperCase();
      let numbersPart = headerMatch[2];

      // Expande ranges bare no header (ex: "1 ao 5" -> "1 2 3 4 5")
      numbersPart = numbersPart.replace(/\b(\d{1,2})\s*(?:A|ATE|ATÉ|AO|AOS|-)\s*(\d{1,2})\b/gi, (_m, sStr, eStr) => {
        const s = Number.parseInt(sStr, 10);
        const e = Number.parseInt(eStr, 10);
        if (s <= e && e - s <= 30) {
          const arr: number[] = [];
          for (let k = s; k <= e; k++) arr.push(k);
          return arr.join(' ');
        }
        return _m;
      });

      const numbers = numbersPart.match(/\b\d{1,2}\b/g) || [];
      for (const n of numbers) {
        const fullCode = `${prefix}${Number.parseInt(n, 10)}`;
        if (exclusions.has(fullCode)) continue;
        const sticker = findStickerByCode(fullCode, edition);
        if (sticker) {
          const existing = quantitiesMap.get(sticker.id);
          if (existing) {
            existing.quantity += 1;
          } else {
            quantitiesMap.set(sticker.id, { sticker, quantity: 1, originalToken: fullCode });
          }
        }
      }
      continue;
    }

    // Processamento token por token na linha
    const tokens = line.split(/[,\s]+/).filter(Boolean);
    let activePrefix: string | null = null;
    let pendingRarity: LegendRarity | null = null;

    for (let i = 0; i < tokens.length; i++) {
      const rawToken = tokens[i].trim();
      const token = rawToken.replace(/^[([{"']+|[.,!?;:)\]}"']+$/g, '');
      if (!token) continue;

      // Detecta modificador de raridade (ex: "OURO", "BRONZE", "BORDO", "PRATA")
      if (RARITY_MAP[token]) {
        pendingRarity = RARITY_MAP[token];
        continue;
      }

      // Multiplicador prefixado (ex: "2X", "3X")
      let multiplier = 1;
      let evalToken = token;
      const multMatch = token.match(/^(\d{1,2})[X*](.+)$/i);
      if (multMatch) {
        multiplier = Number.parseInt(multMatch[1], 10);
        evalToken = multMatch[2];
      }

      // Craque especial direto (Messi, Vini Jr, Haaland, etc.)
      const superstar = SUPERSTAR_ALIASES[evalToken];
      if (superstar) {
        // Verifica se há raridade imediatamente seguinte (ex: "Messi Ouro")
        const nextToken = tokens[i + 1]?.trim();
        let targetRarity = pendingRarity;
        if (nextToken && RARITY_MAP[nextToken]) {
          targetRarity = RARITY_MAP[nextToken];
          i++; // consome o token de raridade
        }

        let targetCode = edition === '2026' ? superstar.code2026 : superstar.code2022;
        const legendCode = edition === '2026' ? superstar.legendCode2026 : superstar.legendCode2022;
        // Se tiver raridade e código legend específico na edição, usa o cromo Legend
        if (targetRarity && legendCode) {
          targetCode = legendCode;
        }

        if (!exclusions.has(targetCode)) {
          const sticker = findStickerByCode(targetCode, edition);
          if (sticker) {
            const itemRarity = targetRarity || (sticker.type === 'legend' ? (sticker.rarity ?? 'base') : undefined);
            const unitPrice = itemRarity && sticker.type === 'legend' ? RARITY_PRICING[itemRarity]?.price : sticker.basePrice;
            const mapKey = sticker.type === 'legend' && itemRarity ? `${sticker.id}:${itemRarity}` : sticker.id;
            const existing = quantitiesMap.get(mapKey);
            if (existing) {
              existing.quantity += multiplier;
              if (itemRarity) existing.rarity = itemRarity;
            } else {
              quantitiesMap.set(mapKey, {
                sticker,
                quantity: multiplier,
                originalToken: token,
                rarity: itemRarity,
                unitPrice,
              });
            }
            pendingRarity = null;
            continue;
          }
        }
      }

      // Código colado (ex: "BRA14", "ARG10", "FWC1", "FW1", "CC2", "EXTRA01", "00")
      const codeMatch = evalToken.match(/^(EXTRA|[A-Z]{2,4})(\d{1,2})$/i);
      if (codeMatch) {
        const prefix = codeMatch[1].toUpperCase();
        const num = Number.parseInt(codeMatch[2], 10);
        const fullCode = prefix === 'FW' ? `FWC${num}` : `${prefix}${num}`;
        activePrefix = prefix === 'FW' ? 'FWC' : prefix;

        if (exclusions.has(fullCode)) {
          pendingRarity = null;
          continue;
        }
        const sticker = findStickerByCode(fullCode, edition);
        if (sticker) {
          let targetRarity = pendingRarity;
          if (sticker.type === 'legend') {
            const nextToken = tokens[i + 1]?.trim();
            if (nextToken && RARITY_MAP[nextToken]) {
              targetRarity = RARITY_MAP[nextToken];
              i++;
            }
          }
          const itemRarity = targetRarity || (sticker.type === 'legend' ? (sticker.rarity ?? 'base') : undefined);
          const unitPrice = itemRarity && sticker.type === 'legend' ? RARITY_PRICING[itemRarity]?.price : sticker.basePrice;
          const mapKey = sticker.type === 'legend' && itemRarity ? `${sticker.id}:${itemRarity}` : sticker.id;
          const existing = quantitiesMap.get(mapKey);
          if (existing) {
            existing.quantity += multiplier;
            if (itemRarity) existing.rarity = itemRarity;
          } else {
            quantitiesMap.set(mapKey, {
              sticker,
              quantity: multiplier,
              originalToken: token,
              rarity: itemRarity,
              unitPrice,
            });
          }
          pendingRarity = null;
          continue;
        }
      }

      // Panini logo 00 isolado
      if (evalToken === '00' || evalToken === '0') {
        const sticker = findStickerByCode('00', edition);
        if (sticker) {
          const existing = quantitiesMap.get(sticker.id);
          if (existing) existing.quantity += multiplier;
          else quantitiesMap.set(sticker.id, { sticker, quantity: multiplier, originalToken: token });
          pendingRarity = null;
          continue;
        }
      }

      // Sigla isolada seguida pelo próximo token numérico (ex: "BRA" e depois "14" ou "FW" e depois "01")
      if (/^[A-Z]{2,4}$/.test(evalToken)) {
        activePrefix = evalToken === 'FW' ? 'FWC' : evalToken;
        const next = tokens[i + 1];
        if (next && /^\d{1,2}$/.test(next)) {
          const num = Number.parseInt(next, 10);
          const fullCode = `${activePrefix}${num}`;
          i++; // consome o token numérico
          if (exclusions.has(fullCode)) {
            pendingRarity = null;
            continue;
          }
          const sticker = findStickerByCode(fullCode, edition);
          if (sticker) {
            const itemRarity = pendingRarity || (sticker.type === 'legend' ? 'base' : undefined);
            const unitPrice = itemRarity && sticker.type === 'legend' ? RARITY_PRICING[itemRarity]?.price : sticker.basePrice;
            const mapKey = sticker.type === 'legend' && itemRarity ? `${sticker.id}:${itemRarity}` : sticker.id;
            const existing = quantitiesMap.get(mapKey);
            if (existing) {
              existing.quantity += multiplier;
              if (itemRarity) existing.rarity = itemRarity;
            } else {
              quantitiesMap.set(mapKey, {
                sticker,
                quantity: multiplier,
                originalToken: `${evalToken} ${next}`,
                rarity: itemRarity,
                unitPrice,
              });
            }
            pendingRarity = null;
            continue;
          }
        }
        // Se for cromo legend de código puro (ex: "LM", "CR", "VJ", "KM", "FW")
        const legendSticker = findStickerByCode(evalToken, edition);
        if (legendSticker && legendSticker.type === 'legend') {
          const nextToken = tokens[i + 1]?.trim();
          let targetRarity = pendingRarity;
          if (nextToken && RARITY_MAP[nextToken]) {
            targetRarity = RARITY_MAP[nextToken];
            i++;
          }
          const itemRarity = targetRarity || legendSticker.rarity || 'base';
          const unitPrice = RARITY_PRICING[itemRarity]?.price ?? legendSticker.basePrice;
          const mapKey = `${legendSticker.id}:${itemRarity}`;
          const existing = quantitiesMap.get(mapKey);
          if (existing) {
            existing.quantity += multiplier;
            existing.rarity = itemRarity;
          } else {
            quantitiesMap.set(mapKey, {
              sticker: legendSticker,
              quantity: multiplier,
              originalToken: evalToken,
              rarity: itemRarity,
              unitPrice,
            });
          }
          pendingRarity = null;
          continue;
        }
        continue;
      }

      // Número isolado se houver um activePrefix anterior (ex: "BRA 1 5 10")
      if (/^\d{1,2}$/.test(evalToken) && activePrefix) {
        const num = Number.parseInt(evalToken, 10);
        const fullCode = `${activePrefix}${num}`;
        if (exclusions.has(fullCode)) {
          pendingRarity = null;
          continue;
        }
        const sticker = findStickerByCode(fullCode, edition);
        if (sticker) {
          const existing = quantitiesMap.get(sticker.id);
          if (existing) existing.quantity += multiplier;
          else quantitiesMap.set(sticker.id, { sticker, quantity: multiplier, originalToken: fullCode });
          pendingRarity = null;
          continue;
        }
      }

      // Se for stopword ou raridade, ignora
      if (STOPWORDS.has(evalToken)) {
        continue;
      }

      // Não reconhecido
      if (evalToken.length >= 2) {
        unrecognized.push(evalToken);
      }
      pendingRarity = null;
    }
  }

  const items = Array.from(quantitiesMap.values());
  const totalQuantity = items.reduce((acc, curr) => acc + curr.quantity, 0);

  return {
    items,
    unrecognized: Array.from(new Set(unrecognized)),
    totalQuantity,
  };
}
