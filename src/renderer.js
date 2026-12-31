// High-resolution HTML5 Canvas renderer that combines:
// Background (solid/gradient/paper pattern) + Frame + Light-RAW Adjusted Photo + Grain + Text Layers + SVG Stickers
import { ASPECT_RATIOS, BACKGROUNDS, FONTS, STICKERS } from './presets.js';

const imageCache = new Map();

export function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src);
  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => {
      imageCache.delete(src);
      reject(e);
    };
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

export function svgToDataUrl(svgString) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
}

// Compute photo rectangle inside canvas according to chosen frame style
export function getPhotoRect(W, H, edit) {
  const pad = Math.max(0, edit.padding ?? 72);
  const style = edit.frameStyle || 'polaroid';

  if (style === 'full') {
    return { x: 0, y: 0, w: W, h: H, radius: 0 };
  }
  if (style === 'polaroid') {
    const side = Math.round(pad * 0.78);
    const top = Math.round(pad * 0.82);
    const bottom = Math.round(Math.max(H * 0.19, pad * 2.5));
    return {
      x: side,
      y: top,
      w: Math.max(120, W - side * 2),
      h: Math.max(120, H - top - bottom),
      radius: edit.photoRadius ?? 2,
    };
  }
  if (style === 'film') {
    const side = Math.round(Math.max(72, pad * 0.92));
    const vert = Math.round(Math.max(66, pad * 0.85));
    return {
      x: side,
      y: vert,
      w: Math.max(120, W - side * 2),
      h: Math.max(120, H - vert * 2),
      radius: 8,
    };
  }
  if (style === 'taped') {
    const side = Math.round(Math.max(64, pad));
    const top = Math.round(Math.max(74, pad * 1.1));
    const bottom = Math.round(Math.max(H * 0.175, pad * 2.2));
    return {
      x: side,
      y: top,
      w: Math.max(120, W - side * 2),
      h: Math.max(120, H - top - bottom),
      radius: edit.photoRadius ?? 2,
    };
  }
  if (style === 'stamp') {
    const m = Math.round(Math.max(64, pad * 0.95));
    const bottom = Math.round(Math.max(H * 0.17, pad * 2.1));
    return {
      x: m,
      y: m,
      w: Math.max(120, W - m * 2),
      h: Math.max(120, H - m - bottom),
      radius: 2,
    };
  }
  if (style === 'arch') {
    const side = Math.round(Math.max(64, pad * 0.95));
    const top = Math.round(Math.max(64, pad * 0.95));
    const bottom = Math.round(Math.max(H * 0.175, pad * 2.2));
    return {
      x: side,
      y: top,
      w: Math.max(120, W - side * 2),
      h: Math.max(120, H - top - bottom),
      radius: 0,
      isArch: true,
    };
  }
  // postcard
  const side = Math.round(Math.max(48, pad));
  const bottom = Math.round(Math.max(H * 0.175, pad * 2.2));
  return {
    x: side,
    y: side,
    w: Math.max(120, W - side * 2),
    h: Math.max(120, H - side - bottom),
    radius: edit.photoRadius ?? 6,
  };
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawArchPath(ctx, x, y, w, h) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0, false);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

