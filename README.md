# War Cry

Juego de cartas táctico por turnos de civilizaciones antiguas (Vetones, Romanos, Xiongnu, Dacios). Proyecto independiente de `juego-cartas`.

- `src/types/` tipos de cartas y de estado de partida.
- `src/data/cards.json` catálogo local (20 cartas).
- `src/gameEngine/` lógica pura y determinista (sin React).
- `src/components/`, `src/hooks/` interfaz.

Fila 3 (`building`): máximo 3 huecos. Con huecos libres se ocupa el primero; con la fila llena se puede reemplazar indicando `targetSlot` (el edificio sustituido va al descarte y se paga el coste completo).

```
npm install
npm run dev
npm run typecheck
npm test
```
