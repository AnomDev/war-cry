import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const regions = {
  'XGN_cetreria.png': [[109, 45, 129, 68], [150, 61, 164, 76]],
  'XGN_batidor.png': [[82, 144, 98, 174], [53, 68, 62, 92], [112, 154, 119, 162]],
};
for (const [name, boxes] of Object.entries(regions)) {
  const path = fileURLToPath(new URL(`../src/sprites/xiongnu/${name}`, import.meta.url));
  const image = PNG.sync.read(readFileSync(path));
  for (const [left, top, right, bottom] of boxes) {
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const offset = (y * image.width + x) * 4;
        const red = image.data[offset], green = image.data[offset + 1], blue = image.data[offset + 2];
        if (Math.min(red, green, blue) >= 205 && Math.max(red, green, blue) - Math.min(red, green, blue) < 30) image.data[offset + 3] = 0;
      }
    }
  }
  writeFileSync(path, PNG.sync.write(image));
}
