import { useEffect, useState } from 'react';
import { AlignLeft, ClipboardList, Download, FileImage, FileText, Mic, Trash2 } from 'lucide-react';
import { attachmentKey, attachmentKind, type IntakeMethod } from './request-extras';

const methods = [
  { id: 'codes', label: 'Colar códigos', icon: ClipboardList },
  { id: 'text', label: 'Escrever texto', icon: AlignLeft },
  { id: 'documents', label: 'Imagem ou PDF', icon: FileImage },
  { id: 'audio', label: 'Gravar áudio', icon: Mic },
] as const;

export function IntakeOptions({ active, onSelect, onlyCopy = false }: { onlyCopy?: boolean; active?: IntakeMethod; onSelect: (value: IntakeMethod) => void }) {
  return (
    <div className="intake-options" role="group" aria-label="Formas de adicionar à lista">
      {methods.filter(m => !onlyCopy || m.id === 'codes' || m.id === 'text').map(({ id, label, icon: Icon }) => (
        <button type="button" key={id} aria-pressed={active ? active === id : undefined} onClick={() => onSelect(id)}>
          <Icon size={20} aria-hidden="true" /> <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

function useFileUrl(file: File) {
  const [entry, setEntry] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setEntry({ file, url: objectUrl });
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return entry?.file === file ? entry.url : '';
}

export function AudioPreview({ file }: { file: File }) {
  const url = useFileUrl(file);
  return url ? <audio controls preload="metadata" src={url} aria-label={'Ouvir ' + file.name} /> : null;
}

function AttachmentRow({ file, onRemove, download }: { file: File; onRemove?: (file: File) => void; download?: boolean }) {
  const url = useFileUrl(file);
  const [imageError, setImageError] = useState(false);
  const kind = attachmentKind(file);
  const Icon = kind === 'Áudio' ? Mic : kind === 'PDF' ? FileText : FileImage;
  const size = file.size >= 1024 * 1024
    ? new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(file.size / (1024 * 1024)) + ' MB'
    : Math.max(1, Math.ceil(file.size / 1024)) + ' KB';

  return (
    <li className="attachment-row">
      <div className="attachment-kind">
        {kind === 'Imagem' && url && !imageError
          ? <img src={url} alt="" width={42} height={42} loading="lazy" onError={() => setImageError(true)} />
          : <Icon size={20} aria-hidden="true" />}
      </div>
      <div className="attachment-detail">
        <strong>{file.name}</strong>
        <span>{kind} · {size}</span>
      </div>
      {download && url && <a className="attachment-action" href={url} download={file.name} aria-label={'Baixar ' + file.name}>
        <Download size={18} aria-hidden="true" />
      </a>}
      {onRemove && <button type="button" className="attachment-action" onClick={() => onRemove(file)} aria-label={'Remover ' + file.name}>
        <Trash2 size={18} aria-hidden="true" />
      </button>}
      {kind === 'Áudio' && url && !download && <audio controls preload="metadata" src={url} aria-label={'Ouvir ' + file.name} />}
    </li>
  );
}

export function AttachmentList({ files, onRemove, download }: { files: File[]; onRemove?: (file: File) => void; download?: boolean }) {
  return (
    <ul className="attachment-list">
      {files.map((file) => <AttachmentRow key={attachmentKey(file)} file={file} onRemove={onRemove} download={download} />)}
    </ul>
  );
}
