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
  AlertTriangle,

  Check,
  Download,
  Eye,
  EyeOff,
  FileUp,
  History,
  Layers,
  LoaderCircle,
  LogOut,
  Search,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { ArenaCardsMark } from '../escolher/ArenaCardsMark';
import type { CatalogItemRecord, PriceChangeLogRecord, PricingStatus } from '../../server/db/types';
import { adminApi, formatCents, onAdminUnauthorized, type CsvDryRunResponse, type OverviewResponse } from './api';
import { formatInt, ConfirmPanel, RuleEditorRow, ItemEditorRow } from './PriceEditors';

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

function StateRow({ colSpan, busy, children }: { colSpan: number; busy?: boolean; children: ReactNode }) {
  return (
    <tr className="admin-state-row" aria-busy={busy || undefined}>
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
    onAdminUnauthorized(() => {
      setOverview(null);
      setPendingToggle(null);
      setCsvConfirm(false);
      setBanner(null);
      setLoginError('Sessão expirada. Entre novamente para continuar.');
      setAuthState('anon');
    });
    return () => onAdminUnauthorized(null);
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
          <button type="submit" className="admin-btn is-forest is-block" disabled={loggingIn} aria-busy={loggingIn || undefined}>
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

      <main id="admin-main" tabIndex={-1} className="admin-shell">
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
        {overview && <section className="admin-coverage" aria-label="Cobertura de preços">
          <div><small>Catálogo · versão {overview.settings.catalogVersion}</small>
            <h1>{formatInt(overview.totals.pricedItems)} de {formatInt(overview.totals.totalItems)} itens com preço</h1>
          </div>
          <div>
            <label htmlFor="price-coverage">Cobertura do catálogo <b>{overview.totals.totalItems
              ? Math.round(100 * overview.totals.pricedItems / overview.totals.totalItems) + '%' : '—'}</b></label>
            <progress id="price-coverage" max={overview.totals.totalItems || 1} value={overview.totals.pricedItems} />
          </div>
        </section>}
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
                    <StateRow colSpan={6} busy>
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
                    <StateRow colSpan={7} busy>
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
                    className="admin-textarea" id="admin-csv-input"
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
                  aria-busy={csvBusy === 'dry-run' || undefined}
                  onClick={runDryRun}
                >
                  {csvBusy === 'dry-run'
                    ? <LoaderCircle size={16} aria-hidden="true" className="admin-spin" />
                    : <Eye size={16} aria-hidden="true" />}
                  {csvBusy === 'dry-run' ? 'Simulando…' : 'Simular alterações'}
                </button>

                {csvPlan && (
                  <div className="admin-plan">
                    <div className="admin-proof" data-errors={csvPlan.errors.length > 0} role="status">
                      <div className="proof-cover">
                        <small>Admin · Simulação</small>
                        <h2>Prova de importação</h2>
                        <div className="proof-paper">
                          <strong>Preços.csv</strong>
                          {csvPlan.errors.slice(0, 3).map((err, i) =>
                            <div key={i}><b>Linha {err.line}</b><span>{err.id || 'Revisar'}</span></div>)}
                          {csvPlan.changesPreview.slice(0, Math.max(0, 3 - csvPlan.errors.length)).map(c =>
                            <div key={c.id}><b>{c.id}</b><span>{c.pricingStatus === 'quote_only' ? 'Sob consulta' : formatCents(c.afterEffectivePriceCents)}</span></div>)}
                          {!csvPlan.errors.length && !csvPlan.changesCount && <p>{csvPlan.totalRows} linhas conferidas</p>}
                        </div>
                      </div>
                      <div className="proof-result">
                      {csvPlan.errors.length > 0 && <>
                        <h3>{csvPlan.errors.length === 1 ? '1 erro' : csvPlan.errors.length + ' erros'}</h3>
                        <p>Linha {csvPlan.errors[0].line}: {csvPlan.errors[0].message}</p>
                        <button type="button" onClick={() => {
                          const input = document.getElementById('admin-csv-input') as HTMLTextAreaElement;
                          const line = Math.max(0, csvPlan.errors[0].line - 1);
                          const rows = input.value.split('\n');
                          const start = rows.slice(0, line).reduce((sum, row) => sum + row.length + 1, 0);
                          input.focus();
                          input.setSelectionRange(start, start + (rows[line]?.length ?? 0));
                          input.scrollIntoView({ block: 'center' });
                        }}>Corrigir linha {csvPlan.errors[0].line}</button>
                      </>}
                      <strong>{csvPlan.errors.length ? 'Corrija o CSV antes de aplicar' :
                        csvPlan.changesCount ? 'Prévia para conferência' : 'Nenhuma alteração encontrada'}</strong>
                      <span>Simulação · Nenhum preço foi alterado.</span>
                    </div>
                    </div>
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
                        <table className="admin-table is-stack is-csv-preview">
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
                                <td className="cell-main" data-label="Item"><span className="admin-code">{c.id}</span> · {c.name}</td>
                                <td className="admin-num is-before" data-label="Antes">
                                  {c.before.pricingStatus === 'quote_only' ? 'Sob consulta' : formatCents(c.before.effectivePriceCents)}
                                </td>
                                <td className="admin-num is-after" data-label="Depois">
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
                      lines={[
                        {
                          label: 'Lote CSV',
                          before: `${formatInt(csvPlan.totalRows)} linha(s)`,
                          after: `${formatInt(csvPlan.changesCount)} alteração(ões)`,
                        },
                      ]}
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
                    <StateRow colSpan={5} busy>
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
