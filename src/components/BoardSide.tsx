import { MAX_BUILDINGS, tryGetCard, unitPower } from '../gameEngine';
import type { RowType } from '../types/card';
import type { GameState, PlayerState, RowScores, UnitRow } from '../types/game';
import { CIV_INFO, ROW_NAME, ROW_ORDINAL, civStyle } from './civInfo';
import { Pedestal } from './Pedestal';

interface Props {
  player: PlayerState;
  scores: RowScores;
  title: string;
  active: boolean;
  targetRow?: RowType | null;
  onTargetClick?: (row: RowType, slot?: number) => void;
  weather?: GameState['weather'];
}

function LaneLabel({ ordinal, name, score }: { ordinal: string; name: string; score: number }) {
  return (
    <div className="wc-plate flex flex-col items-center justify-center rounded-r-none px-1 text-center leading-tight">
      <span className="text-[0.55rem] uppercase tracking-widest opacity-80">{ordinal}</span>
      <span className="text-[0.6rem] font-bold leading-none">{name}</span>
      <span className="wc-brass mt-1 min-w-[2rem] px-1 text-lg font-black leading-tight" title={`Fuerza de la fila: ${score}`}>
        {score}
      </span>
    </div>
  );
}

function UnitLane({ player, row, score, targetRow, onTargetClick, weather }: { player: PlayerState; row: UnitRow; score: number; targetRow?: RowType | null; onTargetClick?: (row: RowType) => void; weather?: GameState['weather'] }) {
  const units = player.board[row];
  const civ = CIV_INFO[player.civilization];
  const effect = row === 'melee' && weather?.rain ? 'rain' : row === 'ranged' && weather?.fog ? 'fog' : null;
  return (
    <div className={`wc-pit wc-lane ${targetRow === row ? 'wc-lane--target' : ''} ${effect ? `wc-weather-${effect}` : ''}`} role="group" aria-label={`${ROW_ORDINAL[row]} ${ROW_NAME[row]}, fuerza ${score}${effect ? ', clima activo: fuerza de las unidades no heroicas fijada en 1' : ''}`} data-drop-row={player.id === 'p1' ? row : undefined}>
      {effect && <span className="wc-weather-overlay" aria-hidden="true" />}
      {effect && <span className="wc-weather-label" role="status">{effect === 'rain' ? 'LLUVIA' : 'NIEBLA'} · NO HÉROES: 1</span>}
      <LaneLabel ordinal={ROW_ORDINAL[row]} name={ROW_NAME[row]} score={score} />
      <div className="wc-lane-body">
        {targetRow === row && onTargetClick && <button type="button" className="wc-lane-action" onClick={() => onTargetClick(row)}>Desplegar aquí</button>}
        {units.length === 0 && <span className="wc-lane-empty">Sin unidades</span>}
        {units.map((unit, index) => {
          const card = unit.cardId ? tryGetCard(unit.cardId) : undefined;
          return (
            <div key={unit.uid} className={`wc-unit ${unit.isToken ? 'wc-unit--token' : ''} ${card?.hero ? 'wc-unit--hero' : ''}`} style={civStyle(player.civilization)} title={card?.hero ? `${unit.name} · Héroe inmune al clima y habilidades ajenas` : unit.name}>
              <Pedestal image={card?.image} fallback={unit.isToken ? 'F' : civ.name[0]} />
              <span className="wc-power" title="Fuerza efectiva">
                {unitPower(player, row, index, weather)}
              </span>
              <span className="wc-unit-name">{unit.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BuildingLane({ player, score, targetRow, onTargetClick, weather }: { player: PlayerState; score: number; targetRow?: RowType | null; onTargetClick?: (row: RowType, slot?: number) => void; weather?: GameState['weather'] }) {
  const slotsClickable = targetRow === 'building';
  return (
    <div className="wc-pit wc-lane" role="group" aria-label={`${ROW_ORDINAL.building} ${ROW_NAME.building}, máximo ${MAX_BUILDINGS}`}>
      <LaneLabel ordinal={ROW_ORDINAL.building} name={`Máx. ${MAX_BUILDINGS}`} score={score} />
      <div className="grid grid-cols-3 gap-2 p-2">
        {player.board.building.map((slot, index) => {
          const card = slot ? tryGetCard(slot.cardId) : undefined;
          const besieged = Boolean(slot && weather?.sieges.includes(slot.uid));
          const className = `wc-bslot ${card ? 'wc-bslot--filled' : ''} ${slotsClickable ? 'wc-bslot--target' : ''} ${besieged ? 'wc-weather-siege' : ''}`;
          const content = card ? (
            <>
              {besieged && <span className="wc-siege-label" role="status">SITIADO · HABILIDAD BLOQUEADA</span>}
              <Pedestal image={card.image} fallback={CIV_INFO[card.civilization].name[0]} className="mb-1 w-[3.4rem]" />
              <span className="text-[0.68rem] font-bold leading-tight">{card.name}</span>
              <span className="hidden text-[0.58rem] leading-tight text-[color:var(--wc-ink-dim)] sm:block">{card.description}</span>
            </>
          ) : (
            <>
              <span className="wc-bslot-num">Hueco {index + 1}</span>
              <span className="text-[0.6rem] text-[color:var(--wc-ink-dim)] opacity-60">libre</span>
            </>
          );
          return slotsClickable ? (
            <button key={index} type="button" data-drop-row="building" data-drop-slot={index} onClick={() => onTargetClick?.('building', index)} className={className} aria-label={card ? `Reemplazar ${card.name} en el hueco ${index + 1}` : `Construir en el hueco ${index + 1}`}>
              {content}
            </button>
          ) : (
            <div key={index} className={className} data-drop-row={player.id === 'p1' ? 'building' : undefined} data-drop-slot={player.id === 'p1' ? index : undefined}>
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PlayerHeader({ player, scores, title, active }: Omit<Props, 'targetRow' | 'onTargetClick'>) {
  const info = CIV_INFO[player.civilization];
  return (
    <header className="wc-plate flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-1.5">
      <span className="flex flex-wrap items-center gap-2">
        <span className="wc-engraved text-sm !text-[#f4efe3]">
          {title} · {info.name}
        </span>
        {active && <span className="wc-chip wc-chip--turn">Turno</span>}
        {player.passed && <span className="wc-chip wc-chip--pass">Pasó</span>}
      </span>
      <span className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="wc-chip wc-chip--info" title="Rondas ganadas">
          Rondas {player.roundsWon}
        </span>
        <span className="wc-brass px-2 py-0.5 text-base font-black" title="Fuerza total">
          {scores.total}
        </span>
      </span>
    </header>
  );
}

export function BoardSide({ player, scores, title, active, targetRow, onTargetClick, weather }: Props) {
  return (
    <section className="wc-board-side" aria-label={title}>
      <PlayerHeader player={player} scores={scores} title={title} active={active} />
      <UnitLane player={player} row="melee" score={scores.melee} targetRow={targetRow} onTargetClick={onTargetClick} weather={weather} />
      <UnitLane player={player} row="ranged" score={scores.ranged} targetRow={targetRow} onTargetClick={onTargetClick} weather={weather} />
      <BuildingLane player={player} score={scores.building} targetRow={targetRow} onTargetClick={onTargetClick} weather={weather} />
    </section>
  );
}

export function PileRail({ player }: { player: PlayerState }) {
  return (
    <div className="wc-rail" aria-label={`Mazo y descarte de ${CIV_INFO[player.civilization].name}`}>
      <div className="wc-pit wc-pile" title="Cartas en el mazo">
        <span className={`wc-stack ${player.deck.length === 0 ? 'wc-stack--empty' : ''}`} />
        <span className="wc-pile-count">{player.deck.length}</span>
        <span className="wc-pile-label">Mazo</span>
      </div>
      <div className="wc-pit wc-pile" title="Cartas descartadas">
        <span className={`wc-stack wc-stack--discard ${player.discard.length === 0 ? 'wc-stack--empty' : ''}`} />
        <span className="wc-pile-count">{player.discard.length}</span>
        <span className="wc-pile-label">Descarte</span>
      </div>
    </div>
  );
}
