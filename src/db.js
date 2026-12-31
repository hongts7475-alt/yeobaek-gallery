// IndexedDB persistence for memories & albums + patent-concept unified memory packages (.yeobaek.json)
import { getDefaultEditState } from './presets.js';

const DB_NAME = 'yeobaek_gallery_db';
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('albums')) {
        db.createObjectStore('albums', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('memories')) {
        const store = db.createObjectStore('memories', { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
        store.createIndex('albumId', 'albumId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function getAllAlbums() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('albums', 'readonly');
    const req = tx.objectStore('albums').getAll();
    req.onsuccess = () => resolve(req.result.sort((a, b) => a.order - b.order));
    req.onerror = () => reject(req.error);
  });
}

export async function saveAlbum(album) {
  const db = await openDB();
  const tx = db.transaction('albums', 'readwrite');
  tx.objectStore('albums').put(album);
  await txDone(tx);
  return album;
}

export async function deleteAlbum(albumId) {
  const db = await openDB();
  const tx = db.transaction(['albums', 'memories'], 'readwrite');
  tx.objectStore('albums').delete(albumId);
  const memReq = tx.objectStore('memories').getAll();
  memReq.onsuccess = () => {
    for (const m of memReq.result) {
      if (m.albumId === albumId) {
        m.albumId = 'daily';
        tx.objectStore('memories').put(m);
      }
    }
  };
  await txDone(tx);
}

export async function getAllMemories() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('memories', 'readonly');
    const req = tx.objectStore('memories').getAll();
    req.onsuccess = () => resolve(req.result.sort((a, b) => b.createdAt - a.createdAt));
    req.onerror = () => reject(req.error);
  });
}

