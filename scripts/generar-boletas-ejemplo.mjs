// Genera las boletas de ejemplo de /prueba-boleta/ en cada build.
// Son ficticias y llevan marca PRUEBA. Se generan aquí porque el
// conector de GitHub solo sube texto UTF-8: los binarios PNG/PDF no
// viajan en el repo, nacen en el build de Cloudflare Pages.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const destino = path.join(raiz, 'public', 'prueba-boleta', 'boletas');
fs.mkdirSync(destino, { recursive: true });

const BOLETAS = [
  { archivo: 'boleta-180-enel', empresa: 'ENEL', kwh: 180 },
  { archivo: 'boleta-300-cge', empresa: 'CGE', kwh: 300 },
  { archivo: 'boleta-450-chilquinta', empresa: 'CHILQUINTA', kwh: 450 },
];

// Fuente bitmap 5x7 mínima (mayúsculas, dígitos y puntuación básica).
const GLIFOS = {
  A: ['.###.','#...#','#...#','#####','#...#','#...#','#...#'],
  B: ['####.','#...#','#...#','####.','#...#','#...#','####.'],
  C: ['.####','#....','#....','#....','#....','#....','.####'],
  D: ['####.','#...#','#...#','#...#','#...#','#...#','####.'],
  E: ['#####','#....','#....','####.','#....','#....','#####'],
  F: ['#####','#....','#....','####.','#....','#....','#....'],
  G: ['.####','#....','#....','#.###','#...#','#...#','.###.'],
  H: ['#...#','#...#','#...#','#####','#...#','#...#','#...#'],
  I: ['.###.','..#..','..#..','..#..','..#..','..#..','.###.'],
  J: ['..###','...#.','...#.','...#.','...#.','#..#.','.##..'],
  K: ['#...#','#..#.','#.#..','##...','#.#..','#..#.','#...#'],
  L: ['#....','#....','#....','#....','#....','#....','#####'],
  M: ['#...#','##.##','#.#.#','#.#.#','#...#','#...#','#...#'],
  N: ['#...#','##..#','#.#.#','#..##','#...#','#...#','#...#'],
  O: ['.###.','#...#','#...#','#...#','#...#','#...#','.###.'],
  P: ['####.','#...#','#...#','####.','#....','#....','#....'],
  Q: ['.###.','#...#','#...#','#...#','#.#.#','#..#.','.##.#'],
  R: ['####.','#...#','#...#','####.','#.#..','#..#.','#...#'],
  S: ['.####','#....','#....','.###.','....#','....#','####.'],
  T: ['#####','..#..','..#..','..#..','..#..','..#..','..#..'],
  U: ['#...#','#...#','#...#','#...#','#...#','#...#','.###.'],
  V: ['#...#','#...#','#...#','#...#','#...#','.#.#.','..#..'],
  W: ['#...#','#...#','#...#','#.#.#','#.#.#','##.##','#...#'],
  X: ['#...#','.#.#.','..#..','..#..','..#..','.#.#.','#...#'],
  Y: ['#...#','#...#','.#.#.','..#..','..#..','..#..','..#..'],
  Z: ['#####','....#','...#.','..#..','.#...','#....','#####'],
  '0': ['.###.','#..##','#.#.#','##..#','#...#','#...#','.###.'],
  '1': ['..#..','.##..','..#..','..#..','..#..','..#..','.###.'],
  '2': ['.###.','#...#','....#','...#.','..#..','.#...','#####'],
  '3': ['#####','...#.','..#..','...#.','....#','#...#','.###.'],
  '4': ['...#.','..##.','.#.#.','#..#.','#####','...#.','...#.'],
  '5': ['#####','#....','####.','....#','....#','#...#','.###.'],
  '6': ['..#..','.#...','#....','####.','#...#','#...#','.###.'],
  '7': ['#####','....#','...#.','..#..','..#..','..#..','..#..'],
  '8': ['.###.','#...#','#...#','.###.','#...#','#...#','.###.'],
  '9': ['.###.','#...#','#...#','.####','....#','...#.','..#..'],
  ' ': ['.....','.....','.....','.....','.....','.....','.....'],
  '.': ['.....','.....','.....','.....','.....','.....','..#..'],
  ',': ['.....','.....','.....','.....','.....','..#..','.#...'],
  ':': ['.....','..#..','..#..','.....','..#..','..#..','.....'],
  '-': ['.....','.....','.....','#####','.....','.....','.....'],
  '/': ['....#','....#','...#.','..#..','.#...','#....','#....'],
  '$': ['..#..','.####','#.#..','.###.','..#.#','####.','..#..'],
  '%': ['##..#','##.#.','....#','...#.','..#..','.#.##','#..##'],
  '(': ['...#.','..#..','.#...','.#...','.#...','..#..','...#.'],
  ')': ['.#...','..#..','...#.','...#.','...#.','..#..','.#...'],
};

