import { getCard } from './catalog';
import { computeScores } from './scoring';
import { opponentOf } from './helpers';
import { playableActions } from './validation';
import type { GameAction, GameState, PlayerId } from '../types/game';

export function chooseAiAction(state: GameState, player: PlayerId): GameAction {
  if (state.phase === 'mulligan') return { type: 'MULLIGAN', player, cardUids: [] };
  const rival = opponentOf(player);
  const scores = computeScores(state);
  if (state.players[rival].passed && scores[player].total > scores[rival].total) return { type: 'PASS', player };
  let best: { action: GameAction; value: number } | null = null;
  for (const instance of state.players[player].hand) {
    const card = getCard(instance.cardId);
    for (const action of playableActions(state, player, instance.uid)) {
      let value = card.power + (card.rowType === 'building' ? 4 : 0);
      if (card.ability.type === 'spy') value = 5 - card.power;
      if (card.ability.type === 'resurrect' && action.targetUid) value += getCard(state.players[player].discard.find((item) => item.uid === action.targetUid)!.cardId).power;
      if (card.ability.type === 'weather') {
        const own = card.ability.effect === 'rain' ? scores[player].melee : scores[player].ranged;
        const enemy = card.ability.effect === 'rain' ? scores[rival].melee : scores[rival].ranged;
        value = card.ability.effect === 'siege' ? (action.targetPlayer === rival ? 3 : -3) : card.ability.effect === 'clear' ? 0 : enemy - own;
      }
      if (!best || value > best.value) best = { action, value };
    }
  }
  return best?.action ?? { type: 'PASS', player };
}