export async function getMemory(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('memories', 'readonly');
    const req = tx.objectStore('memories').get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMemory(memory) {
  const db = await openDB();
  const tx = db.transaction('memories', 'readwrite');
  tx.objectStore('memories').put(memory);
  await txDone(tx);
  return memory;
}

export async function deleteMemory(id) {
  const db = await openDB();
  const tx = db.transaction('memories', 'readwrite');
  tx.objectStore('memories').delete(id);
  await txDone(tx);
}

async function fetchAsDataUrl(url) {
  const res = await fetch(url);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Seed initial travel albums & sample memories on first launch
export async function ensureSeedData(renderMemoryPreviewFn) {
  const albums = await getAllAlbums();
  if (albums.length === 0) {
    const defaultAlbums = [
      { id: 'jeju-trip', name: '제주 해안도로', emoji: '🌊', order: 1 },
      { id: 'kyoto-autumn', name: '교토 가을 산책', emoji: '🍁', order: 2 },
      { id: 'daily', name: '소소한 일상', emoji: '☕', order: 3 },
    ];
    for (const a of defaultAlbums) await saveAlbum(a);
  }

  const memories = await getAllMemories();
  if (memories.length > 0) return;

  const sampleSpecs = [
    {
      id: 'sample-jeju-1',
      albumId: 'jeju-trip',
      title: '애월 해안도로의 금빛 노을',
      location: '제주 애월읍',
      date: '2026-10-18',
      note: '바람이 조금 차가웠지만 돌담 너머로 내려앉던 주황빛 노을이 오래 남았다. 차를 세우고 한참을 바다 소리만 들었던 저녁.',
      favorite: true,
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 12,
      imageUrl: './public/samples/jeju-sunset.jpg',
      edit: getDefaultEditState({
        aspectRatio: '3:4',
        frameStyle: 'polaroid',
        backgroundId: 'cream-paper',
        padding: 64,
        filmPreset: 'golden-hour',
        adjustments: { exposure: 4, contrast: 7, warmth: 16, saturation: 8, grain: 10, vignette: true },
        texts: [
          {
            id: 't1',
            content: '바다에 노을이 녹아내리던 저녁',
            x: 0.42,
            y: 0.895,
            fontId: 'nanum-pen',
            fontSize: 44,
            color: '#3A2E26',
            style: 'plain',
            rotation: -1.0,
            align: 'center',
          },
          {
            id: 't2',
            content: "'26 10 18",
            x: 0.78,
            y: 0.76,
            fontId: 'noto',
            fontSize: 22,
            color: '#FF8A3D',
            style: 'stamp',
            rotation: 0,
            align: 'right',
          },
        ],
        stickers: [
          { id: 's1', stickerId: 'tape-kraft', x: 0.21, y: 0.08, scale: 1.05, rotation: -16 },
          { id: 's2', stickerId: 'stamp-airmail', x: 0.84, y: 0.90, scale: 0.64, rotation: 9 },
        ],
      }),
    },
    {
      id: 'sample-kyoto-1',
      albumId: 'kyoto-autumn',
      title: '해 질 녘 교토의 좁은 골목',
      location: '일본 교토 히가시야마',
      date: '2026-11-09',
      note: '사람들이 빠져나간 오후 네 시 반, 나무 문살에 비스듬히 걸린 햇살과 붉은 단풍잎 몇 장. 필름 카메라 셔터 소리가 잘 어울렸던 골목.',
      favorite: true,
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 6,
      imageUrl: './public/samples/kyoto-alley.jpg',
      edit: getDefaultEditState({
        aspectRatio: '3:4',
        frameStyle: 'taped',
        backgroundId: 'grid-note',
        padding: 82,
        filmPreset: 'kodak-warm',
        adjustments: { exposure: 3, contrast: 6, warmth: 12, saturation: 6, grain: 14, vignette: true },
        texts: [
          {
            id: 't3',
            content: '교토, 오후 네 시의 햇살',
            x: 0.5,
            y: 0.905,
            fontId: 'gowun',
            fontSize: 30,
            color: '#3B2F26',
            style: 'highlight',
            rotation: 0,
            align: 'center',
          },
          {
            id: 't4',
            content: 'KYOTO AUTUMN WALK',
            x: 0.5,
            y: 0.055,
            fontId: 'song-myung',
            fontSize: 20,
            color: '#735D4B',
            style: 'plain',
            rotation: 0,
            align: 'center',
          },
        ],
        stickers: [
          { id: 's3', stickerId: 'stamp-round-trip', x: 0.84, y: 0.83, scale: 0.85, rotation: -12 },
          { id: 's4', stickerId: 'mood-flower', x: 0.14, y: 0.85, scale: 0.78, rotation: -8 },
        ],
      }),
    },
    {
      id: 'sample-cafe-1',
      albumId: 'daily',
      title: '창가 자리의 따뜻한 라떼와 크루아상',
      location: '서촌 작은 카페',
      date: '2026-12-19',
      note: '여행 다녀온 사진을 정리하려고 노트와 연필을 챙겨 나온 토요일 아침. 창틀 그림자가 테이블 위에 길게 누워 있었다.',
      favorite: false,
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
      imageUrl: './public/samples/cafe-morning.jpg',
      edit: getDefaultEditState({
        aspectRatio: '3:4',
        frameStyle: 'postcard',
        backgroundId: 'warm-ivory',
        padding: 76,
        filmPreset: 'soft-matte',
        adjustments: { exposure: 8, contrast: -2, warmth: 10, saturation: 2, grain: 8, vignette: false },
        texts: [
          {
            id: 't5',
            content: '천천히 흘러가는 토요일 아침 ☕',
            x: 0.46,
            y: 0.905,
            fontId: 'gaegu',
            fontSize: 32,
            color: '#4E3D31',
            style: 'plain',
            rotation: 0.6,
            align: 'center',
          },
        ],
        stickers: [
          { id: 's5', stickerId: 'word-goodday', x: 0.24, y: 0.08, scale: 0.84, rotation: -6 },
          { id: 's6', stickerId: 'mood-sparkle', x: 0.83, y: 0.16, scale: 0.74, rotation: 10 },
          { id: 's7', stickerId: 'mood-heart-wax', x: 0.84, y: 0.88, scale: 0.72, rotation: 8 },
        ],
      }),
    },
  ];

  for (const spec of sampleSpecs) {
    try {
      const rawImage = await fetchAsDataUrl(spec.imageUrl);
      const memory = {
        id: spec.id,
        albumId: spec.albumId,
        title: spec.title,
        location: spec.location,
        date: spec.date,
        note: spec.note,
        favorite: spec.favorite,
        createdAt: spec.createdAt,
        updatedAt: spec.createdAt,
        rawImage,
        edit: spec.edit,
        previewImage: rawImage,
      };
      if (renderMemoryPreviewFn) {
        memory.previewImage = await renderMemoryPreviewFn(memory, 0.55);
      }
      await saveMemory(memory);
    } catch (e) {
      console.warn('Sample seed failed for', spec.id, e);
    }
  }
}

// Export unified patent-style memory package (Raw Photo + Bound Text/Background/Sticker Layers)
export function exportMemoryPackage(memory) {
  const pkg = {
    format: 'yeobaek-memory-package',
    version: 1,
    exportedAt: new Date().toISOString(),
    memory: {
      title: memory.title,
      location: memory.location,
      date: memory.date,
      note: memory.note,
      albumId: memory.albumId,
      favorite: memory.favorite,
      rawImage: memory.rawImage,
      edit: memory.edit,
    },
  };
  const blob = new Blob([JSON.stringify(pkg)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const safeName = (memory.title || 'memory').replace(/[^\w가-힣-]+/g, '_').slice(0, 32);
  a.download = `${safeName}.yeobaek.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function parseMemoryPackageFile(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (parsed?.format !== 'yeobaek-memory-package' || !parsed.memory?.rawImage) {
    throw new Error('올바른 여백 추억 패키지(.yeobaek.json) 파일이 아닙니다.');
  }
  return parsed.memory;
}
