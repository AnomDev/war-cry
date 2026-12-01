import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { computeScores, getCard, hasPlayableCard, playableActions, validateAction } from '../gameEngine';
import { useGame } from '../hooks/useGame';
import type { Civilization, RowType } from '../types/card';
import { ActionLog } from './ActionLog';
import { BoardSide, PileRail } from './BoardSide';
import { CardView } from './CardView';
import { RoundSummary } from './RoundSummary';
import { GameHelp } from './GameHelp';
import { Mulligan } from './Mulligan';
import type { GameAction } from '../types/game';

interface Props {
  playerCiv: Civilization;
  enemyCiv: Civilization;
  onExit: () => void;
}

type Drag = { uid: string; pointerId: number; startX: number; startY: number; x: number; y: number; moving: boolean };
type Replacement = { uid: string; slot: number };

export function GameScreen({ playerCiv, enemyCiv, onExit }: Props) {
  const [showRules, setShowRules] = useState(false);
  const [showStart, setShowStart] = useState(true);
  const { state, error, dispatch, pendingRound, acknowledgeRound } = useGame(playerCiv, enemyCiv, showStart || showRules);
  const [selected, setSelected] = useState<string | null>(null);
  const [handOpen, setHandOpen] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [confirmPass, setConfirmPass] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [replacement, setReplacement] = useState<Replacement | null>(null);
  const [notice, setNotice] = useState('');
  const [choices, setChoices] = useState<Extract<GameAction, { type: 'PLAY_CARD' }>[]>([]);
  const dragRef = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const handRef = useRef<HTMLDivElement>(null);
  const lastSeenLogId = useRef(state.log.reduce((maximum, entry) => Math.max(maximum, entry.id), 0));
  const [sunEvent, setSunEvent] = useState<number | null>(null);
  useEffect(() => {
    const newEntries = state.log.filter((entry) => entry.id > lastSeenLogId.current);
    const clearEvent = newEntries.filter((entry) => entry.effect === 'clear-weather').pop();
    if (newEntries.length) lastSeenLogId.current = Math.max(...newEntries.map((entry) => entry.id));
    if (clearEvent) setSunEvent(clearEvent.id);
  }, [state.log]);
  useEffect(() => {
    if (sunEvent === null) return;
    const timer = window.setTimeout(() => setSunEvent(null), 2800);
    return () => window.clearTimeout(timer);
  }, [sunEvent]);
  const scores = computeScores(state);
  const me = state.players.p1;
  const rival = state.players.p2;
  const playing = state.status === 'playing';
  const myTurn = playing && state.phase === 'battle' && !pendingRound && !showStart && !showRules && !confirmPass && state.currentPlayer === 'p1';
  const activeUid = drag?.moving ? drag.uid : selected;
  const activeInstance = me.hand.find((item) => item.uid === activeUid);
  const activeCard = activeInstance ? getCard(activeInstance.cardId) : undefined;

  const play = (uid: string, row: RowType, slot?: number, confirmed = false) => {
    const instance = me.hand.find((item) => item.uid === uid);
    if (!instance || !myTurn) return;
    const card = getCard(instance.cardId);
    if (card.rowType !== row || (row === 'building' && slot === undefined)) {
      setNotice(`Suelta ${card.name} en su fila correspondiente.`);
      return;
    }
    const action = { type: 'PLAY_CARD' as const, player: 'p1' as const, cardUid: uid, targetSlot: slot };
    if (card.kind === 'weather') {
      const actions = playableActions(state, 'p1', uid);
      if (card.ability.type === 'weather' && card.ability.effect === 'clear' && actions.length === 1) {
        dispatch(actions[0]);
        setSelected(null);
        setNotice('');
      } else {
        setChoices(actions);
      }
      setHandOpen(false);
      return;
    }
    if (card.ability.type === 'resurrect') {
      const targets = playableActions(state, 'p1', uid);
      if (targets.length === 1 && !targets[0].targetUid) {
        dispatch(targets[0]);
        setSelected(null);
        setHandOpen(false);
      } else {
        setChoices(targets);
        setHandOpen(false);
      }
      return;
    }
    const reason = validateAction(state, action);
    if (reason) {
      setNotice(reason);
      return;
    }
    if (row === 'building' && slot !== undefined && me.board.building[slot] && !confirmed) {
      setReplacement({ uid, slot });
      setHandOpen(false);
      return;
    }
    dispatch(action);
    setNotice('');
    setSelected(null);
    setReplacement(null);
    setHandOpen(false);
  };

  const pointerDown = (event: ReactPointerEvent<HTMLButtonElement>, uid: string) => {
    if (!myTurn || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const next = { uid, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, moving: false };
    dragRef.current = next;
    setDrag(next);
  };

  const pointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const moving = current.moving || Math.hypot(event.clientX - current.startX, event.clientY - current.startY) > 8;
    const next = { ...current, x: event.clientX, y: event.clientY, moving };
    dragRef.current = next;
    setDrag(next);
  };

  const pointerEnd = (event: ReactPointerEvent<HTMLButtonElement>, cancelled = false) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDrag(null);
    if (!current.moving || cancelled) return;
    suppressClick.current = true;
    window.setTimeout(() => { suppressClick.current = false; }, 0);
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-drop-row]');
    const row = target?.dataset.dropRow as RowType | undefined;
    const slot = target?.dataset.dropSlot === undefined ? undefined : Number(target.dataset.dropSlot);
    if (row) play(current.uid, row, slot);
    else setNotice('Suelta la carta sobre una fila de tu tablero.');
  };

  const status = notice || (activeCard ? `Lleva ${activeCard.name} a ${activeCard.rowType === 'building' ? 'un hueco de asentamiento' : activeCard.rowType === 'melee' ? 'la fila cuerpo a cuerpo' : 'la fila a distancia'}.` : myTurn ? (hasPlayableCard(state, 'p1') ? 'Tu turno' : 'No puedes jugar ninguna carta. Pulsa Pasar para terminar tu participación en la ronda.') : playing ? 'Turno del rival…' : 'Partida terminada');

  return (
    <main className="wc-game-screen">
      <div className="wc-wood wc-topbar wc-game-topbar">
        <h1 className="wc-engraved">WAR CRY · Ronda {state.round} · Rondas {me.roundsWon}–{rival.roundsWon}</h1>
        <div className="wc-score wc-pit" aria-label={`Marcador total ${scores.p1.total} a ${scores.p2.total}`}>
          <span className="text-emerald-300">{scores.p1.total}</span><span className="text-sm opacity-60">vs</span><span className="text-red-300">{scores.p2.total}</span>
        </div>
        <button type="button" onClick={onExit} className="wc-btn wc-btn--iron">Salir</button>
      </div>

      <div className="wc-game-board-layout">
        <div className="wc-game-rail"><PileRail player={rival} /></div>
        <div className="wc-wood wc-board wc-game-board">
          {sunEvent !== null && <div key={sunEvent} className="wc-clear-sky" role="status" aria-label="Cielo despejado: el sol sale sobre el tablero"><span className="wc-clear-sky-sun" aria-hidden="true" /><span className="wc-clear-sky-label">Cielo despejado</span></div>}
          <BoardSide player={rival} scores={scores.p2} title="Rival" active={playing && state.currentPlayer === 'p2'} weather={state.weather} />
          <div className="wc-divider" role="separator" aria-label="Línea central del campo" />
          <BoardSide player={me} scores={scores.p1} title="Tú" active={myTurn} weather={state.weather} targetRow={myTurn && activeCard?.kind !== 'weather' ? activeCard?.rowType : null} onTargetClick={(row, slot) => activeUid && play(activeUid, row, slot)} />
        </div>
        <div className="wc-game-rail"><PileRail player={me} /></div>
      </div>

      <div className="wc-game-controls wc-wood">
        <span className="wc-game-status" aria-live="polite">{error || status}<span className="wc-last-action">Clima: {[state.weather.rain && 'lluvia', state.weather.fog && 'niebla', state.weather.sieges.length > 0 && `${state.weather.sieges.length} sitio(s)`].filter(Boolean).join(' · ') || 'despejado'} · {state.log[state.log.length - 1]?.text}</span></span>
        <button type="button" className="wc-btn wc-btn--iron" onClick={() => setShowRules(true)}>Reglas</button>
        <button type="button" className="wc-btn wc-btn--iron" onClick={() => setShowLog(!showLog)} aria-expanded={showLog}>Registro</button>
        <button type="button" disabled={!myTurn} onClick={() => setConfirmPass(true)} className="wc-btn wc-btn--blood">Pasar</button>
      </div>

      {showLog && <div className="wc-log-popover"><RoundSummary results={state.roundResults} /><ActionLog log={state.log} /></div>}
      {state.status === 'finished' && !pendingRound && <div className="wc-confirm-overlay"><div className="wc-wood wc-confirm wc-rules" role="dialog" aria-modal="true" aria-labelledby="game-result"><h2 id="game-result">{state.winner === 'draw' ? 'Empate' : state.winner === 'p1' ? 'Victoria' : 'Derrota'}</h2><p>Rondas: tú {me.roundsWon} · {rival.roundsWon} rival</p><RoundSummary results={state.roundResults} /><button type="button" onClick={onExit} className="wc-btn wc-btn--brass">Nueva partida</button></div></div>}

      {playing && <section className={`wc-hand-drawer wc-wood ${drag?.moving ? 'wc-hand-drawer--dragging' : ''}`} aria-label="Mano del jugador">
        <div className="wc-hand-toolbar">
          <button type="button" className="wc-btn wc-btn--brass wc-hand-toggle" onClick={() => { setHandOpen(!handOpen); setSelected(null); }} aria-expanded={handOpen} aria-controls="player-hand">
            {handOpen ? 'Ocultar mano' : `Tu mano · ${me.hand.length} cartas`}
          </button>
          {handOpen && <><button type="button" className="wc-hand-arrow" onClick={() => handRef.current?.scrollBy({ left: -240, behavior: 'smooth' })} aria-label="Cartas anteriores">‹</button><button type="button" className="wc-hand-arrow" onClick={() => handRef.current?.scrollBy({ left: 240, behavior: 'smooth' })} aria-label="Cartas siguientes">›</button></>}
        </div>
        <div id="player-hand" ref={handRef} hidden={!handOpen} className="wc-hand wc-pit" role="list" aria-label="Cartas disponibles">
          {me.hand.length === 0 && <span className="wc-lane-empty">Sin cartas en la mano</span>}
          {me.hand.map((instance) => {
            const card = getCard(instance.cardId);
            const playable = playableActions(state, 'p1', instance.uid).length > 0;
            return <div key={instance.uid} role="listitem" className="shrink-0"><CardView card={card} selected={selected === instance.uid} disabled={!myTurn || !playable} draggableCard onPointerDown={(event) => pointerDown(event, instance.uid)} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={(event) => pointerEnd(event, true)} onClick={() => { if (suppressClick.current) return; if (card.kind === 'weather') { const actions = playableActions(state, 'p1', instance.uid); if (card.ability.type === 'weather' && card.ability.effect === 'clear' && actions.length === 1) { dispatch(actions[0]); setSelected(null); setNotice(''); } else setChoices(actions); setHandOpen(false); return; } setSelected(selected === instance.uid ? null : instance.uid); setHandOpen(false); setNotice(card.ability.type === 'spy' ? 'El espía se desplegará en la fila rival correspondiente.' : ''); }} /></div>;
          })}
        </div>
      </section>}

      {!showStart && !showRules && state.phase === 'mulligan' && <Mulligan hand={me.hand} deckSize={me.deck.length} onConfirm={(cardUids) => dispatch({ type: 'MULLIGAN', player: 'p1', cardUids })} />}
      {choices.length > 0 && <div className="wc-confirm-overlay"><section className="wc-wood wc-rules" role="dialog" aria-modal="true" aria-label="Elegir efecto u objetivo"><h2>Elige un objetivo</h2><div className="wc-choice-list">{choices.map((action, index) => { const target = [...me.discard, ...me.board.building.filter((item) => item !== null), ...rival.board.building.filter((item) => item !== null)].find((item) => item.uid === action.targetUid); const label = action.clearEffect === 'rain' ? 'Anular lluvia' : action.clearEffect === 'fog' ? 'Anular niebla' : action.clearEffect === 'siege' ? `Levantar sitio: ${target ? getCard(target.cardId).name : action.targetUid}` : target ? `${action.targetPlayer === 'p2' ? 'Rival · ' : ''}${getCard(target.cardId).name}` : getCard(me.hand.find((item) => item.uid === action.cardUid)!.cardId).name; return <button key={`${action.targetUid ?? action.clearEffect ?? index}`} type="button" className="wc-btn wc-btn--iron" onClick={() => { dispatch(action); setChoices([]); setSelected(null); setNotice(''); }}>{label}</button>; })}</div><button type="button" className="wc-btn wc-btn--iron" onClick={() => setChoices([])}>Cancelar</button></section></div>}
      {showRules && <GameHelp onClose={() => setShowRules(false)} />}
      {showStart && !showRules && <div className="wc-confirm-overlay"><div className="wc-wood wc-confirm wc-rules" role="dialog" aria-modal="true" aria-labelledby="start-title"><h2 id="start-title">Comienza la batalla</h2><p>Primera ronda: {state.firstPlayer === 'p1' ? 'empiezas tú' : 'empieza el rival'}, elegido al azar.</p><p>Cada jugador recibe 10 cartas. Puedes cambiar hasta dos antes de empezar; las cartas se juegan gratis.</p><div><button type="button" className="wc-btn wc-btn--iron" onClick={() => setShowRules(true)}>Ver reglas</button><button type="button" className="wc-btn wc-btn--brass" onClick={() => setShowStart(false)}>Comenzar</button></div></div></div>}
      {!showStart && !showRules && pendingRound && <div className="wc-confirm-overlay"><div className="wc-wood wc-confirm wc-rules" role="dialog" aria-modal="true" aria-labelledby="round-title"><h2 id="round-title">Ronda {pendingRound.round}: {pendingRound.winner === 'draw' ? 'empate' : pendingRound.winner === 'p1' ? 'victoria' : 'derrota'}</h2><p>Fuerza final: tú {pendingRound.scores.p1} · {pendingRound.scores.p2} rival</p><p>Rondas ganadas: tú {state.roundResults.slice(0, pendingRound.round).filter((result) => result.winner !== 'p2').length} · {state.roundResults.slice(0, pendingRound.round).filter((result) => result.winner !== 'p1').length} rival</p>{state.status === 'playing' && <p>Ronda {state.round}: no se roban cartas. {state.firstPlayer === 'p1' ? 'Empiezas tú' : 'Empieza el rival'}.</p>}<button type="button" className="wc-btn wc-btn--brass" onClick={acknowledgeRound}>Continuar</button></div></div>}
      {confirmPass && <div className="wc-confirm-overlay"><div className="wc-wood wc-confirm wc-rules" role="dialog" aria-modal="true" aria-labelledby="pass-title"><h2 id="pass-title">Pasar la ronda</h2><p>No podrás volver a jugar hasta la siguiente ronda; el rival podrá seguir desplegando cartas.</p><div><button type="button" className="wc-btn wc-btn--iron" onClick={() => setConfirmPass(false)}>Cancelar</button><button type="button" className="wc-btn wc-btn--blood" onClick={() => { setConfirmPass(false); setSelected(null); setHandOpen(false); setNotice(''); dispatch({ type: 'PASS', player: 'p1' }); }}>Confirmar pase</button></div></div></div>}
      {drag?.moving && activeCard && <div className="wc-drag-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true"><CardView card={activeCard} /></div>}
      {replacement && <div className="wc-confirm-overlay"><div className="wc-wood wc-confirm" role="dialog" aria-modal="true" aria-labelledby="replace-title"><strong id="replace-title">Reemplazar {getCard(me.board.building[replacement.slot]!.cardId).name}</strong><p>El edificio actual irá al descarte.</p><div><button type="button" className="wc-btn wc-btn--iron" onClick={() => setReplacement(null)}>Cancelar</button><button type="button" className="wc-btn wc-btn--blood" onClick={() => play(replacement.uid, 'building', replacement.slot, true)}>Reemplazar</button></div></div></div>}
    </main>
  );
}
