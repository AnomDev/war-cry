import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { createGame } from '../gameEngine';
import { useGame } from './useGame';

const fixture = vi.hoisted(() => ({ seed: 3 }));
vi.mock('../gameEngine', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../gameEngine')>();
  return { ...actual, createGame: (setup: Parameters<typeof actual.createGame>[0]) => {
    const state = actual.createGame({ ...setup, seed: fixture.seed });
    state.currentPlayer = 'p1';
    state.phase = 'battle';
    state.firstPlayer = 'p1';
    state.players.p2.passed = true;
    return state;
  } };
});

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('pausa entre rondas', () => {
  it('espera a reconocer el resultado antes de aceptar acciones', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useGame('vetones', 'xiongnu'));
    act(() => result.current.dispatch({ type: 'PASS', player: 'p1' }));
    expect(result.current.pendingRound?.round).toBe(1);
    const snapshot = result.current.state;
    act(() => result.current.dispatch({ type: 'PASS', player: 'p1' }));
    act(() => { vi.advanceTimersByTime(5000); });
    expect(result.current.state).toEqual(snapshot);
    act(() => result.current.acknowledgeRound());
    expect(result.current.pendingRound).toBeNull();
  });

  it('mantiene pausada la IA antes de comenzar', () => {
    vi.useFakeTimers();
    fixture.seed = 3;
    const initial = createGame({ p1: 'vetones', p2: 'xiongnu', seed: 3 });
    expect(initial.currentPlayer).toBe('p1');
    const { result } = renderHook(() => useGame('vetones', 'xiongnu', true));
    const snapshot = result.current.state;
    act(() => result.current.dispatch({ type: 'PASS', player: 'p1' }));
    act(() => { vi.advanceTimersByTime(5000); });
    expect(result.current.state).toEqual(snapshot);
  });
});
