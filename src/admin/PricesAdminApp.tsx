import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  AlertTriangle, Check, Download, Eye, EyeOff, FileUp, History, Layers, LoaderCircle, LogOut,
  RotateCcw, Save, Search, ShieldCheck, Upload, X,
} from 'lucide-react';
import { ArenaCardsMark } from '../escolher/ArenaCardsMark';
import type {
  CatalogItemRecord,
  PriceChangeLogRecord,
  PriceRuleWithStats,
  PricingStatus,
} from '../../server/db/types';
import {
  adminApi,
  centsToInput,
  formatCents,
  parseInputToCents,
  type CsvDryRunResponse,
  type OverviewResponse,
} from './api';

type AdminTab = 'rules' | 'items' | 'csv' | 'history';
type LoadState = 'idle' | 'loading' | 'ready' | 'error';

const PAGE_SIZE = 40;
const TABS: ReadonlyArray<{ id: AdminTab; label: string }> = [
  { id: 'rules', label: 'Regras' },
  { id: 'items', label: 'Itens' },
  { id: 'csv', label: 'Arquivo CSV' },
  { id: 'history', label: 'Histórico' },
];

const HISTORY_TYPE_LABEL: Record<PriceChangeLogRecord['targetType'], string> = {
  rule: 'Regra',
  item: 'Item',
  setting: 'Configuração',
  csv_import: 'Importação CSV',
  seed: 'Carga inicial',
};

const STATUS_LABEL: Record<PricingStatus, string> = {
  priced: 'Com preço',
  quote_only: 'Sob consulta',
};

