import { LOG_LIMIT } from './constants';
import type { Card } from '../types/card';
import type { CardInstance, GameState, PlayerId, PlayerState, UnitInstance } from '../types/game';

export function opponentOf(player: PlayerId): PlayerId {
  return player === 'p1' ? 'p2' : 'p1';
}

export function nextUid(state: GameState, prefix: string): string {
  const uid = `${prefix}-${state.uidCounter}`;
  state.uidCounter += 1;
  return uid;
}

export function addLog(state: GameState, player: PlayerId | null, text: string, effect?: 'clear-weather'): void {
  const id = state.uidCounter;
  state.uidCounter += 1;
  state.log.push({ id, round: state.round, player, text, ...(effect ? { effect } : {}) });
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
}

export function drawCards(player: PlayerState, count: number): number {
  let drawn = 0;
  while (drawn < count && player.deck.length > 0) {
    player.hand.push(player.deck.shift() as CardInstance);
    drawn += 1;
  }
  return drawn;
}

export function createUnitFromCard(uid: string, card: Card): UnitInstance {
  return { uid, cardId: card.id, name: card.name, basePower: card.power, boost: 0, isToken: false };
}

export function createToken(state: GameState, name: string, power: number): UnitInstance {
  return { uid: nextUid(state, 'tok'), cardId: null, name, basePower: power, boost: 0, isToken: true };
}
