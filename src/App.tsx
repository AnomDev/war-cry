import { useState } from 'react';
import { FactionSelect } from './components/FactionSelect';
import { GameScreen } from './components/GameScreen';
import type { Civilization } from './types/card';

export default function App() {
  const [playerCiv, setPlayerCiv] = useState<Civilization>('romanos');
  const [enemyCiv, setEnemyCiv] = useState<Civilization>('dacios');
  const [gameKey, setGameKey] = useState<number | null>(null);

  if (gameKey === null) {
    return (
      <FactionSelect
        playerCiv={playerCiv}
        enemyCiv={enemyCiv}
        onPlayerCiv={setPlayerCiv}
        onEnemyCiv={setEnemyCiv}
        onStart={() => setGameKey(Date.now())}
      />
    );
  }
  return <GameScreen key={gameKey} playerCiv={playerCiv} enemyCiv={enemyCiv} onExit={() => setGameKey(null)} />;
}
