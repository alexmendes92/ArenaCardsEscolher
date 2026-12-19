import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { AlertTriangle, ArrowRight, Check, LoaderCircle, RotateCcw, Save, X } from 'lucide-react';
import type { CatalogItemRecord, PriceRuleWithStats, PricingStatus } from '../../server/db/types';
import { centsToInput, formatCents, parseInputToCents } from './api';

const STATUS_LABEL: Record<PricingStatus, string> = {
  priced: 'Com preço',
  quote_only: 'Sob consulta',
};

export function formatInt(value: number): string {
  return value.toLocaleString('pt-BR');
}

function stripEditionPrefix(label: string): string {
  return label.replace(/^Copa \d{4}\s*·\s*/, '');
}

function previewMargin(priceRaw: string, costRaw: string): number | null {
  try {
    const price = parseInputToCents(priceRaw);
    const cost = parseInputToCents(costRaw);
    if (price === null || price <= 0 || cost === null) return null;
    return Math.round(((price - cost) / price) * 1000) / 10;
  } catch {
    return null;
  }
}

function MarginHint({ value }: { value: number | null }) {
  if (value === null) return null;
  const tone = value < 20 ? 'is-low' : '';
  return <span className={'admin-margin ' + tone}>Margem {value.toFixed(1).replace('.', ',')}%</span>;
}

interface DiffLine {
  label: string;
  before: string;
  after: string;
}

/** Faixa de confirmação prévia: descreve antes → depois e o impacto antes de gravar. */
export function ConfirmPanel({
  title,
  lines,
  impact,
  busy,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  lines: DiffLine[];
  impact?: ReactNode;
  busy: boolean;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const descId = useId();
  const confirmRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    confirmRef.current?.focus();
  }, []);

  function cancel() {
    onCancel();
    requestAnimationFrame(() => {
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    });
  }

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && !busy) {
      event.stopPropagation();
      cancel();
    }
  }

  const hasDesc = lines.length > 0 || Boolean(impact);

  return (
    <div
      className="admin-confirm"
      role="alertdialog"
      aria-label={title}
      aria-describedby={hasDesc ? descId : undefined}
      onKeyDown={handleKey}
    >
      <div className="admin-confirm-body">
        <strong className="admin-confirm-title">
          <AlertTriangle size={16} aria-hidden="true" /> {title}
        </strong>
        {hasDesc && (
          <div id={descId}>
            {lines.length > 0 && (
              <ul className="admin-diff">
                {lines.map((line) => (
                  <li key={line.label}>
                    <span className="admin-diff-label">{line.label}</span>
                    <span className="admin-diff-before">{line.before}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                    <span className="sr-only">para</span>
                    <span className="admin-diff-after">{line.after}</span>
                  </li>
                ))}
              </ul>
            )}
            {impact && <p className="admin-confirm-impact">{impact}</p>}
          </div>
        )}
      </div>
      <div className="admin-confirm-actions">
        <button
          ref={confirmRef}
          type="button"
          className="admin-btn is-forest"
          disabled={busy}
          aria-busy={busy || undefined}
          onClick={onConfirm}
        >
          {busy ? <LoaderCircle size={16} aria-hidden="true" className="admin-spin" /> : <Check size={16} aria-hidden="true" />}
          {busy ? 'Gravando…' : confirmLabel}
        </button>
        <button type="button" className="admin-btn" disabled={busy} onClick={cancel}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function useSavedFlash(): [boolean, () => void] {
  const [saved, setSaved] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = useCallback(() => {
    setSaved(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), 2600);
  }, []);
  return [saved, flash];
}

interface RuleDraft {
  priceCents: number;
  compareAtCents: number | null;
  costCents: number | null;
}

