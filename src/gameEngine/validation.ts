import { getCard } from './catalog';
import { MAX_BUILDINGS, ROW_CAPACITY } from './constants';
import { opponentOf } from './helpers';
import type { GameAction, GameState, PlayerId } from '../types/game';

export function firstFreeSlot(state: GameState, playerId: PlayerId): number {
  return state.players[playerId].board.building.findIndex((slot) => slot === null);
}

export function validateAction(state: GameState, action: GameAction): string | null {
  if (state.status !== 'playing') return 'La partida ha terminado.';
  if (action.type === 'MULLIGAN') {
    if (state.phase !== 'mulligan' || state.mulliganDone[action.player]) return 'El cambio inicial ya terminó.';
    const player = state.players[action.player];
    if (action.cardUids.length > 2 || new Set(action.cardUids).size !== action.cardUids.length) return 'Elige hasta dos cartas distintas.';
    if (action.cardUids.some((uid) => !player.hand.some((item) => item.uid === uid))) return 'La carta no está en tu mano.';
    if (action.cardUids.length > player.deck.length) return 'No quedan suficientes cartas para cambiar.';
    return null;
  }
  if (state.phase !== 'battle') return 'Completa el cambio inicial primero.';
  if (action.player !== state.currentPlayer) return 'No es tu turno.';
  const player = state.players[action.player];
  if (player.passed) return 'Ya has pasado en esta ronda.';
  if (action.type === 'PASS') return null;
  const instance = player.hand.find((item) => item.uid === action.cardUid);
  if (!instance) return 'La carta no está en tu mano.';
  const card = getCard(instance.cardId);
  const enemy = state.players[opponentOf(action.player)];
  if (card.ability.type === 'weather') {
    const effect = card.ability.effect;
    if (effect === 'rain' && state.weather.rain) return 'Ya está lloviendo.';
    if (effect === 'fog' && state.weather.fog) return 'Ya hay niebla.';
    if (effect === 'siege') {
      if (!action.targetPlayer || !action.targetUid) return 'Elige un edificio en juego.';
      const building = state.players[action.targetPlayer].board.building.find((item) => item?.uid === action.targetUid);
      if (!building || getCard(building.cardId).hero) return 'Elige un edificio en juego que no sea héroe.';
      if (state.weather.sieges.includes(action.targetUid)) return 'Ese edificio ya está sitiado.';
    }
    if (effect === 'clear' && !state.weather.rain && !state.weather.fog && state.weather.sieges.length === 0) return 'No hay efectos climáticos activos.';
    return null;
  }
  if (card.ability.type === 'spy' && card.rowType === 'building') return 'El espía debe ser una unidad.';
  if (card.rowType === 'building') {
    if (action.targetSlot !== undefined) {
      if (!Number.isInteger(action.targetSlot) || action.targetSlot < 0 || action.targetSlot >= MAX_BUILDINGS) return 'Hueco de edificio inválido.';
      return null;
    }
    return firstFreeSlot(state, action.player) < 0 ? 'Fila 3 llena: elige un edificio para reemplazar.' : null;
  }
  const board = card.ability.type === 'spy' ? enemy.board : player.board;
  if (board[card.rowType].length >= ROW_CAPACITY) return 'Esa fila está llena.';
  if (card.ability.type === 'resurrect') {
    const target = player.discard.find((item) => item.uid === action.targetUid);
    if (!target) {
      if (action.targetUid !== undefined) return 'Elige una unidad de tu descarte.';
      const hasTarget = player.discard.some((item) => {
        const revived = getCard(item.cardId);
        return !revived.hero && revived.kind !== 'weather' && revived.rowType !== 'building' && revived.ability.type !== 'spy' && revived.ability.type !== 'resurrect' && player.board[revived.rowType].length + (revived.rowType === card.rowType ? 1 : 0) < ROW_CAPACITY;
      });
      return hasTarget ? 'Elige una unidad de tu descarte.' : null;
    }
    const revived = getCard(target.cardId);
    if (revived.hero || revived.kind === 'weather' || revived.rowType === 'building' || revived.ability.type === 'spy' || revived.ability.type === 'resurrect') return 'Elige una unidad que no sea héroe, espía ni tenga resucitar.';
    const used = revived.rowType === card.rowType ? 1 : 0;
    if (player.board[revived.rowType].length + used >= ROW_CAPACITY) return 'No hay espacio para resucitar esa unidad.';
  }
  return null;
}

export function isPlayable(state: GameState, action: GameAction): boolean { return validateAction(state, action) === null; }

export function playableActions(state: GameState, playerId: PlayerId, cardUid: string): Extract<GameAction, { type: 'PLAY_CARD' }>[] {
  const instance = state.players[playerId].hand.find((item) => item.uid === cardUid);
  if (!instance) return [];
  const card = getCard(instance.cardId);
  const base = { type: 'PLAY_CARD' as const, player: playerId, cardUid };
  let candidates: Extract<GameAction, { type: 'PLAY_CARD' }>[] = [base];
  if (card.ability.type === 'resurrect') candidates = [base, ...state.players[playerId].discard.map((item) => ({ ...base, targetUid: item.uid }))];
  else if (card.ability.type === 'weather' && card.ability.effect === 'siege') candidates = (['p1', 'p2'] as PlayerId[]).flatMap((targetPlayer) => state.players[targetPlayer].board.building.filter((building) => building !== null).map((building) => ({ ...base, targetPlayer, targetUid: building.uid })));
  else if (card.rowType === 'building' && card.ability.type !== 'weather') candidates = Array.from({ length: MAX_BUILDINGS }, (_, targetSlot) => ({ ...base, targetSlot }));
  return candidates.filter((action) => isPlayable(state, action));
}

export function hasPlayableCard(state: GameState, playerId: PlayerId): boolean {
  return state.players[playerId].hand.some((instance) => playableActions(state, playerId, instance.uid).length > 0);
}
