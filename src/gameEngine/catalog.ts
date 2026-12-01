import cardsData from '../data/cards.json';
import type { Card, Civilization } from '../types/card';

export const CIVILIZATIONS: readonly Civilization[] = ['vetones', 'romanos', 'xiongnu', 'dacios'];

export const CARDS: readonly Card[] = cardsData as unknown as Card[];

const cardsById = new Map<string, Card>(CARDS.map((card) => [card.id, card]));

export function tryGetCard(id: string): Card | undefined {
  return cardsById.get(id);
}

export function getCard(id: string): Card {
  const card = cardsById.get(id);
  if (!card) throw new Error(`Carta desconocida: ${id}`);
  return card;
}

export function cardsOfCivilization(civilization: Civilization): Card[] {
  return CARDS.filter((card) => card.civilization === civilization);
}
