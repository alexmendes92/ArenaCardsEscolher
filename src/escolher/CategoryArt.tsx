import { CollectorIcon } from './CollectorIcons';
import type { ShopCollection } from './shopping';

export function CategoryArt({ kind, size = 32 }: { kind: ShopCollection; size?: number }) {
  return <CollectorIcon name={kind} size={size} />;
}
