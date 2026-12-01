import { CARDS, cardsOfCivilization } from './catalog';
import { DECK_COPIES, INITIAL_HAND_SIZE, MAX_BUILDINGS } from './constants';
import { addLog, drawCards } from './helpers';
import { seededRng, shuffle } from './rng';
import type { Civilization } from '../types/card';
import type { CardInstance, GameState, PlayerId, PlayerState } from '../types/game';

export interface GameSetup {
  p1: Civilization;
  p2: Civilization;
  seed: number;
}

/** Mazo base de una civilización: `DECK_COPIES` copias de cada carta de su catálogo. */
export function buildDeckIds(civilization: Civilization): string[] {
  const ids: string[] = [];
  for (const card of cardsOfCivilization(civilization)) {
    for (let copy = 0; copy < DECK_COPIES; copy++) ids.push(card.id);
  }
  return ids;
}

function createPlayer(id: PlayerId, civilization: Civilization, state: GameState, rng: () => number): PlayerState {
  const deck: CardInstance[] = shuffle(buildDeckIds(civilization), rng).map((cardId) => {
    const uid = `${id}-c${state.uidCounter}`;
    state.uidCounter += 1;
    return { uid, cardId };
  });
  const player: PlayerState = {
    id,
    civilization,
    deck,
    hand: [],
    discard: [],
    board: { melee: [], ranged: [], building: Array.from({ length: MAX_BUILDINGS }, () => null) },
    passed: false,
    roundsWon: 0,
  };
  drawCards(player, INITIAL_HAND_SIZE);
  return player;
}

/** Crea una partida nueva. Con la misma `seed` y civilizaciones el resultado es idéntico. */
export function createGame(setup: GameSetup): GameState {
  if (CARDS.length === 0) throw new Error('El catálogo de cartas está vacío.');
  const rng = seededRng(setup.seed);
  const firstPlayer: PlayerId = rng() < 0.5 ? 'p1' : 'p2';
  const state = {
    round: 1,
    status: 'playing',
    currentPlayer: firstPlayer,
    firstPlayer,
    players: {} as Record<PlayerId, PlayerState>,
    roundResults: [],
    winner: null,
    log: [],
    uidCounter: 1,
    seed: setup.seed,
    phase: 'mulligan',
    mulliganDone: { p1: false, p2: true },
    weather: { rain: false, fog: false, sieges: [] },
  } as GameState;
  state.players.p1 = createPlayer('p1', setup.p1, state, rng);
  state.players.p2 = createPlayer('p2', setup.p2, state, rng);
  addLog(state, null, 'Elige hasta dos cartas para cambiar antes de comenzar.');
  return state;
}
