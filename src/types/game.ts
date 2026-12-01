import type { Civilization, UnitRow } from './card';

export type PlayerId = 'p1' | 'p2';

/** Copia concreta de una carta en un mazo, mano o edificio. */
export interface CardInstance {
  uid: string;
  cardId: string;
}

/** Unidad en Fila 1 o 2. Las fichas (`isToken`) las generan los edificios y no tienen carta de catálogo. */
export interface UnitInstance {
  uid: string;
  cardId: string | null;
  name: string;
  basePower: number;
  /** Modificador permanente (positivo o negativo) aplicado por habilidades. */
  boost: number;
  isToken: boolean;
  owner?: PlayerId;
}

export type BuildingSlot = CardInstance | null;

export interface PlayerBoard {
  melee: UnitInstance[];
  ranged: UnitInstance[];
  /** Siempre con exactamente `MAX_BUILDINGS` posiciones. */
  building: BuildingSlot[];
}

export interface PlayerState {
  id: PlayerId;
  civilization: Civilization;
  deck: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];
  board: PlayerBoard;
  passed: boolean;
  roundsWon: number;
}

export interface RoundResult {
  round: number;
  scores: Record<PlayerId, number>;
  winner: PlayerId | 'draw';
}

export interface LogEntry {
  id: number;
  round: number;
  player: PlayerId | null;
  text: string;
  effect?: 'clear-weather';
}

export interface GameState {
  round: number;
  status: 'playing' | 'finished';
  currentPlayer: PlayerId;
  firstPlayer: PlayerId;
  players: Record<PlayerId, PlayerState>;
  roundResults: RoundResult[];
  winner: PlayerId | 'draw' | null;
  log: LogEntry[];
  uidCounter: number;
  seed: number;
  phase: 'mulligan' | 'battle';
  mulliganDone: Record<PlayerId, boolean>;
  weather: { rain: boolean; fog: boolean; sieges: string[] };
}

export type GameAction =
  | { type: 'MULLIGAN'; player: PlayerId; cardUids: string[] }
  | { type: 'PLAY_CARD'; player: PlayerId; cardUid: string; targetSlot?: number; targetPlayer?: PlayerId; targetUid?: string; clearEffect?: 'rain' | 'fog' | 'siege' }
  | { type: 'PASS'; player: PlayerId };

export interface ActionResult {
  ok: boolean;
  state: GameState;
  error?: string;
}

export interface RowScores {
  melee: number;
  ranged: number;
  building: number;
  total: number;
}

export type Scores = Record<PlayerId, RowScores>;

export type { UnitRow };
