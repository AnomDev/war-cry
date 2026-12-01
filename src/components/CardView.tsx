import type { PointerEventHandler } from 'react';
import type { Card } from '../types/card';
import { CIV_INFO, ROW_NAME, civStyle } from './civInfo';
import { Pedestal } from './Pedestal';

interface Props {
  card: Card;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  compact?: boolean;
  onPointerDown?: PointerEventHandler<HTMLButtonElement>;
  onPointerMove?: PointerEventHandler<HTMLButtonElement>;
  onPointerUp?: PointerEventHandler<HTMLButtonElement>;
  onPointerCancel?: PointerEventHandler<HTMLButtonElement>;
  draggableCard?: boolean;
}

export function CardView({ card, onClick, disabled, selected, compact, onPointerDown, onPointerMove, onPointerUp, onPointerCancel, draggableCard }: Props) {
  const info = CIV_INFO[card.civilization];
  const isBuilding = card.rowType === 'building';
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      disabled={disabled}
      style={civStyle(card.civilization)}
      aria-pressed={selected}
      aria-label={`${card.name}${isBuilding ? ', edificio' : `, fuerza ${card.power}`}. ${card.description}`}
      className={`wc-card ${compact ? 'wc-card--compact' : ''} ${selected ? 'wc-card--selected' : ''} ${draggableCard ? 'wc-card--draggable' : ''}`}
    >
      <span className="wc-card-head">
        <span className="wc-card-name">{card.name}</span>

      </span>
      <Pedestal image={card.image} fallback={info.name[0]} className="wc-card-art" />
      <span className="wc-ribbon">{card.kind === 'weather' ? 'Clima' : `${card.hero ? 'Héroe · ' : ''}${ROW_NAME[card.rowType]}`}</span>
      <span className="wc-card-text">{card.description}</span>
      {!isBuilding && (
        <span className="wc-power" title="Fuerza">
          {card.power}
        </span>
      )}
    </button>
  );
}
