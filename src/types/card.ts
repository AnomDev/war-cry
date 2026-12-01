export type Civilization = 'vetones' | 'romanos' | 'xiongnu' | 'dacios';

export type RowType = 'melee' | 'ranged' | 'building';

export type UnitRow = Exclude<RowType, 'building'>;

/**
 * Habilidades de las cartas. Son datos puros: el motor las interpreta en `gameEngine/abilities.ts`.
 * - `onDeploy*`: se resuelven una sola vez al jugar la carta.
 * - `onTurn*`: edificios de la Fila 3; se activan al comenzar cada turno de su dueño.
 * - `rowAura`, `adjacentBonus`, `buildingSynergy`: pasivas, se recalculan al contar la fuerza.
 */
export type Ability =
  | { type: 'none' }
  | { type: 'spy' }
  | { type: 'resurrect' }
  | { type: 'synergy' }
  | { type: 'weather'; effect: 'rain' | 'fog' | 'siege' | 'clear' }
  | { type: 'onDeployBoostRow'; row: UnitRow; amount: number }
  | { type: 'onDeployWeakenRow'; row: UnitRow; amount: number }
  | { type: 'onDeployDraw'; count: number }
  | { type: 'onDeployDestroyBuilding' }
  | { type: 'targetedAura'; amount: number; cardId?: string; hero?: boolean }
  | { type: 'onTurnSpawnUnit'; row: UnitRow; tokenName: string; tokenPower: number }
  | { type: 'onTurnBoostRow'; row: UnitRow; amount: number }
  | { type: 'rowAura'; row: UnitRow; amount: number }
  | { type: 'adjacentBonus'; amount: number }
  | { type: 'buildingSynergy'; amount: number };

export type AbilityType = Ability['type'];

export interface Card {
  id: string;
  name: string;
  civilization: Civilization;
  rowType: RowType;
  hero?: boolean;
  kind?: 'weather';
  cost: number;
  power: number;
  ability: Ability;
  description: string;
  /** Ruta del sprite relativa a `src/sprites/` (p. ej. `veton/VTN_castro.jpg`). Opcional: sin ella la carta se muestra sin imagen. */
  image?: string;
}
