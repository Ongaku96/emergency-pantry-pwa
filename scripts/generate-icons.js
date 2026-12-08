import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

function writeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const toCrc = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(toCrc), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createPng(width, height, colorFn) {
  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // 8 bits
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);
  const ihdrChunk = writeChunk('IHDR', ihdr);

  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(height * rowSize);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter None
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = colorFn(x, y, width, height);
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idatChunk = writeChunk('IDAT', compressed);
  const iendChunk = writeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

// Drawing function for Sentinel Emergency Shield
function shieldColor(x, y, width, height) {
  const cx = width / 2;
  const cy = height / 2;
  const r = width / 2;
  
  // Background rounded square
  const cornerR = width * 0.22;
  const dx = Math.abs(x - cx);
  const dy = Math.abs(y - cy);
  const half = r - cornerR;
  let inBg = true;
  if (dx > half && dy > half) {
    const dCorner = Math.hypot(dx - half, dy - half);
    if (dCorner > cornerR) inBg = false;
  }

  if (!inBg) return [0, 0, 0, 0]; // Transparent

  // Shield distance math
  const nx = (x - cx) / r; // -1 to 1
  const ny = (y - cy) / r; // -1 to 1

  // Draw shield
  const isInsideShield = (Math.abs(nx) < 0.7 && ny > -0.65 && ny < 0.2) ||
    (ny >= 0.2 && ny < 0.75 && Math.abs(nx) < 0.7 * (1 - (ny - 0.2) / 0.55));

  if (isInsideShield) {
    // Inner box / cross symbol
    if (Math.abs(nx) < 0.12 && Math.abs(ny - 0.05) < 0.35) {
      return [245, 158, 11, 255]; // Amber cross
    }
    if (Math.abs(ny - 0.05) < 0.12 && Math.abs(nx) < 0.35) {
      return [245, 158, 11, 255]; // Amber cross
    }
    return [15, 23, 42, 255]; // Dark slate inner
  }

  // Dark slate background
  return [11, 17, 32, 255];
}

const publicDir = path.resolve('public');
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), createPng(192, 192, shieldColor));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), createPng(512, 512, shieldColor));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), createPng(180, 180, shieldColor));
fs.writeFileSync(path.join(publicDir, 'badge-72x72.png'), createPng(72, 72, shieldColor));

console.log('Generated PNG icons successfully.');
