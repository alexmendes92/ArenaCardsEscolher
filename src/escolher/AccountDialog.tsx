import { PanelBrand } from './CollectionArt';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, LogOut, MapPin, Plus, X, KeyRound, ShieldCheck } from 'lucide-react';
import { digits, emptyAddress, formatCep, formatPhone, type Address } from './delivery';
import './account.css';

type SavedAddress = Address & { id: string; fromLegacy?: true };
type Profile = {
  version: string;
  name: string;
  phone: string;
  addresses: SavedAddress[];
  legacyAddress: (Pick<Address, 'city' | 'uf' | 'cep' | 'neighborhood'> & { line: string }) | null;
};
type Props = {
  onClose: () => void;
  onLogout: () => void;
  onUse: (name: string, phone: string, address: Address) => void;
};

async function request<T>(
  path: string,
  method = 'GET',
  input?: unknown,
  version?: string,
  parentSignal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (parentSignal?.aborted) controller.abort();
  else parentSignal?.addEventListener('abort', onAbort, { once: true });
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('/api/conta/' + path, {
      method,
      headers: {
        'X-Arena-Conta': '1',
        ...(version ? { 'X-Arena-Session': version } : {}),
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
      body: input === undefined ? undefined : JSON.stringify(input),
      signal: controller.signal,
    });
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error();
    const data = await response.json();
    if (!response.ok) throw new PublicError(data.error || 'Não foi possível concluir.');
    return data;
  } finally {
    window.clearTimeout(timer);
    parentSignal?.removeEventListener('abort', onAbort);
  }
}
class PublicError extends Error {}

