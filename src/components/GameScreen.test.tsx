import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createGame } from '../gameEngine';
import type { GameState } from '../types/game';
import { GameScreen } from './GameScreen';

const game = vi.hoisted(() => ({ state: null as GameState | null, dispatch: vi.fn(), acknowledgeRound: vi.fn(), pendingRound: null as GameState['roundResults'][number] | null }));
vi.mock('../hooks/useGame', () => ({ useGame: () => ({ state: game.state, error: null, dispatch: game.dispatch, pendingRound: game.pendingRound, acknowledgeRound: game.acknowledgeRound }) }));

beforeEach(() => {
  const state = createGame({ p1: 'vetones', p2: 'xiongnu', seed: 3 });
  state.currentPlayer = 'p1';
  state.phase = 'battle';
  state.players.p1.passed = false;
  state.players.p1.hand = [{ uid: 'unit', cardId: 'vet-caetrati' }, { uid: 'building', cardId: 'vet-castro' }];
  game.state = state;
  game.dispatch.mockReset();
  game.acknowledgeRound.mockReset();
  game.pendingRound = null;
  class TestPointerEvent extends MouseEvent {
    pointerId: number;
    pointerType: string;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? 'touch';
    }
  }
  vi.stubGlobal('PointerEvent', TestPointerEvent);
  HTMLElement.prototype.setPointerCapture = vi.fn();
  Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: vi.fn() });
});

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function setup() {
  const view = render(<GameScreen playerCiv="vetones" enemyCiv="xiongnu" onExit={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Comenzar' }));
  fireEvent.click(screen.getByRole('button', { name: /Tu mano/ }));
  return view;
}

function drag(cardName: RegExp, target: Element) {
  const card = screen.getByRole('button', { name: cardName });
  vi.mocked(document.elementFromPoint).mockReturnValue(target);
  fireEvent.pointerDown(card, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 100 });
  fireEvent.pointerMove(card, { pointerId: 1, pointerType: 'touch', clientX: 30, clientY: 40 });
  fireEvent.pointerUp(card, { pointerId: 1, pointerType: 'touch', clientX: 30, clientY: 40 });
}

describe('nuevas interacciones', () => {
  it('permite elegir hasta dos cartas de la mano inicial', () => {
    game.state!.phase = 'mulligan';
    render(<GameScreen playerCiv="vetones" enemyCiv="xiongnu" onExit={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Comenzar' }));
    const dialog = screen.getByRole('dialog', { name: 'Elige tu mano inicial' });
    expect(dialog).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Caetrati Vetón/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar (1/2)' }));
    expect(game.dispatch).toHaveBeenCalledWith({ type: 'MULLIGAN', player: 'p1', cardUids: ['unit'] });
  });
  it('juega cielo despejado directamente sin elegir un clima', () => {
    game.state!.weather = { rain: true, fog: true, sieges: ['fort'] };
    game.state!.players.p1.hand = [{ uid: 'clear', cardId: 'vetones-cielo' }];
    setup();
    fireEvent.click(screen.getByRole('button', { name: /Cielo despejado/ }));
    expect(game.dispatch).toHaveBeenCalledWith({ type: 'PLAY_CARD', player: 'p1', cardUid: 'clear' });
    expect(screen.queryByRole('dialog', { name: 'Elegir efecto u objetivo' })).toBeNull();
  });
  it('permite jugar lluvia mediante el diálogo de clima', () => {
    game.state!.players.p1.hand = [{ uid: 'rain', cardId: 'vetones-lluvia' }];
    setup();
    fireEvent.click(screen.getByRole('button', { name: /Lluvia/ }));
    expect(screen.getByRole('dialog', { name: 'Elegir efecto u objetivo' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lluvia' }));
    expect(game.dispatch).toHaveBeenCalledWith({ type: 'PLAY_CARD', player: 'p1', cardUid: 'rain' });
  });
});

describe('cielo despejado', () => {
  it('muestra el sol solo al recibir el evento, también si lo juega la IA, y lo retira después', () => {
    vi.useFakeTimers();
    const { rerender } = render(<GameScreen playerCiv="vetones" enemyCiv="xiongnu" onExit={() => {}} />);
    expect(screen.queryByLabelText(/el sol sale sobre el tablero/)).toBeNull();
    game.state = structuredClone(game.state!);
    game.state.log.push({ id: 10000, round: 1, player: 'p2', text: 'Juega Cielo despejado.', effect: 'clear-weather' });
    game.state.log.push({ id: 10001, round: 1, player: 'p1', text: 'Activa un edificio.' });
    rerender(<GameScreen playerCiv="vetones" enemyCiv="xiongnu" onExit={() => {}} />);
    expect(screen.getByLabelText(/el sol sale sobre el tablero/)).toBeTruthy();
    act(() => { vi.advanceTimersByTime(2800); });
    expect(screen.queryByLabelText(/el sol sale sobre el tablero/)).toBeNull();
    vi.useRealTimers();
  });
});

describe('clima visible', () => {
  it('muestra lluvia en ambas filas de combate y el edificio sitiado', () => {
    game.state!.weather.rain = true;
    game.state!.players.p2.board.building[0] = { uid: 'sieged', cardId: 'xiu-yurta' };
    game.state!.weather.sieges = ['sieged'];
    const { container } = render(<GameScreen playerCiv="vetones" enemyCiv="xiongnu" onExit={() => {}} />);
    expect(container.querySelectorAll('.wc-weather-rain')).toHaveLength(2);
    expect(screen.getAllByText('LLUVIA · NO HÉROES: 1')).toHaveLength(2);
    expect(screen.getByText('SITIADO · HABILIDAD BLOQUEADA')).toBeTruthy();
  });
  it('muestra la niebla en ambas filas a distancia', () => {
    game.state!.weather.fog = true;
    const { container } = render(<GameScreen playerCiv="vetones" enemyCiv="xiongnu" onExit={() => {}} />);
    expect(container.querySelectorAll('.wc-weather-fog')).toHaveLength(2);
    expect(screen.getAllByText('NIEBLA · NO HÉROES: 1')).toHaveLength(2);
  });
});

describe('información de partida', () => {
  it('explica el sorteo y permite consultar las reglas antes de empezar', () => {
    render(<GameScreen playerCiv="vetones" enemyCiv="xiongnu" onExit={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Comienza la batalla' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ver reglas' }));
    expect(screen.getByText(/Jugar cartas es gratis/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Entendido' }));
    expect(screen.getByRole('dialog', { name: 'Comienza la batalla' })).toBeTruthy();
  });
  it('permite jugar cartas sin recursos', () => {
    setup();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Pasar' }).disabled).toBe(false);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: /Caetrati Vetón/ }).disabled).toBe(false);
    expect(game.dispatch).not.toHaveBeenCalled();
  });
  it('solicita confirmación antes de pasar la ronda', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Pasar' }));
    expect(game.dispatch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pase' }));
    expect(game.dispatch).toHaveBeenCalledWith({ type: 'PASS', player: 'p1' });
  });
  it('muestra puntuación de la ronda y espera a continuar', () => {
    game.pendingRound = { round: 1, scores: { p1: 5, p2: 3 }, winner: 'p1' };
    game.state!.roundResults = [game.pendingRound];
    game.state!.round = 2;
    render(<GameScreen playerCiv="vetones" enemyCiv="xiongnu" onExit={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Comenzar' }));
    expect(screen.getByRole('dialog', { name: 'Ronda 1: victoria' })).toBeTruthy();
    expect(screen.getByText(/Fuerza final: tú 5/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(game.acknowledgeRound).toHaveBeenCalled();
  });
});

describe('mano y despliegue', () => {
  it('abre y cierra la mano sin desplegar cartas', () => {
    setup();
    expect(screen.getByRole('button', { name: /Caetrati Vetón/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar mano' }));
    expect(screen.queryByRole('button', { name: /Caetrati Vetón/ })).toBeNull();
    expect(game.dispatch).not.toHaveBeenCalled();
  });
  it('arrastra una unidad a su fila', () => {
    const { container } = setup();
    drag(/Caetrati Vetón/, container.querySelector('[data-drop-row="melee"]')!);
    expect(game.dispatch).toHaveBeenCalledWith({ type: 'PLAY_CARD', player: 'p1', cardUid: 'unit', targetSlot: undefined });
  });
  it('rechaza una fila incorrecta', () => {
    const { container } = setup();
    drag(/Caetrati Vetón/, container.querySelector('[data-drop-row="ranged"]')!);
    expect(game.dispatch).not.toHaveBeenCalled();
    expect(screen.getByText(/fila correspondiente/)).toBeTruthy();
  });
  it('coloca un edificio en el hueco elegido', () => {
    const { container } = setup();
    drag(/Castro Vetón/, container.querySelector('[data-drop-row="building"][data-drop-slot="2"]')!);
    expect(game.dispatch).toHaveBeenCalledWith({ type: 'PLAY_CARD', player: 'p1', cardUid: 'building', targetSlot: 2 });
  });
  it('pide confirmación antes de reemplazar un edificio', () => {
    game.state!.players.p1.board.building[0] = { uid: 'old', cardId: 'vet-verraco' };
    const { container } = setup();
    drag(/Castro Vetón/, container.querySelector('[data-drop-row="building"][data-drop-slot="0"]')!);
    expect(game.dispatch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Reemplazar' }));
    expect(game.dispatch).toHaveBeenCalledWith({ type: 'PLAY_CARD', player: 'p1', cardUid: 'building', targetSlot: 0 });
  });
  it('permite jugar sin arrastrar usando selección y botón de destino', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /Caetrati Vetón/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Desplegar aquí' }));
    expect(game.dispatch).toHaveBeenCalledWith({ type: 'PLAY_CARD', player: 'p1', cardUid: 'unit', targetSlot: undefined });
  });
});
