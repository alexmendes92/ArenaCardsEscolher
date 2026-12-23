import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { ArrowLeft, BadgeCheck, Check, Copy, Paperclip } from 'lucide-react';
import { AttachmentList } from './RequestMaterials';
import { ClearListControl } from './shared';

export type SubmittedOrder = {
  id: string;
  protocol: string;
  deduplicated?: boolean;
  customerName: string;
  phone: string;
  summaryContents: string;
  deliverySummary: string;
  message: string;
  signature: string;
};

export function OrderConfirmationCard({
  submitted,
  files,
  copied,
  contents,
  confirmHeadingRef,
  manualCopyBlock,
  trustCard,
  onCopy,
  onChoose,
  onBack,
  onClear,
}: {
  submitted: SubmittedOrder;
  files: File[];
  copied: boolean;
  contents: string;
  confirmHeadingRef: RefObject<HTMLHeadingElement | null>;
  manualCopyBlock: (targetMessage: string) => ReactNode;
  trustCard: ReactNode;
  onCopy: (message: string) => void;
  onChoose: () => void;
  onBack: () => void;
  onClear: () => void;
}) {
  const hasFiles = files.length > 0;
  const [protocolStatus, setProtocolStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const protocolCopied = protocolStatus === 'copied';

  useEffect(() => {
    setProtocolStatus('idle');
  }, [submitted.protocol]);

  async function copyProtocol() {
    try {
      await navigator.clipboard.writeText(submitted.protocol);
      setProtocolStatus('copied');
    } catch {
      setProtocolStatus('manual');
    }
  }

  return (
    <div className="confirmation-stack">
      <section className="confirmation-card" aria-labelledby="confirmation-title">
        <div className="confirmation-head">
          <BadgeCheck size={48} aria-hidden="true"/>
          <span className="receipt-title">Recibo de cotação</span>
          <h1 ref={confirmHeadingRef} id="confirmation-title" tabIndex={-1}>Cotação registrada</h1>
          <p>Recebemos sua lista!</p>
        </div>
        <div className="confirmation-body">
          <div className="protocol-row">
            <span className="protocol-badge">
              <small>Protocolo</small>{submitted.protocol}
            </span>
            <button
              type="button"
              className={'protocol-copy-btn' + (protocolCopied ? ' is-copied' : '')}
              onClick={() => void copyProtocol()}
            >
              {protocolCopied
                ? <><Check size={16} aria-hidden="true" /> Protocolo copiado</>
                : <><Copy size={16} aria-hidden="true" /> Copiar protocolo</>}
            </button>
          </div>
          {protocolStatus === 'manual' && <label className="protocol-manual">
            Selecione e copie o protocolo
            <textarea autoFocus readOnly rows={1} value={submitted.protocol} onFocus={event => event.currentTarget.select()} />
          </label>}
          <p className="confirmation-lead">
            Guarde o protocolo para consultar o atendimento. O registro não confirma estoque, reserva nem pagamento.
          </p>
          {submitted.deduplicated && (
            <p className="confirmation-note">
              Esta cotação já havia sido registrada há instantes com o mesmo protocolo.
            </p>
          )}
          <dl className="confirmation-summary">
            <div>
              <dt>Nome</dt>
              <dd>{submitted.customerName}</dd>
            </div>
            <div>
              <dt>WhatsApp</dt>
              <dd>{submitted.phone}</dd>
            </div>
            <div>
              <dt>Pedido</dt>
              <dd>{submitted.summaryContents}</dd>
            </div>
            <div>
              <dt>Entrega</dt>
              <dd>{submitted.deliverySummary || 'Combinar com o atendimento'}</dd>
            </div>
          </dl>

          {hasFiles && (
            <section className="confirmation-files" aria-labelledby="confirmation-files-title">
              <div className="materials-heading">
                <Paperclip size={18} aria-hidden="true" />
                <h3 id="confirmation-files-title">Anexos locais ({files.length})</h3>
              </div>
              <p className="review-note">
                Seus anexos ({files.length}) ficam apenas na memória desta aba e não foram enviados com o formulário. Baixe-os antes de fechar a página para enviar quando chamarmos no WhatsApp.
              </p>
              <AttachmentList files={files} download />
            </section>
          )}

          <div className="confirmation-actions">
            <button
              type="button"
              className={'primary' + (copied ? ' is-copied' : '')}
              onClick={() => onCopy(submitted.message)}
            >
              {copied
                ? <><Check size={18} aria-hidden="true" /> Resumo copiado</>
                : <><Copy size={18} aria-hidden="true" /> Copiar cotação</>}
            </button>
            <ClearListControl
              contents={contents}
              triggerLabel="Começar nova lista"
              triggerClassName="secondary"
              onClear={onClear}
            />
          </div>

          {manualCopyBlock(submitted.message)}

          <div className="confirmation-foot">
            <button type="button" className="text-button" onClick={onBack}>
              <ArrowLeft size={16} aria-hidden="true" /> Voltar e revisar
            </button>
            <button type="button" className="text-button" onClick={onChoose}>
              Voltar ao catálogo
            </button>
          </div>
        </div>
      </section>

      {trustCard}
    </div>
  );
}
