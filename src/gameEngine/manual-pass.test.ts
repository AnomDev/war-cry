import { describe, expect, it } from 'vitest';
import { applyAction, chooseAiAction, createGame, hasPlayableCard } from './index';
import type { GameState } from '../types/game';

function setup(): GameState {
  const state = createGame({ p1: 'romanos', p2: 'dacios', seed: 42 });
  state.phase = 'battle';
  state.currentPlayer = 'p1';
  state.players.p1.passed = false;
  state.players.p2.passed = true;
  state.players.p1.hand = [
    { uid: 'first', cardId: 'rom-centurion' },
    { uid: 'expensive', cardId: 'rom-legionario' },
  ];
  return state;
}

describe('pase explícito', () => {
  it('permite seguir jugando gratuitamente aunque el rival ya haya pasado', () => {
    const result = applyAction(setup(), { type: 'PLAY_CARD', player: 'p1', cardUid: 'first' });
    expect(result.ok).toBe(true);
    const state = result.state;
    expect(state.players.p1.passed).toBe(false);
    expect(state.currentPlayer).toBe('p1');
    expect(state.roundResults).toHaveLength(0);
    expect(hasPlayableCard(state, 'p1')).toBe(true);
    expect(applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'expensive' }).ok).toBe(true);
    const passed = applyAction(state, { type: 'PASS', player: 'p1' });
    expect(passed.ok).toBe(true);
    expect(passed.state.roundResults).toHaveLength(1);
  });

  it('espera el pase incluso con mano vacía o filas llenas', () => {
    const state = setup();
    state.players.p1.hand = [];
    state.currentPlayer = 'p2';
    state.players.p2.passed = false;
    const next = applyAction(state, { type: 'PASS', player: 'p2' }).state;
    expect(next.currentPlayer).toBe('p1');
    expect(next.players.p1.passed).toBe(false);
    expect(next.roundResults).toHaveLength(0);
    expect(applyAction(next, { type: 'PASS', player: 'p1' }).state.roundResults).toHaveLength(1);
  });

  it('la IA decide pasar si no puede jugar, sin bloquear la partida', () => {
    const state = setup();
    state.currentPlayer = 'p2';
    state.players.p2.passed = false;
    state.players.p2.hand = [];
    expect(chooseAiAction(state, 'p2')).toEqual({ type: 'PASS', player: 'p2' });
    const next = applyAction(state, { type: 'PASS', player: 'p2' }).state;
    expect(next.players.p2.passed).toBe(true);
    expect(next.currentPlayer).toBe('p1');
    expect(next.roundResults).toHaveLength(0);
  });
});
