import { DeliveryArt } from './CollectionArt';
import { isPickup, PICKUP_NAME } from './pickup';
import { recordUX } from './metrics';
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { CheckCircle2, MapPin, Truck } from 'lucide-react';
import {
  digits, emptyAddress, formatCep, formatDays, isCompleteAddress, quoteFor, readDeliveryOptions,
  type Address, type DeliveryDraft,
} from './delivery';

type AddressField = {
  key: Exclude<keyof Address, 'cep' | 'uf'>;
  label: string;
  autoComplete: string;
  required?: boolean;
  placeholder?: string;
};

const states = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const missingCepMessage = 'CEP não encontrado. Confira os números e tente novamente.';
const addressFields: readonly AddressField[] = [
  { key: 'street', label: 'Rua ou avenida', autoComplete: 'address-line1', required: true },
  { key: 'number', label: 'Número', autoComplete: 'off', required: true, placeholder: 'S/N' },
  { key: 'complement', label: 'Complemento (opcional)', autoComplete: 'address-line2' },
  { key: 'neighborhood', label: 'Bairro (opcional)', autoComplete: 'address-level3' },
  { key: 'city', label: 'Cidade', autoComplete: 'address-level2', required: true },
];

type AddressLookup =
  | { status: 'found'; address: Pick<Address, 'street' | 'neighborhood' | 'city' | 'uf'> }
  | { status: 'missing' | 'unavailable' };

async function lookupAddress(cep: string, signal: AbortSignal): Promise<AddressLookup> {
  try {
    const response = await fetch('https://viacep.com.br/ws/' + cep + '/json/', { signal });
    if (!response.ok) return { status: 'unavailable' };
    const data = await response.json();
    if (data.erro) return { status: 'missing' };
    if (typeof data.localidade !== 'string' || !states.includes(data.uf)) return { status: 'unavailable' };
    return {
      status: 'found',
      address: {
        city: data.localidade,
        uf: data.uf,
        street: typeof data.logradouro === 'string' ? data.logradouro : '',
        neighborhood: typeof data.bairro === 'string' ? data.bairro : '',
      },
    };
  } catch {
    return { status: 'unavailable' };
  }
}

async function lookupDelivery(cep: string, quantity: number, signal: AbortSignal) {
  try {
    const response = await fetch('/api/prazo-entrega', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toCep: cep, quantity }),
      signal,
    });
    return response.ok ? readDeliveryOptions(await response.json(), cep) : [];
  } catch {
    return [];
  }
}

