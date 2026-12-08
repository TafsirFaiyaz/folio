import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BUILD_DIR = path.resolve(__dirname, '..', 'build');

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function insideRoundedRect(x, y, rx, ry, rw, rh, radius) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = Math.max(rx + radius, Math.min(x, rx + rw - radius));
  const cy = Math.max(ry + radius, Math.min(y, ry + rh - radius));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

function renderFolioIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = size / 64;

  const setPixel = (px, py, r, g, b, a) => {
    const idx = (py * size + px) * 4;
    rgba[idx] = r;
    rgba[idx + 1] = g;
    rgba[idx + 2] = b;
    rgba[idx + 3] = a;
  };

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      // 2x2 supersampling for crisp anti-aliased edges
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (const oy of [0.25, 0.75]) {
        for (const ox of [0.25, 0.75]) {
          const x = (px + ox) / scale;
          const y = (py + oy) / scale;

          let r = 0;
          let g = 0;
          let b = 0;
          let a = 0;

          // Outer dark obsidian tile
          if (insideRoundedRect(x, y, 1, 1, 62, 62, 15)) {
            r = 24;
            g = 25;
            b = 32;
            a = 255;

            // Subtle border stroke
            if (!insideRoundedRect(x, y, 2.8, 2.8, 58.4, 58.4, 13.2)) {
              r = 45;
              g = 49;
              b = 66;
            }
          }

          // Cobalt folded sheet body (x: 16..46, y: 16..50, cut top-right corner)
          const inSheetBounds = insideRoundedRect(x, y, 16, 16, 30, 34, 2.2);
          const inCutCorner = x > 38 && y < 24 && (x - 38) + (24 - y) > 8;
          if (inSheetBounds && !inCutCorner) {
            r = 41;
            g = 82;
            b = 204;
            a = 255;

            // Dog-ear folded flap
            if (x >= 38 && y <= 24) {
              r = 124;
              g = 160;
              b = 255;
            }
          }

          // Crisp editorial lines inside page
          if (insideRoundedRect(x, y, 22, 29, 18, 3, 1.5)) {
            r = 248;
            g = 250;
            b = 252;
            a = 255;
          } else if (insideRoundedRect(x, y, 22, 36, 14, 3, 1.5)) {
            r = 203;
            g = 213;
            b = 225;
            a = 255;
          } else if (insideRoundedRect(x, y, 22, 43, 10, 3, 1.5)) {
            r = 148;
            g = 163;
            b = 184;
            a = 255;
          }

          // Terracotta studio badge at bottom-right (center 44, 44, r=7.4)
          const dx = x - 44;
          const dy = y - 44;
          const dist2 = dx * dx + dy * dy;
          if (dist2 <= 7.4 * 7.4) {
            r = 214;
            g = 90;
            b = 49;
            a = 255;

            // Plus glyph inside badge
            const inHoriz = Math.abs(dy) <= 1.0 && Math.abs(dx) <= 3.1;
            const inVert = Math.abs(dx) <= 1.0 && Math.abs(dy) <= 3.1;
            if (inHoriz || inVert) {
              r = 255;
              g = 255;
              b = 255;
            }
          }

          rAcc += r * (a / 255);
          gAcc += g * (a / 255);
          bAcc += b * (a / 255);
          aAcc += a;
        }
      }

      const avgA = Math.round(aAcc / 4);
      if (avgA > 0) {
        const weight = aAcc / 255;
        setPixel(
          px,
          py,
          Math.min(255, Math.round(rAcc / weight)),
          Math.min(255, Math.round(gAcc / weight)),
          Math.min(255, Math.round(bAcc / weight)),
          avgA
        );
      }
    }
  }

  return encodePng(size, size, rgba);
}

function buildIco(pngBuffers, sizes) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = icon
  header.writeUInt16LE(count, 4);

  const entries = Buffer.alloc(16 * count);
  let offset = 6 + 16 * count;

  for (let i = 0; i < count; i += 1) {
    const size = sizes[i];
    const png = pngBuffers[i];
    const base = i * 16;
    entries[base] = size >= 256 ? 0 : size;
    entries[base + 1] = size >= 256 ? 0 : size;
    entries[base + 2] = 0;
    entries[base + 3] = 0;
    entries.writeUInt16LE(1, base + 4); // color planes
    entries.writeUInt16LE(32, base + 6); // bits per pixel
    entries.writeUInt32LE(png.length, base + 8);
    entries.writeUInt32LE(offset, base + 12);
    offset += png.length;
  }

  return Buffer.concat([header, entries, ...pngBuffers]);
}

async function main() {
  await fs.mkdir(BUILD_DIR, { recursive: true });
  const png512 = renderFolioIcon(512);
  await fs.writeFile(path.join(BUILD_DIR, 'icon.png'), png512);

  const icoSizes = [16, 32, 48, 64, 128, 256];
  const icoPngs = icoSizes.map((size) => renderFolioIcon(size));
  const icoBuffer = buildIco(icoPngs, icoSizes);
  await fs.writeFile(path.join(BUILD_DIR, 'icon.ico'), icoBuffer);

  console.log(`Generated build/icon.png (${png512.length} bytes) and build/icon.ico (${icoBuffer.length} bytes)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
