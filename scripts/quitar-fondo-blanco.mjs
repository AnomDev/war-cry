import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

for (const argument of process.argv.slice(2)) {
  const source = resolve(argument);
  const target = source.replace(/\.jpe?g$/i, '.png');
  if (target === source || existsSync(target)) throw new Error(`Destino inválido o existente: ${target}`);
  const { data, width, height } = jpeg.decode(readFileSync(source), { useTArray: true, formatAsRGBA: true });
  const background = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let end = 0;
  function enqueue(x, y) {
    const position = y * width + x;
    const index = position * 4;
    if (background[position] || Math.min(data[index], data[index + 1], data[index + 2]) < 232) return;
    background[position] = 1;
    queue[end++] = position;
  }
  for (let x = 0; x < width; x++) { enqueue(x, 0); enqueue(x, height - 1); }
  for (let y = 0; y < height; y++) { enqueue(0, y); enqueue(width - 1, y); }
  while (head < end) {
    const position = queue[head++];
    const x = position % width;
    const y = Math.floor(position / width);
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }
  let left = width, top = height, right = 0, bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (background[y * width + x]) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  if (left > right) throw new Error(`No se detectó ninguna figura: ${source}`);
  const side = Math.ceil(Math.max(right - left + 1, bottom - top + 1) * 1.06);
  const originX = Math.floor((left + right - side) / 2);
  const originY = Math.floor((top + bottom - side) / 2);
  const output = new PNG({ width: 192, height: 192 });
  for (let y = 0; y < 192; y++) {
    for (let x = 0; x < 192; x++) {
      const sourceX = Math.floor(originX + (x + 0.5) * side / 192);
      const sourceY = Math.floor(originY + (y + 0.5) * side / 192);
      if (sourceX < 0 || sourceX >= width || sourceY < 0 || sourceY >= height || background[sourceY * width + sourceX]) continue;
      const input = (sourceY * width + sourceX) * 4;
      const destination = (y * 192 + x) * 4;
      output.data[destination] = data[input];
      output.data[destination + 1] = data[input + 1];
      output.data[destination + 2] = data[input + 2];
      output.data[destination + 3] = 255;
    }
  }
  writeFileSync(target, PNG.sync.write(output), { flag: 'wx' });
  console.log(`OK ${source} -> ${target}`);
}