export function DeliveryDetails({ value, setValue, quantity, onConfirmed }: {
  onConfirmed?: () => void;
  value: DeliveryDraft;
  setValue: Dispatch<SetStateAction<DeliveryDraft>>;
  quantity: number;
}) {
  const showAddress = value.addressIntent === 'editing';
  const [busy, setBusy] = useState(false);
  const [cepError, setCepError] = useState(value.rejectedCep ? missingCepMessage : '');
  const [status, setStatus] = useState('');
  const [triedAddress, setTriedAddress] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);
  const autoFilledFromViaCep = useRef(false);
  const zipInput = useRef<HTMLInputElement>(null);
  const addressToggle = useRef<HTMLButtonElement>(null);
  const addressInputs = useRef<HTMLDivElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const address = value.address;
  const quote = quoteFor(value, quantity);
  const selectedOption = quote?.options.find(option => option.id === value.serviceId);
  const pickup = isPickup(selectedOption);
  const [requestedShipping, setRequestedShipping] = useState(false);
  const shipping = !pickup && (requestedShipping || !!selectedOption || value.useAddress || showAddress);
  const addressReady = isCompleteAddress(address);
  const showingConfirmedCard = !pickup && !value.addressIntent && (value.useAddress || addressReady);
  const destinationTitle = pickup
    ? PICKUP_NAME
    : selectedOption
      ? `${selectedOption.name} · ${formatDays(selectedOption.deliveryDays)}`
      : 'Sem endereço obrigatório · Combinar no atendimento';
  const destinationHint = pickup
    ? 'Local e horário combinados no atendimento · seu endereço não será enviado.'
    : selectedOption && address.cep
      ? `CEP ${address.cep} · estimativa sujeita a confirmação no atendimento.`
      : 'Você pode calcular o prazo pelo CEP abaixo ou seguir direto para solicitar a cotação.';
  const missingAddress = !addressReady;
  const isDeliveryCleared =
    !address.cep &&
    !address.street &&
    !address.number &&
    !address.complement &&
    !address.neighborhood &&
    !address.city &&
    !address.uf &&
    !value.useAddress &&
    !value.rejectedCep &&
    !value.quote &&
    !value.serviceId;

  useEffect(() => () => {
    const controller = activeRequest.current;
    activeRequest.current = null;
    controller?.abort();
  }, []);

  useEffect(() => {
    if (!isDeliveryCleared) return;
    const controller = activeRequest.current;
    activeRequest.current = null;
    controller?.abort();
    autoFilledFromViaCep.current = false;
    setRequestedShipping(false);
    setBusy(false);
    setCepError('');
    setStatus('');
    setTriedAddress(false);
  }, [isDeliveryCleared]);

  function changeZip(input: string) {
    const cep = formatCep(input);
    if (cep === address.cep) return;
    const controller = activeRequest.current;
    activeRequest.current = null;
    controller?.abort();
    const shouldResetAutoFilled = autoFilledFromViaCep.current && digits(address.cep).length === 8;
    if (shouldResetAutoFilled) autoFilledFromViaCep.current = false;
    setRequestedShipping(true);
    setBusy(false);
    setCepError('');
    setStatus('');
    setTriedAddress(false);
    setValue((previous) => ({
      ...previous,
      address: { ...(shouldResetAutoFilled ? emptyAddress : previous.address), cep },
      useAddress: false,
      addressIntent: previous.useAddress ? 'editing' : previous.addressIntent,
      rejectedCep: '',
      quote: null,
      serviceId: '',
    }));
  }

  async function calculate() {
    const cep = digits(address.cep);
    if (cep.length !== 8) {
      setCepError('Informe os 8 números do CEP.');
      zipInput.current?.focus();
      return;
    }
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    recordUX('delivery_lookup');
    const shipmentQuantity = Math.max(1, quantity);
    setBusy(true);
    setCepError('');
    setStatus('');
    const [lookup, estimates] = await Promise.all([
      lookupAddress(cep, controller.signal),
      lookupDelivery(cep, shipmentQuantity, controller.signal),
    ]);
    window.clearTimeout(timeout);
    if (activeRequest.current !== controller) return;
    activeRequest.current = null;
    setBusy(false);
    const latest = valueRef.current;
    const rejected = lookup.status === 'missing' || (lookup.status === 'unavailable' && latest.rejectedCep === cep);
    if (rejected) setCepError(missingCepMessage);
    const options = rejected ? [] : estimates;
    setValue((previous) => {
      const current = previous.address;
      const filled = lookup.status === 'found' && !previous.useAddress ? {
        ...current,
        street: current.street || lookup.address.street,
        neighborhood: current.neighborhood || lookup.address.neighborhood,
        city: current.city || lookup.address.city,
        uf: current.uf || lookup.address.uf,
      } : current;
      return {
        ...previous,
        address: filled,
        useAddress: !rejected && previous.useAddress,
        rejectedCep: rejected ? cep : '',
        quote: options.length ? { cep, quantity: shipmentQuantity, options } : null,
        serviceId: options.some((option) => option.id === previous.serviceId) ? previous.serviceId : '',
      };
    });
    if (lookup.status === 'found' && !latest.useAddress) {
      if (!latest.address.street && !latest.address.city && !latest.address.uf) {
        autoFilledFromViaCep.current = true;
      }
    }
    if (rejected) return;
    if (lookup.status === 'unavailable' && options.length) {
      setStatus('Prazo encontrado. Se quiser, preencha o endereço manualmente.');
    } else if (options.length === 0) {
      setStatus('Não foi possível calcular o prazo agora. Você ainda pode solicitar a cotação.');
    } else {
      setStatus(options.length === 1 ? '1 opção de entrega encontrada.' : options.length + ' opções de entrega encontradas.');
    }
  }

  function updateAddress(field: keyof Address, input: string) {
    autoFilledFromViaCep.current = false;
    setValue((previous) => ({ ...previous, useAddress: false, address: { ...previous.address, [field]: input } }));
  }

  function selectAddress() {
    const cepDigits = digits(address.cep);
    if (cepDigits.length > 0 && cepDigits.length !== 8) {
      setCepError('Informe os 8 números do CEP ou deixe o campo em branco.');
      zipInput.current?.focus();
      return;
    }
    if (cepDigits.length === 8 && (cepError || value.rejectedCep === cepDigits)) {
      setCepError(missingCepMessage);
      zipInput.current?.focus();
      return;
    }
    setTriedAddress(true);
    if (missingAddress) {
      window.requestAnimationFrame(() => addressInputs.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setValue((previous) => ({
      ...previous,
      useAddress: true, addressIntent: undefined,
      address: {
        ...previous.address,
        street: previous.address.street.trim(),
        number: previous.address.number.trim(),
        neighborhood: previous.address.neighborhood.trim(),
        complement: previous.address.complement.trim(),
        city: previous.address.city.trim(),
      },
    }));
    setTriedAddress(false);
    if (onConfirmed) onConfirmed();
    else addressToggle.current?.focus();
  }

  return (
    <section className="checkout-card" aria-labelledby="delivery-title">
      <header className="checkout-heading">
        <div className="checkout-heading-row">
          <h2 id="delivery-title" tabIndex={-1}><Truck size={20} aria-hidden="true" />Endereço e prazo</h2>
        </div>
        <p className="review-note">Consulte as opções pelo CEP. O atendimento confirma o frete ou combina a retirada em São Paulo/SP.</p>
      </header>

      <div className="delivery-choices" role="group" aria-label="Preferência de entrega">
        <button type="button" aria-pressed={!pickup && !shipping}
          onClick={() => {
            setRequestedShipping(false);
            setStatus('');
            setValue(previous => ({ ...previous, serviceId: '', useAddress: false, addressIntent: 'omit' }));
            setTriedAddress(false);
          }}>
          <DeliveryArt kind="later" /><b>Combinar</b><small>Sem endereço</small>
        </button>
        <button type="button" aria-pressed={shipping}
          onClick={() => {
            setRequestedShipping(true);
            if (pickup) setValue(previous => ({ ...previous, serviceId: '' }));
            setStatus('');
            zipInput.current?.focus();
          }}>
          <DeliveryArt kind="ship" /><b>Receber</b><small>Consultar CEP</small>
        </button>
        <button type="button" aria-pressed={pickup} onClick={() => {
          const option = quote?.options.find(isPickup);
          if (option) {
            setRequestedShipping(false);
            setStatus('');
            recordUX('pickup');
            setValue(previous => ({ ...previous, serviceId: option.id, useAddress: false, addressIntent: 'omit' }));
          } else {
            setStatus(quote ? 'Retirada não disponível para este CEP. Consulte outro CEP ou combine no atendimento.' : 'Informe o CEP e calcule o prazo para consultar a retirada.');
            zipInput.current?.focus();
          }
        }}>
          <DeliveryArt kind="pickup" /><b>Retirar</b><small>São Paulo/SP</small>
        </button>
      </div>
      {!showingConfirmedCard && (
        <div className={'delivery-destination-tag' + (pickup || Boolean(selectedOption) ? ' is-active' : '')}>
          <MapPin size={18} aria-hidden="true" />
          <div>
            <strong>{destinationTitle}</strong>
            <span>{destinationHint}</span>
          </div>
        </div>
      )}

      <div className="delivery-lookup">
        <label className="checkout-field" htmlFor="delivery-cep">
          CEP
          <input id="delivery-cep" ref={zipInput} name="cep" autoComplete="postal-code" inputMode="numeric"
            placeholder="00000-000" value={address.cep} onChange={(event) => changeZip(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter' && !busy) void calculate(); }}
            aria-invalid={Boolean(cepError) || undefined} aria-describedby={cepError ? 'delivery-cep-error' : undefined} />
        </label>
        <button type="button" className="secondary delivery-calculate" disabled={busy} onClick={() => void calculate()}>
          <Truck size={18} aria-hidden="true" /> {busy ? 'Calculando…' : 'Calcular prazo'}
        </button>
      </div>
      {cepError && <p className="checkout-error" id="delivery-cep-error" role="alert">{cepError}</p>}
      <p className="checkout-feedback" role="status">
        {busy ? 'Consultando endereço e prazo…' : status || (!quote && value.quote && 'A lista mudou. Calcule o prazo novamente.')}
      </p>

      {!busy && quote && (
        <fieldset className="delivery-options">
          <legend>Opções de entrega</legend>
          <p className="review-note" id="delivery-estimate">Para envio, os prazos são estimativas em dias úteis após a postagem.</p>
          <div className="delivery-option-list" aria-describedby="delivery-estimate">
            {quote.options.map((option) => (
              <label className="delivery-option" key={option.id}>
                <input type="radio" name="delivery-option" value={option.id} checked={value.serviceId === option.id}
                  onChange={() => {
                    const collect = isPickup(option);
                    setRequestedShipping(!collect);
                    if (collect) recordUX('pickup');
                    setValue(previous => ({
                      ...previous, serviceId: option.id,
                      ...(collect ? { useAddress: false, addressIntent: 'omit' as const } : {}),
                    }));
                  }} />
                <span>{isPickup(option) ? PICKUP_NAME : option.name}</span>
                <strong>{isPickup(option) ? 'A combinar' : formatDays(option.deliveryDays)}</strong>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {pickup ? <p role="status" className="review-note">Combine o horário e o local com o atendimento. Seu endereço não será enviado.</p> : <>
      {!value.addressIntent && (value.useAddress || addressReady) && (
        <div className="delivery-selected" role="status">
          <CheckCircle2 size={19} aria-hidden="true" />
          <div>
            <strong>{value.useAddress ? 'Endereço confirmado' : 'Endereço preenchido'}</strong>
            <span>{address.street.trim()}, {address.number.trim()} · {address.city.trim()}/{address.uf}</span>
          </div>
        </div>
      )}
      <button type="button" ref={addressToggle} className="checkout-disclosure" aria-expanded={showAddress}
        aria-controls="delivery-address" onClick={() => setValue(previous => ({
          ...previous, useAddress: false, addressIntent: showAddress ? 'omit' : 'editing',
        }))}>
        {showAddress ? 'Fechar e omitir endereço' : value.useAddress ? 'Editar endereço' : 'Preencher endereço (opcional)'}
      </button>
      <form id="delivery-address" hidden={!showAddress} noValidate onSubmit={event => {
        event.preventDefault();
        selectAddress();
      }}>
        <p className="review-note">* Obrigatório para incluir o endereço.</p>
        <div className="address-grid" ref={addressInputs}>
          {addressFields.map((field) => {
            const invalid = triedAddress && Boolean(field.required) && !address[field.key].trim();
            return (
              <label className={'checkout-field address-' + field.key} key={field.key}>
                {field.label}{field.required && ' *'}
                <input required={field.required} name={field.key} autoComplete={field.autoComplete} maxLength={field.key === 'number' ? 20 : 100}
                  placeholder={field.placeholder}
                  value={address[field.key]} onChange={(event) => updateAddress(field.key, event.target.value)}
                  aria-invalid={invalid || undefined} aria-describedby={invalid ? field.key + '-error' : undefined} />
                {invalid && <span className="checkout-error" id={field.key + '-error'}>Preencha este campo.</span>}
              </label>
            );
          })}
          <label className="checkout-field address-uf">
            UF *
            <select required name="uf" autoComplete="address-level1" value={address.uf}
              onChange={(event) => updateAddress('uf', event.target.value)}
              aria-invalid={(triedAddress && !address.uf) || undefined}
              aria-describedby={triedAddress && !address.uf ? 'delivery-address-error' : undefined}>
              <option value="">—</option>
              {states.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
            </select>
            {triedAddress && !address.uf && <span id="delivery-address-error" className="checkout-error">Escolha a UF.</span>}
          </label>
        </div>
        {addressReady && !value.useAddress && (
          <p className="checkout-feedback">Confirme para incluir este endereço na cotação.</p>
        )}
        {!onConfirmed && <button type="submit" className="secondary delivery-confirm">Confirmar endereço</button>}
      </form>
      </>}
    </section>
  );
}
