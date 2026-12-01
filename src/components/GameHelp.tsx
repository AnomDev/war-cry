import { MAX_BUILDINGS, MAX_ROUNDS, ROUNDS_TO_WIN, ROW_CAPACITY, INITIAL_HAND_SIZE } from '../gameEngine';

export function GameHelp({ onClose }: { onClose: () => void }) {
  return (
    <div className="wc-confirm-overlay">
      <section className="wc-wood wc-rules" role="dialog" aria-modal="true" aria-labelledby="rules-title">
        <h2 id="rules-title">Cómo jugar</h2>
        <p><strong>Objetivo.</strong> Gana la ronda quien tenga más fuerza cuando ambos hayan pasado. La partida termina al llegar alguien a {ROUNDS_TO_WIN} rondas ganadas o al finalizar la ronda {MAX_ROUNDS}; gana quien tenga más rondas. Si están igualados, hay empate.</p>
        <p><strong>Empates.</strong> Si una ronda termina con la misma fuerza, ambos reciben una ronda ganada. Dos empates pueden terminar la partida empatada.</p>
        <p><strong>Turnos.</strong> Arrastra una carta a su fila, o selecciónala y pulsa el destino. Al pasar renuncias a jugar durante el resto de la ronda; el rival puede seguir jugando. Si no puedes jugar ninguna carta, debes pulsar «Pasar» para terminar tu participación en la ronda.</p>
        <p><strong>Mano.</strong> Comienzas con {INITIAL_HAND_SIZE} cartas y puedes cambiar hasta dos. Jugar cartas es gratis; solo se roba cuando una habilidad lo indica.</p>
        <p><strong>Tablero.</strong> Cada fila de combate admite {ROW_CAPACITY} unidades. Hay {MAX_BUILDINGS} huecos de edificios; puedes reemplazar uno. Los edificios se activan al empezar cada turno de su dueño, incluso cuando después decide pasar.</p>
        <p><strong>Habilidades.</strong> Espía se coloca en el campo rival y roba dos cartas. Resucitar devuelve una unidad propia del descarte sin repetir su habilidad. Sinergia duplica la fuerza por cada carta adicional del mismo nombre contigua en la fila.</p>
        <p><strong>Clima.</strong> Lluvia y Niebla fijan a 1 la fuerza de las unidades no heroicas de su fila en ambos bandos. Sitio bloquea un edificio no heroico; Cielo despejado elimina todos los efectos de clima. El clima termina al cerrar la ronda.</p>
        <p><strong>Héroes.</strong> Son inmunes al clima y a las habilidades de otras cartas, tanto beneficiosas como perjudiciales. Conservan sus propias habilidades.</p>
        <p><strong>Entre rondas.</strong> Las unidades se descartan y las fichas desaparecen; los edificios permanecen. No se roba. Empieza la primera ronda un jugador sorteado; después empieza el ganador y, tras un empate, alterna quien empezó.</p>
        <button type="button" className="wc-btn wc-btn--brass" onClick={onClose}>Entendido</button>
      </section>
    </div>
  );
}
