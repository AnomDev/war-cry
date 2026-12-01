import { useCallback, useEffect, useState } from 'react';
import { applyAction, chooseAiAction, createGame } from '../gameEngine';
import type { Civilization } from '../types/card';
import type { GameAction, GameState } from '../types/game';

const AI_DELAY_MS = 800;

/** Jugador humano = p1, IA = p2. Todo el estado vive en el motor; el hook solo lo conserva y programa el turno de la IA. */
export function useGame(playerCiv: Civilization, enemyCiv: Civilization, paused = false) {
  const [state, setState] = useState<GameState>(() => createGame({ p1: playerCiv, p2: enemyCiv, seed: Date.now() % 100000 }));
  const [error, setError] = useState<string | null>(null);
  const [acknowledgedRounds, setAcknowledgedRounds] = useState(0);
  const pendingRound = state.roundResults[acknowledgedRounds] ?? null;

  const dispatch = useCallback((action: GameAction) => {
    setState((current) => {
      if (paused || current.roundResults.length > acknowledgedRounds) return current;
      const result = applyAction(current, action);
      setError(result.ok ? null : (result.error ?? 'Jugada inválida.'));
      return result.state;
    });
  }, [acknowledgedRounds, paused]);

  useEffect(() => {
    if (paused || pendingRound || state.status !== 'playing' || state.currentPlayer !== 'p2') return;
    const timer = window.setTimeout(() => dispatch(chooseAiAction(state, 'p2')), AI_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [state, dispatch, pendingRound, paused]);

  const acknowledgeRound = useCallback(() => {
    setAcknowledgedRounds((current) => Math.min(current + 1, state.roundResults.length));
  }, [state.roundResults.length]);

  return { state, error, dispatch, pendingRound, acknowledgeRound };
}
