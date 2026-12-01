import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
for (const file of process.argv.slice(2)) {
  const image = PNG.sync.read(readFileSync(file));
  const { data, width, height } = image;
  const seen = new Uint8Array(width * height);
  const groups = [];
  for (let start = 0; start < seen.length; start++) {
    const idx = start * 4;
    if (seen[start] || data[idx + 3] === 0 || Math.min(data[idx], data[idx + 1], data[idx + 2]) < 225) continue;
    const queue = [start]; seen[start] = 1;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    for (let n = 0; n < queue.length; n++) {
      const position = queue[n], x = position % width, y = Math.floor(position / width);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const next = ny * width + nx, offset = next * 4;
        if (!seen[next] && data[offset + 3] && Math.min(data[offset], data[offset + 1], data[offset + 2]) >= 225) { seen[next] = 1; queue.push(next); }
      }
    }
    if (queue.length >= 4) groups.push({ count: queue.length, box: [minX, minY, maxX, maxY] });
  }
  console.log(file, JSON.stringify(groups.sort((a, b) => b.count - a.count).slice(0, 15)));
}
