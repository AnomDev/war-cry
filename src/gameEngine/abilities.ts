import { tryGetCard } from './catalog';
import { ROW_CAPACITY } from './constants';
import { addLog, createToken, drawCards, opponentOf } from './helpers';
import type { Card, UnitRow } from '../types/card';
import type { GameState, PlayerId, UnitInstance } from '../types/game';

const ROW_NAME: Record<UnitRow, string> = { melee: 'primera línea', ranged: 'segunda fila' };

function isHero(unit: UnitInstance): boolean {
  return unit.cardId !== null && tryGetCard(unit.cardId)?.hero === true;
}

function weakestUnit(units: UnitInstance[]): UnitInstance | undefined {
  let best: UnitInstance | undefined;
  for (const unit of units) {
    if (isHero(unit)) continue;
    if (!best || unit.basePower + unit.boost < best.basePower + best.boost) best = unit;
  }
  return best;
}

/** Efectos de despliegue: se resuelven una vez, justo después de colocar la carta. Las pasivas se leen en `scoring.ts`. */
export function resolveDeploy(state: GameState, player: PlayerId, card: Card, deployed: UnitInstance | null): void {
  const own = state.players[player];
  const enemy = state.players[opponentOf(player)];
  const ability = card.ability;
  switch (ability.type) {
    case 'onDeployBoostRow': {
      const targets = own.board[ability.row].filter((unit) => unit !== deployed && !isHero(unit));
      for (const unit of targets) unit.boost += ability.amount;
      if (targets.length > 0) addLog(state, player, `${card.name}: +${ability.amount} a ${targets.length} unidad(es) de su ${ROW_NAME[ability.row]}.`);
      break;
    }
    case 'onDeployWeakenRow': {
      const targets = enemy.board[ability.row].filter((unit) => !isHero(unit));
      for (const unit of targets) unit.boost -= ability.amount;
      if (targets.length > 0) addLog(state, player, `${card.name}: -${ability.amount} a ${targets.length} unidad(es) enemigas de ${ROW_NAME[ability.row]}.`);
      break;
    }
    case 'onDeployDraw': {
      const drawn = drawCards(own, ability.count);
      if (drawn > 0) addLog(state, player, `${card.name}: roba ${drawn} carta(s).`);
      break;
    }
    case 'onDeployDestroyBuilding': {
      const slot = enemy.board.building.findIndex((building) => building !== null);
      if (slot >= 0) {
        const building = enemy.board.building[slot];
        if (building) {
          enemy.discard.push(building);
          enemy.board.building[slot] = null;
          state.weather.sieges = state.weather.sieges.filter((uid) => uid !== building.uid);
          addLog(state, player, `${card.name}: destruye ${tryGetCard(building.cardId)?.name ?? 'un edificio enemigo'}.`);
        }
      } else {
        addLog(state, player, `${card.name}: no hay edificios enemigos que destruir.`);
      }
      break;
    }
    default:
      break;
  }
}

/** Activa los edificios de la Fila 3 de `player` (de izquierda a derecha). Los reclutamientos solo ocurren si hay hueco en la fila destino. */
export function activateBuildings(state: GameState, player: PlayerId): void {
  const own = state.players[player];
  for (const slot of own.board.building) {
    if (!slot || state.weather.sieges.includes(slot.uid)) continue;
    const card = tryGetCard(slot.cardId);
    if (!card) continue;
    const ability = card.ability;
    if (ability.type === 'onTurnSpawnUnit') {
      const row = own.board[ability.row];
      if (row.length >= ROW_CAPACITY) {
        addLog(state, player, `${card.name}: ${ROW_NAME[ability.row]} llena, no recluta.`);
        continue;
      }
      row.push(createToken(state, ability.tokenName, ability.tokenPower));
      addLog(state, player, `${card.name}: recluta ${ability.tokenName} (${ability.tokenPower}) en ${ROW_NAME[ability.row]}.`);
    } else if (ability.type === 'onTurnBoostRow') {
      const target = weakestUnit(own.board[ability.row]);
      if (!target) continue;
      target.boost += ability.amount;
      addLog(state, player, `${card.name}: +${ability.amount} a ${target.name}.`);
    }
  }
}
