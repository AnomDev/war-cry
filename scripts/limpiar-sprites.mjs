import { existsSync, readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'sprites');
const SALIDA = 192;
const CONTORNO = [16, 11, 9];
const ANALISIS = process.argv.includes('--analizar');

function archivos(dir) {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : /\.jpe?g$/i.test(nombre) ? [ruta] : [];
  });
}

const lum = (d, i) => (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 10;

/** Detecta tamaño de casilla, fase y colores del damero mirando una franja de la esquina inferior (siempre vacía). */
function detectarDamero({ data, width, height }) {
  const y = height - 6;
  const x0 = width - 400;
  const cambios = [];
  let previo = lum(data, (y * width + x0) * 4) > 128;
  for (let x = x0 + 1; x < width; x++) {
    const actual = lum(data, (y * width + x) * 4) > 128;
    if (actual !== previo) cambios.push(x);
    previo = actual;
  }
  const tramos = cambios.slice(1).map((x, i) => x - cambios[i]).sort((a, b) => a - b);
  const casilla = tramos[Math.floor(tramos.length / 2)];
  const fase = ((cambios[0] % casilla) + casilla) % casilla;
  const faseY = (() => {
    const x = width - 6;
    const c = [];
    let p = lum(data, ((height - 400) * width + x) * 4) > 128;
    for (let yy = height - 399; yy < height; yy++) {
      const a = lum(data, (yy * width + x) * 4) > 128;
      if (a !== p) c.push(yy);
      p = a;
    }
    return ((c[0] % casilla) + casilla) % casilla;
  })();
  const muestra = (px, py) => {
    const i = (py * width + px) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const oscuro = muestra(Math.floor(width - 3 * casilla), height - 3);
  const paridad = (x, y) => (Math.floor((x - fase) / casilla) + Math.floor((y - faseY) / casilla)) & 1;
  const pa = paridad(width - 3, height - 3);
  const colores = [null, null];
  colores[pa] = muestra(width - 3, height - 3);
  const claro = muestra(width - 3 - casilla, height - 3);
  colores[1 - pa] = claro;
  void oscuro;
  return { casilla, fase, faseY, colores, paridad };
}

function procesar(ruta) {
  const origen = jpeg.decode(readFileSync(ruta), { useTArray: true, formatAsRGBA: true });
  const { width, height, data } = origen;
  const damero = detectarDamero(origen);
  if (ANALISIS) {
    console.log(basename(ruta), 'casilla', damero.casilla, 'fase', damero.fase, damero.faseY, 'colores', JSON.stringify(damero.colores));
    return null;
  }

  const esFondo = new Uint8Array(width * height);
  const gris = damero.colores.reduce((a, b) => (a[0] > b[0] ? a : b));
  const oscuro = damero.colores.reduce((a, b) => (a[0] < b[0] ? a : b));
  const base = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const neutro = Math.max(r, g, b) - Math.min(r, g, b) < 10;
      const negro = neutro && Math.abs(r - oscuro[0]) < 20 && Math.abs(g - oscuro[1]) < 20 && Math.abs(b - oscuro[2]) < 20;
      const grisOk = neutro && Math.abs(r - gris[0]) < 20 && Math.abs(g - gris[1]) < 20 && Math.abs(b - gris[2]) < 20;
      base[y * width + x] = negro || grisOk ? 1 : 0;
    }
  }
  /* Cierre morfológico: las costuras entre casillas (transición JPEG) no son ni negras ni grises y aislarían cada casilla. */
  const RADIO = 3;
  const barrer = (origen, destino, buscar) => {
    const tmp = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let hallado = buscar ? 0 : 1;
        for (let d = -RADIO; d <= RADIO; d++) {
          const nx = x + d;
          const valor = nx < 0 || nx >= width ? (buscar ? 0 : 1) : origen[y * width + nx];
          if (buscar ? valor : !valor) { hallado = buscar ? 1 : 0; break; }
        }
        tmp[y * width + x] = hallado;
      }
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let hallado = buscar ? 0 : 1;
        for (let d = -RADIO; d <= RADIO; d++) {
          const ny = y + d;
          const valor = ny < 0 || ny >= height ? (buscar ? 0 : 1) : tmp[ny * width + x];
          if (buscar ? valor : !valor) { hallado = buscar ? 1 : 0; break; }
        }
        destino[y * width + x] = hallado;
      }
    }
  };
  const dilatado = new Uint8Array(width * height);
  const cerrado = new Uint8Array(width * height);
  barrer(base, dilatado, true);
  barrer(dilatado, cerrado, false);
  const candidato = (x, y) => cerrado[y * width + x] === 1;
  const pila = new Int32Array(width * height);
  let tope = 0;
  const empujar = (x, y) => {
    const p = y * width + x;
    if (esFondo[p] || !candidato(x, y)) return;
    esFondo[p] = 1;
    pila[tope++] = p;
  };
  const BANDA = 30;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < BANDA || y < BANDA || x >= width - BANDA || y >= height - BANDA) empujar(x, y);
    }
  }
  while (tope > 0) {
    const p = pila[--tope];
    const x = p % width;
    const y = (p / width) | 0;
    if (x > 0) empujar(x - 1, y);
    if (x < width - 1) empujar(x + 1, y);
    if (y > 0) empujar(x, y - 1);
    if (y < height - 1) empujar(x, y + 1);
  }

  const solido = new Uint8Array(width * height);
  for (let p = 0; p < solido.length; p++) solido[p] = esFondo[p] ? 0 : 1;
  if (process.env.DEBUG) console.log(basename(ruta), 'gris', gris, 'fondo', ((esFondo.reduce((a, v) => a + v, 0) / esFondo.length) * 100).toFixed(1) + '%');

  /* Componentes conexas: se descartan restos pequeños (texto suelto, motas) pero se conservan piezas grandes como el águila. */
  const etiqueta = new Int32Array(width * height);
  const areas = [0];
  for (let inicio = 0; inicio < solido.length; inicio++) {
    if (!solido[inicio] || etiqueta[inicio]) continue;
    const id = areas.length;
    areas.push(0);
    tope = 0;
    pila[tope++] = inicio;
    etiqueta[inicio] = id;
    while (tope > 0) {
      const p = pila[--tope];
      areas[id]++;
      const x = p % width;
      const y = (p / width) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const q = ny * width + nx;
        if (solido[q] && !etiqueta[q]) {
          etiqueta[q] = id;
          pila[tope++] = q;
        }
      }
    }
  }
  const mayor = Math.max(...areas);
  for (let p = 0; p < solido.length; p++) if (solido[p] && areas[etiqueta[p]] < mayor * 0.01) solido[p] = 0;

  /* Erosión de 2 px: elimina el halo de compresión JPEG que queda en el borde junto al damero. */
  const erosionado = new Uint8Array(solido);
  for (let y = 2; y < height - 2; y++) {
    for (let x = 2; x < width - 2; x++) {
      const p = y * width + x;
      if (solido[p] && (!solido[p - 2] || !solido[p + 2] || !solido[p - 2 * width] || !solido[p + 2 * width])) erosionado[p] = 0;
    }
  }

  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!erosionado[y * width + x]) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const lado = Math.ceil(Math.max(maxX - minX, maxY - minY) * 1.06);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const ox = Math.round(cx - lado / 2);
  const oy = Math.round(cy - lado / 2);

  const png = new PNG({ width: SALIDA, height: SALIDA });
  const factor = lado / SALIDA;
  for (let sy = 0; sy < SALIDA; sy++) {
    for (let sx = 0; sx < SALIDA; sx++) {
      let r = 0, g = 0, b = 0, n = 0, total = 0;
      const x1 = Math.floor(ox + sx * factor);
      const x2 = Math.max(x1 + 1, Math.floor(ox + (sx + 1) * factor));
      const y1 = Math.floor(oy + sy * factor);
      const y2 = Math.max(y1 + 1, Math.floor(oy + (sy + 1) * factor));
      for (let y = y1; y < y2; y++) {
        for (let x = x1; x < x2; x++) {
          total++;
          if (x < 0 || y < 0 || x >= width || y >= height || !erosionado[y * width + x]) continue;
          const i = (y * width + x) * 4;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          n++;
        }
      }
      const o = (sy * SALIDA + sx) * 4;
      if (n === 0 || n / total < 0.5) continue;
      png.data[o] = Math.round(r / n);
      png.data[o + 1] = Math.round(g / n);
      png.data[o + 2] = Math.round(b / n);
      png.data[o + 3] = 255;
    }
  }
  /* Contorno propio de 2 px alrededor de la silueta: sustituye al contorno original, que se confunde con las casillas negras. */
  for (let pasada = 0; pasada < 2; pasada++) {
    const marcados = [];
    for (let y = 0; y < SALIDA; y++) {
      for (let x = 0; x < SALIDA; x++) {
        const o = (y * SALIDA + x) * 4;
        if (png.data[o + 3]) continue;
        const vecino = (dx, dy) => {
          const nx = x + dx, ny = y + dy;
          return nx >= 0 && ny >= 0 && nx < SALIDA && ny < SALIDA && png.data[(ny * SALIDA + nx) * 4 + 3] > 0;
        };
        if (vecino(1, 0) || vecino(-1, 0) || vecino(0, 1) || vecino(0, -1)) marcados.push(o);
      }
    }
    for (const o of marcados) {
      png.data[o] = CONTORNO[0];
      png.data[o + 1] = CONTORNO[1];
      png.data[o + 2] = CONTORNO[2];
      png.data[o + 3] = 255;
    }
  }
  const destino = ruta.replace(/\.jpe?g$/i, '.png');
  writeFileSync(destino, PNG.sync.write(png), { flag: process.argv.includes('--reemplazar') ? 'w' : 'wx' });
  return destino;
}

const seleccion = process.argv.slice(2).filter((argumento) => argumento !== '--analizar' && argumento !== '--reemplazar');
const entradas = seleccion.length ? seleccion.map((ruta) => resolve(ruta)) : archivos(RAIZ);
for (const ruta of entradas) {
  const destino = ruta.replace(/\.jpe?g$/i, '.png');
  if (!/\.jpe?g$/i.test(ruta)) throw new Error(`Formato no válido: ${ruta}`);
  if (!ANALISIS && existsSync(destino) && !process.argv.includes('--reemplazar')) {
    console.log('OMITIDO (ya existe)', basename(destino));
    continue;
  }
  const salida = procesar(ruta);
  if (salida) console.log('OK', basename(ruta), '->', basename(salida), `${Math.round(statSync(salida).size / 1024)} kB`);
}
