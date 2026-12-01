import { describe, expect, it } from 'vitest';
import { applyAction, computeScores, createGame, getCard, unitPower, validateAction } from './index';
import type { GameState } from '../types/game';

function battle(): GameState {
  const initial = createGame({ p1: 'vetones', p2: 'romanos', seed: 41 });
  const state = applyAction(initial, { type: 'MULLIGAN', player: 'p1', cardUids: [] }).state;
  state.currentPlayer = 'p1';
  return state;
}
function hand(state: GameState, id: string) { state.players.p1.hand = [{ uid: 'play', cardId: id }]; }

describe('cambio inicial', () => {
  it('reparte diez, limita a dos y no roba las cartas devueltas', () => {
    const state = createGame({ p1: 'vetones', p2: 'romanos', seed: 21 });
    const ids = state.players.p1.hand.slice(0, 2).map((card) => card.uid);
    expect(state.players.p1.hand).toHaveLength(10);
    expect(applyAction(state, { type: 'PASS', player: state.currentPlayer }).ok).toBe(false);
    expect(applyAction(state, { type: 'MULLIGAN', player: 'p1', cardUids: [...ids, state.players.p1.hand[2].uid] }).ok).toBe(false);
    const result = applyAction(state, { type: 'MULLIGAN', player: 'p1', cardUids: ids });
    expect(result.ok).toBe(true);
    expect(result.state.players.p1.hand).toHaveLength(10);
    expect(result.state.players.p1.hand.some((card) => ids.includes(card.uid))).toBe(false);
    expect(result.state.phase).toBe('battle');
    expect(applyAction(state, { type: 'MULLIGAN', player: 'p1', cardUids: ids }).state).toEqual(result.state);
  });
});

