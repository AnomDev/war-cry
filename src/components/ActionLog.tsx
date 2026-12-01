import type { LogEntry } from '../types/game';

export function ActionLog({ log, limit = 8 }: { log: LogEntry[]; limit?: number }) {
  const recent = log.slice(-limit).reverse();
  return (
    <aside className="wc-pit p-2" aria-label="Registro de acciones" aria-live="polite">
      <h3 className="wc-engraved mb-1 text-xs">Registro</h3>
      <ul className="wc-log">
        {recent.map((entry) => (
          <li key={entry.id}>
            <span className="opacity-60">R{entry.round}</span> · {entry.text}
          </li>
        ))}
      </ul>
    </aside>
  );
}
