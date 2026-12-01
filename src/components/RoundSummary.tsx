import type { RoundResult } from '../types/game';

export function RoundSummary({ results }: { results: RoundResult[] }) {
  if (results.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {results.map((result) => (
        <span key={result.round} className="wc-chip wc-chip--info normal-case tracking-normal">
          Ronda {result.round}: {result.scores.p1}-{result.scores.p2}{' '}
          <strong className={result.winner === 'p1' ? 'text-emerald-300' : result.winner === 'p2' ? 'text-red-300' : 'text-stone-300'}>
            {result.winner === 'draw' ? 'Empate' : result.winner === 'p1' ? 'Ganas' : 'Pierdes'}
          </strong>
        </span>
      ))}
    </div>
  );
}
