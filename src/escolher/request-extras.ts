import { getAlbumProductById } from './albums';
import { formatRequest, type SelectionEntry } from './selection';
import { plural } from './shared';

export type IntakeMethod = 'codes' | 'text' | 'documents' | 'audio';
export type RequestExtras = { note: string; files: File[] };

export const emptyExtras: RequestExtras = { note: '', files: [] };
export const maxNoteLength = 2000;
export const maxFiles = 8;
const maxFileSize = 15 * 1024 * 1024;
const maxTotalSize = 40 * 1024 * 1024;

const documentTypes = /^(image\/(avif|bmp|gif|heic|heif|jpeg|png|tiff|webp)|application\/pdf)$/i;
const documentExtensions = /\.(avif|bmp|gif|heic|heif|jpe?g|png|tiff?|webp|pdf)$/i;
const audioExtensions = /\.(aac|flac|m4a|mp3|mp4|oga|ogg|wav|weba|webm)$/i;

export function attachmentKind(file: File) {
  if (file.type.startsWith('audio/') || (audioExtensions.test(file.name) &&
    (!file.type || file.type === 'application/octet-stream'))) return 'Áudio';
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return 'PDF';
  return 'Imagem';
}

export function attachmentKey(file: File) {
  return JSON.stringify([file.name, file.type, file.size, file.lastModified]);
}

export function filterAttachments(incoming: File[], existing: File[], type: 'documents' | 'audio') {
  const files: File[] = [];
  const rejected: string[] = [];
  const keys = new Set(existing.map(attachmentKey));
  let bytes = existing.reduce((sum, file) => sum + file.size, 0);
  for (const file of incoming) {
    const key = attachmentKey(file);
    const mime = file.type.split(';', 1)[0];
    const genericType = !mime || mime === 'application/octet-stream';
    const supported = type === 'audio'
      ? mime.startsWith('audio/') || (genericType && audioExtensions.test(file.name))
      : documentTypes.test(mime) || (genericType && documentExtensions.test(file.name));
    let reason = '';
    if (!supported) reason = 'formato não aceito';
    else if (!file.size) reason = 'arquivo vazio';
    else if (file.size > maxFileSize) reason = 'maior que 15 MB';
    else if (keys.has(key)) reason = 'já adicionado';
    else if (keys.size >= maxFiles || bytes + file.size > maxTotalSize) reason = 'limite de anexos atingido';

    if (reason) {
      rejected.push(file.name + ': ' + reason + '.');
    } else {
      files.push(file);
      keys.add(key);
      bytes += file.size;
    }
  }
  return { files, rejected };
}

export function selectionSummary(entries: readonly SelectionEntry[], extras: RequestExtras = emptyExtras) {
  let count = 0;
  let albums = 0;
  let kits = 0;
  for (const { sticker, quantity } of entries) {
    count += quantity;
    if (sticker.collection !== 'albums') continue;
    if (getAlbumProductById(sticker.id)?.includesAlbum === false) kits += quantity;
    else albums += quantity;
  }
  const codes = entries.filter(({ sticker }) => sticker.collection !== 'albums').length;
  return { count, contents: requestContents(count, extras, albums, kits, codes) };
}

export function requestContents(count: number, { note, files }: RequestExtras, albumCount = 0, kitCount = 0, codes = 0) {
  const stickerCount = Math.max(0, count - albumCount - kitCount);
  return [
    albumCount > 0 && plural(albumCount, 'álbum', 'álbuns'),
    kitCount > 0 && plural(kitCount, 'kit', 'kits'),
    codes > 0 && plural(codes, 'código', 'códigos'),
    stickerCount > 0 && (codes ? plural(stickerCount, 'unidade', 'unidades') : plural(stickerCount, 'figurinha', 'figurinhas')),
    files.length > 0 && plural(files.length, 'arquivo', 'arquivos'),
    note && '1 texto',
  ].filter(Boolean).join(' · ');
}

export function formatQuoteRequest(entries: SelectionEntry[], { note, files }: RequestExtras) {
  if (!entries.length) {
    return note || (files.length ? 'Olá, ArenaCards! Gostaria de cotar as figurinhas dos arquivos que vou enviar.' : '');
  }
  const list = formatRequest(entries);
  return note ? list + '\n\nObservação:\n' + note : list;
}
