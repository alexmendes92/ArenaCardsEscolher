import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, LogOut, MapPin, Plus, X } from 'lucide-react';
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

async function request<T>(path: string, method = 'GET', input?: unknown, version?: string): Promise<T> {
  const response = await fetch('/api/conta/' + path, {
    method,
    headers: {
      'X-Arena-Conta': '1',
      ...(version ? { 'X-Arena-Session': version } : {}),
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
    body: input === undefined ? undefined : JSON.stringify(input),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error();
  const data = await response.json();
  if (!response.ok) throw new PublicError(data.error || 'Não foi possível concluir.');
  return data;
}
class PublicError extends Error {}

export function AccountDialog({ onClose, onLogout, onUse }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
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
  const submitting = useRef(false);
  const active = useRef(true);

  async function run(work: () => Promise<void>) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await work();
    } catch (err) {
      setError(
        err instanceof PublicError
          ? err.message
          : 'Conta indisponível. Tente novamente ou continue sem entrar.'
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  async function refresh() {
    const data = await request<{ profile: Profile | null }>('eu');
    setProfile(data.profile);
  }
  useEffect(() => {
    active.current = true;
    dialog.current?.showModal();
    void run(refresh);
    return () => {
      active.current = false;
      dialog.current?.close();
    };
  }, []);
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
      }
    );
    setConfirmUse('');
    setRemoveId('');
    setMessage('');
    setError('');
  }

  return (
    <dialog
      className="account-dialog"
      ref={dialog}
      aria-labelledby="account-heading"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="account-heading">
        <h2 id="account-heading">
          {draft ? 'Endereço de entrega' : profile ? 'Minha conta' : 'Acesso à conta'}
        </h2>
        <button type="button" aria-label="Fechar conta" onClick={close} disabled={busy}>
          <X size={21} />
        </button>
      </div>
      <fieldset disabled={busy} className="account-body">
        {profile === undefined &&
          (busy ? (
            <p>Consultando sua sessão…</p>
          ) : (
            <button className="account-cta" onClick={() => void run(refresh)}>
              Tentar novamente
            </button>
          ))}
        {profile === null && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                if (hasCode) {
                  await request('entrar', 'POST', { phone, code: code.trim() });
                  setCode('');
                  await refresh();
                } else {
                  await request('solicitar', 'POST', { phone });
                  setMessage(
                    'Solicitação registrada. Após conferir os dados, o atendimento poderá enviar um código pelo WhatsApp. Você pode continuar a cotação sem esperar.'
                  );
                  setHasCode(true);
                }
              });
            }}
          >
            <p>
              {hasCode
                ? 'Cole o código de uso único enviado pelo atendimento. Ele vale por 15 minutos.'
                : 'Use seu WhatsApp atual, mesmo se o número da compra mudou. O atendimento confirma o acesso e, se necessário, confere a compra anterior.'}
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
                  required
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
            <button className="account-cta" type="submit">
              {busy ? 'Aguarde…' : hasCode ? 'Entrar' : 'Solicitar código pelo WhatsApp'}
            </button>
            <button
              type="button"
              onClick={() => {
                setHasCode(!hasCode);
                setError('');
                setMessage('');
                setCode('');
              }}
            >
              {hasCode ? 'Preciso de um código' : 'Já tenho um código'}
            </button>
          </form>
        )}
        {profile && !draft && (
          <>
            <div className="account-identity">
              <div>
                <strong>{profile.name || 'Minha conta'}</strong>
                <p>{formatPhone(profile.phone)}</p>
              </div>
              <button
                onClick={() =>
                  void run(async () => {
                    await request('sair', 'POST', {});
                    setProfile(null);
                    setPhone('');
                    setCode('');
                    setHasCode(false);
                    setRemoveId('');
                    setConfirmUse('');
                    if (active.current) onLogout();
                  })
                }
              >
                <LogOut size={16} /> Sair
              </button>
            </div>
            <p className="account-scope-note">
              Sua conta guarda seus dados e até 20 endereços. A lista não é sincronizada com a conta. Ela fica neste navegador se o armazenamento estiver disponível.
            </p>
            <h3>Endereços</h3>
            {profile.legacyAddress && (
              <div className="account-location">
                <strong>
                  <MapPin size={17} /> Da compra anterior
                </strong>
                <p>
                  {profile.legacyAddress.city} {profile.legacyAddress.uf} · CEP{' '}
                  {profile.legacyAddress.cep.slice(0, 3)}••-•••
                </p>
                <button onClick={() => edit(undefined, true)}>Revisar endereço anterior</button>
              </div>
            )}
            {!profile.addresses.length && !profile.legacyAddress && <p>Nenhum endereço salvo.</p>}
            {profile.addresses.map(({ id, ...address }) => (
              <div key={id} className="account-location">
                <strong>
                  {address.street}, {address.number}
                </strong>
                <p>
                  {[
                    address.complement,
                    address.neighborhood,
                    address.city + ' / ' + address.uf,
                    formatCep(address.cep),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {removeId === id ? (
                  <div className="account-row">
                    <button
                      className="account-danger"
                      onClick={() =>
                        void run(async () => {
                          await request('enderecos/' + id, 'DELETE', undefined, profile.version);
                          setRemoveId('');
                          await refresh();
                        })
                      }
                    >
                      Confirmar exclusão
                    </button>
                    <button onClick={() => setRemoveId('')}>Cancelar</button>
                  </div>
                ) : (
                  <>
                    <div className="account-row">
                      <button onClick={() => edit({ id, ...address })}>Editar</button>
                      <button
                        className="account-danger"
                        onClick={() => {
                          setRemoveId(id);
                          setConfirmUse('');
                        }}
                      >
                        Excluir
                      </button>
                    </div>
                    {confirmUse === id && <small>Substituir os dados de entrega da lista atual?</small>}
                    <button
                      className="account-cta"
                      onClick={() => {
                        if (confirmUse !== id) {
                          setConfirmUse(id);
                          setRemoveId('');
                          return;
                        }
                        void run(async () => {
                          const { profile: latest } = await request<{ profile: Profile | null }>('eu');
                          if (
                            latest?.version !== profile.version ||
                            !latest.addresses.find(
                              (item) =>
                                item.id === id && JSON.stringify(item) === JSON.stringify({ id, ...address })
                            )
                          ) {
                            setProfile(latest);
                            setConfirmUse('');
                            throw new PublicError('Sessão ou endereço alterado. Confira os dados.');
                          }
                          const { fromLegacy: _, ...delivery } = address;
                          if (active.current)
                            onUse(profile.name, formatPhone(profile.phone), {
                              ...delivery,
                              cep: formatCep(address.cep),
                            });
                        });
                      }}
                    >
                      {confirmUse === id ? 'Confirmar entrega neste endereço' : 'Usar na minha lista'}
                    </button>
                  </>
                )}
              </div>
            ))}
            <button className="account-add" onClick={() => edit()}>
              <Plus size={17} /> Adicionar endereço
            </button>
          </>
        )}
        {draft && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                const { id, ...address } = draft;
                await request(
                  'enderecos/' + id,
                  'PUT',
                  { ...address, cep: digits(address.cep) },
                  profile?.version
                );
                await refresh();
                setDraft(undefined);
                setMessage('Endereço salvo.');
              });
            }}
          >
            {legacy && (
              <div className="account-location">
                <strong>Registro original</strong>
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
                              key === 'cep' ? formatCep(value) : key === 'uf' ? value.toUpperCase() : value,
                          });
                        }}
                      />
                    </label>
                  );
                }
              )}
            </div>
            <button className="account-cta" type="submit">
              Salvar endereço
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(undefined);
                setError('');
              }}
            >
              <ArrowLeft size={17} /> Voltar sem salvar
            </button>
          </form>
        )}
        {message && <p role="status">{message}</p>}
        {!profile && hasCode && message && (
          <button type="button" disabled={busy} onClick={onClose}>Continuar cotação sem entrar</button>
        )}
        {error && <p role="alert">{error}</p>}
        {!profile && !(hasCode && message) && <button onClick={close}>Continuar sem entrar</button>}
      </fieldset>
    </dialog>
  );
}
