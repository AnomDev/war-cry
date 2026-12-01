import { resolveDeploy } from './abilities';
import { getCard } from './catalog';
import { firstFreeSlot, validateAction } from './validation';
import { addLog, createUnitFromCard, drawCards, opponentOf } from './helpers';
import { seededRng, shuffle } from './rng';
import { nextTurn, startTurn } from './turns';
import type { ActionResult, GameAction, GameState } from '../types/game';

export function applyAction(state: GameState, action: GameAction): ActionResult {
  const error = validateAction(state, action);
  if (error) return { ok: false, state, error };
  const next = structuredClone(state);
  const player = next.players[action.player];
  if (action.type === 'MULLIGAN') {
    const returned = player.hand.filter((item) => action.cardUids.includes(item.uid));
    player.hand = player.hand.filter((item) => !action.cardUids.includes(item.uid));
    drawCards(player, returned.length);
    player.deck = shuffle([...player.deck, ...returned], seededRng(next.seed ^ (action.player === 'p1' ? 0x14cc : 0x71af)));
    next.mulliganDone[action.player] = true;
    addLog(next, action.player, `Cambia ${returned.length} carta(s) de su mano inicial.`);
    if (next.mulliganDone.p1 && next.mulliganDone.p2) {
      next.phase = 'battle';
      addLog(next, null, `Comienza la ronda 1. Empieza ${next.firstPlayer === 'p1' ? 'el jugador 1' : 'el jugador 2'}.`);
      startTurn(next, next.firstPlayer);
    }
    return { ok: true, state: next };
  }
  if (action.type === 'PASS') {
    player.passed = true;
    addLog(next, action.player, `${action.player === 'p1' ? 'Jugador 1' : 'Jugador 2'} pasa.`);
    nextTurn(next, action.player);
    return { ok: true, state: next };
  }
  const [instance] = player.hand.splice(player.hand.findIndex((item) => item.uid === action.cardUid), 1);
  const card = getCard(instance.cardId);
  const ability = card.ability;
  if (ability.type === 'weather') {
    if (ability.effect === 'rain') next.weather.rain = true;
    else if (ability.effect === 'fog') next.weather.fog = true;
    else if (ability.effect === 'siege' && action.targetUid) next.weather.sieges.push(action.targetUid);
    else if (ability.effect === 'clear') {
      next.weather = { rain: false, fog: false, sieges: [] };
    }
    player.discard.push(instance);
    addLog(next, action.player, `Juega ${card.name}.`, ability.effect === 'clear' ? 'clear-weather' : undefined);
  } else if (card.rowType === 'building') {
    const slot = action.targetSlot ?? firstFreeSlot(next, action.player);
    const replaced = player.board.building[slot];
    if (replaced) {
      player.discard.push(replaced);
      next.weather.sieges = next.weather.sieges.filter((uid) => uid !== replaced.uid);
      addLog(next, action.player, `${getCard(replaced.cardId).name} es reemplazado.`);
    }
    player.board.building[slot] = instance;
    addLog(next, action.player, `Levanta ${card.name} en el hueco ${slot + 1} de la Fila 3.`);
    resolveDeploy(next, action.player, card, null);
  } else {
    const unit = createUnitFromCard(instance.uid, card);
    if (ability.type === 'spy') {
      unit.owner = action.player;
      next.players[opponentOf(action.player)].board[card.rowType].push(unit);
      const drawn = drawCards(player, 2);
      addLog(next, action.player, `${card.name} se despliega en el campo rival; roba ${drawn} carta(s).`);
    } else {
      const row = player.board[card.rowType];
      const lastMatching = card.ability.type === 'synergy' ? row.map((other) => other.name).lastIndexOf(card.name) : -1;
      if (lastMatching < 0) row.push(unit);
      else row.splice(lastMatching + 1, 0, unit);
      addLog(next, action.player, `Despliega ${card.name} (${card.power}).`);
      if (ability.type === 'resurrect' && action.targetUid) {
        const [revived] = player.discard.splice(player.discard.findIndex((item) => item.uid === action.targetUid), 1);
        const revivedCard = getCard(revived.cardId);
        if (revivedCard.rowType !== 'building') {
          const row = player.board[revivedCard.rowType];
          const lastMatching = revivedCard.ability.type === 'synergy' ? row.map((other) => other.name).lastIndexOf(revivedCard.name) : -1;
          const revivedUnit = createUnitFromCard(revived.uid, revivedCard);
          if (lastMatching < 0) row.push(revivedUnit);
          else row.splice(lastMatching + 1, 0, revivedUnit);
          addLog(next, action.player, `${card.name} resucita a ${revivedCard.name}.`);
        }
      } else resolveDeploy(next, action.player, card, unit);
    }
  }
  nextTurn(next, action.player);
  return { ok: true, state: next };
}
