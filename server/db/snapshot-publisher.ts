import { isAbsolute } from 'node:path';
import type { PricesDatabase } from './client';
import { exportPublicPricesSnapshot } from './export-snapshot';
import type { PublicPricesPayload } from './types';

export type SnapshotStatus = {
  state: 'disabled' | 'current' | 'pending';
  version: number | null;
  generatedAt: string | null;
};

// Um único escritor por banco. A publicação nunca faz parte da transação de preços.
export function createSnapshotPublisher(db: PricesDatabase, target: string | null) {
  let published: PublicPricesPayload | null = null;
  function status(): SnapshotStatus {
    const version = published?.version ?? null;
    const state = !target ? 'disabled' : version === db.getSettingsState().catalogVersion ? 'current' : 'pending';
    return { state, version, generatedAt: published?.generatedAt ?? null };
  }

  function publish(): SnapshotStatus {
    if (!target) return status();
    try {
      if (!isAbsolute(target) || !target.endsWith('.json')) throw new Error('Destino inválido');
      const { payload } = exportPublicPricesSnapshot(db, target);
      if (payload.version !== db.getSettingsState().catalogVersion) throw new Error('Versão divergente');
      published = payload;
    } catch {
      published = null;
      console.error('[prices] Publicação do snapshot pendente. Confira o destino e as permissões.');
    }
    return status();
  }

  // Depois de falha, nunca sirva o arquivo anterior (pode conter preços já ocultados).
  function payload() {
    return published && status().state === 'current' ? published : db.buildPublicPricesPayload();
  }

  publish();
  return { publish, status, payload };
}
