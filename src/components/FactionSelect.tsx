import { CIVILIZATIONS } from '../gameEngine';
import type { Civilization } from '../types/card';
import { CIV_INFO, civStyle } from './civInfo';
import { Pedestal } from './Pedestal';

interface Props {
  playerCiv: Civilization;
  enemyCiv: Civilization;
  onPlayerCiv: (civ: Civilization) => void;
  onEnemyCiv: (civ: Civilization) => void;
  onStart: () => void;
}

function Picker({ label, value, onChange }: { label: string; value: Civilization; onChange: (civ: Civilization) => void }) {
  return (
    <fieldset className="wc-wood p-3">
      <legend className="wc-engraved wc-plate px-3 py-1 text-sm">{label}</legend>
      <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {CIVILIZATIONS.map((civ) => {
          const info = CIV_INFO[civ];
          const selected = value === civ;
          return (
            <button
              key={civ}
              type="button"
              onClick={() => onChange(civ)}
              aria-pressed={selected}
              style={civStyle(civ)}
              className={`wc-card !min-h-0 !w-full flex-row items-center gap-3 !p-2 ${selected ? 'wc-card--selected' : 'opacity-80'}`}
            >
              <Pedestal image={info.emblem} fallback={info.name[0]} className="h-16 w-16 shrink-0" />
              <span className="min-w-0">
                <span className="wc-card-name block !text-base">{info.name}</span>
                <span className={`block text-xs font-bold ${info.accent}`}>{info.region}</span>
                <span className="wc-card-text block !p-0">{info.blurb}</span>
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function FactionSelect({ playerCiv, enemyCiv, onPlayerCiv, onEnemyCiv, onStart }: Props) {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-3 p-3 sm:p-6">
      <div className="wc-wood p-4 text-center">
        <h1 className="wc-engraved text-4xl sm:text-5xl">WAR CRY</h1>
        <p className="mt-1 text-sm text-[color:var(--wc-ink-dim)]">Cartas tácticas de civilizaciones antiguas</p>
      </div>
      <Picker label="Tu civilización" value={playerCiv} onChange={onPlayerCiv} />
      <Picker label="Civilización rival" value={enemyCiv} onChange={onEnemyCiv} />
      <button type="button" onClick={onStart} className="wc-btn wc-btn--brass w-full !text-lg">
        Comenzar partida
      </button>
    </main>
  );
}
