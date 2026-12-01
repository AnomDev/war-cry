import { describe, expect, it } from 'vitest';
import { applyAction, computeScores, createGame, getCard, unitPower, validateAction, CARDS, CIVILIZATIONS, MAX_BUILDINGS } from './index';
import type { Civilization } from '../types/card';
import type { GameState, PlayerId, UnitInstance } from '../types/game';

function unit(uid: string, cardId: string): UnitInstance {
  const card = getCard(cardId);
  return { uid, cardId, name: card.name, basePower: card.power, boost: 0, isToken: false };
}

function base(p1: Civilization = 'romanos', p2: Civilization = 'dacios'): GameState {
  const state = structuredClone(createGame({ p1, p2, seed: 42 }));
  state.currentPlayer = 'p1';
  state.firstPlayer = 'p1';
  state.phase = 'battle';
  return state;
}

function setHand(state: GameState, player: PlayerId, ids: string[]): void {
  state.players[player].hand = ids.map((cardId, index) => ({ uid: `${player}-h${index}`, cardId }));
}

describe('catálogo', () => {
  it('tiene al menos 8 cartas por civilización y cubre las 3 filas', () => {
    for (const civ of CIVILIZATIONS) {
      const cards = CARDS.filter((card) => card.civilization === civ);
      expect(cards.length).toBeGreaterThanOrEqual(8);
      for (const row of ['melee', 'ranged', 'building'] as const) expect(cards.some((card) => card.rowType === row)).toBe(true);
    }
  });

  it('no repite ids y los edificios no aportan fuerza directa', () => {
    expect(new Set(CARDS.map((card) => card.id)).size).toBe(CARDS.length);
    for (const card of CARDS.filter((item) => item.rowType === 'building')) expect(card.power).toBe(0);
  });
});

describe('nuevas cartas xiongnu', () => {
  it('agrupa el catálogo por civilización sin cambiar las cartas existentes', () => {
    const order = ['vetones', 'romanos', 'xiongnu', 'dacios'];
    const positions = CARDS.map((card) => order.indexOf(card.civilization));
    expect(positions.every((value, index) => index === 0 || value >= positions[index - 1])).toBe(true);
  });

  it('el refugio solo mejora a los Mangudais mientras permanece en juego', () => {
    const state = base('xiongnu', 'romanos');
    const player = state.players.p1;
    player.board.ranged = [unit('m', 'xiu-jinete-arquero'), unit('a', 'xiu-arquero-estepa')];
    player.board.building[0] = { uid: 'refugio', cardId: 'xiu-refugio-cetrero' };
    expect(unitPower(player, 'ranged', 0)).toBe(6);
    expect(unitPower(player, 'ranged', 1)).toBe(4);
    player.board.building[0] = null;
    expect(unitPower(player, 'ranged', 0)).toBe(4);
  });

  it('la gran yurta no puede mejorar a un héroe inmune', () => {
    const state = base('xiongnu', 'romanos');
    const player = state.players.p1;
    player.board.melee = [unit('h', 'xiu-gran-khan'), unit('n', 'xiu-milicia')];
    player.board.building[0] = { uid: 'yurta', cardId: 'xiu-gran-yurta' };
    expect(unitPower(player, 'melee', 0)).toBe(getCard('xiu-gran-khan').power);
    expect(unitPower(player, 'melee', 1)).toBe(2);
    player.board.building[0] = null;
    expect(unitPower(player, 'melee', 0)).toBe(getCard('xiu-gran-khan').power);
  });

  it('el carro destruye el primer edificio rival ocupado y conserva el estado inicial', () => {
    const state = base('xiongnu', 'romanos');
    state.players.p2.board.building[1] = { uid: 'first', cardId: 'rom-castra' };
    state.players.p2.board.building[2] = { uid: 'second', cardId: 'rom-foro' };
    setHand(state, 'p1', ['xiu-carro-llameante']);
    const result = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0' });
    expect(result.ok).toBe(true);
    expect(result.state.players.p2.board.building[1]).toBeNull();
    expect(result.state.players.p2.board.building[2]?.uid).toBe('second');
    expect(result.state.players.p2.discard.some((item) => item.uid === 'first')).toBe(true);
    expect(state.players.p2.board.building[1]?.uid).toBe('first');
  });

  it('el carro puede desplegarse cuando el rival no tiene edificios', () => {
    const state = base('xiongnu', 'romanos');
    setHand(state, 'p1', ['xiu-carro-llameante']);
    const result = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0' });
    expect(result.ok).toBe(true);
    expect(result.state.players.p2.board.building).toEqual([null, null, null]);
  });
});

describe('puntuación', () => {
  it('el castro da +1 a toda la primera línea', () => {
    const state = base('vetones', 'dacios');
    state.players.p1.board.melee = [unit('a', 'vet-caetrati'), unit('b', 'vet-caetrati')];
    expect(computeScores(state).p1.melee).toBe(6);
    state.players.p1.board.building[0] = { uid: 'b0', cardId: 'vet-castro' };
    expect(computeScores(state).p1.melee).toBe(8);
  });

  it('la adyacencia cuenta los vecinos de fila', () => {
    const state = base();
    state.players.p1.board.melee = [unit('a', 'rom-legionario'), unit('b', 'rom-legionario'), unit('c', 'rom-legionario')];
    const player = state.players.p1;
    expect([0, 1, 2].map((index) => unitPower(player, 'melee', index))).toEqual([5, 6, 5]);
  });

  it('el Comato suma +1 por edificio propio', () => {
    const state = base('dacios', 'romanos');
    state.players.p1.board.melee = [unit('a', 'dac-comato')];
    state.players.p1.board.building[0] = { uid: 'b0', cardId: 'dac-santuario' };
    state.players.p1.board.building[2] = { uid: 'b2', cardId: 'dac-fortaleza' };
    expect(unitPower(state.players.p1, 'melee', 0)).toBe(4 + 2 + 2);
  });

  it('las unidades nunca bajan de 0 por penalizaciones', () => {
    const state = base();
    state.players.p1.board.melee = [{ ...unit('a', 'rom-legionario'), boost: -10 }];
    expect(computeScores(state).p1.melee).toBe(0);
  });
});

