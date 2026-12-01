import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const file = fileURLToPath(new URL('../src/sprites/xiongnu/XGN_asedio1.png', import.meta.url));
const image = PNG.sync.read(readFileSync(file));
for (let y = 0; y < image.height; y++) {
  for (let x = 0; x < image.width; x++) {
    const index = (y * image.width + x) * 4;
    const red = image.data[index];
    const green = image.data[index + 1];
    const blue = image.data[index + 2];
    if (y < 88 && !(red > 135 && red - green > 35 && red - blue > 45)) {
      image.data[index + 3] = 0;
    }
  }
}
writeFileSync(file, PNG.sync.write(image));
