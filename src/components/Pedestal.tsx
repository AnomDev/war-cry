import { spriteUrl } from './sprites';

interface Props {
  image?: string;
  /** Texto del escudo que se muestra cuando la carta aún no tiene sprite (inicial de la civilización). */
  fallback?: string;
  className?: string;
}

/** Peana encastrada con el sprite pixel art sobre fondo propio: la transparencia real del PNG deja ver la peana, nunca un damero. */
export function Pedestal({ image, fallback, className = '' }: Props) {
  const url = spriteUrl(image);
  return (
    <span className={`wc-pedestal ${className}`}>
      {url ? <img src={url} alt="" draggable={false} loading="lazy" decoding="async" className="wc-sprite" /> : <span className="wc-crest">{fallback ?? '?'}</span>}
    </span>
  );
}
