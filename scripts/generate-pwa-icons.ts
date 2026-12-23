import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Minimal deterministic PNG encoder (RGBA) to generate real crisp PWA icons
// (180x180 apple-touch-icon, 192x192, 512x512, and 512x512 maskable with 15% safe-zone padding).

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    const rowStart = y * width * 4;
    raw.set(rgba.subarray(rowStart, rowStart + width * 4), y * (width * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderBrandIcon(size: number, maskable: boolean): Buffer {
  const rgba = new Uint8Array(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  // Safe zone for maskable icon: 15% padding on all sides (radius = 33% of canvas)
  const R = maskable ? size * 0.31 : size * 0.36;
  const ringOuter = R + size * 0.025;
  const rHalf = R / 2;
  const rDot = R * 0.145;

  const bg: [number, number, number] = [0x1b, 0x4d, 0x3e]; // Forest Ink #1B4D3E
  const paper: [number, number, number] = [0xf8, 0xf6, 0xf1]; // Archival Paper #F8F6F1
  const gold: [number, number, number] = [0xdf, 0xc4, 0x8c]; // Antique Bronze-Gold #DFC48C

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.hypot(dx, dy);

      let color = bg;
      if (dist <= ringOuter && dist > R) {
        color = gold;
      } else if (dist <= R) {
        // Classic Yin-Yang geometry
        const dTop = Math.hypot(dx, dy + rHalf);
        const dBot = Math.hypot(dx, dy - rHalf);
        let isDark = dx >= 0;
        if (dTop <= rHalf) isDark = true;
        if (dBot <= rHalf) isDark = false;
        if (dTop <= rDot) isDark = false;
        if (dBot <= rDot) isDark = true;
        color = isDark ? bg : paper;
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = color[0];
      rgba[idx + 1] = color[1];
      rgba[idx + 2] = color[2];
      rgba[idx + 3] = 255;
    }
  }
  return encodePng(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, { recursive: true });

const targets: Array<{ name: string; size: number; maskable: boolean }> = [
  { name: 'apple-touch-icon.png', size: 180, maskable: false },
  { name: 'pwa-192x192.png', size: 192, maskable: false },
  { name: 'pwa-512x512.png', size: 512, maskable: false },
  { name: 'pwa-maskable-512x512.png', size: 512, maskable: true },
];

for (const t of targets) {
  const buf = renderBrandIcon(t.size, t.maskable);
  fs.writeFileSync(path.join(outDir, t.name), buf);
  console.log(`Generated public/${t.name} (${buf.length} bytes)`);
}