function formatInt(value: number): string {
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
function ConfirmPanel({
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
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    confirmRef.current?.focus();
  }, []);

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && !busy) {
      event.stopPropagation();
      onCancel();
    }
  }

  return (
    <div className="admin-confirm" role="alertdialog" aria-label={title} onKeyDown={handleKey}>
      <div className="admin-confirm-body">
        <strong className="admin-confirm-title">
          <AlertTriangle size={16} aria-hidden="true" /> {title}
        </strong>
        {lines.length > 0 && (
          <ul className="admin-diff">
            {lines.map((line) => (
              <li key={line.label}>
                <span className="admin-diff-label">{line.label}</span>
                <span className="admin-diff-before">{line.before}</span>
                <span aria-hidden="true">→</span>
                <span className="sr-only">para</span>
                <span className="admin-diff-after">{line.after}</span>
              </li>
            ))}
          </ul>
        )}
        {impact && <p className="admin-confirm-impact">{impact}</p>}
      </div>
      <div className="admin-confirm-actions">
        <button ref={confirmRef} type="button" className="admin-btn is-forest" disabled={busy} onClick={onConfirm}>
          {busy ? <LoaderCircle size={16} aria-hidden="true" className="admin-spin" /> : <Check size={16} aria-hidden="true" />}
          {busy ? 'Gravando…' : confirmLabel}
        </button>
        <button type="button" className="admin-btn" disabled={busy} onClick={onCancel}>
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

function RuleEditorRow({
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

function ItemEditorRow({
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

function StateRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr className="admin-state-row">
      <td colSpan={colSpan}>{children}</td>
    </tr>
  );
}

export function PricesAdminApp() {
  const [authState, setAuthState] = useState<'loading' | 'anon' | 'authed'>('loading');
  const [actor, setActor] = useState('admin');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('rules');
  const [publishing, setPublishing] = useState(false);
  const [publicationError, setPublicationError] = useState('');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string; id: number } | null>(null);
  const [pendingToggle, setPendingToggle] = useState<boolean | null>(null);
  const [toggling, setToggling] = useState(false);

  // Estado da aba Itens
  const [q, setQ] = useState('');
  const [edition, setEdition] = useState('all');
  const [collection, setCollection] = useState('all');
  const [onlyOverrides, setOnlyOverrides] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | PricingStatus>('all');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<CatalogItemRecord[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsState, setItemsState] = useState<LoadState>('idle');

  // Estado da aba CSV
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState('');
  const [csvPlan, setCsvPlan] = useState<CsvDryRunResponse | null>(null);
  const [csvReason, setCsvReason] = useState('Importação CSV pelo painel');
  const [csvBusy, setCsvBusy] = useState<'idle' | 'dry-run' | 'apply'>('idle');
  const [csvConfirm, setCsvConfirm] = useState(false);

  // Estado da aba Histórico
  const [history, setHistory] = useState<PriceChangeLogRecord[]>([]);
  const [historyState, setHistoryState] = useState<LoadState>('idle');
  const itemsRequestSeqRef = useRef(0);
  const tabRefs = useRef<Record<AdminTab, HTMLButtonElement | null>>({
    rules: null,
    items: null,
    csv: null,
    history: null,
  });

  const notify = useCallback((kind: 'ok' | 'err', text: string) => {
    setBanner({ kind, text, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!banner || banner.kind !== 'ok') return;
    const id = window.setTimeout(() => setBanner((b) => (b?.id === banner.id ? null : b)), 6000);
    return () => window.clearTimeout(id);
  }, [banner]);

  const loadOverview = useCallback(async () => {
    const data = await adminApi.overview();
    setOverview(data);
  }, []);

  const loadItems = useCallback(async () => {
    const seq = ++itemsRequestSeqRef.current;
    setItemsState('loading');
    try {
      const res = await adminApi.listItems({
        q,
        edition,
        collection,
        onlyOverrides: String(onlyOverrides),
        pricingStatus: statusFilter,
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (itemsRequestSeqRef.current !== seq) return;
      setItems(res.items);
      setTotalItems(res.total);
      setItemsState('ready');
    } catch (err) {
      if (itemsRequestSeqRef.current === seq) setItemsState('error');
      throw err;
    }
  }, [q, edition, collection, onlyOverrides, statusFilter, page]);

  const loadHistory = useCallback(async () => {
    setHistoryState('loading');
    try {
      const res = await adminApi.history(80);
      setHistory(res.entries);
      setHistoryState('ready');
    } catch (err) {
      setHistoryState('error');
      throw err;
    }
  }, []);

  useEffect(() => {
    void adminApi
      .me()
      .then((res) => {
        setActor(res.actor);
        setAuthState('authed');
      })
      .catch(() => setAuthState('anon'));
  }, []);

  useEffect(() => {
    if (authState !== 'authed') return;
    void loadOverview().catch((err: unknown) =>
      notify('err', err instanceof Error ? err.message : 'Erro ao carregar resumo.'),
    );
  }, [authState, loadOverview, notify]);

  useEffect(() => {
    if (authState !== 'authed' || tab !== 'items') return;
    const id = window.setTimeout(() => {
      void loadItems().catch((err: unknown) =>
        notify('err', err instanceof Error ? err.message : 'Erro ao listar itens.'),
      );
    }, 150);
    return () => window.clearTimeout(id);
  }, [authState, tab, loadItems, notify]);

  useEffect(() => {
    if (authState !== 'authed' || tab !== 'history') return;
    void loadHistory().catch((err: unknown) =>
      notify('err', err instanceof Error ? err.message : 'Erro ao carregar histórico.'),
    );
  }, [authState, tab, loadHistory, notify]);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await adminApi.login(password, actor || 'admin');
      setActor(res.actor);
      setPassword('');
      setAuthState('authed');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Falha no login.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await adminApi.logout().catch(() => {});
    setAuthState('anon');
    setOverview(null);
  }

  async function confirmTogglePublic(nextState: boolean) {
    setBanner(null);
    setToggling(true);
    try {
      const res = await adminApi.togglePublicPrices(
        nextState,
        nextState ? 'Ativado via /admin/precos' : 'Desativado via /admin/precos',
      );
      setPendingToggle(null);
      await loadOverview();
      if (res.snapshot?.state !== 'pending') notify(
        'ok',
        nextState
          ? 'Preços públicos LIGADOS no canal direto (arenacards.com.br). ?canal=ml permanece 100% oculto.'
          : 'Preços públicos DESLIGADOS no site.',
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Erro ao alternar flag.');
    } finally {
      setToggling(false);
    }
  }

  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const idx = TABS.findIndex((t) => t.id === tab);
    let next = idx;
    if (event.key === 'ArrowRight') next = (idx + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (idx - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else return;
    event.preventDefault();
    const target = TABS[next].id;
    setTab(target);
    tabRefs.current[target]?.focus();
  }

  function resetFilters() {
    setQ('');
    setEdition('all');
    setCollection('all');
    setStatusFilter('all');
    setOnlyOverrides(false);
    setPage(1);
  }

  function runDryRun() {
    setBanner(null);
    setCsvConfirm(false);
    setCsvBusy('dry-run');
    void adminApi
      .dryRunCsv(csvText)
      .then((plan) => setCsvPlan(plan))
      .catch((err: unknown) => notify('err', err instanceof Error ? err.message : 'Erro ao validar CSV.'))
      .finally(() => setCsvBusy('idle'));
  }

  function applyCsv() {
    setBanner(null);
    setCsvBusy('apply');
    void adminApi
      .applyCsv(csvText, csvReason)
      .then(async (res) => {
        setCsvPlan(null);
        setCsvConfirm(false);
        await loadOverview();
        if (res.snapshot?.state !== 'pending') notify('ok', `CSV aplicado com sucesso: ${res.appliedCount} item(ns) atualizado(s).`);
      })
      .catch((err: unknown) => notify('err', err instanceof Error ? err.message : 'Erro ao aplicar CSV.'))
      .finally(() => setCsvBusy('idle'));
  }

  if (authState === 'loading') {
    return (
      <main className="admin-login-wrap" aria-busy="true">
        <p className="admin-loading">
          <LoaderCircle size={18} aria-hidden="true" className="admin-spin" /> Carregando painel…
        </p>
      </main>
    );
  }

  if (authState === 'anon') {
    return (
      <main className="admin-login-wrap">
        <form className="admin-card admin-login-card" onSubmit={(e) => void handleLogin(e)}>
          <div className="admin-login-brand">
            <ArenaCardsMark size={40} />
            <div>
              <span className="admin-eyebrow">ArenaCards · Admin</span>
              <h1>Gestão de preços</h1>
            </div>
          </div>
          <p className="admin-muted">Acesso restrito. Informe o operador e a senha administrativa.</p>
          {loginError && (
            <div className="admin-banner is-err" role="alert">
              <AlertTriangle size={16} aria-hidden="true" /> {loginError}
            </div>
          )}
          <label className="admin-field">
            Operador
            <input
              className="admin-input"
              value={actor}
              onChange={(e) => setActor(e.target.value)}
              maxLength={40}
              autoComplete="username"
            />
          </label>
          <label className="admin-field">
            Senha
            <input
              className="admin-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
              autoComplete="current-password"
            />
          </label>
          <button type="submit" className="admin-btn is-forest is-block" disabled={loggingIn}>
            {loggingIn
              ? <LoaderCircle size={18} aria-hidden="true" className="admin-spin" />
              : <ShieldCheck size={18} aria-hidden="true" />}
            {loggingIn ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </main>
    );
  }

  const showPublic = overview?.settings.showPublicPrices ?? false;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const rangeStart = totalItems === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, totalItems);
  const filtersActive =
    q !== '' || edition !== 'all' || collection !== 'all' || statusFilter !== 'all' || onlyOverrides;
  const tabCount: Partial<Record<AdminTab, number | undefined>> = {
    rules: overview?.rules.length,
    items: overview?.totals.totalItems,
  };

  const kpis = overview
    ? [
        { label: 'Itens', value: overview.totals.totalItems },
        { label: 'Com preço', value: overview.totals.pricedItems },
        { label: 'Sob consulta', value: overview.totals.quoteOnlyItems },
        { label: 'Preço próprio', value: overview.totals.overriddenItems },
        { label: 'Com custo', value: overview.totals.withCostItems },
        { label: 'Em promoção', value: overview.totals.withPromoItems },
      ]
    : [];

  return (
    <>
      <a className="admin-skip" href="#admin-main">Pular para o conteúdo</a>
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="admin-brand">
            <ArenaCardsMark variant="inverted" size={30} />
            <div className="admin-brand-text">
              <span className="admin-brand-name">Gestão de preços</span>
              <span className="admin-brand-meta">
                <span className="admin-hide-sm">ArenaCards · catálogo v{overview?.settings.catalogVersion ?? '—'}</span>
                <span className={'admin-show-sm admin-status-dot ' + (showPublic ? 'is-live' : 'is-off')}>
                  {showPublic ? 'Visíveis no site' : 'Ocultos no site'}
                </span>
              </span>
            </div>
          </div>
          <div className="admin-topbar-actions">
            <span className={'admin-pill ' + (showPublic ? 'is-live' : 'is-off')}>
              {showPublic ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
              {showPublic ? 'Visíveis no site' : 'Ocultos no site'}
            </span>
            <button
              type="button"
              className="admin-btn is-primary is-compact"
              disabled={!overview || pendingToggle !== null}
              onClick={() => setPendingToggle(!showPublic)}
            >
              {showPublic ? 'Ocultar preços' : 'Publicar preços'}
            </button>
            <button
              type="button"
              className="admin-btn is-ghost is-compact"
              onClick={() => void handleLogout()}
              aria-label={`Sair (${actor})`}
            >
              <LogOut size={16} aria-hidden="true" />
              <span className="admin-hide-sm">Sair ({actor})</span>
            </button>
          </div>
        </div>
      </header>

      <main id="admin-main" className="admin-shell">
        {pendingToggle !== null && (
          <div className="admin-confirm-block">
            <ConfirmPanel
              title={
                pendingToggle
                  ? 'Publicar preços no canal direto?'
                  : 'Ocultar preços no canal direto?'
              }
              lines={[
                {
                  label: 'Site',
                  before: showPublic ? 'Preços visíveis' : 'Sob cotação',
                  after: pendingToggle ? 'Preços visíveis' : 'Sob cotação',
                },
              ]}
              impact={
                pendingToggle
                  ? 'Os compradores em arenacards.com.br verão preços e subtotais. O modo ?canal=ml permanece sempre sem preços.'
                  : 'O site voltará imediatamente para o modo sob cotação (sem preços visíveis).'
              }
              busy={toggling}
              confirmLabel={pendingToggle ? 'Publicar preços' : 'Ocultar preços'}
              onConfirm={() => void confirmTogglePublic(pendingToggle)}
              onCancel={() => setPendingToggle(null)}
            />
          </div>
        )}

        {overview?.snapshot?.state === 'pending' && (
          <section className="admin-publication" role="alert">
            <div><strong>Preços salvos. Publicação do arquivo pendente.</strong>
              <p>O site usa o banco atualizado. Não repita a alteração de preço.</p>
              {publicationError && <p>{publicationError}</p>}
            </div>
            <button type="button" className="admin-btn is-primary" disabled={publishing}
              onClick={async () => {
                setPublicationError('');
                setPublishing(true);
                try {
                  await adminApi.publishSnapshot();
                  await loadOverview();
                } catch (error) {
                  setPublicationError(error instanceof Error ? error.message : 'Falha ao publicar.');
                } finally {
                  setPublishing(false);
                }
              }}>{publishing ? 'Publicando…' : 'Publicar novamente'}</button>
          </section>
        )}
        <section className="admin-kpis" aria-label="Resumo do catálogo" aria-busy={!overview}>
          {overview
            ? kpis.map((kpi) => (
                <div className="admin-kpi" key={kpi.label}>
                  <span>{kpi.label}</span>
                  <strong>{formatInt(kpi.value)}</strong>
                </div>
              ))
            : Array.from({ length: 6 }, (_, i) => (
                <div className="admin-kpi is-skeleton" key={i} aria-hidden="true">
                  <span>&nbsp;</span>
                  <strong>&nbsp;</strong>
                </div>
              ))}
        </section>

        <div className="admin-tabs" role="tablist" aria-label="Seções de precificação" onKeyDown={handleTabKey}>
          {TABS.map((t) => {
            const Icon = t.id === 'rules' ? Layers : t.id === 'items' ? Search : t.id === 'csv' ? Upload : History;
            const count = tabCount[t.id];
            return (
              <button
                key={t.id}
                ref={(el) => { tabRefs.current[t.id] = el; }}
                type="button"
                role="tab"
                id={`tab-${t.id}`}
                aria-controls={`panel-${t.id}`}
                className="admin-tab"
                aria-selected={tab === t.id}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
              >
                <Icon size={15} aria-hidden="true" /> {t.label}
                {count !== undefined && <span className="admin-tab-count">{formatInt(count)}</span>}
              </button>
            );
          })}
        </div>

        {tab === 'rules' && (
          <section id="panel-rules" role="tabpanel" aria-labelledby="tab-rules" className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Regras por grupo</h2>
                <p className="admin-muted">
                  O preço da regra vale para todos os itens que herdam dela. Itens com preço próprio não mudam.
                </p>
              </div>
            </div>
            <div className="admin-table-wrap is-scroll">
              <table className="admin-table is-stack is-rules">
                <thead>
                  <tr>
                    <th scope="col">Regra</th>
                    <th scope="col">Cobertura</th>
                    <th scope="col" className="is-num">Venda (R$)</th>
                    <th scope="col" className="is-num">De/por (R$)</th>
                    <th scope="col" className="is-num">Custo (R$)</th>
                    <th scope="col"><span className="sr-only">Ação</span></th>
                  </tr>
                </thead>
                <tbody>
                  {!overview && (
                    <StateRow colSpan={6}>
                      <LoaderCircle size={16} aria-hidden="true" className="admin-spin" /> Carregando regras…
                    </StateRow>
                  )}
                  {overview?.rules.map((rule, idx) => {
                    const prev = overview.rules[idx - 1];
                    const newGroup = !prev || prev.edition !== rule.edition;
                    return (
                      <Fragment key={rule.id}>
                        {newGroup && (
                          <tr className="admin-group-row">
                            <th colSpan={6} scope="colgroup">Copa {rule.edition}</th>
                          </tr>
                        )}
                        <RuleEditorRow
                          rule={rule}
                          onError={(text) => notify('err', text)}
                          onSave={async (ruleId, payload) => {
                            setBanner(null);
                            try {
                              const res = await adminApi.updateRule(ruleId, payload);
                              await loadOverview();
                              if (res.snapshot?.state !== 'pending') notify('ok', `Regra ${rule.code} atualizada com sucesso.`);
                              return true;
                            } catch (err) {
                              notify('err', err instanceof Error ? err.message : 'Erro ao salvar regra.');
                              return false;
                            }
                          }}
                        />
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'items' && (
          <section id="panel-items" role="tabpanel" aria-labelledby="tab-items" className="admin-panel">
            <div className="admin-filters">
              <label className="admin-search">
                <Search size={18} aria-hidden="true" />
                <span className="sr-only">Buscar itens</span>
                <input
                  className="admin-input"
                  type="search"
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setPage(1); }}
                  placeholder="Código, jogador, seleção ou ID (ex.: BRA1, Messi)"
                />
              </label>
              <div className="admin-filter-row">
                <select
                  className="admin-select"
                  aria-label="Filtrar por edição da Copa"
                  value={edition}
                  onChange={(e) => { setEdition(e.target.value); setPage(1); }}
                >
                  <option value="all">Copa: todas</option>
                  <option value="2026">Copa 2026</option>
                  <option value="2022">Copa 2022</option>
                  <option value="2018">Copa 2018</option>
                </select>
                <select
                  className="admin-select"
                  aria-label="Filtrar por coleção"
                  value={collection}
                  onChange={(e) => { setCollection(e.target.value); setPage(1); }}
                >
                  <option value="all">Coleção: todas</option>
                  <option value="albums">Álbuns e Kits</option>
                  <option value="legends">Legends</option>
                  <option value="specials">Especiais</option>
                  <option value="coca">Coca-Cola</option>
                  <option value="teams">Avulsas (Seleções)</option>
                </select>
                <select
                  className="admin-select"
                  aria-label="Filtrar por status comercial"
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value as 'all' | PricingStatus); setPage(1); }}
                >
                  <option value="all">Status: todos</option>
                  <option value="priced">Com preço</option>
                  <option value="quote_only">Sob consulta</option>
                </select>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={onlyOverrides}
                    onChange={(e) => { setOnlyOverrides(e.target.checked); setPage(1); }}
                  />
                  Só preço próprio
                </label>
                {filtersActive && (
                  <button type="button" className="admin-btn is-link" onClick={resetFilters}>
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>

            <p className="admin-result-meta" aria-live="polite">
              {itemsState === 'loading' && items.length === 0
                ? 'Buscando itens…'
                : `${formatInt(totalItems)} item(ns) encontrados${totalItems > 0 ? ` · mostrando ${formatInt(rangeStart)}–${formatInt(rangeEnd)}` : ''}`}
            </p>

            <div className="admin-table-wrap is-scroll" aria-busy={itemsState === 'loading'}>
              <table className="admin-table is-stack is-items">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col" className="is-num">Efetivo</th>
                    <th scope="col" className="is-num">Venda própria</th>
                    <th scope="col" className="is-num">De/por próprio</th>
                    <th scope="col" className="is-num">Custo próprio</th>
                    <th scope="col">Status</th>
                    <th scope="col"><span className="sr-only">Ação</span></th>
                  </tr>
                </thead>
                <tbody>
                  {itemsState === 'loading' && items.length === 0 && (
                    <StateRow colSpan={7}>
                      <LoaderCircle size={16} aria-hidden="true" className="admin-spin" /> Carregando itens…
                    </StateRow>
                  )}
                  {itemsState === 'error' && items.length === 0 && (
                    <StateRow colSpan={7}>
                      Não foi possível carregar os itens.{' '}
                      <button
                        type="button"
                        className="admin-btn is-link"
                        onClick={() => void loadItems().catch((err: unknown) =>
                          notify('err', err instanceof Error ? err.message : 'Erro ao listar itens.'))}
                      >
                        Tentar de novo
                      </button>
                    </StateRow>
                  )}
                  {itemsState === 'ready' && items.length === 0 && (
                    <StateRow colSpan={7}>
                      Nenhum item com esses filtros.{' '}
                      {filtersActive && (
                        <button type="button" className="admin-btn is-link" onClick={resetFilters}>
                          Limpar filtros
                        </button>
                      )}
                    </StateRow>
                  )}
                  {items.map((item) => (
                    <ItemEditorRow
                      key={item.id}
                      item={item}
                      onError={(text) => notify('err', text)}
                      onSave={async (id, payload) => {
                        setBanner(null);
                        try {
                          const res = await adminApi.updateItem(id, payload);
                          await Promise.all([loadItems(), loadOverview()]);
                          if (res.snapshot?.state !== 'pending') notify('ok', `Item ${id} salvo.`);
                          return true;
                        } catch (err) {
                          notify('err', err instanceof Error ? err.message : 'Erro ao salvar item.');
                          return false;
                        }
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <nav className="admin-pager" aria-label="Paginação dos itens">
              <span className="admin-num">Página {page} de {totalPages}</span>
              <div className="admin-pager-actions">
                <button type="button" className="admin-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Anterior
                </button>
                <button type="button" className="admin-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  Próxima
                </button>
              </div>
            </nav>
          </section>
        )}

        {tab === 'csv' && (
          <section id="panel-csv" role="tabpanel" aria-labelledby="tab-csv" className="admin-panel">
            <div className="admin-card admin-csv-export">
              <div>
                <h2>Edição em lote por CSV</h2>
                <p className="admin-muted">
                  Baixe o CSV (UTF-8, separador <code>;</code>), edite no Excel/Sheets e envie abaixo. Nada é gravado sem simulação e confirmação.
                </p>
              </div>
              <a className="admin-btn is-forest" href="/api/admin/precos/export.csv" download="arenacards-precos.csv">
                <Download size={16} aria-hidden="true" /> Baixar CSV atual
                {overview ? ` (${overview.totals.totalItems.toLocaleString('pt-BR')} itens)` : ''}
              </a>
            </div>

            <div className="admin-card admin-steps">
              <div className="admin-step">
                <h3><span className="admin-step-n">1</span> Envie o arquivo ou cole o conteúdo</h3>
                <label className="admin-file">
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setCsvFileName(file.name);
                      void file.text().then((text) => {
                        setCsvText(text);
                        setCsvPlan(null);
                        setCsvConfirm(false);
                      });
                    }}
                  />
                  <FileUp size={18} aria-hidden="true" />
                  <span>{csvFileName ? <><b>{csvFileName}</b> carregado — trocar arquivo</> : 'Escolher arquivo .csv'}</span>
                </label>
                <label className="admin-field">
                  Conteúdo CSV
                  <textarea
                    className="admin-textarea"
                    value={csvText}
                    spellCheck={false}
                    onChange={(e) => { setCsvText(e.target.value); setCsvPlan(null); setCsvConfirm(false); }}
                    placeholder="id;rule_code;override_price_brl;override_compare_at_brl;override_cost_brl;pricing_status"
                  />
                </label>
                <label className="admin-field">
                  Motivo da alteração (auditoria)
                  <input
                    className="admin-input"
                    value={csvReason}
                    onChange={(e) => setCsvReason(e.target.value)}
                    maxLength={200}
                  />
                </label>
              </div>

              <div className="admin-step">
                <h3><span className="admin-step-n">2</span> Simule e revise</h3>
                <button
                  type="button"
                  className="admin-btn is-forest"
                  disabled={!csvText.trim() || csvBusy !== 'idle'}
                  onClick={runDryRun}
                >
                  {csvBusy === 'dry-run'
                    ? <LoaderCircle size={16} aria-hidden="true" className="admin-spin" />
                    : <Eye size={16} aria-hidden="true" />}
                  {csvBusy === 'dry-run' ? 'Simulando…' : 'Simular alterações'}
                </button>

                {csvPlan && (
                  <div className="admin-plan">
                    <dl className="admin-plan-stats">
                      <div><dt>Linhas</dt><dd>{formatInt(csvPlan.totalRows)}</dd></div>
                      <div className="is-change"><dt>Alterações</dt><dd>{formatInt(csvPlan.changesCount)}</dd></div>
                      <div><dt>Sem mudança</dt><dd>{formatInt(csvPlan.unchangedCount)}</dd></div>
                      <div className={csvPlan.errors.length > 0 ? 'is-error' : ''}><dt>Erros</dt><dd>{formatInt(csvPlan.errors.length)}</dd></div>
                    </dl>
                    {csvPlan.errors.length > 0 && (
                      <div className="admin-banner is-err" role="alert">
                        <strong>Corrija os erros antes de aplicar:</strong>
                        <ul>
                          {csvPlan.errors.slice(0, 20).map((err) => (
                            <li key={`${err.line}-${err.message}`}>
                              Linha {err.line} {err.id ? `(${err.id})` : ''}: {err.message}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {csvPlan.changesPreview.length > 0 && (
                      <div className="admin-table-wrap is-scroll is-short">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th scope="col">Item</th>
                              <th scope="col" className="is-num">Antes</th>
                              <th scope="col" className="is-num">Depois</th>
                            </tr>
                          </thead>
                          <tbody>
                            {csvPlan.changesPreview.slice(0, 30).map((c) => (
                              <tr key={c.id}>
                                <td><span className="admin-code">{c.id}</span> · {c.name}</td>
                                <td className="admin-num is-before">
                                  {c.before.pricingStatus === 'quote_only' ? 'Sob consulta' : formatCents(c.before.effectivePriceCents)}
                                </td>
                                <td className="admin-num is-after">
                                  {c.pricingStatus === 'quote_only' ? 'Sob consulta' : formatCents(c.afterEffectivePriceCents)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {csvPlan.changesPreview.length > 30 && (
                      <p className="admin-muted">Mostrando 30 de {formatInt(csvPlan.changesPreview.length)} alterações.</p>
                    )}
                  </div>
                )}
              </div>

              {csvPlan && csvPlan.errors.length === 0 && csvPlan.changesCount > 0 && (
                <div className="admin-step">
                  <h3><span className="admin-step-n">3</span> Aplique</h3>
                  {csvConfirm ? (
                    <ConfirmPanel
                      title={`Gravar ${formatInt(csvPlan.changesCount)} alteração(ões) de preço?`}
                      lines={[]}
                      impact={<>Motivo registrado: <b>{csvReason || '—'}</b>. A alteração vale imediatamente para o site.</>}
                      busy={csvBusy === 'apply'}
                      confirmLabel="Gravar alterações"
                      onConfirm={applyCsv}
                      onCancel={() => setCsvConfirm(false)}
                    />
                  ) : (
                    <button type="button" className="admin-btn is-primary" onClick={() => setCsvConfirm(true)}>
                      <Check size={16} aria-hidden="true" /> Aplicar {formatInt(csvPlan.changesCount)} alteração(ões)…
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {tab === 'history' && (
          <section id="panel-history" role="tabpanel" aria-labelledby="tab-history" className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Histórico de alterações</h2>
                <p className="admin-muted">Últimas 80 alterações registradas para auditoria.</p>
              </div>
            </div>
            <div className="admin-table-wrap is-scroll" aria-busy={historyState === 'loading'}>
              <table className="admin-table is-stack is-history">
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Alvo</th>
                    <th scope="col">Motivo</th>
                    <th scope="col">Operador</th>
                  </tr>
                </thead>
                <tbody>
                  {historyState === 'loading' && history.length === 0 && (
                    <StateRow colSpan={5}>
                      <LoaderCircle size={16} aria-hidden="true" className="admin-spin" /> Carregando histórico…
                    </StateRow>
                  )}
                  {historyState === 'ready' && history.length === 0 && (
                    <StateRow colSpan={5}>Nenhuma alteração registrada ainda.</StateRow>
                  )}
                  {historyState === 'error' && history.length === 0 && (
                    <StateRow colSpan={5}>
                      Não foi possível carregar o histórico.{' '}
                      <button
                        type="button"
                        className="admin-btn is-link"
                        onClick={() => void loadHistory().catch((err: unknown) =>
                          notify('err', err instanceof Error ? err.message : 'Erro ao carregar histórico.'))}
                      >
                        Tentar de novo
                      </button>
                    </StateRow>
                  )}
                  {history.map((entry) => (
                    <tr key={entry.id}>
                      <td className="admin-tabular cell-date" data-label="Data">
                        {new Date(entry.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td data-label="Tipo">
                        <span className={'admin-pill is-type is-' + entry.targetType}>
                          {HISTORY_TYPE_LABEL[entry.targetType] ?? entry.targetType}
                        </span>
                      </td>
                      <td className="cell-target" data-label="Alvo"><strong className="admin-code">{entry.targetId}</strong></td>
                      <td className="cell-reason" data-label="Motivo">{entry.reason || '—'}</td>
                      <td data-label="Operador">{entry.actor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <div className="admin-toast-region" aria-live="polite">
        {banner && (
          <div
            key={banner.id}
            className={'admin-toast ' + (banner.kind === 'ok' ? 'is-ok' : 'is-err')}
            role={banner.kind === 'err' ? 'alert' : 'status'}
          >
            {banner.kind === 'ok' ? <Check size={18} aria-hidden="true" /> : <AlertTriangle size={18} aria-hidden="true" />}
            <span>{banner.text}</span>
            <button type="button" className="admin-toast-close" aria-label="Fechar aviso" onClick={() => setBanner(null)}>
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
