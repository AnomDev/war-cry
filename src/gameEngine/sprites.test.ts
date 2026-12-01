import { describe, expect, it } from 'vitest';
import { CARDS } from './index';

const files = Object.keys(import.meta.glob('../sprites/**/*.png', { query: '?url' })).map((key) => key.replace('../sprites/', ''));

describe('sprites', () => {
  it('cada `image` de cards.json apunta a un archivo existente en src/sprites', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const card of CARDS.filter((item) => item.image)) {
      expect(files, `${card.id} -> ${card.image}`).toContain(card.image);
    }
  });

  it('las imágenes asignadas son únicas', () => {
    const images = CARDS.map((card) => card.image).filter(Boolean);
    expect(new Set(images).size).toBe(images.length);
  });

});