export function AccountDialog({ onClose, onLogout, onUse }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);
  const cepInputRef = useRef<HTMLInputElement>(null);
  const streetInputRef = useRef<HTMLInputElement>(null);
  const unmountAbortRef = useRef<AbortController | null>(null);
  const [profile, setProfile] = useState<Profile | null>();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [hasCode, setHasCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [draft, setDraft] = useState<SavedAddress>();
  const [removeId, setRemoveId] = useState('');
  const [legacy, setLegacy] = useState(false);
  const [confirmUse, setConfirmUse] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const destination = profile?.addresses.find(item => item.id === destinationId) ?? profile?.addresses[0];
  const submitting = useRef(false);
  const active = useRef(true);

  async function run(work: (signal: AbortSignal) => Promise<void>) {
    if (submitting.current) return;
    const signal = unmountAbortRef.current?.signal ?? new AbortController().signal;
    submitting.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await work(signal);
    } catch (err) {
      if (!active.current || signal.aborted) return;
      setError(
        err instanceof PublicError
          ? err.message
          : 'Conta indisponível. Tente novamente ou continue sem entrar.',
      );
    } finally {
      submitting.current = false;
      if (active.current) setBusy(false);
    }
  }
  async function refresh(signal?: AbortSignal) {
    const data = await request<{ profile: Profile | null }>('eu', 'GET', undefined, undefined, signal);
    if (active.current) setProfile(data.profile);
  }
  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    unmountAbortRef.current = controller;
    dialog.current?.showModal();
    void run((signal) => refresh(signal));
    return () => {
      active.current = false;
      controller.abort();
      dialog.current?.close();
    };
  }, []);

  useEffect(() => {
    if (profile === null && hasCode && !busy) {
      codeInputRef.current?.focus();
    }
  }, [profile, hasCode, busy]);

  useEffect(() => {
    if (!draft) return;
    (legacy ? streetInputRef.current : cepInputRef.current)?.focus();
  }, [Boolean(draft), legacy]);

  function close() {
    if (!submitting.current) onClose();
  }
  function edit(value?: SavedAddress, fromLegacy = false) {
    const old = fromLegacy ? profile?.legacyAddress : null;
    setLegacy(fromLegacy);
    setDraft(
      value ?? {
        ...emptyAddress,
        ...(old ? { fromLegacy: true as const } : {}),
        id: crypto.randomUUID(),
        city: old?.city || '',
        uf: old?.uf || '',
        neighborhood: old?.neighborhood || '',
        cep: formatCep(old?.cep || ''),
      },
    );
    setConfirmUse('');
    setRemoveId('');
    setMessage('');
    setError('');
  }

  const headingTitle = draft
    ? legacy
      ? 'Revisar endereço anterior'
      : 'Endereço de entrega'
    : profile
      ? 'Minha conta'
      : hasCode
        ? 'Código de acesso'
        : 'Entrar na conta';

  const feedback = (
    <>
      {message && (
        <p className="account-notice" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="account-alert" role="alert">
          {error}
        </p>
      )}
    </>
  );

  return (
    <dialog
      className="account-dialog"
      data-view={draft ? 'address' : profile ? 'wallet' : profile === null ? 'login' : 'loading'}
      ref={dialog}
      aria-labelledby="account-heading"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === dialog.current && !busy) close();
      }}
    >
      <div className="account-heading">
        <PanelBrand/>
        <h2 id="account-heading">{headingTitle}</h2>
        <button type="button" aria-label="Fechar conta" onClick={close} disabled={busy}>
          <X size={21} aria-hidden="true" />
        </button>
      </div>
      <fieldset disabled={busy} className="account-body">
        {!draft && profile && <div className="wallet-cover">
          <small>Minha conta · Carteira de destinos</small>
          <h3>Meus endereços</h3>
          <div className="destination-card" key={destination?.id}>
            <MapPin size={28} aria-hidden="true"/>
            <b>{destination ? destination.city + ' · ' + destination.uf : 'Nenhum endereço salvo'}</b>
            {destination && <span>{destination.street}, {destination.number}</span>}
            <small>{destination ? 'Confirmado' : 'Adicione um destino abaixo'}</small>
          </div>
        </div>}
        {profile === null && <div className="login-cover print-field">
          <small>{hasCode ? <KeyRound size={18}/> : <ShieldCheck size={18}/>} Acesso do colecionador</small>
          <h3>Minha conta</h3>
        </div>}
        {profile === undefined &&
          (busy ? (
            <p aria-busy="true">Consultando sua sessão…</p>
          ) : (
            <>
              {feedback}
              <p>
                Sua lista continua disponível neste navegador. Você pode seguir com a cotação sem
                precisar entrar.
              </p>
              <button type="button" className="account-cta" onClick={() => void run((s) => refresh(s))}>
                Tentar novamente
              </button>
              <button type="button" className="account-secondary" onClick={close}>
                Continuar sem entrar
              </button>
            </>
          ))}
        {profile === null && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void run(async (signal) => {
                if (hasCode) {
                  await request('entrar', 'POST', { phone, code: code.trim() }, undefined, signal);
                  setCode('');
                  await refresh(signal);
                } else {
                  await request('solicitar', 'POST', { phone }, undefined, signal);
                  setMessage(
                    'Solicitação registrada. Após conferir os dados, o atendimento poderá enviar um código pelo WhatsApp. Você pode continuar a cotação sem esperar.',
                  );
                  setHasCode(true);
                }
              });
            }}
          >
            <h3>{hasCode ? 'Código de uso único' : 'Entrar na conta'}</h3>
            <p>
              {hasCode
                ? 'Cole o código recebido do atendimento. Ele vale por 15 minutos e só pode ser usado uma vez.'
                : 'Peça seu código ao atendimento usando seu WhatsApp atual. Você também pode continuar sem entrar.'}
            </p>
            <label>
              WhatsApp com DDD
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                placeholder="(00) 00000-0000"
                required
                onChange={(event) => {
                  setPhone(formatPhone(event.target.value));
                  setMessage('');
                }}
              />
            </label>
            {hasCode ? (
              <label>
                Código de acesso
                <input
                  ref={codeInputRef}
                  className="account-code-input"
                  required
                  maxLength={64}
                  autoComplete="one-time-code"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={code}
                  placeholder="Cole o código aqui"
                  onChange={(event) => setCode(event.target.value)}
                />
              </label>
            ) : (
              <small>
                Ao solicitar, você autoriza um contato pelo WhatsApp apenas para tratar deste acesso.
              </small>
            )}
            {feedback}
            <button className="account-cta" type="submit">
              {busy ? 'Aguarde…' : hasCode ? 'Entrar' : 'Solicitar código pelo WhatsApp'}
            </button>
            <button
              type="button"
              className="account-secondary"
              onClick={() => {
                setHasCode(!hasCode);
                setError('');
                setMessage('');
                setCode('');
              }}
            >
              {hasCode ? 'Preciso de um código' : 'Já tenho um código'}
            </button>
            {hasCode && message ? (
              <button type="button" disabled={busy} onClick={onClose}>
                Continuar cotação sem entrar
              </button>
            ) : (
              <button type="button" onClick={close}>
                Continuar sem entrar
              </button>
            )}
          </form>
        )}
        {profile && !draft && (
          <div className="wallet-fields">
            <div className="account-identity">
              <div>
                <strong>{profile.name || 'Minha conta'}</strong>
                <p className="account-phone">{formatPhone(profile.phone)}</p>
              </div>
              <button
                type="button"
                className="account-secondary"
                onClick={() =>
                  void run(async (signal) => {
                    await request('sair', 'POST', {}, undefined, signal);
                    setProfile(null);
                    setPhone('');
                    setCode('');
                    setHasCode(false);
                    setRemoveId('');
                    setConfirmUse('');
                    setDestinationId('');
                    if (active.current) onLogout();
                  })
                }
              >
                <LogOut size={16} aria-hidden="true" /> Sair
              </button>
            </div>
            <p className="account-scope-note">
              Sua conta guarda seus dados e até 20 endereços. A lista não é sincronizada com a conta. Ela fica neste navegador se o armazenamento estiver disponível.
            </p>
            {feedback}
            <div className="account-section-head">
              <h3>Endereços</h3>
              {profile.addresses.length > 0 && (
                <span className="account-count" aria-label={`${profile.addresses.length} de 20 endereços`}>
                  {profile.addresses.length}/20
                </span>
              )}
            </div>
            {profile.legacyAddress && (
              <div className="account-location is-legacy">
                <div className="account-location-head">
                  <strong>
                    <MapPin size={17} aria-hidden="true" /> Da compra anterior
                  </strong>
                  <span className="account-badge is-legacy">
                    Sugestão · confirme rua e número antes de usar
                  </span>
                </div>
                <p className="account-cep">
                  {profile.legacyAddress.city} {profile.legacyAddress.uf} · CEP{' '}
                  {profile.legacyAddress.cep.slice(0, 3)}••-•••
                </p>
                <button type="button" className="account-secondary" onClick={() => edit(undefined, true)}>
                  Revisar endereço anterior
                </button>
              </div>
            )}
            {!profile.addresses.length && !profile.legacyAddress && <p>Nenhum endereço salvo.</p>}
            {profile.addresses.length > 1 && <div className="wallet-switch" role="group" aria-label="Escolher um destino">
              {profile.addresses.map((item, index) => <button key={item.id} type="button"
                aria-pressed={item.id === destination?.id}
                onClick={() => {
                  setDestinationId(item.id);
                  setConfirmUse('');
                  setRemoveId('');
                  setMessage('');
                }}>
                {index + 1} · {item.city}
              </button>)}
            </div>}
            {destination && (
              <div key={destination.id} className="account-location">
                <div className="account-location-head">
                  <strong>
                    {destination.street}, {destination.number}
                  </strong>
                  <span className="account-badge is-confirmed">Confirmado</span>
                </div>
                <p className="account-cep">
                  {[
                    destination.complement,
                    destination.neighborhood,
                    destination.city + ' / ' + destination.uf,
                    formatCep(destination.cep),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {removeId === destination.id ? (
                  <div className="account-row">
                    <button
                      type="button"
                      className="account-danger"
                      onClick={() =>
                        void run(async (signal) => {
                          await request('enderecos/' + destination.id, 'DELETE', undefined, profile.version, signal);
                          setRemoveId('');
                          await refresh(signal);
                        })
                      }
                    >
                      Confirmar exclusão
                    </button>
                    <button type="button" className="account-secondary" onClick={() => setRemoveId('')}>
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="account-row">
                      <button type="button" onClick={() => edit(destination)}>
                        Editar
                      </button>
                      <button
                        type="button"
                        className="account-danger"
                        onClick={() => {
                          setRemoveId(destination.id);
                          setConfirmUse('');
                        }}
                      >
                        Excluir
                      </button>
                    </div>
                    {confirmUse === destination.id && (
                      <small className="account-confirm-note">
                        Substituir os dados de entrega da lista atual?
                      </small>
                    )}
                    <button
                      type="button"
                      className="account-cta"
                      onClick={() => {
                        if (confirmUse !== destination.id) {
                          setConfirmUse(destination.id);
                          setRemoveId('');
                          return;
                        }
                        void run(async (signal) => {
                          const { profile: latest } = await request<{ profile: Profile | null }>(
                            'eu',
                            'GET',
                            undefined,
                            undefined,
                            signal,
                          );
                          if (
                            latest?.version !== profile.version ||
                            !latest.addresses.find(
                              (item) =>
                                item.id === destination.id && JSON.stringify(item) === JSON.stringify(destination),
                            )
                          ) {
                            setProfile(latest);
                            setConfirmUse('');
                            throw new PublicError('Sessão ou endereço alterado. Confira os dados.');
                          }
                          const { id: _id, fromLegacy: _, ...delivery } = destination;
                          if (active.current)
                            onUse(profile.name, formatPhone(profile.phone), {
                              ...delivery,
                              cep: formatCep(destination.cep),
                            });
                        });
                      }}
                    >
                      {confirmUse === destination.id ? 'Confirmar entrega neste endereço' : 'Escolher para entrega'}
                    </button>
                  </>
                )}
              </div>
            )}
            {destination && <button type="button" className="account-secondary wallet-skip" onClick={close}>
              Continuar sem alterar a entrega
            </button>}
            <button
              type="button"
              className="account-add"
              disabled={profile.addresses.length >= 20}
              onClick={() => edit()}
            >
              <Plus size={17} aria-hidden="true" /> Adicionar endereço
            </button>
          </div>
        )}
        {draft && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void run(async (signal) => {
                const { id, ...address } = draft;
                await request(
                  'enderecos/' + id,
                  'PUT',
                  { ...address, cep: digits(address.cep) },
                  profile?.version,
                  signal,
                );
                await refresh(signal);
                setDestinationId(id);
                setDraft(undefined);
                setMessage('Endereço salvo.');
              });
            }}
          >
            {legacy && (
              <div className="account-location is-legacy">
                <div className="account-location-head">
                  <strong>Registro original</strong>
                  <span className="account-badge is-legacy">
                    Sugestão · confirme rua e número antes de usar
                  </span>
                </div>
                <p>{profile?.legacyAddress?.line}</p>
                <small>Confira a rua e o número antes de salvar.</small>
              </div>
            )}
            <div className="account-fields">
              {(['cep', 'street', 'number', 'complement', 'neighborhood', 'city', 'uf'] as const).map(
                (key) => {
                  const optional = key === 'complement' || key === 'neighborhood';
                  const names = {
                    cep: 'CEP',
                    street: 'Rua ou avenida',
                    number: 'Número',
                    complement: 'Complemento',
                    neighborhood: 'Bairro',
                    city: 'Cidade',
                    uf: 'UF',
                  };
                  return (
                    <label key={key} className={'account-' + key}>
                      {names[key]}
                      {optional ? ' (opcional)' : ''}
                      <input
                        ref={
                          key === 'street'
                            ? streetInputRef
                            : key === 'cep'
                              ? cepInputRef
                              : undefined
                        }
                        required={!optional}
                        value={draft[key]}
                        inputMode={key === 'cep' ? 'numeric' : 'text'}
                        maxLength={
                          {
                            uf: 2,
                            cep: 9,
                            street: 180,
                            number: 20,
                            complement: 120,
                            city: 100,
                            neighborhood: 100,
                          }[key]
                        }
                        onChange={(event) => {
                          const value = event.target.value;
                          setDraft({
                            ...draft,
                            [key]:
                              key === 'cep'
                                ? formatCep(value)
                                : key === 'uf'
                                  ? value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2)
                                  : value,
                          });
                        }}
                      />
                    </label>
                  );
                },
              )}
            </div>
            {feedback}
            <button className="account-cta" type="submit">
              Salvar endereço
            </button>
            <button
              type="button"
              className="account-secondary"
              onClick={() => {
                setDraft(undefined);
                setError('');
              }}
            >
              <ArrowLeft size={17} aria-hidden="true" /> Voltar sem salvar
            </button>
          </form>
        )}
      </fieldset>
    </dialog>
  );
}