export function RuleEditorRow({
  rule,
  onSave,
  onError,
}: {
  rule: PriceRuleWithStats;
  onSave: (
    ruleId: number,
    payload: { priceCents: number; compareAtCents: number | null; costCents: number | null; reason: string },
  ) => Promise<boolean>;
  onError: (message: string) => void;
}) {
  const [price, setPrice] = useState(() => centsToInput(rule.priceCents));
  const [compareAt, setCompareAt] = useState(() => centsToInput(rule.compareAtCents));
  const [cost, setCost] = useState(() => centsToInput(rule.costCents));
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<RuleDraft | null>(null);
  const [saved, flashSaved] = useSavedFlash();

  useEffect(() => {
    setPrice(centsToInput(rule.priceCents));
    setCompareAt(centsToInput(rule.compareAtCents));
    setCost(centsToInput(rule.costCents));
  }, [rule.priceCents, rule.compareAtCents, rule.costCents]);

  const priceDirty = price !== centsToInput(rule.priceCents);
  const compareDirty = compareAt !== centsToInput(rule.compareAtCents);
  const costDirty = cost !== centsToInput(rule.costCents);
  const dirty = priceDirty || compareDirty || costDirty;

  function requestSave() {
    try {
      const priceCents = parseInputToCents(price);
      if (priceCents === null || priceCents <= 0) {
        throw new Error('Informe um preço de venda positivo.');
      }
      setPending({
        priceCents,
        compareAtCents: parseInputToCents(compareAt),
        costCents: parseInputToCents(cost),
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao validar os valores da regra.');
    }
  }

  function discard() {
    setPrice(centsToInput(rule.priceCents));
    setCompareAt(centsToInput(rule.compareAtCents));
    setCost(centsToInput(rule.costCents));
  }

  async function confirmSave() {
    if (!pending) return;
    setSaving(true);
    try {
      const ok = await onSave(rule.id, { ...pending, reason: `Reajuste na regra ${rule.code}` });
      if (ok) {
        setPending(null);
        flashSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  const diff: DiffLine[] = [];
  if (pending) {
    if (pending.priceCents !== rule.priceCents) {
      diff.push({ label: 'Venda', before: formatCents(rule.priceCents), after: formatCents(pending.priceCents) });
    }
    if (pending.compareAtCents !== rule.compareAtCents) {
      diff.push({ label: 'De/por', before: formatCents(rule.compareAtCents), after: formatCents(pending.compareAtCents) });
    }
    if (pending.costCents !== rule.costCents) {
      diff.push({ label: 'Custo', before: formatCents(rule.costCents), after: formatCents(pending.costCents) });
    }
  }

  const coverage = rule.totalItems > 0 ? rule.inheritedItems / rule.totalItems : 0;

  return (
    <>
      <tr className={pending ? 'is-pending' : dirty ? 'is-dirty' : undefined}>
        <td className="cell-main" data-label="Regra">
          <strong>{stripEditionPrefix(rule.label)}</strong>
          <span className="admin-sub admin-code">{rule.code}</span>
        </td>
        <td className="cell-coverage" data-label="Cobertura">
          <span className="admin-num">
            <b>{formatInt(rule.inheritedItems)}</b>/{formatInt(rule.totalItems)} herdam
          </span>
          <span className="admin-bar" aria-hidden="true">
            <span style={{ width: `${Math.round(coverage * 100)}%` }} />
          </span>
          {rule.overriddenItems > 0 && (
            <span className="admin-sub is-info">{formatInt(rule.overriddenItems)} com preço próprio</span>
          )}
        </td>
        <td className="cell-input" data-label="Venda (R$)">
          <input
            className={'admin-input is-num' + (priceDirty ? ' is-dirty' : '')}
            aria-label={`Preço venda ${rule.label}`}
            inputMode="decimal"
            autoComplete="off"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0,00"
          />
          <MarginHint value={previewMargin(price, cost)} />
        </td>
        <td className="cell-input" data-label="De/por (R$)">
          <input
            className={'admin-input is-num' + (compareDirty ? ' is-dirty' : '')}
            aria-label={`Preço de/por ${rule.label}`}
            inputMode="decimal"
            autoComplete="off"
            value={compareAt}
            onChange={(e) => setCompareAt(e.target.value)}
            placeholder="Opcional"
          />
        </td>
        <td className="cell-input" data-label="Custo (R$)">
          <input
            className={'admin-input is-num' + (costDirty ? ' is-dirty' : '')}
            aria-label={`Custo privado ${rule.label}`}
            inputMode="decimal"
            autoComplete="off"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder="Privado"
          />
        </td>
        <td className="cell-action">
          <div className="admin-row-actions">
            <button
              type="button"
              className={'admin-btn ' + (saved && !dirty ? 'is-saved' : 'is-primary')}
              disabled={!dirty || saving || pending !== null}
              onClick={requestSave}
            >
              {saved && !dirty ? <Check size={16} aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
              {saved && !dirty ? 'Salvo' : 'Salvar'}
            </button>
            {dirty && !pending && (
              <button
                type="button"
                className="admin-btn is-icon"
                aria-label={`Descartar alterações em ${rule.label}`}
                title="Descartar alterações"
                onClick={discard}
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </td>
      </tr>
      {pending && (
        <tr className="admin-confirm-row">
          <td colSpan={6}>
            <ConfirmPanel
              title={`Confirmar reajuste da regra ${rule.code}?`}
              lines={diff}
              impact={
                <>
                  Afeta <b>{formatInt(rule.inheritedItems)}</b> item(ns) que herdam esta regra.
                  {rule.overriddenItems > 0 && ` ${formatInt(rule.overriddenItems)} com preço próprio não mudam.`}
                </>
              }
              busy={saving}
              confirmLabel="Confirmar reajuste"
              onConfirm={() => void confirmSave()}
              onCancel={() => setPending(null)}
            />
          </td>
        </tr>
      )}
    </>
  );
}

interface ItemPayload {
  overridePriceCents: number | null;
  overrideCompareAtCents: number | null;
  overrideCostCents: number | null;
  pricingStatus: PricingStatus;
  reason: string;
}

export function ItemEditorRow({
  item,
  onSave,
  onError,
}: {
  item: CatalogItemRecord;
  onSave: (id: string, payload: ItemPayload) => Promise<boolean>;
  onError: (message: string) => void;
}) {
  const [price, setPrice] = useState(() => centsToInput(item.overridePriceCents));
  const [compareAt, setCompareAt] = useState(() => centsToInput(item.overrideCompareAtCents));
  const [cost, setCost] = useState(() => centsToInput(item.overrideCostCents));
  const [status, setStatus] = useState<PricingStatus>(item.pricingStatus);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<{ payload: ItemPayload; clear: boolean } | null>(null);
  const [saved, flashSaved] = useSavedFlash();

  useEffect(() => {
    setPrice(centsToInput(item.overridePriceCents));
    setCompareAt(centsToInput(item.overrideCompareAtCents));
    setCost(centsToInput(item.overrideCostCents));
    setStatus(item.pricingStatus);
  }, [
    item.overridePriceCents,
    item.overrideCompareAtCents,
    item.overrideCostCents,
    item.pricingStatus,
  ]);

  const priceDirty = price !== centsToInput(item.overridePriceCents);
  const compareDirty = compareAt !== centsToInput(item.overrideCompareAtCents);
  const costDirty = cost !== centsToInput(item.overrideCostCents);
  const statusDirty = status !== item.pricingStatus;
  const dirty = priceDirty || compareDirty || costDirty || statusDirty;

  const hasOverride =
    item.overridePriceCents !== null ||
    item.overrideCompareAtCents !== null ||
    item.overrideCostCents !== null;

  function requestSave(clearOverride: boolean) {
    try {
      const payload: ItemPayload = {
        overridePriceCents: clearOverride ? null : parseInputToCents(price),
        overrideCompareAtCents: clearOverride ? null : parseInputToCents(compareAt),
        overrideCostCents: clearOverride ? null : parseInputToCents(cost),
        pricingStatus: clearOverride ? 'priced' : status,
        reason: clearOverride ? `Voltou para regra ${item.ruleCode}` : `Ajuste manual em ${item.id}`,
      };
      setPending({ payload, clear: clearOverride });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Erro ao validar os valores do item.');
    }
  }

  async function confirmSave() {
    if (!pending) return;
    setSaving(true);
    try {
      const ok = await onSave(item.id, pending.payload);
      if (ok) {
        setPending(null);
        flashSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  function inheritLabel(own: number | null, ruleValue: number | null): string {
    return own === null ? `herda ${formatCents(ruleValue)}` : formatCents(own);
  }

  const diff: DiffLine[] = [];
  if (pending) {
    const p = pending.payload;
    if (p.overridePriceCents !== item.overridePriceCents) {
      diff.push({
        label: 'Venda',
        before: inheritLabel(item.overridePriceCents, item.rulePriceCents),
        after: inheritLabel(p.overridePriceCents, item.rulePriceCents),
      });
    }
    if (p.overrideCompareAtCents !== item.overrideCompareAtCents) {
      diff.push({
        label: 'De/por',
        before: inheritLabel(item.overrideCompareAtCents, item.ruleCompareAtCents),
        after: inheritLabel(p.overrideCompareAtCents, item.ruleCompareAtCents),
      });
    }
    if (p.overrideCostCents !== item.overrideCostCents) {
      diff.push({
        label: 'Custo',
        before: inheritLabel(item.overrideCostCents, item.ruleCostCents),
        after: inheritLabel(p.overrideCostCents, item.ruleCostCents),
      });
    }
    if (p.pricingStatus !== item.pricingStatus) {
      diff.push({ label: 'Status', before: STATUS_LABEL[item.pricingStatus], after: STATUS_LABEL[p.pricingStatus] });
    }
  }

  return (
    <>
      <tr className={pending ? 'is-pending' : dirty ? 'is-dirty' : undefined}>
        <td className="cell-main" data-label="Item">
          <strong className="admin-code">{item.code}</strong> <span className="admin-item-name">{item.name}</span>
          <span className="admin-sub">
            Copa {item.edition} · regra <span className="admin-code">{item.ruleCode}</span> ({formatCents(item.rulePriceCents)})
          </span>
        </td>
        <td className="cell-effective admin-num" data-label="Preço efetivo">
          {item.pricingStatus === 'quote_only' ? (
            <span className="admin-pill is-quote">Sob consulta</span>
          ) : (
            <strong>{formatCents(item.effectivePriceCents)}</strong>
          )}
          {item.marginPercent !== null && (
            <MarginHint value={item.marginPercent} />
          )}
          {hasOverride && <span className="admin-pill is-override">Preço próprio</span>}
        </td>
        <td className="cell-input" data-label="Venda (R$)">
          <input
            className={'admin-input is-num' + (priceDirty ? ' is-dirty' : '')}
            aria-label={`Override venda ${item.id}`}
            inputMode="decimal"
            autoComplete="off"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder={centsToInput(item.rulePriceCents)}
          />
        </td>
        <td className="cell-input" data-label="De/por (R$)">
          <input
            className={'admin-input is-num' + (compareDirty ? ' is-dirty' : '')}
            aria-label={`Override de/por ${item.id}`}
            inputMode="decimal"
            autoComplete="off"
            value={compareAt}
            onChange={(e) => setCompareAt(e.target.value)}
            placeholder="De/por"
          />
        </td>
        <td className="cell-input" data-label="Custo (R$)">
          <input
            className={'admin-input is-num' + (costDirty ? ' is-dirty' : '')}
            aria-label={`Override custo ${item.id}`}
            inputMode="decimal"
            autoComplete="off"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder="Custo"
          />
        </td>
        <td className="cell-status" data-label="Status">
          <select
            className={'admin-select' + (statusDirty ? ' is-dirty' : '')}
            aria-label={`Status comercial ${item.id}`}
            value={status}
            onChange={(e) => setStatus(e.target.value as PricingStatus)}
          >
            <option value="priced">Com preço</option>
            <option value="quote_only">Sob consulta</option>
          </select>
        </td>
        <td className="cell-action">
          <div className="admin-row-actions">
            <button
              type="button"
              className={'admin-btn ' + (saved && !dirty ? 'is-saved' : 'is-primary')}
              disabled={!dirty || saving || pending !== null}
              onClick={() => requestSave(false)}
            >
              {saved && !dirty ? <Check size={15} aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
              {saved && !dirty ? 'Salvo' : 'Salvar'}
            </button>
            {hasOverride && (
              <button
                type="button"
                className="admin-btn is-icon"
                title="Limpar override e herdar da regra"
                aria-label={`Limpar override de ${item.id} e herdar da regra`}
                disabled={saving || pending !== null}
                onClick={() => requestSave(true)}
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </td>
      </tr>
      {pending && (
        <tr className="admin-confirm-row">
          <td colSpan={7}>
            <ConfirmPanel
              title={
                pending.clear
                  ? `Voltar ${item.code} para a regra ${item.ruleCode}?`
                  : `Confirmar ajuste em ${item.code}?`
              }
              lines={diff}
              impact={
                pending.clear
                  ? `Remove os valores próprios; o item passa a seguir ${item.ruleCode} (${formatCents(item.rulePriceCents)}).`
                  : 'Altera somente este item; a regra e os demais itens não mudam.'
              }
              busy={saving}
              confirmLabel={pending.clear ? 'Voltar para a regra' : 'Confirmar ajuste'}
              onConfirm={() => void confirmSave()}
              onCancel={() => setPending(null)}
            />
          </td>
        </tr>
      )}
    </>
  );
}