describe('nuevas habilidades', () => {
  it('el espía aporta fuerza al rival, roba dos y vuelve al descarte del dueño', () => {
    const state = battle();
    hand(state, 'xiu-batidor');
    const before = state.players.p1.deck.length;
    const deployed = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play' }).state;
    expect(deployed.players.p2.board.melee[0].owner).toBe('p1');
    expect(computeScores(deployed).p2.melee).toBe(2);
    expect(deployed.players.p1.deck.length).toBe(before - 2);
    deployed.players.p2.passed = true;
    deployed.currentPlayer = 'p1';
    const ended = applyAction(deployed, { type: 'PASS', player: 'p1' }).state;
    expect(ended.players.p1.discard.some((card) => card.uid === 'play')).toBe(true);
    expect(ended.players.p2.discard.some((card) => card.uid === 'play')).toBe(false);
  });
  it('resucita una unidad elegida sin consumir ni repetir su habilidad', () => {
    const state = battle();
    hand(state, 'xiu-chaman');
    state.players.p1.discard = [{ uid: 'lost', cardId: 'vet-caetrati' }];
    expect(validateAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play' })).toMatch(/descarte/);
    const next = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play', targetUid: 'lost' }).state;
    expect(next.players.p1.board.melee.some((unit) => unit.uid === 'lost')).toBe(true);
    expect(next.players.p1.discard).toHaveLength(0);
  });
  it('duplica cada unidad sinérgica por cada copia adicional', () => {
    const state = battle();
    const card = getCard('xiu-milicia');
    state.players.p1.board.melee = [1, 2, 3].map((index) => ({ uid: String(index), cardId: card.id, name: card.name, basePower: card.power, boost: 0, isToken: false }));
    expect(unitPower(state.players.p1, 'melee', 0)).toBe(8);
    state.players.p1.board.melee.pop();
    expect(unitPower(state.players.p1, 'melee', 0)).toBe(4);
    state.players.p1.board.melee.splice(1, 0, { uid: 'other', cardId: 'vet-caetrati', name: 'Caetrati Vetón', basePower: 3, boost: 0, isToken: false });
    expect(unitPower(state.players.p1, 'melee', 0)).toBe(2);
    expect(unitPower(state.players.p1, 'melee', 2)).toBe(2);
  });
  it('al jugar otra milicia la coloca junto a las existentes', () => {
    const state = battle();
    const card = getCard('xiu-milicia');
    state.players.p1.board.melee = [{ uid: 'm1', cardId: card.id, name: card.name, basePower: 2, boost: 0, isToken: false }, { uid: 'other', cardId: 'vet-caetrati', name: 'Caetrati Vetón', basePower: 3, boost: 0, isToken: false }];
    hand(state, card.id);
    const next = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play' }).state;
    expect(next.players.p1.board.melee.map((unit) => unit.uid)).toEqual(['m1', 'play', 'other']);
    expect(unitPower(next.players.p1, 'melee', 0)).toBe(4);
    expect(unitPower(next.players.p1, 'melee', 1)).toBe(4);
  });
  it('el chamán puede desplegarse sin objetivo cuando el descarte está vacío', () => {
    const state = battle();
    hand(state, 'xiu-chaman');
    const result = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play' });
    expect(result.ok).toBe(true);
    expect(result.state.players.p1.board.ranged.some((unit) => unit.uid === 'play')).toBe(true);
  });
  it('el héroe ignora el clima y las auras de cualquier bando', () => {
    const state = battle();
    const hero = getCard('xiu-gran-khan');
    state.players.p1.board.melee = [{ uid: 'hero', cardId: hero.id, name: hero.name, basePower: hero.power, boost: 9, isToken: false }, { uid: 'ally', cardId: 'vet-caetrati', name: 'Caetrati Vetón', basePower: 3, boost: 0, isToken: false }];
    state.players.p1.board.building[0] = { uid: 'castle', cardId: 'vet-castro' };
    state.weather.rain = true;
    expect(computeScores(state).p1.melee).toBe(hero.power + 1);
    state.weather.rain = false;
    expect(unitPower(state.players.p1, 'melee', 0, state.weather)).toBe(hero.power);
    expect(unitPower(state.players.p1, 'melee', 1, state.weather)).toBe(4);
    const rangedHero = structuredClone(state.players.p1);
    rangedHero.board.ranged = rangedHero.board.melee.splice(0, 1);
    state.weather.fog = true;
    expect(unitPower(rangedHero, 'ranged', 0, state.weather)).toBe(hero.power);
  });
  it('el héroe no recibe mejoras ni debilitaciones permanentes de otras cartas', () => {
    const state = battle();
    const hero = getCard('xiu-gran-khan');
    state.players.p1.board.melee = [{ uid: 'hero', cardId: hero.id, name: hero.name, basePower: hero.power, boost: 0, isToken: false }, { uid: 'ally', cardId: 'vet-caetrati', name: 'Caetrati Vetón', basePower: 3, boost: 0, isToken: false }];
    hand(state, 'rom-triario');
    const boosted = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play' }).state;
    expect(boosted.players.p1.board.melee[0].boost).toBe(0);
    expect(boosted.players.p1.board.melee[1].boost).toBe(1);
    boosted.currentPlayer = 'p2';
    boosted.players.p2.hand = [{ uid: 'enemy', cardId: 'xiu-jinete-arquero' }];
    const weakened = applyAction(boosted, { type: 'PLAY_CARD', player: 'p2', cardUid: 'enemy' }).state;
    expect(weakened.players.p1.board.melee[0].boost).toBe(0);
    expect(weakened.players.p1.board.melee[1].boost).toBe(0);
  });
  it('un edificio de turno ignora al héroe al elegir la unidad más débil', () => {
    const state = battle();
    const hero = getCard('xiu-gran-khan');
    state.players.p1.board.melee = [{ uid: 'hero', cardId: hero.id, name: hero.name, basePower: hero.power, boost: 0, isToken: false }, { uid: 'ally', cardId: 'vet-caetrati', name: 'Caetrati Vetón', basePower: 20, boost: 0, isToken: false }];
    state.players.p1.board.building[0] = { uid: 'sanctuary', cardId: 'dac-santuario' };
    state.players.p2.passed = true;
    hand(state, 'rom-velite');
    const next = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play' }).state;
    expect(next.players.p1.board.melee[0].boost).toBe(0);
    expect(next.players.p1.board.melee[1].boost).toBe(1);
  });
  it('el chamán no puede resucitar héroes inmunes', () => {
    const state = battle();
    hand(state, 'xiu-chaman');
    state.players.p1.discard = [{ uid: 'hero', cardId: 'xiu-gran-khan' }];
    expect(validateAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play', targetUid: 'hero' })).toMatch(/héroe/);
  });
  it('cielo despejado elimina lluvia, niebla y todos los sitios a la vez', () => {
    const state = battle();
    state.weather = { rain: true, fog: true, sieges: ['first', 'second'] };
    hand(state, 'vetones-cielo');
    const result = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play' });
    expect(result.ok).toBe(true);
    expect(result.state.weather).toEqual({ rain: false, fog: false, sieges: [] });
    expect(result.state.log.some((entry) => entry.effect === 'clear-weather')).toBe(true);
  });
  it('la lluvia afecta a ambos, y cielo despejado restaura la fuerza', () => {
    const state = battle();
    for (const id of ['p1', 'p2'] as const) state.players[id].board.melee.push({ uid: id, cardId: null, name: 'Ficha', basePower: 5, boost: 2, isToken: true });
    hand(state, 'vetones-lluvia');
    const rain = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play' }).state;
    expect(computeScores(rain).p1.melee).toBe(1);
    expect(computeScores(rain).p2.melee).toBe(1);
    rain.currentPlayer = 'p1'; hand(rain, 'vetones-cielo');
    const clear = applyAction(rain, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play', clearEffect: 'rain' }).state;
    expect(computeScores(clear).p1.melee).toBe(7);
    expect(clear.log.some((entry) => entry.effect === 'clear-weather')).toBe(true);
  });
  it('sitio anula aura del edificio y despejar la restaura', () => {
    const state = battle();
    state.players.p2.board.building[0] = { uid: 'fort', cardId: 'dac-fortaleza' };
    state.players.p2.board.melee = [{ uid: 'unit', cardId: null, name: 'Ficha', basePower: 3, boost: 0, isToken: true }];
    hand(state, 'vetones-sitio');
    const siege = applyAction(state, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play', targetPlayer: 'p2', targetUid: 'fort' }).state;
    expect(computeScores(siege).p2.total).toBe(3);
    siege.currentPlayer = 'p1'; hand(siege, 'vetones-cielo');
    const clear = applyAction(siege, { type: 'PLAY_CARD', player: 'p1', cardUid: 'play', clearEffect: 'siege', targetUid: 'fort' }).state;
    expect(computeScores(clear).p2.total).toBe(5);
  });
});
