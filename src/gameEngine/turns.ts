import { activateBuildings } from './abilities';
import { MAX_ROUNDS, ROUNDS_TO_WIN } from './constants';
import { addLog, opponentOf } from './helpers';
import { computeScores } from './scoring';
import type { GameState, PlayerId } from '../types/game';

const LABEL: Record<PlayerId, string> = { p1: 'Jugador 1', p2: 'Jugador 2' };

/** Cierra la ronda: puntúa, descarta unidades (los edificios permanecen) y prepara la siguiente o termina la partida. */
export function endRound(state: GameState): void {
  const scores = computeScores(state);
  const p1 = scores.p1.total;
  const p2 = scores.p2.total;
  const winner: PlayerId | 'draw' = p1 === p2 ? 'draw' : p1 > p2 ? 'p1' : 'p2';
  state.roundResults.push({ round: state.round, scores: { p1, p2 }, winner });

  if (winner === 'draw') {
    state.players.p1.roundsWon += 1;
    state.players.p2.roundsWon += 1;
  } else {
    state.players[winner].roundsWon += 1;
  }
  addLog(state, null, `Fin de la ronda ${state.round}: ${p1} - ${p2}. ${winner === 'draw' ? 'Empate.' : `Gana ${LABEL[winner]}.`}`);

  const won1 = state.players.p1.roundsWon;
  const won2 = state.players.p2.roundsWon;
  if (won1 >= ROUNDS_TO_WIN || won2 >= ROUNDS_TO_WIN || state.round >= MAX_ROUNDS) {
    state.status = 'finished';
    state.winner = won1 === won2 ? 'draw' : won1 > won2 ? 'p1' : 'p2';
    addLog(state, null, state.winner === 'draw' ? 'La partida termina en empate.' : `${LABEL[state.winner]} gana la partida.`);
    return;
  }

  for (const id of ['p1', 'p2'] as PlayerId[]) {
    const player = state.players[id];
    for (const row of ['melee', 'ranged'] as const) {
      for (const unit of player.board[row]) {
        if (!unit.isToken && unit.cardId) state.players[unit.owner ?? id].discard.push({ uid: unit.uid, cardId: unit.cardId });
      }
      player.board[row] = [];
    }
    player.passed = false;
  }

  state.weather = { rain: false, fog: false, sieges: [] };
  state.round += 1;
  state.firstPlayer = winner === 'draw' ? opponentOf(state.firstPlayer) : winner;
  state.currentPlayer = state.firstPlayer;
  addLog(state, null, `Comienza la ronda ${state.round}. Empieza ${LABEL[state.firstPlayer]}.`);
}

export function startTurn(state: GameState, player: PlayerId): void {
  state.currentPlayer = player;
  activateBuildings(state, player);
}

/** Cede el turno tras la acción de `actor`: ronda nueva si ambos han pasado, rival si sigue activo, o el mismo jugador. */
export function nextTurn(state: GameState, actor: PlayerId): void {
  if (state.players.p1.passed && state.players.p2.passed) {
    endRound(state);
    if (state.status === 'finished') return;
    startTurn(state, state.firstPlayer);
    return;
  }
  const rival = opponentOf(actor);
  startTurn(state, state.players[rival].passed ? actor : rival);
}
