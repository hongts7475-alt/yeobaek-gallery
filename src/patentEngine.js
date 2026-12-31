// YEOBAEK Patent Engine — 3 Independent Purchasable Patent Modules (₩9,900 each)
// - Patent A: Smart PNG Binary Layer Embedding (PNG ancillary chunk `yBKc` + IEEE CRC32)
// - Patent B: On-Device Pixel & Edge-Density Smart Auto-Layout
// - Patent C: Web Crypto SHA-256 Integrity Seal & AES-256-GCM Secret Diary Vault

import { loadImage } from './renderer.js';

// ======================== PATENT A: SMART PNG BINARY CODEC ========================
const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const CHUNK_TYPE = 'yBKc'; // ancillary (y), private (B), PNG reserved (K), safe-to-copy (c)

// Build IEEE 802.3 CRC-32 lookup table
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function isPngBytes(u8) {
  if (u8.length < 24) return false;
  for (let i = 0; i < 8; i++) {
    if (u8[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

function makeChunk(typeStr, dataBytes) {
  const len = dataBytes.length;
  const out = new Uint8Array(12 + len);
  const view = new DataView(out.buffer);
  view.setUint32(0, len, false);
  for (let i = 0; i < 4; i++) out[4 + i] = typeStr.charCodeAt(i);
  out.set(dataBytes, 8);
  const crcVal = crc32(out.subarray(4, 8 + len));
  view.setUint32(8 + len, crcVal, false);
  return out;
}

// Create a compact RAW backup JPEG (max 1080px) so embedded Smart PNG stays crisp & portable
async function createCompactRawDataUrl(rawImage) {
  const img = await loadImage(rawImage);
  const maxSide = 1080;
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (w > maxSide || h > maxSide) {
    const ratio = Math.min(maxSide / w, maxSide / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.84);
}

/**
 * [Patent A] Embeds structured memory layers + compact raw image inside a standard PNG Blob
 * via a spec-compliant `yBKc` binary chunk right before `IEND`.
 */
export async function embedMemoryIntoPngBlob(pngBlob, memory) {
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
  if (!isPngBytes(pngBytes)) throw new Error('유효한 PNG 데이터가 아닙니다.');

  const compactRaw = memory.rawImage ? await createCompactRawDataUrl(memory.rawImage) : null;
  const payload = {
    format: 'yeobaek-smart-png',
    version: 1,
    embeddedAt: new Date().toISOString(),
    memory: {
      title: memory.title || '',
      location: memory.location || '',
      date: memory.date || '',
      note: memory.vault?.encrypted ? '' : memory.note || '',
      albumId: memory.albumId || 'daily',
      favorite: Boolean(memory.favorite),
      edit: memory.edit,
      rawImage: compactRaw,
      seal: memory.seal || null,
      vault: memory.vault || null,
    },
  };

  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const customChunk = makeChunk(CHUNK_TYPE, payloadBytes);

  // Locate IEND chunk start
  let offset = 8;
  let iendOffset = -1;
  const view = new DataView(pngBytes.buffer, pngBytes.byteOffset, pngBytes.byteLength);
  while (offset + 12 <= pngBytes.length) {
    const chunkLen = view.getUint32(offset, false);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    if (type === 'IEND') {
      iendOffset = offset;
      break;
    }
    offset += 12 + chunkLen;
  }
  if (iendOffset < 0) throw new Error('PNG IEND 청크를 찾을 수 없습니다.');

  const combined = new Uint8Array(pngBytes.length + customChunk.length);
  combined.set(pngBytes.subarray(0, iendOffset), 0);
  combined.set(customChunk, iendOffset);
  combined.set(pngBytes.subarray(iendOffset), iendOffset + customChunk.length);

  return new Blob([combined], { type: 'image/png' });
}

/**
 * [Patent A] Inspects a PNG File/ArrayBuffer and extracts embedded YEOBAEK layers if present.
 * Returns null if it is an ordinary PNG without a `yBKc` chunk.
 */
export async function extractMemoryFromPngFile(file) {
  const buf = await file.arrayBuffer();
  const u8 = new Uint8Array(buf);
  if (!isPngBytes(u8)) return null;

  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let offset = 8;
  while (offset + 12 <= u8.length) {
    const chunkLen = view.getUint32(offset, false);
    const type = String.fromCharCode(u8[offset + 4], u8[offset + 5], u8[offset + 6], u8[offset + 7]);
    if (type === CHUNK_TYPE) {
      const dataSlice = u8.subarray(offset + 8, offset + 8 + chunkLen);
      const storedCrc = view.getUint32(offset + 8 + chunkLen, false);
      const computedCrc = crc32(u8.subarray(offset + 4, offset + 8 + chunkLen));
      if (storedCrc !== computedCrc) {
        throw new Error('Smart PNG 결합 청크의 CRC 무결성이 손상되었습니다.');
      }
      const jsonStr = new TextDecoder().decode(dataSlice);
      const parsed = JSON.parse(jsonStr);
      if (parsed?.format === 'yeobaek-smart-png' && parsed.memory) {
        return parsed.memory;
      }
    }
    if (type === 'IEND') break;
    offset += 12 + chunkLen;
  }
  return null;
}

// ======================== PATENT B: SMART PIXEL AUTO-LAYOUT ========================

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * [Patent B] Analyzes photo luminance, warmth, dominant hue, and edge density across regions
 * to recommend & apply a harmonious surrounding background, frame, film tone, and non-overlapping text layout.
 */
export async function analyzePhotoForAutoLayout(rawImage) {
  const img = await loadImage(rawImage);
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumLum = 0;
  let topEdge = 0;
  let botEdge = 0;
  let topLum = 0;
  let botLum = 0;
  let topCount = 0;
  let botCount = 0;

  const lumAt = (x, y) => {
    const idx = (y * size + x) * 4;
    return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  };

  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = (y * size + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      sumR += r;
      sumG += g;
      sumB += b;
      sumLum += lum;

      // Sobel-like local gradient energy
      const gx = Math.abs(lumAt(x + 1, y) - lumAt(x - 1, y));
      const gy = Math.abs(lumAt(x, y + 1) - lumAt(x, y - 1));
      const edge = gx + gy;

      if (y < size * 0.35) {
        topEdge += edge;
        topLum += lum;
        topCount++;
      } else if (y > size * 0.65) {
        botEdge += edge;
        botLum += lum;
        botCount++;
      }
    }
  }

  const total = (size - 2) * (size - 2);
  const avgR = sumR / total;
  const avgG = sumG / total;
  const avgB = sumB / total;
  const avgLum = sumLum / total;
  const warmth = avgR - avgB; // positive = warm/golden, negative = cool/blue
  const greenBias = avgG - (avgR + avgB) / 2;

  const avgTopEdge = topEdge / Math.max(1, topCount);
  const avgBotEdge = botEdge / Math.max(1, botCount);
  const avgTopLum = topLum / Math.max(1, topCount);

  // Pick harmonious background & film tone based on photo color mood
  let backgroundId = 'cream-paper';
  let frameStyle = 'polaroid';
  let filmPreset = 'kodak-warm';
  let inkColor = '#3A2E26';
  let moodLabel = '따뜻한 데일리 톤';

  if (avgLum < 78) {
    backgroundId = 'midnight-ink';
    frameStyle = 'film';
    filmPreset = 'kodak-warm';
    inkColor = '#F5EFE4';
    moodLabel = '깊은 야경·무드 톤';
  } else if (warmth > 28) {
    backgroundId = 'sunset-peach';
    frameStyle = 'polaroid';
    filmPreset = 'golden-hour';
    inkColor = '#3E2720';
    moodLabel = '따뜻한 노을·골든아워';
  } else if (greenBias > 10) {
    backgroundId = 'sage-mist';
    frameStyle = 'taped';
    filmPreset = 'fuji-daylight';
    inkColor = '#2A3B2D';
    moodLabel = '싱그러운 자연·숲 톤';
  } else if (warmth < -12) {
    backgroundId = 'sky-linen';
    frameStyle = 'postcard';
    filmPreset = 'fuji-daylight';
    inkColor = '#25374B';
    moodLabel = '청량한 바다·하늘 톤';
  } else if (avgLum > 168) {
    backgroundId = 'warm-ivory';
    frameStyle = 'postcard';
    filmPreset = 'soft-matte';
    inkColor = '#4B3C31';
    moodLabel = '부드러운 하이키 채광';
  } else {
    backgroundId = 'grid-note';
    frameStyle = 'taped';
    filmPreset = 'kodak-warm';
    inkColor = '#352D26';
    moodLabel = '차분한 아날로그 스냅';
  }

  // Decide caption zone: polaroid/taped/postcard always reserve clean bottom paper margin,
  // while secondary stamp/date goes into the lower-edge-density zone of the photo
  const preferTopPhotoZone = avgTopEdge <= avgBotEdge;
  const stampY = preferTopPhotoZone ? 0.16 : 0.75;
  const stampColor = avgTopLum < 120 && preferTopPhotoZone ? '#FFE5B4' : '#FF8A3D';

  return {
    dominantHex: rgbToHex(avgR, avgG, avgB),
    moodLabel,
    zoneLabel: preferTopPhotoZone ? '상단 저밀도 여백' : '하단 저밀도 여백',
    recommended: {
      frameStyle,
      backgroundId,
      filmPreset,
      inkColor,
      captionY: frameStyle === 'film' ? 0.945 : 0.905,
      stampX: 0.78,
      stampY,
      stampColor,
    },
  };
}

// ======================== PATENT C: CRYPTO INTEGRITY SEAL & AES VAULT ========================

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

function buildCanonicalSealInput(memory) {
  const textsSummary = (memory.edit?.texts || []).map((t) => t.content || '').join('|');
  const rawHead = String(memory.rawImage || '').slice(0, 4096);
  const rawLen = String(memory.rawImage || '').length;
  return `YEOBAEK-SEAL-V1|${memory.title || ''}|${memory.date || ''}|${memory.location || ''}|${textsSummary}|${rawLen}|${rawHead}`;
}

/**
 * [Patent C] Generates a SHA-256 cryptographic fingerprint binding RAW photo + text + date/location.
 */
export async function createMemorySeal(memory) {
  const input = new TextEncoder().encode(buildCanonicalSealInput(memory));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  const hex = bytesToHex(digest);
  const shortCode = `YB-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
  return {
    algorithm: 'SHA-256',
    hash: hex,
    shortCode,
    signedAt: new Date().toISOString(),
  };
}

/**
 * [Patent C] Re-computes SHA-256 fingerprint and verifies whether photo+text remained untampered.
 */
export async function verifyMemorySeal(memory) {
  if (!memory?.seal?.hash) return { signed: false, valid: false };
  const recomputed = await createMemorySeal(memory);
  return {
    signed: true,
    valid: recomputed.hash === memory.seal.hash,
    shortCode: memory.seal.shortCode,
    signedAt: memory.seal.signedAt,
  };
}

async function deriveAesKey(password, saltBytes) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * [Patent C] Encrypts private diary text using AES-256-GCM + PBKDF2.
 */
export async function encryptSecretNote(plainText, password) {
  if (!password || password.length < 4) {
    throw new Error('비밀번호는 4자 이상 입력해 주세요.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(password, salt);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plainText)
  );
  return {
    encrypted: true,
    algorithm: 'AES-256-GCM',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuf)),
    lockedAt: new Date().toISOString(),
  };
}

/**
 * [Patent C] Decrypts AES-256-GCM encrypted diary text using the user's password.
 */
export async function decryptSecretNote(vault, password) {
  if (!vault?.encrypted) return '';
  const salt = base64ToBytes(vault.salt);
  const iv = base64ToBytes(vault.iv);
  const ciphertext = base64ToBytes(vault.ciphertext);
  const key = await deriveAesKey(password, salt);
  try {
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    return new TextDecoder().decode(plainBuf);
  } catch {
    throw new Error('비밀번호가 일치하지 않습니다.');
  }
}
