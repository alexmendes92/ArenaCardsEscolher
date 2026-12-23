import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, CheckCircle2, Plus, Upload, X } from 'lucide-react';
import { FolderArt, PanelBrand, StickerFan } from './CollectionArt';
import { AudioRecorder } from './AudioRecorder';
import { editions, type Edition } from './catalog';
import { parsePurchaseList } from './purchase-list';
import { useDialogViewport } from './useDialogViewport';
import { displayName, stickerLabel } from './photos';
import { AttachmentList, IntakeOptions } from './RequestMaterials';
import { filterAttachments, maxFiles, maxNoteLength, type IntakeMethod, type RequestExtras } from './request-extras';
import type { SelectionEntry, Selection } from './selection';
import { plural } from './shared';
import { StickerPhoto } from './StickerPhoto';

function FileIntake({ type, existing, onAdd }: { type: 'documents' | 'audio'; existing: File[]; onAdd: (files: File[]) => void }) {
  const [pending, setPending] = useState<File[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const inputId = useId();
  const documents = type === 'documents';
  const totalCount = existing.length + pending.length;
  const [dragging, setDragging] = useState(false);
  function receive(incoming: File[]) {
    const result = filterAttachments(incoming, [...existing, ...pending], type);
    setErrors(result.rejected);
    setPending(current => [...current, ...result.files]);
  }
  return (
    <div className="sheet-content file-intake">
      <label className="file-drop" htmlFor={inputId} data-dragging={dragging}
        onDragOver={event => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => { event.preventDefault(); setDragging(false); receive(Array.from(event.dataTransfer.files)); }}>
        <span className="file-quota-badge">{totalCount}/{maxFiles} arquivos</span>
        {documents && <FolderArt />}
        <strong>{type === 'documents' ? 'Foto da lista ou PDF' : 'Arquivo de áudio'}</strong>
        <span className="pick-file"><Upload size={18} aria-hidden="true" />
          {documents ? 'Escolher imagens ou PDFs' : 'Escolher áudio pronto'}
        </span>
        <small>
          {documents ? 'Ou arraste aqui. Deixe o ano e os códigos bem visíveis. ' : ''}
          Até {maxFiles} arquivos, 15 MB por arquivo e 40 MB no total. Ficam só nesta aba até recarregar ou fechar.
        </small>
      </label>
      <input
        id={inputId}
        className="file-picker"
        type="file"
        multiple={documents}
        accept={documents ? 'image/*,application/pdf,.pdf' : 'audio/*,.m4a,.weba'}
        onChange={(event) => {
          receive(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = '';
        }}
      />
      <div className="file-caption"><b>Na sua lista</b><span>{totalCount} / {maxFiles}</span></div>
      {existing.length > 0 && <AttachmentList files={existing} />}
      {!totalCount && <p className="file-note">Nenhum arquivo adicionado.</p>}
      {errors.length > 0 && <ul className="intake-error" role="alert">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
      {pending.length > 0 && <>
        <AttachmentList files={pending} onRemove={(file) => setPending((current) => current.filter((item) => item !== file))} />
        <button type="button" className="primary" onClick={() => onAdd(pending)}>
          <Plus size={18} aria-hidden="true" /> Adicionar {plural(pending.length, 'arquivo', 'arquivos')}
        </button>
      </>}
    </div>
  );
}

export function IntakeDialog({ mobile, feedback, initialMethod, edition, extras, rawList, onRawList, onClose, onCodes, onNote, onFiles, selection, onlyCopy }: {
  mobile: boolean;
  onlyCopy: boolean;
  selection: Selection;
  initialMethod: IntakeMethod;
  edition: Edition;
  extras: RequestExtras;
  rawList: string;
  onRawList: (value: string) => void;
  feedback?: ReactNode;
  onClose: () => void;
  onCodes: (items: SelectionEntry[], unrecognized: string[], review?: boolean) => void;
  onNote: (note: string) => void;
  onFiles: (files: File[]) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const navigatedRef = useRef(false);
  const movedUnrecognizedToNoteRef = useRef(false);
  const [method, setMethod] = useState(initialMethod);
  const [codesEdition, setCodesEdition] = useState<Edition>(edition);
  const [cleared, setCleared] = useState('');
  const [note, setNote] = useState(extras.note);
  useDialogViewport();
  const parse = (value: string, year: Edition) => parsePurchaseList(value, year, selection);
  const [parsed, setParsed] = useState<ReturnType<typeof parsePurchaseList> | null>(
    () => rawList.trim() ? parse(rawList, edition) : null,
  );
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const included = parsed?.items.filter(item => !excluded.has(item.sticker.id)) ?? [];
  const units = included.reduce((sum, item) => sum + item.quantity, 0);
  const parsedByEdition = parsed ? editions.flatMap((year) => {
    const editionItems = included.filter((item) => item.sticker.edition === year);
    if (!editionItems.length) return [];
    const editionUnits = editionItems.reduce((sum, item) => sum + item.quantity, 0);
    return [{ year, codes: editionItems.length, units: editionUnits }];
  }) : [];

  useEffect(() => {
    if (method !== 'codes' || parsed || !rawList.trim()) return;
    const timer = window.setTimeout(() => setParsed(parse(rawList, codesEdition)), 350);
    return () => window.clearTimeout(timer);
  }, [method, parsed, rawList, codesEdition]);

  function editToken(token: string) {
    const field = dialogRef.current?.querySelector<HTMLTextAreaElement>('#pasted-list');
    if (!field) return;
    // O parser prefixa os pendentes de listas por edição; selecione apenas o código.
    const group = /^Copa (\d{4}):\n(.+)$/i.exec(token);
    const header = group && new RegExp('^\\s*Copa\\s+' + group[1] + '\\s*:', 'im').exec(field.value);
    const start = header ? header.index + header[0].length : 0;
    const literal = (group?.[2] ?? token).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = new RegExp('(?:^|[^a-z0-9])(' + literal + ')(?![a-z0-9])', 'i').exec(field.value.slice(start));
    field.focus();
    if (match) {
      const end = start + match.index + match[0].length;
      field.setSelectionRange(end - match[1].length, end);
    }
  }

  function resolveToken(token: string, year: Edition, code: string, quantity: number) {
    // Só mover o código sugerido antes do primeiro cabeçalho.
    const end = rawList.search(/^\s*Copa\s+\d{4}\s*:/im);
    const prefix = end < 0 ? rawList : rawList.slice(0, end);
    const literal = token.replace(/[^a-z0-9 ]/gi, char => '\\' + char);
    const rest = prefix.replace(new RegExp('\\b' + literal + '\\b', 'i'), '');
    if (rest === prefix) return;
    const next = rest + (end < 0 ? '' : rawList.slice(end)) + '\nCopa ' + year + ':\n' +
      (quantity > 1 ? quantity + 'x ' : '') + code;
    onRawList(next);
    setParsed(parse(next, codesEdition));
  }

  useEffect(() => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    navigatedRef.current = false;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function handleDialogClose() {
    const opener = openerRef.current;
    openerRef.current = null;
    onClose();
    if (!navigatedRef.current && opener && opener.isConnected) {
      requestAnimationFrame(() => opener.focus());
    }
  }

  function addFiles(files: File[]) {
    navigatedRef.current = true;
    dialogRef.current?.close();
    onFiles(files);
  }

  function changeCodesEdition(nextEdition: Edition) {
    setExcluded(new Set());
    setCodesEdition(nextEdition);
    if (parsed && rawList.trim()) {
      setParsed(parse(rawList, nextEdition));
    } else {
      setParsed(null);
    }
  }

  function includeUnrecognizedAsNote(tokens: string[]) {
    const joined = tokens.join(', ');
    movedUnrecognizedToNoteRef.current = true;
    setNote((current) => (current.trim() ? current.trim() + '\n' + joined : joined));
    setMethod('text');
  }

  return (
    <dialog className="sheet intake-dialog" data-method={method} aria-labelledby="intake-title" ref={dialogRef} onClose={handleDialogClose}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="sheet-head">
        <PanelBrand/>
        <div><h2 id="intake-title">{method === 'codes' ? 'Importar lista' : method === 'text' ? 'Escrever texto' : 'Anexos e áudio'}</h2><p>{method === 'codes' ? 'Escolha a Copa e confira os códigos antes de adicionar.'
          : method === 'text' ? 'Descreva as figurinhas que procura.'
          : method === 'audio' ? 'Grave uma mensagem ou escolha um áudio.'
          : 'Anexe sua lista em foto ou PDF.'}</p></div>
        <button type="button" className="close" aria-label="Fechar" onClick={() => dialogRef.current?.close()}>
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <div className="intake-dialog-options"><IntakeOptions active={method} onSelect={setMethod} onlyCopy={onlyCopy} /></div>
      {(method === 'documents' || method === 'audio') &&
        <p className="media-warning">Arquivos ficam nesta aba. Não há leitura automática. Você vai compartilhá-los na conversa com o atendimento.</p>}

      {method === 'codes' && (
        <form className="sheet-content codes-workspace" onSubmit={(event) => { event.preventDefault(); setParsed(parse(rawList, codesEdition)); }}>
          <div className="codes-source">
            <div className="codes-pad">
              <div className="codes-heading">
                <label htmlFor="pasted-list">Seus códigos</label>
                <select className="source-cup" aria-label="Copa dos códigos" value={codesEdition}
                  onChange={event => changeCodesEdition(event.target.value as Edition)}>
                  {editions.map(year => <option key={year} value={year}>Copa {year}</option>)}
                </select>
                {rawList ? <button type="button" onClick={() => {
                  setCleared(rawList);
                  setExcluded(new Set());
                  onRawList('');
                  setParsed(null);
                  document.getElementById('pasted-list')?.focus();
                }}>Limpar</button> : cleared && <button type="button" onClick={() => {
                  onRawList(cleared);
                  setParsed(parse(cleared, codesEdition));
                  setCleared('');
                }}>Desfazer limpeza</button>}
              </div>
              <textarea id="pasted-list" aria-describedby="paste-help" rows={3} spellCheck={false} value={rawList}
                placeholder="Cole os códigos aqui"
                onChange={(event) => {
                  const value = event.target.value;
                  setCleared('');
                  if (!value.trim()) setExcluded(new Set());
                  onRawList(value);
                  setParsed((event.nativeEvent as InputEvent).inputType === 'insertFromPaste'
                    ? parse(value, codesEdition) : null);
                }} />
            </div>
              <div className="paste-tools">
                {!rawList.trim() && <button type="button" className="text-button" onClick={() => {
                  const example = codesEdition === '2018' ? '288, 2x 371, 22' : 'BRA14, ARG17, 2x POR15, BRA19, FRA20';
                  setExcluded(new Set());
                  onRawList(example);
                  setParsed(parse(example, codesEdition));
                  setCleared('');
                  document.getElementById('pasted-list')?.focus();
                }}>Exemplo</button>}
                <details className="paste-help"><summary>Dicas para colar</summary>
              <p id="paste-help">
              Separe por vírgula ou linha. Ex.: {codesEdition === '2018' ? '288, 355x, 2x 371' : 'BRA18, ARG17, 2x FWC1'}. Para trocar de edição, comece uma linha com <b>Copa 2022:</b>
              </p></details>
              </div>
          </div>
          {!parsed && <div className="preview-empty">
            <StickerFan year={codesEdition} />
            <strong>Prévia da lista</strong>
            <span>{rawList.trim() ? 'Conferindo os códigos…' : 'Cole os códigos para conferir as figurinhas e ajustar a seleção.'}</span>
          </div>}
          {parsed && <div className={'import-status' + (parsed.items.length ? '' : ' is-error')} role="status">
            <strong className="preview-title">Prévia da lista</strong>
            <div className="import-tally" aria-label="Resumo da conferência">
              <div><b>{included.length}</b><span>{included.length === 1 ? 'código' : 'códigos'}</span></div>
              <div><b>{units}</b><span>{units === 1 ? 'unidade' : 'unidades'}</span></div>
              <div className={parsed.unrecognized.length > 0 ? 'has-pending' : undefined}>
                <b>{parsed.unrecognized.length}</b><span>a revisar</span>
              </div>
            </div>
            {!parsed.items.length && <strong>{parsed.limits.length ? 'Nenhuma unidade a adicionar' : 'Nenhum código reconhecido'}</strong>}
            {parsedByEdition.length > 1 && (
              <div className="import-editions-summary">
                {parsedByEdition.map(({ year, codes, units: editionUnits }) => (
                  <span key={year} className="import-edition-badge">
                    Copa {year}: {plural(codes, 'código', 'códigos')} ({editionUnits} un.)
                  </span>
                ))}
              </div>
            )}
            {parsed.unrecognized.length > 0 && (
              <p className="unrecognized">
                <strong>Não encontrados ({parsed.unrecognized.length})</strong>. {mobile ? 'Toque para corrigir.' : 'Selecione um código para localizar e corrigir no campo.'}
                {parsed.items.length > 0 && ' Ficarão no campo para revisão.'}
                <span className="pending-tokens">
                  {parsed.unrecognized.map((token, index) => (
                    <button type="button" key={index} onClick={() => editToken(token)} aria-label={'Corrigir ' + token}>{token}</button>
                  ))}
                </span>
              </p>
            )}
            {parsed.limits.length > 0 && <p role="alert">Limite de 99 unidades por item. O excedente não será adicionado: {parsed.limits.join(', ')}.</p>}
            {parsed.suggestions.map(({ token, edition: year, item }) =>
              <button className="secondary" key={token + year} type="button" onClick={() => resolveToken(token, year, item.sticker.code, item.quantity)}>
                Incluir {item.quantity > 1 ? item.quantity + '× ' : ''}{item.sticker.code} da Copa {year}
              </button>)}
            {parsed.items.length > 0 && <>
              <p className="preview-caption">{included.length} de {parsed.items.length} selecionados · Toque para incluir ou retirar.</p>
              <ul className="chips intake-preview">{parsed.items.map(({ sticker, quantity }) => {
                const checked = !excluded.has(sticker.id);
                return <li key={sticker.id}>
                  <button type="button" aria-pressed={checked} onClick={() => setExcluded(prev => {
                    const next = new Set(prev);
                    if (next.has(sticker.id)) next.delete(sticker.id);
                    else next.add(sticker.id);
                    return next;
                  })}>
                    <StickerPhoto sticker={sticker} />
                    <span className="preview-info">
                      <b>{stickerLabel(sticker)}{quantity > 1 && ' ×' + quantity}</b>
                      <span>{displayName(sticker)}</span>
                      <small>Copa {sticker.edition}</small>
                      {!!selection[sticker.id] && <small>Já na lista: {selection[sticker.id]}{checked && ' → ' + (selection[sticker.id] + quantity)}</small>}
                    </span>
                    {checked ? <CheckCircle2 size={17}/> : <Plus size={17}/>}
                  </button>
                </li>;
              })}</ul>
            </>}
            {!parsed.items.length && !parsed.limits.length && <p>Confira se os códigos pertencem à Copa {codesEdition} ou troque a edição acima.</p>}
          </div>}
          {parsed && included.length ? (
            <div className="intake-actions">
              <button className="primary" type="button" onClick={() => {
                navigatedRef.current = true;
                dialogRef.current?.close();
                onCodes(included, parsed.unrecognized, true);
              }}>Adicionar {plural(units, 'unidade', 'unidades')} e revisar <ArrowRight size={18} aria-hidden="true" /></button>
              <button className="secondary" type="button" onClick={() => {
                dialogRef.current?.close();
                onCodes(included, parsed.unrecognized);
              }}>
                Só adicionar <Plus size={19} aria-hidden="true" />
              </button>
              {!onlyCopy && parsed.unrecognized.length > 0 && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    onCodes(included, parsed.unrecognized);
                    setParsed(null);
                    includeUnrecognizedAsNote(parsed.unrecognized);
                  }}
                >
                  Adicionar e levar pendentes para texto
                </button>
              )}
            </div>
          ) : (
            <div className="intake-actions">
              <button className="primary" type="submit" disabled={!rawList.trim() || Boolean(parsed)}>
                {!rawList.trim() ? 'Cole os códigos para continuar' : parsed?.items.length ? 'Selecione um código' : parsed ? 'Confira os códigos acima' : 'Conferir códigos'}
              </button>
              {!onlyCopy && parsed && parsed.unrecognized.length > 0 && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => includeUnrecognizedAsNote(parsed.unrecognized)}
                >
                  Incluir como texto
                </button>
              )}
            </div>
          )}
        </form>
      )}

      {method === 'text' && feedback}
      {method === 'text' && (
        <form className="sheet-content" onSubmit={(event) => {
          event.preventDefault();
          navigatedRef.current = true;
          if (movedUnrecognizedToNoteRef.current) {
            movedUnrecognizedToNoteRef.current = false;
            onRawList('');
          }
          dialogRef.current?.close();
          onNote(note.trim());
        }}>
          <label htmlFor="intake-note">Sua mensagem</label>
          <textarea id="intake-note" rows={5} maxLength={maxNoteLength} value={note}
            placeholder="Ex.: Procuro a figurinha do Neymar da Copa 2018."
            aria-describedby="intake-note-help" onChange={(event) => setNote(event.target.value)} />
          <p className="review-note" id="intake-note-help">O texto acompanha sua lista, sem converter o que você escreveu em códigos.</p>
          <button type="submit" className="primary" disabled={note.trim() === extras.note}>
            {extras.note ? 'Salvar alterações' : 'Adicionar texto'} <ArrowRight size={19} aria-hidden="true" />
          </button>
        </form>
      )}

      {method === 'documents' && <FileIntake type="documents" existing={extras.files} onAdd={addFiles} />}
      {method === 'audio' && (
        <>
          <div className="sheet-content intake-audio">
            <AudioRecorder onAdd={(file) => {
              const result = filterAttachments([file], extras.files, 'audio');
              if (!result.files.length) return result.rejected[0];
              addFiles(result.files);
            }} />
          </div>
          <FileIntake type="audio" existing={extras.files} onAdd={addFiles} />
        </>
      )}
    </dialog>
  );
}
