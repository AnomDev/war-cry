import type { CSSProperties } from 'react';
import type { Civilization, RowType } from '../types/card';

interface CivInfo {
  name: string;
  region: string;
  blurb: string;
  /** Color de acento para texto sobre madera oscura. */
  accent: string;
  /** Sprite representativo (ruta bajo `src/sprites/`); las civilizaciones sin arte usan el escudo con su inicial. */
  emblem?: string;
  tone: [light: string, dark: string];
}

export const CIV_INFO: Record<Civilization, CivInfo> = {
  vetones: {
    name: 'Vetones',
    region: 'Hispania',
    blurb: 'Defensa y emboscada: castros que refuerzan la primera línea.',
    accent: 'text-emerald-300',
    emblem: 'veton/VTN_hombreArmas.png',
    tone: ['#4f6b3a', '#1f2c15'],
  },
  romanos: {
    name: 'Romanos',
    region: 'Italia',
    blurb: 'Formación disciplinada: adyacencia y campamentos que reclutan.',
    accent: 'text-red-300',
    tone: ['#8a3328', '#3a110c'],
  },
  xiongnu: {
    name: 'Xiongnu',
    region: 'Estepas de Mongolia',
    blurb: 'Movilidad y hostigamiento: yurtas y arqueros a caballo.',
    accent: 'text-sky-300',
    emblem: 'xiongnu/XGN_hombreArmas.png',
    tone: ['#2f6677', '#102a33'],
  },
  dacios: {
    name: 'Dacios',
    region: 'Rumania',
    blurb: 'Choque frontal: fortalezas de montaña y golpes de alto impacto.',
    accent: 'text-amber-300',
    tone: ['#8a6a2a', '#33250b'],
  },
};

export function civStyle(civilization: Civilization): CSSProperties {
  const [light, dark] = CIV_INFO[civilization].tone;
  return { ['--civ' as string]: light, ['--civ-dark' as string]: dark };
}

export const ROW_NAME: Record<RowType, string> = {
  melee: 'Cuerpo a cuerpo',
  ranged: 'A distancia',
  building: 'Asentamientos',
};

export const ROW_ORDINAL: Record<RowType, string> = {
  melee: 'Fila 1',
  ranged: 'Fila 2',
  building: 'Fila 3',
};

export const ROW_LABEL: Record<RowType, string> = {
  melee: 'Fila 1 · Cuerpo a cuerpo',
  ranged: 'Fila 2 · A distancia',
  building: 'Fila 3 · Asentamientos',
};
