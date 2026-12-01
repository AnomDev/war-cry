import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const size = 96;
const scale = 2;
const image = new PNG({ width: size * scale, height: size * scale });
const ink = '#191510';
const dark = '#35261b';
const leather = '#674429';
const brown = '#86603a';
const ochre = '#b58a4b';
const sand = '#d1aa6d';
const fur = '#a79068';
const skin = '#c49665';
const red = '#853e2d';
const green = '#515735';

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

polygon([[24, 37], [28, 34], [34, 39], [31, 59], [25, 57]], dark);
polygon([[26, 37], [30, 36], [32, 40], [29, 55], [26, 55]], leather);
line(26, 36, 22, 29, sand, 2);
line(28, 35, 27, 27, fur, 2);
line(30, 36, 32, 29, sand, 2);
line(20, 29, 24, 29, ink);
line(25, 27, 29, 27, ink);
line(30, 29, 34, 29, ink);

polygon([[31, 63], [41, 64], [42, 78], [39, 85], [31, 85], [30, 78]], dark);
polygon([[42, 63], [52, 62], [56, 77], [54, 84], [45, 84], [43, 76]], dark);
polygon([[31, 80], [39, 80], [40, 86], [38, 89], [26, 89], [26, 86]], ink);
polygon([[45, 80], [53, 79], [56, 85], [60, 86], [60, 89], [45, 89]], ink);
polygon([[29, 85], [37, 84], [38, 87], [28, 87]], leather, null);
polygon([[46, 84], [54, 83], [57, 87], [46, 87]], leather, null);
line(33, 67, 35, 78, brown, 2);
line(46, 68, 49, 78, brown, 2);

polygon([[36, 27], [47, 26], [54, 31], [55, 44], [53, 56], [56, 68], [46, 72], [40, 68], [32, 71], [29, 65], [33, 51], [29, 39], [31, 32]], ink);
polygon([[36, 29], [47, 28], [52, 32], [52, 45], [49, 55], [53, 66], [46, 69], [40, 65], [33, 68], [32, 64], [36, 51], [32, 39], [33, 33]], green);
polygon([[37, 31], [43, 33], [41, 49], [36, 61], [33, 64], [37, 48], [34, 39]], '#6b7045', null);
polygon([[44, 34], [50, 32], [51, 44], [47, 54], [51, 65], [46, 67], [42, 60], [43, 48]], '#3c442b', null);
line(33, 51, 51, 50, ink, 3);
line(34, 51, 51, 51, ochre, 1);
polygon([[42, 50], [47, 50], [47, 54], [42, 54]], sand);
line(38, 56, 35, 65, ochre);
line(46, 56, 49, 65, ochre);
line(36, 63, 38, 62, red);
line(47, 62, 49, 63, red);

polygon([[32, 32], [38, 29], [44, 33], [48, 36], [47, 42], [42, 43], [36, 39], [32, 41], [28, 39], [28, 35]], leather);
polygon([[30, 35], [34, 33], [40, 37], [45, 38], [45, 41], [40, 40], [35, 37], [31, 39]], brown, null);
polygon([[44, 37], [49, 36], [54, 37], [55, 41], [50, 43], [46, 41]], skin);
polygon([[49, 37], [53, 37], [54, 41], [50, 41]], sand, null);

polygon([[49, 31], [54, 32], [57, 36], [64, 37], [68, 35], [70, 39], [67, 42], [58, 43], [52, 41], [48, 39]], leather);
polygon([[53, 33], [56, 37], [64, 39], [67, 37], [67, 40], [63, 41], [57, 40]], brown, null);
polygon([[65, 36], [70, 35], [72, 38], [69, 41], [65, 40]], skin);

polygon([[36, 17], [39, 13], [48, 14], [52, 19], [51, 26], [48, 30], [39, 29], [35, 25]], dark);
polygon([[38, 19], [47, 17], [50, 21], [50, 25], [47, 28], [39, 27], [37, 24]], skin);
polygon([[44, 20], [50, 20], [52, 23], [50, 24], [49, 27], [45, 27]], sand, null);
line(47, 22, 49, 22, ink);
line(47, 26, 50, 26, dark);
polygon([[33, 18], [36, 11], [41, 6], [44, 12], [50, 15], [52, 20], [46, 21], [40, 19], [34, 21]], dark);
polygon([[36, 16], [41, 8], [43, 15], [49, 17], [48, 19], [40, 18]], leather, null);
line(35, 19, 50, 20, fur, 3);
line(37, 19, 48, 19, sand);
polygon([[35, 27], [39, 28], [43, 31], [49, 29], [53, 32], [49, 35], [42, 34], [36, 31], [32, 33]], fur);
line(35, 29, 41, 32, sand);
line(45, 33, 49, 31, dark);

line(67, 11, 72, 15, ink, 2);
line(72, 15, 76, 24, ink, 2);
line(76, 24, 77, 34, ink, 2);
line(77, 34, 74, 41, ink, 2);
line(74, 41, 77, 49, ink, 2);
line(77, 49, 76, 59, ink, 2);
line(76, 59, 72, 68, ink, 2);
line(72, 68, 67, 72, ink, 2);
line(68, 12, 73, 18, ochre);
line(73, 18, 77, 31, ochre);
line(77, 31, 75, 40, sand);
line(75, 42, 77, 53, ochre);
line(77, 53, 72, 67, ochre);
line(72, 67, 68, 71, sand);
line(68, 12, 52, 39, fur);
line(52, 39, 68, 71, fur);
line(53, 38, 82, 36, dark, 2);
line(54, 38, 82, 36, sand);
polygon([[82, 34], [88, 36], [82, 39]], dark);
line(53, 36, 57, 38, fur);
line(53, 40, 57, 38, fur);

writeFileSync(fileURLToPath(new URL('../src/sprites/xiongnu/XGN_arqueroEstepa.png', import.meta.url)), PNG.sync.write(image));
