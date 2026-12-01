import { tryGetCard } from './catalog';
import type { GameState, PlayerId, PlayerState, RowScores, Scores, UnitRow } from '../types/game';

function rowAuraBonus(player: PlayerState, row: UnitRow, weather?: GameState['weather']): number {
  let bonus = 0;
  for (const slot of player.board.building) {
    if (!slot || weather?.sieges.includes(slot.uid)) continue;
    const ability = tryGetCard(slot.cardId)?.ability;
    if (ability?.type === 'rowAura' && ability.row === row) bonus += ability.amount;
  }
  return bonus;
}

function buildingCount(player: PlayerState): number {
  return player.board.building.filter((slot) => slot !== null).length;
}

/** Fuerza efectiva de una unidad: base + modificadores permanentes + pasivas de adyacencia, sinergia y auras de edificio. */
export function unitPower(player: PlayerState, row: UnitRow, index: number, weather?: GameState['weather']): number {
  const units = player.board[row];
  const unit = units[index];
  if (!unit) return 0;
  const card = unit.cardId ? tryGetCard(unit.cardId) : undefined;
  if (!card?.hero && ((row === 'melee' && weather?.rain) || (row === 'ranged' && weather?.fog))) return 1;
  let value = Math.max(0, unit.basePower + (card?.hero ? 0 : unit.boost));
  const ability = card?.ability;
  if (ability?.type === 'adjacentBonus') {
    const neighbours = (index > 0 ? 1 : 0) + (index < units.length - 1 ? 1 : 0);
    value += ability.amount * neighbours;
  }
  if (ability?.type === 'buildingSynergy') value += ability.amount * buildingCount(player);
  if (ability?.type === 'synergy') {
    let left = index;
    let right = index;
    while (left > 0 && units[left - 1].name === unit.name) left--;
    while (right < units.length - 1 && units[right + 1].name === unit.name) right++;
    value *= 2 ** (right - left);
  }
  if (card?.hero) return value;
  for (const slot of player.board.building) {
    if (!slot || !card || weather?.sieges.includes(slot.uid)) continue;
    const aura = tryGetCard(slot.cardId)?.ability;
    if (aura?.type === 'targetedAura' && ((aura.cardId && aura.cardId === card.id) || (aura.hero && card.hero))) {
      value += aura.amount;
    }
  }
  return value + rowAuraBonus(player, row, weather);
}

export function rowPower(player: PlayerState, row: UnitRow, weather?: GameState['weather']): number {
  return player.board[row].reduce((sum, _unit, index) => sum + unitPower(player, row, index, weather), 0);
}

export function buildingPower(player: PlayerState): number {
  return player.board.building.reduce((sum, slot) => sum + (slot ? (tryGetCard(slot.cardId)?.power ?? 0) : 0), 0);
}

export function playerScores(player: PlayerState, weather?: GameState['weather']): RowScores {
  const melee = rowPower(player, 'melee', weather);
  const ranged = rowPower(player, 'ranged', weather);
  const building = buildingPower(player);
  return { melee, ranged, building, total: melee + ranged + building };
}

export function computeScores(state: GameState): Scores {
  const result = {} as Scores;
  for (const id of ['p1', 'p2'] as PlayerId[]) result[id] = playerScores(state.players[id], state.weather);
  return result;
}
