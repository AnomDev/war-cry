import { describe, expect, it } from 'vitest';
import { applyAction, chooseAiAction, CIVILIZATIONS, createGame } from './index';

describe('simulación IA contra IA', () => {
  it('toda combinación de civilizaciones termina sin atascarse y sin jugadas ilegales', () => {
    for (const p1 of CIVILIZATIONS) {
      for (const p2 of CIVILIZATIONS) {
        for (const seed of [1, 2, 3]) {
          let state = createGame({ p1, p2, seed });
          state = applyAction(state, { type: 'MULLIGAN', player: 'p1', cardUids: [] }).state;
          let steps = 0;
          while (state.status === 'playing') {
            const result = applyAction(state, chooseAiAction(state, state.currentPlayer));
            expect(result.ok, `${p1} vs ${p2} seed ${seed}: ${result.error}`).toBe(true);
            state = result.state;
            expect(++steps).toBeLessThan(400);
          }
          expect(state.winner).not.toBeNull();
        }
      }
    }
  });
});
