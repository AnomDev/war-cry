import { useState } from 'react';
import { getCard } from '../gameEngine';
import type { CardInstance } from '../types/game';
import { CardView } from './CardView';

export function Mulligan({ hand, deckSize, onConfirm }: { hand: CardInstance[]; deckSize: number; onConfirm: (uids: string[]) => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  const max = Math.min(2, deckSize);
  return (
    <div className="wc-confirm-overlay">
      <section className="wc-wood wc-mulligan" role="dialog" aria-modal="true" aria-labelledby="mulligan-title">
        <h2 id="mulligan-title">Elige tu mano inicial</h2>
        <p>Selecciona hasta {max} cartas para cambiarlas. Recibirás cartas aleatorias del mazo.</p>
        <div className="wc-mulligan-cards">
          {hand.map((item) => <CardView key={item.uid} card={getCard(item.cardId)} selected={selected.includes(item.uid)} onClick={() => setSelected((current) => current.includes(item.uid) ? current.filter((uid) => uid !== item.uid) : current.length < max ? [...current, item.uid] : current)} />)}
        </div>
        <button type="button" className="wc-btn wc-btn--brass" onClick={() => onConfirm(selected)}>Confirmar ({selected.length}/{max})</button>
      </section>
    </div>
  );
}
