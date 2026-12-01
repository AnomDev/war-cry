import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const size = 96;
const scale = 2;
const image = new PNG({ width: size * scale, height: size * scale });
const ink = '#191510';
const dark = '#35261b';
const wood = '#674429';
const brown = '#86603a';
const ochre = '#b58a4b';
const sand = '#d1aa6d';
const red = '#853e2d';

function pixel(x, y, color) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const rgb = color.match(/[0-9a-f]{2}/gi).map((value) => parseInt(value, 16));
  for (let dy = 0; dy < scale; dy++) {
    for (let dx = 0; dx < scale; dx++) {
      const index = ((y * scale + dy) * image.width + x * scale + dx) * 4;
      image.data[index] = rgb[0];
      image.data[index + 1] = rgb[1];
      image.data[index + 2] = rgb[2];
      image.data[index + 3] = 255;
    }
  }
}

function line(x1, y1, x2, y2, color, width = 1) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let step = 0; step <= steps; step++) {
    const x = Math.round(x1 + (x2 - x1) * step / (steps || 1));
    const y = Math.round(y1 + (y2 - y1) * step / (steps || 1));
    for (let dy = 0; dy < width; dy++) for (let dx = 0; dx < width; dx++) pixel(x + dx, y + dy, color);
  }
}

function polygon(points, color, outline = ink) {
  const minY = Math.min(...points.map((point) => point[1]));
  const maxY = Math.max(...points.map((point) => point[1]));
  for (let y = minY; y <= maxY; y++) {
    const intersections = [];
    for (let index = 0; index < points.length; index++) {
      const [x1, y1] = points[index];
      const [x2, y2] = points[(index + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) intersections.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
    }
    intersections.sort((left, right) => left - right);
    for (let index = 0; index + 1 < intersections.length; index += 2) {
      for (let x = Math.ceil(intersections[index]); x <= Math.floor(intersections[index + 1]); x++) pixel(x, y, color);
    }
  }
  if (outline) for (let index = 0; index < points.length; index++) {
    const [x1, y1] = points[index];
    const [x2, y2] = points[(index + 1) % points.length];
    line(x1, y1, x2, y2, outline);
  }
}

function beam(x1, y1, x2, y2, thickness = 3) {
  line(x1, y1, x2, y2, ink, thickness + 2);
  line(x1 + 1, y1 + 1, x2 + 1, y2 + 1, wood, thickness);
  line(x1 + 1, y1 + 1, x2 + 1, y2 + 1, ochre);
}

beam(15, 44, 47, 28);
beam(15, 54, 47, 38);
beam(47, 28, 81, 43);
beam(47, 38, 81, 53);
for (const [x, y] of [[15, 40], [30, 33], [47, 25], [64, 33], [81, 40]]) {
  polygon([[x, y], [x + 4, y + 1], [x + 4, y + 25], [x, y + 24]], wood);
  line(x + 1, y + 2, x + 1, y + 22, ochre);
}

polygon([[30, 48], [27, 42], [29, 37], [34, 34], [47, 35], [53, 38], [55, 45], [51, 51], [36, 52]], brown);
polygon([[32, 38], [40, 36], [49, 37], [52, 40], [52, 43], [43, 41], [35, 43], [29, 43]], ochre, null);
polygon([[29, 40], [25, 41], [23, 45], [21, 51], [24, 53], [27, 49], [31, 46]], dark);
polygon([[33, 49], [37, 49], [36, 62], [32, 63]], dark);
polygon([[46, 48], [50, 47], [52, 59], [49, 62], [46, 59]], dark);
polygon([[32, 60], [36, 60], [36, 64], [31, 64]], ink);
polygon([[48, 59], [52, 58], [54, 62], [49, 63]], ink);
polygon([[46, 38], [50, 32], [54, 26], [59, 28], [58, 37], [53, 45]], brown);
polygon([[50, 32], [53, 25], [56, 26], [55, 35]], dark, null);
polygon([[53, 27], [53, 20], [56, 23], [59, 21], [60, 27], [64, 29], [64, 34], [59, 36], [55, 34], [52, 31]], ochre);
polygon([[59, 30], [63, 30], [64, 33], [60, 34]], brown, null);
line(58, 27, 59, 27, ink);
line(53, 25, 55, 21, dark, 2);
line(57, 24, 59, 21, dark, 2);
line(51, 36, 57, 38, dark, 2);

beam(10, 49, 42, 67);
beam(10, 60, 42, 78);
beam(42, 67, 86, 47);
beam(42, 78, 86, 58);
for (const [x, y] of [[9, 46], [25, 55], [41, 63], [58, 55], [74, 48], [85, 43]]) {
  polygon([[x, y], [x + 4, y + 2], [x + 4, y + 25], [x, y + 24]], wood);
  line(x + 1, y + 2, x + 1, y + 21, ochre);
  line(x + 1, y + 3, x + 3, y + 4, sand);
}
line(25, 61, 28, 63, red, 2);
line(74, 54, 77, 53, red, 2);

writeFileSync(fileURLToPath(new URL('../src/sprites/xiongnu/XGN_corralCaballos.png', import.meta.url)), PNG.sync.write(image));
