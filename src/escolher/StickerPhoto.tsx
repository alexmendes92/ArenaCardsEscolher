import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ImageOff, Shield, Shirt, Trophy, Users } from 'lucide-react';
import { localCoverFor } from './coverPhotos';
import type { PickerSticker as StickerItem } from './catalog';
import {
  isPhotoUrlFailed,
  isPhotoUrlLoaded,
  markPhotoUrlFailed,
  markPhotoUrlLoaded,
  photoDimensions,
  photoRotation,
  stickerPhoto,
} from './photos';

export type PhotoPriority = 'high' | 'low' | 'auto';

const ROTATION_STYLES: Record<number, CSSProperties> = {
  [-90]: { transform: 'rotate(-90deg)' },
  90: { transform: 'rotate(90deg)' },
  180: { transform: 'rotate(180deg)' },
};

const PhotoImage = memo(function PhotoImage({
  sticker,
  sizes,
  grid = false,
  eager = false,
  priority,
}: {
  sticker: StickerItem;
  sizes?: string;
  grid?: boolean;
  eager?: boolean;
  priority?: PhotoPriority;
}) {
  const photo = stickerPhoto(sticker);
  const large = grid && !photo?.thumbnailSrcSet
    ? photo?.grid ?? (sticker.edition === '2022' ? photo?.original : undefined)
    : undefined;
  const preview = large ?? photo?.thumbnail;
  const fallback = localCoverFor(sticker) ?? (large ? photo?.thumbnail : photo?.original);
  const [failed, setFailed] = useState(() => preview && isPhotoUrlFailed(preview) ? preview : '');
  const imgRef = useRef<HTMLImageElement>(null);

  const angle = photoRotation(sticker);
  const sideways = Math.abs(angle) === 90;
  const dims = photoDimensions(sticker);
  const usePreview = Boolean(preview) && !failed;
  const src = usePreview ? preview : fallback;
  const srcSet = usePreview ? photo?.thumbnailSrcSet : undefined;
  const alreadyLoaded = Boolean(src && isPhotoUrlLoaded(src));

  useEffect(() => {
    const img = imgRef.current;
    if (!src || !img || !img.complete || img.naturalWidth <= 0) return;
    markPhotoUrlLoaded(src);
    if (img.currentSrc) markPhotoUrlLoaded(img.currentSrc);
  }, [src]);

  if (!src || src === failed || (!usePreview && isPhotoUrlFailed(src))) {
    const Placeholder = sticker.collection === 'specials' ? Trophy
      : sticker.collection !== 'teams' ? ImageOff
      : /escudo/i.test(sticker.name) ? Shield
      : /foto da sele/i.test(sticker.name) ? Users : Shirt;
    return (
      <span className="photo-error" role="img" aria-label="Foto indisponível">
        <Placeholder size={22} aria-hidden="true" />
        <span aria-hidden="true">Sem foto</span>
      </span>
    );
  }

  const effectiveFetchPriority = priority ?? (eager ? 'high' : undefined);

  return (
    <span className={'photo-frame' + (sideways ? ' sideways' : '')}>
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={srcSet && photo?.responsive ? (sizes ?? '64px') : undefined}
        width={dims.width}
        height={dims.height}
        alt=""
        loading={eager || alreadyLoaded ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={effectiveFetchPriority}
        style={angle ? ROTATION_STYLES[angle] : undefined}
        onLoad={(event) => {
          markPhotoUrlLoaded(src);
          const resolved = event.currentTarget.currentSrc;
          if (resolved && resolved !== src) markPhotoUrlLoaded(resolved);
        }}
        onError={() => {
          markPhotoUrlFailed(src);
          setFailed(src);
        }}
      />
    </span>
  );
});

/** Miniatura sem container fixo: usada dentro de cartões de álbum e da galeria de Legends. */
export const StickerThumb = memo(function StickerThumb({
  sticker,
  sizes,
  grid = false,
  eager,
  priority,
}: {
  sticker: StickerItem;
  sizes?: string;
  grid?: boolean;
  eager?: boolean;
  priority?: PhotoPriority;
}) {
  return <PhotoImage key={grid ? sticker.id + ':grid' : sticker.id} grid={grid} sticker={sticker} sizes={sizes} eager={eager} priority={priority} />;
});

/** Miniatura estática de figurinha em caixa fixa (usada em linhas, tiles e chips). */
export const StickerPhoto = memo(function StickerPhoto({
  sticker,
  sizes,
  eager,
  priority,
}: {
  sticker: StickerItem;
  sizes?: string;
  eager?: boolean;
  priority?: PhotoPriority;
}) {
  if (sticker.edition === '2018' && sticker.collection !== 'albums') return null;
  return (
    <span className="sticker-photo">
      <PhotoImage key={sticker.id} sticker={sticker} sizes={sizes ?? '64px'} eager={eager} priority={priority} />
    </span>
  );
});