function lineas(b) {
  const total = Math.round(b.kwh * 238);
  return [
    'BOLETA DE PRUEBA',
    'DOCUMENTO FICTICIO - NO ES REAL',
    '',
    'EMPRESA: ' + b.empresa,
    'CLIENTE: EJEMPLO CABLE VIVO',
    'TARIFA: BT1 RESIDENCIAL',
    '',
    'CONSUMO DEL MES: ' + b.kwh + ' KWH',
    'PRECIO KWH CON IVA: $238',
    'TOTAL A PAGAR: $' + total.toLocaleString('es-CL'),
    '',
    'PRUEBA PRUEBA PRUEBA',
    'GENERADA PARA PROBAR LA LECTURA',
    'DE BOLETAS DE CABLEVIVO.CL',
  ];
}

const CRC_TABLA = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLA[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(tipo, datos) {
  const len = Buffer.alloc(4); len.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([len, cuerpo, crc]);
}

function pngBoleta(b) {
  const W = 900, H = 1200, ESC = 4;
  const px = new Uint8Array(W * H * 3).fill(255);
  const pintar = (x, y, w, h, r, g, bl) => {
    for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) {
        const o = (j * W + i) * 3; px[o] = r; px[o + 1] = g; px[o + 2] = bl;
      }
  };
  pintar(0, 0, W, 130, 23, 24, 26);            // banda grafito
  pintar(0, 130, W, 14, 255, 212, 0);          // franja amarilla
  pintar(24, 24, W - 48, 4, 255, 212, 0);
  pintar(24, H - 28, W - 48, 4, 200, 117, 45); // cobre
  const texto = (txt, x, y, esc, r, g, bl) => {
    let cx = x;
    for (const ch of txt.toUpperCase()) {
      const glifo = GLIFOS[ch] || GLIFOS[' '];
      for (let col = 0; col < 5; col++)
        for (let fila = 0; fila < 7; fila++)
          if (glifo[fila][col] === '#') pintar(cx + col * esc, y + fila * esc, esc, esc, r, g, bl);
      cx += 6 * esc;
    }
  };
  texto('CABLE VIVO', 48, 44, 6, 255, 212, 0);
  let y = 210;
  for (const linea of lineas(b)) {
    if (linea) texto(linea, 48, y, ESC, 23, 24, 26);
    y += 11 * ESC;
  }
  const crudo = Buffer.alloc(H * (1 + W * 3));
  for (let j = 0; j < H; j++) {
    crudo[j * (1 + W * 3)] = 0;
    crudo.set(px.subarray(j * W * 3, (j + 1) * W * 3), j * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bits, RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(crudo, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function pdfBoleta(b) {
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  let contenido = 'BT /F1 20 Tf 48 760 Td (CABLE VIVO) Tj ET\n';
  let y = 700;
  for (const linea of lineas(b)) {
    if (linea) contenido += 'BT /F1 14 Tf 48 ' + y + ' Td (' + esc(linea) + ') Tj ET\n';
    y -= 26;
  }
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + Buffer.byteLength(contenido) + ' >>\nstream\n' + contenido + 'endstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  objetos.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += (i + 1) + ' 0 obj\n' + obj + '\nendobj\n';
  });
  const xref = Buffer.byteLength(pdf);
  pdf += 'xref\n0 ' + (objetos.length + 1) + '\n0000000000 65535 f \n';
  for (const o of offsets) pdf += String(o).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size ' + (objetos.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return Buffer.from(pdf, 'ascii');
}

for (const b of BOLETAS) {
  fs.writeFileSync(path.join(destino, b.archivo + '.png'), pngBoleta(b));
}
fs.writeFileSync(path.join(destino, 'boleta-300-cge.pdf'), pdfBoleta(BOLETAS[1]));
console.log('Boletas de ejemplo generadas en public/prueba-boleta/boletas/');
