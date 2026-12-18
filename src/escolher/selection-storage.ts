import { isValidQuantity, type Selection } from './selection-model';
import { stickersById } from './catalog';

const storageKey = 'arenacards:lista-do-cliente:v1';

export type ReadSelectionResult = {
  selection: Selection;
  storageOk: boolean;
};

export function readSelectionState(): ReadSelectionResult {
  let raw: string | null;
  try {
    raw = localStorage.getItem(storageKey);
  } catch {
    return { selection: {}, storageOk: false };
  }
  if (raw === null) return { selection: {}, storageOk: true };
  try {
    const items = JSON.parse(raw) as unknown;
    if (!items || typeof items !== 'object' || Array.isArray(items)) {
      return { selection: {}, storageOk: true };
    }
    const selection = Object.fromEntries(
      Object.entries(items).filter(([id, quantity]) =>
        stickersById.has(id) && isValidQuantity(quantity)),
    );
    return { selection, storageOk: true };
  } catch {
    return { selection: {}, storageOk: true };
  }
}

export function readSelection(): Selection {
  return readSelectionState().selection;
}

export function saveSelection(selection: Selection): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(selection));
    return true;
  } catch {
    // A lista continua utilizável quando o navegador não permite armazenamento.
    return false;
  }
}
