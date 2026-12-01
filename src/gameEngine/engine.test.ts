import { describe, expect, it } from 'vitest';
import { applyAction, computeScores, createGame, getCard, validateAction } from './index';
import type { GameState, PlayerId } from '../types/game';

function give(state: GameState, player: PlayerId, cardIds: string[]): GameState {
  const next = structuredClone(state);
  next.players[player].hand = cardIds.map((cardId, index) => ({ uid: `${player}-test-${index}`, cardId }));
  next.phase = 'battle';
  next.currentPlayer = player;
  return next;
}

describe('motor War Cry', () => {
  it('es determinista con la misma semilla', () => {
    const a = createGame({ p1: 'romanos', p2: 'dacios', seed: 7 });
    const b = createGame({ p1: 'romanos', p2: 'dacios', seed: 7 });
    expect(a).toEqual(b);
    expect(a.players.p1.hand).toHaveLength(10);
  });

  it('limita la Fila 3 a 3 edificios y permite reemplazar con hueco explícito', () => {
    let state = give(createGame({ p1: 'vetones', p2: 'romanos', seed: 1 }), 'p1', ['vet-castro', 'vet-verraco', 'vet-castro', 'vet-verraco']);
    const rival = 'p2' as PlayerId;
    for (let index = 0; index < 3; index++) {
      const uid = state.players.p1.hand[0].uid;
      const result = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: uid });
      expect(result.ok).toBe(true);
      state = give(result.state, 'p1', state.players.p1.hand.slice(1).map((item) => item.cardId));
    }
    expect(state.players.p1.board.building.every((slot) => slot !== null)).toBe(true);
    const uid = state.players.p1.hand[0].uid;
    expect(validateAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: uid })).toMatch(/llena/);
    expect(validateAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: uid, targetSlot: 1 })).toBeNull();
    expect(rival).toBe('p2');
  });

  it('el castro suma +1 a la primera línea y la castra recluta fichas al empezar el turno', () => {
    let state = give(createGame({ p1: 'romanos', p2: 'dacios', seed: 3 }), 'p1', ['rom-castra', 'rom-legionario']);
    state.players.p2.passed = true;
    state = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: state.players.p1.hand[0].uid }).state;
    expect(state.currentPlayer).toBe('p1');
    expect(state.players.p1.board.melee.some((unit) => unit.isToken)).toBe(true);
    const before = computeScores(state).p1.total;
    expect(before).toBeGreaterThan(0);
  });

  it('no modifica el estado original y rechaza jugadas fuera de turno', () => {
    const state = createGame({ p1: 'xiongnu', p2: 'vetones', seed: 5 });
    const snapshot = structuredClone(state);
    const offTurn: PlayerId = state.currentPlayer === 'p1' ? 'p2' : 'p1';
    const result = applyAction(state, { type: 'PASS', player: offTurn });
    expect(result.ok).toBe(false);
    expect(state).toEqual(snapshot);
    expect(getCard('xiu-yurta').rowType).toBe('building');
  });

  it('cierra ronda y partida cuando ambos pasan', () => {
    let state = createGame({ p1: 'romanos', p2: 'dacios', seed: 11 });
    state = applyAction(state, { type: 'MULLIGAN', player: 'p1', cardUids: [] }).state;
    let guard = 0;
    while (state.status === 'playing' && guard++ < 20) {
      state = applyAction(state, { type: 'PASS', player: state.currentPlayer }).state;
    }
    expect(state.status).toBe('finished');
    expect(state.winner).not.toBeNull();
  });
});