describe('despliegue y edificios', () => {
  it('onDeployWeakenRow resta fuerza a la fila enemiga', () => {
    const state = base('xiongnu', 'romanos');
    state.players.p2.board.melee = [unit('e', 'rom-triario')];
    setHand(state, 'p1', ['xiu-jinete-arquero']);
    const result = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0' });
    expect(result.ok).toBe(true);
    expect(unitPower(result.state.players.p2, 'melee', 0)).toBe(4);
  });

  it('onDeployBoostRow no mejora a la propia carta desplegada', () => {
    const state = base();
    state.players.p1.board.melee = [unit('a', 'rom-velite')];
    setHand(state, 'p1', ['rom-triario']);
    const { state: next } = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0' });
    const [first, second] = next.players.p1.board.melee;
    expect(first.boost).toBe(1);
    expect(second.boost).toBe(0);
  });

  it('onDeployDraw roba cartas al construir el Acueducto', () => {
    const state = base();
    setHand(state, 'p1', ['rom-acueducto']);
    const deckBefore = state.players.p1.deck.length;
    const { state: next } = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0' });
    expect(next.players.p1.hand).toHaveLength(2);
    expect(next.players.p1.deck).toHaveLength(deckBefore - 2);
  });

  it('con la Fila 3 llena, reemplazar manda el edificio viejo al descarte', () => {
    const state = base('vetones', 'romanos');
    state.players.p1.board.building = [
      { uid: 'x0', cardId: 'vet-castro' },
      { uid: 'x1', cardId: 'vet-castro' },
      { uid: 'x2', cardId: 'vet-castro' },
    ];
    setHand(state, 'p1', ['vet-verraco']);
    const result = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0', targetSlot: 1 });
    expect(result.ok).toBe(true);
    const board = result.state.players.p1.board.building;
    expect(board).toHaveLength(MAX_BUILDINGS);
    expect(board[1]?.cardId).toBe('vet-verraco');
    expect(result.state.players.p1.discard.some((item) => item.uid === 'x1')).toBe(true);
  });

  it('un edificio recluta una ficha al comenzar el turno si hay sitio', () => {
    const state = base('romanos', 'xiongnu');
    state.players.p1.board.building[0] = { uid: 'y0', cardId: 'rom-castra' };
    state.players.p2.passed = true;
    setHand(state, 'p1', ['rom-velite', 'rom-velite']);
    const { state: next } = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0' });
    expect(next.players.p1.board.melee.filter((item) => item.isToken)).toHaveLength(1);
  });

  it('un edificio no recluta si la fila destino está llena', () => {
    const state = base('romanos', 'xiongnu');
    state.players.p1.board.building[0] = { uid: 'y0', cardId: 'rom-castra' };
    state.players.p2.passed = true;
    state.players.p1.board.melee = Array.from({ length: 6 }, (_, index) => unit(`m${index}`, 'rom-legionario'));
    setHand(state, 'p1', ['rom-velite', 'rom-velite']);
    const { state: next } = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0' });
    expect(next.players.p1.board.melee).toHaveLength(6);
  });
});

describe('validación', () => {
  it('permite jugar sin recursos y rechaza filas llenas y huecos inválidos', () => {
    const state = base('vetones', 'romanos');
    setHand(state, 'p1', ['vet-castro', 'vet-caetrati', 'vet-castro']);
    expect(validateAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h0' })).toBeNull();
    state.players.p1.board.melee = Array.from({ length: 6 }, (_, index) => unit(`m${index}`, 'vet-caetrati'));
    expect(validateAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h1' })).toMatch(/llena/);
    expect(validateAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'p1-h2', targetSlot: 3 })).toMatch(/inválido/);
  });

  it('rechaza jugar después de pasar', () => {
    const state = base();
    state.players.p1.passed = true;
    expect(validateAction(state, { type: 'PASS', player: 'p1' })).toMatch(/pasado/);
  });
});

describe('rondas', () => {
  it('conserva edificios y descarta unidades al cerrar la ronda', () => {
    const state = base('vetones', 'romanos');
    state.players.p1.board.building[0] = { uid: 'k0', cardId: 'vet-castro' };
    state.players.p1.board.melee = [unit('m0', 'vet-caetrati')];
    state.players.p2.passed = true;
    const { state: next } = applyAction(state, { type: 'PASS', player: 'p1' });
    expect(next.round).toBe(2);
    expect(next.players.p1.board.building[0]?.cardId).toBe('vet-castro');
    expect(next.players.p1.board.melee.filter((item) => !item.isToken).length).toBe(0);
    expect(next.roundResults[0].winner).toBe('p1');
  });
});
