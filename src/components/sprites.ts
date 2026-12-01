import { tryGetCard } from '../gameEngine';

const SPRITES = import.meta.glob<string>('../sprites/**/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** URL empaquetada de un sprite a partir de la ruta guardada en `cards.json`; `undefined` si no existe. */
export function spriteUrl(image: string | undefined): string | undefined {
  return image ? SPRITES[`../sprites/${image}`] : undefined;
}

export function cardSpriteUrl(cardId: string | null): string | undefined {
  return cardId ? spriteUrl(tryGetCard(cardId)?.image) : undefined;
}

export function allSpritePaths(): string[] {
  return Object.keys(SPRITES).map((key) => key.replace('../sprites/', ''));
}