function drawBackground(ctx, W, H, bgId) {
  const bg = BACKGROUNDS.find((b) => b.id === bgId) || BACKGROUNDS[0];

  if (bg.type === 'gradient') {
    const rad = ((bg.angle || 145) * Math.PI) / 180;
    const cx = W / 2;
    const cy = H / 2;
    const len = Math.hypot(W, H) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(rad) * len,
      cy - Math.sin(rad) * len,
      cx + Math.cos(rad) * len,
      cy + Math.sin(rad) * len
    );
    bg.colors.forEach((c, idx) => grad.addColorStop(idx / (bg.colors.length - 1), c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = bg.color || '#FAF6EE';
    ctx.fillRect(0, 0, W, H);
  }

  // Pattern overlays
  if (bg.pattern === 'grid') {
    ctx.strokeStyle = bg.lineColor;
    ctx.lineWidth = 1.2;
    const step = 36;
    ctx.beginPath();
    for (let x = step; x < W; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = step; y < H; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  } else if (bg.pattern === 'lined') {
    ctx.strokeStyle = bg.lineColor;
    ctx.lineWidth = 1.3;
    const step = 46;
    ctx.beginPath();
    for (let y = step; y < H; y += step) {
      ctx.moveTo(28, y);
      ctx.lineTo(W - 28, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(201, 118, 102, 0.22)';
    ctx.beginPath();
    ctx.moveTo(76, 0);
    ctx.lineTo(76, H);
    ctx.stroke();
  } else if (bg.pattern === 'dots') {
    ctx.fillStyle = bg.lineColor;
    const step = 34;
    for (let x = step; x < W; x += step) {
      for (let y = step; y < H; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (bg.pattern === 'gingham') {
    const step = 54;
    ctx.fillStyle = bg.lineColor;
    for (let x = 0; x < W; x += step * 2) {
      ctx.fillRect(x, 0, step, H);
    }
    for (let y = 0; y < H; y += step * 2) {
      ctx.fillRect(0, y, W, step);
    }
  }

  // Subtle organic paper fiber noise
  ctx.save();
  ctx.globalAlpha = 0.035;
  const seedStep = 24;
  for (let y = 0; y < H; y += seedStep) {
    for (let x = 0; x < W; x += seedStep) {
      const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const frac = v - Math.floor(v);
      ctx.fillStyle = frac > 0.5 ? '#7B6550' : '#FFFFFF';
      ctx.fillRect(x + frac * 12, y + (1 - frac) * 12, 2.5, 2.5);
    }
  }
  ctx.restore();
}

function drawFrameDecorationBeforePhoto(ctx, W, H, rect, style) {
  if (style === 'film') {
    ctx.save();
    ctx.fillStyle = '#1E1D1B';
    ctx.fillRect(0, 0, W, H);
    // Film sprockets left & right
    const holeW = 24;
    const holeH = 34;
    const gap = 56;
    ctx.fillStyle = '#F5EFE6';
    for (let y = 32; y < H - 30; y += gap) {
      drawRoundedRectPath(ctx, 22, y, holeW, holeH, 5);
      ctx.fill();
      drawRoundedRectPath(ctx, W - 22 - holeW, y, holeW, holeH, 5);
      ctx.fill();
    }
    // Subtle Kodak-style edge numbering
    ctx.fillStyle = 'rgba(241, 178, 92, 0.72)';
    ctx.font = '600 15px monospace';
    ctx.fillText('YEOBAEK 400  •  24A', rect.x + 8, rect.y - 16);
    ctx.fillText('35MM MEMORY', rect.x + rect.w - 118, rect.y + rect.h + 28);
    ctx.restore();
  } else if (style === 'stamp') {
    // Scalloped postage stamp backing card around photo
    const pad = 20;
    const sx = rect.x - pad;
    const sy = rect.y - pad;
    const sw = rect.w + pad * 2;
    const sh = rect.h + pad * 2;
    ctx.save();
    ctx.shadowColor = 'rgba(48, 36, 26, 0.16)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.restore();

    // Cut semi-circles along stamp edge
    ctx.save();
    ctx.fillStyle = '#D7C8B6';
    const r = 7;
    const step = 22;
    for (let x = sx + 11; x < sx + sw - 6; x += step) {
      ctx.beginPath();
      ctx.arc(x, sy, r, 0, Math.PI, false);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, sy + sh, r, Math.PI, 0, false);
      ctx.fill();
    }
    for (let y = sy + 11; y < sy + sh - 6; y += step) {
      ctx.beginPath();
      ctx.arc(sx, y, r, -Math.PI / 2, Math.PI / 2, false);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + sw, y, r, Math.PI / 2, -Math.PI / 2, false);
      ctx.fill();
    }
    ctx.restore();
  } else if (style === 'taped') {
    // White print border with soft drop shadow
    const border = 14;
    ctx.save();
    ctx.shadowColor = 'rgba(44, 33, 24, 0.18)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(rect.x - border, rect.y - border, rect.w + border * 2, rect.h + border * 2);
    ctx.restore();
  } else if (style === 'polaroid') {
    // Subtle inner bevel around polaroid photo window
    ctx.save();
    ctx.shadowColor = 'rgba(44, 33, 24, 0.10)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#E8E0D2';
    ctx.fillRect(rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4);
    ctx.restore();
  } else if (style === 'postcard' || style === 'arch') {
    ctx.save();
    ctx.shadowColor = 'rgba(44, 33, 24, 0.14)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FFFFFF';
    if (rect.isArch) {
      drawArchPath(ctx, rect.x, rect.y, rect.w, rect.h);
    } else {
      drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
    }
    ctx.fill();
    ctx.restore();
  }
}

function drawFrameDecorationAfterPhoto(ctx, rect, style) {
  if (style === 'taped') {
    // Two translucent masking tape strips on top-left & top-right corners
    const drawStrip = (cx, cy, angle) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(227, 206, 173, 0.78)';
      ctx.strokeStyle = 'rgba(176, 148, 108, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-62, -16, 124, 32);
      ctx.strokeRect(-62, -16, 124, 32);
      ctx.restore();
    };
    drawStrip(rect.x + 12, rect.y + 4, -0.58);
    drawStrip(rect.x + rect.w - 12, rect.y + 4, 0.58);
  }
}

export function buildPhotoFilterCss(adj = {}) {
  const brightness = 100 + (adj.exposure || 0) * 1.4;
  const contrast = 100 + (adj.contrast || 0) * 1.2;
  const saturate = Math.max(0, 100 + (adj.saturation || 0));
  const warmth = adj.warmth || 0;
  const sepia = warmth > 0 ? warmth * 0.75 : 0;
  const hueRotate = warmth < 0 ? warmth * 0.35 : 0;
  return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${sepia}%) hue-rotate(${hueRotate}deg)`;
}

function drawPhoto(ctx, img, rect, edit) {
  const adj = edit.adjustments || {};

  ctx.save();
  if (rect.isArch) {
    drawArchPath(ctx, rect.x, rect.y, rect.w, rect.h);
  } else {
    drawRoundedRectPath(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius || 0);
  }
  ctx.clip();

  // Cover-fit image inside rect with user scale/offset
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const rectRatio = rect.w / rect.h;
  let drawW, drawH;
  if (imgRatio > rectRatio) {
    drawH = rect.h;
    drawW = drawH * imgRatio;
  } else {
    drawW = rect.w;
    drawH = drawW / imgRatio;
  }
  const scale = edit.photoScale || 1;
  drawW *= scale;
  drawH *= scale;
  const dx = rect.x + (rect.w - drawW) / 2 + (edit.photoOffsetX || 0);
  const dy = rect.y + (rect.h - drawH) / 2 + (edit.photoOffsetY || 0);

  ctx.filter = buildPhotoFilterCss(adj);
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.filter = 'none';

  // Subtle warm/cool color tint overlay for natural analog feel
  if (adj.warmth && Math.abs(adj.warmth) > 2) {
    ctx.fillStyle =
      adj.warmth > 0
        ? `rgba(255, 198, 130, ${Math.min(0.18, adj.warmth * 0.0045)})`
        : `rgba(128, 178, 240, ${Math.min(0.16, Math.abs(adj.warmth) * 0.0045)})`;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  }

  // Subtle film vignette
  if (adj.vignette) {
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const grad = ctx.createRadialGradient(cx, cy, Math.min(rect.w, rect.h) * 0.36, cx, cy, Math.hypot(rect.w, rect.h) * 0.62);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(22, 16, 12, 0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  }

  // Subtle film grain
  if (adj.grain && adj.grain > 0) {
    const intensity = Math.min(0.24, adj.grain * 0.0075);
    const step = 6;
    for (let y = rect.y; y < rect.y + rect.h; y += step) {
      for (let x = rect.x; x < rect.x + rect.w; x += step) {
        const n = Math.sin(x * 0.31 + y * 0.77) * 43758.5453;
        const f = n - Math.floor(n);
        if (f > 0.62) {
          ctx.fillStyle = `rgba(255, 248, 236, ${intensity * (f - 0.5)})`;
          ctx.fillRect(x, y, 2.2, 2.2);
        } else if (f < 0.35) {
          ctx.fillStyle = `rgba(24, 18, 12, ${intensity * (0.4 - f)})`;
          ctx.fillRect(x, y, 2.2, 2.2);
        }
      }
    }
  }

  ctx.restore();
}

function drawTextLayer(ctx, W, H, item) {
  const fontMeta = FONTS.find((f) => f.id === item.fontId) || FONTS[0];
  const x = item.x * W;
  const y = item.y * H;
  const size = item.fontSize || 34;
  const lines = String(item.content || '').split('\n');
  const lineHeight = size * 1.32;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(((item.rotation || 0) * Math.PI) / 180);

  const isStamp = item.style === 'stamp';
  const weight = isStamp ? '700' : '400';
  ctx.font = `${weight} ${size}px ${isStamp ? 'monospace' : fontMeta.family}`;
  ctx.textAlign = item.align || 'center';
  ctx.textBaseline = 'middle';

  const widths = lines.map((l) => ctx.measureText(l).width);
  const maxW = Math.max(20, ...widths);
  const totalH = lines.length * lineHeight;

  // Compute bounding box relative to alignment
  let boxX = -maxW / 2;
  if (item.align === 'left') boxX = 0;
  if (item.align === 'right') boxX = -maxW;
  const boxY = -totalH / 2;

  if (item.style === 'highlight') {
    ctx.fillStyle = 'rgba(244, 212, 155, 0.68)';
    const padX = 14;
    ctx.fillRect(boxX - padX, boxY + totalH * 0.42, maxW + padX * 2, totalH * 0.56);
  } else if (item.style === 'tape') {
    ctx.fillStyle = 'rgba(246, 237, 220, 0.92)';
    ctx.strokeStyle = 'rgba(176, 150, 120, 0.45)';
    ctx.lineWidth = 1.5;
    const padX = 20;
    const padY = 10;
    ctx.fillRect(boxX - padX, boxY - padY, maxW + padX * 2, totalH + padY * 2);
    ctx.strokeRect(boxX - padX, boxY - padY, maxW + padX * 2, totalH + padY * 2);
  } else if (item.style === 'pill') {
    ctx.fillStyle = 'rgba(250, 246, 238, 0.84)';
    const padX = 20;
    const padY = 10;
    drawRoundedRectPath(ctx, boxX - padX, boxY - padY, maxW + padX * 2, totalH + padY * 2, 18);
    ctx.fill();
  } else if (isStamp) {
    ctx.shadowColor = 'rgba(255, 118, 42, 0.55)';
    ctx.shadowBlur = 8;
  }

  ctx.fillStyle = isStamp ? item.color || '#FF8A3D' : item.color || '#2F2924';
  lines.forEach((line, idx) => {
    const ly = -((lines.length - 1) * lineHeight) / 2 + idx * lineHeight;
    ctx.fillText(line, 0, ly);
  });

  ctx.restore();
}

async function drawStickerLayer(ctx, W, H, item) {
  const def = STICKERS.find((s) => s.id === item.stickerId);
  if (!def) return;
  const img = await loadImage(svgToDataUrl(def.svg));
  const x = item.x * W;
  const y = item.y * H;
  const scale = item.scale || 1;
  const dw = def.width * scale;
  const dh = def.height * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(((item.rotation || 0) * Math.PI) / 180);
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

export async function renderMemoryToCanvas(memory, canvas, scaleFactor = 1) {
  const edit = memory.edit || {};
  const ratio = ASPECT_RATIOS.find((r) => r.id === edit.aspectRatio) || ASPECT_RATIOS[0];
  const W = ratio.width;
  const H = ratio.height;

  canvas.width = Math.round(W * scaleFactor);
  canvas.height = Math.round(H * scaleFactor);

  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(scaleFactor, scaleFactor);

  // Wait for webfonts if ready
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  // 1. Background
  drawBackground(ctx, W, H, edit.backgroundId);

  // 2. Photo rect & backing frame
  const rect = getPhotoRect(W, H, edit);
  drawFrameDecorationBeforePhoto(ctx, W, H, rect, edit.frameStyle);

  // 3. Photo with light RAW adjustments
  if (memory.rawImage) {
    const photoImg = await loadImage(memory.rawImage);
    drawPhoto(ctx, photoImg, rect, edit);
  }

  // 4. Foreground frame accents (e.g. masking tape corners)
  drawFrameDecorationAfterPhoto(ctx, rect, edit.frameStyle);

  // 5. Stickers
  for (const s of edit.stickers || []) {
    await drawStickerLayer(ctx, W, H, s);
  }

  // 6. Text layers
  for (const t of edit.texts || []) {
    drawTextLayer(ctx, W, H, t);
  }

  ctx.restore();
  return canvas;
}

export async function renderMemoryPreview(memory, scaleFactor = 0.65) {
  const canvas = document.createElement('canvas');
  await renderMemoryToCanvas(memory, canvas, scaleFactor);
  return canvas.toDataURL('image/jpeg', 0.9);
}

export async function exportMemoryPng(memory, { isPro = true } = {}) {
  const scaleFactor = isPro ? 2.0 : 1.0;
  const canvas = document.createElement('canvas');
  await renderMemoryToCanvas(memory, canvas, scaleFactor);

  // Subtle watermark on Free tier export (removed automatically on YEOBAEK Plus)
  if (!isPro) {
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.font = '500 18px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(47, 41, 36, 0.42)';
    ctx.fillText('made with YEOBAEK', canvas.width - 22, canvas.height - 16);
    ctx.restore();
  }

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  const safeName = (memory.title || 'yeobaek-memory').replace(/[^\w가-힣-]+/g, '_').slice(0, 32);
  a.download = `${safeName}${isPro ? '_HD' : ''}.png`;
  a.click();
}

// [Patent A] Renders 2x PNG and embeds full editable layers + compact RAW inside standard PNG `yBKc` chunk
export async function exportSmartPatentPng(memory, embedFn) {
  const canvas = document.createElement('canvas');
  await renderMemoryToCanvas(memory, canvas, 1.8);
  const rawBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const smartBlob = await embedFn(rawBlob, memory);
  const url = URL.createObjectURL(smartBlob);
  const a = document.createElement('a');
  a.href = url;
  const safeName = (memory.title || 'yeobaek-memory').replace(/[^\w가-힣-]+/g, '_').slice(0, 32);
  a.download = `${safeName}_smart.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
