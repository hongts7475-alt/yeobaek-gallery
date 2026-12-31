// App controller for 여백 (YEOBAEK)
import {
  deleteMemory,
  ensureSeedData,
  exportMemoryPackage,
  getAllAlbums,
  getAllMemories,
  parseMemoryPackageFile,
  saveAlbum,
  saveMemory,
} from './db.js';
import { getDefaultEditState } from './presets.js';
import { exportMemoryPng, renderMemoryPreview } from './renderer.js';
import { mountCameraView } from './views/camera.js';
import { mountEditorView } from './views/editor.js';
import { renderGalleryView } from './views/gallery.js';

const root = document.getElementById('app');
const toastRoot = document.getElementById('toast-root');

const state = {
  view: 'gallery', // 'gallery' | 'editor' | 'camera'
  albums: [],
  memories: [],
  activeAlbumId: 'all',
  searchQuery: '',
  onlyFavorites: false,
  selectedMemoryId: null,
  compareOriginal: false,
  editingMemory: null,
  pwaInstallReady: false,
  pwaIsStandalone: false,
  pwaIsIos: false,
};

let deferredInstallPrompt = null;
let activeCleanup = null;

function showToast(message) {
  if (!toastRoot) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = message;
  toastRoot.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Gently downscale overly huge images (>1800px) so IndexedDB & canvas remain snappy while preserving crisp quality
function readAndNormalizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const maxSide = 1800;
        let w = img.naturalWidth;
        let h = img.naturalHeight;
        if (w <= maxSide && h <= maxSide) {
          resolve(reader.result);
          return;
        }
        const ratio = Math.min(maxSide / w, maxSide / h);
        w = Math.round(w * ratio);
        h = Math.round(h * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function makeNewMemoryDraft(rawImage, presetId = 'original', adjustments = null) {
  const activeAlbum =
    state.activeAlbumId !== 'all'
      ? state.activeAlbumId
      : state.albums[0]?.id || 'daily';

  const edit = getDefaultEditState({
    filmPreset: presetId,
    ...(adjustments ? { adjustments } : {}),
  });

  return {
    id: `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    albumId: activeAlbum,
    title: '',
    location: '',
    date: todayIso(),
    note: '',
    favorite: false,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    rawImage,
    previewImage: rawImage,
    edit,
  };
}

function openAlbumCreatorModal() {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  const emojis = ['✈️', '🌊', '🍁', '🌸', '🏔️', '☕', '📷', '🌙'];
  let chosenEmoji = '✈️';

  backdrop.innerHTML = `
    <div class="mini-modal">
      <h3>새 여행 앨범 만들기</h3>
      <p class="mini-modal-sub">여행지나 테마별로 추억 사진을 깔끔하게 모아보세요.</p>
      <div class="emoji-row">
        ${emojis
          .map(
            (em, i) =>
              `<button type="button" class="emoji-btn ${i === 0 ? 'active' : ''}" data-emoji="${em}">${em}</button>`
          )
          .join('')}
      </div>
      <input type="text" class="diary-input" id="new-album-name" placeholder="예: 부산 여름 바다, 유럽 배낭여행" maxlength="24" />
      <div class="mini-modal-actions">
        <button type="button" class="btn btn-ghost" data-close>취소</button>
        <button type="button" class="btn btn-primary" data-submit>앨범 만들기</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);
  const input = backdrop.querySelector('#new-album-name');
  input?.focus();

  backdrop.querySelectorAll('[data-emoji]').forEach((btn) => {
    btn.addEventListener('click', () => {
      chosenEmoji = btn.dataset.emoji;
      backdrop.querySelectorAll('[data-emoji]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  const close = () => backdrop.remove();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('[data-close]')?.addEventListener('click', close);

  const submit = async () => {
    const name = input.value.trim();
    if (!name) {
      input.focus();
      return;
    }
    const album = {
      id: `alb-${Date.now().toString(36)}`,
      name,
      emoji: chosenEmoji,
      order: state.albums.length + 1,
    };
    await saveAlbum(album);
    state.albums = await getAllAlbums();
    state.activeAlbumId = album.id;
    close();
    render();
    showToast(`'${name}' 앨범을 만들었어요.`);
  };

  backdrop.querySelector('[data-submit]')?.addEventListener('click', submit);
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submit();
  });
}

async function handleFileSelected(file) {
  try {
    if (file.name.endsWith('.json') || file.type === 'application/json') {
      const imported = await parseMemoryPackageFile(file);
      const mem = {
        ...imported,
        id: `mem-${Date.now().toString(36)}`,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      mem.previewImage = await renderMemoryPreview(mem, 0.6);
      await saveMemory(mem);
      state.memories = await getAllMemories();
      state.selectedMemoryId = mem.id;
      state.compareOriginal = false;
      state.view = 'gallery';
      render();
      showToast('추억 패키지(.yeobaek)를 갤러리에 불러왔어요!');
      return;
    }

    const rawImage = await readAndNormalizeImage(file);
    const defaultTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 32);
    const draft = makeNewMemoryDraft(rawImage);
    draft.title = defaultTitle;
    openEditor(draft);
  } catch (err) {
    console.error(err);
    showToast(err.message || '사진을 불러오지 못했어요.');
  }
}

function openEditor(memory) {
  state.editingMemory = memory;
  state.selectedMemoryId = null;
  state.view = 'editor';
  render();
}

function openCamera() {
  state.selectedMemoryId = null;
  state.view = 'camera';
  render();
}

function render() {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  if (state.view === 'editor' && state.editingMemory) {
    activeCleanup = mountEditorView(root, state.editingMemory, state.albums, {
      onCancel: () => {
        state.view = 'gallery';
        state.editingMemory = null;
        render();
      },
      onToast: showToast,
      onExportPng: async (draft) => {
        showToast('고화질 PNG를 생성하고 있어요...');
        await exportMemoryPng(draft);
        showToast('PNG 이미지로 저장했어요!');
      },
      onSave: async (draft) => {
        const finalized = {
          ...draft,
          title: (draft.title || '').trim() || '오늘의 여백',
          updatedAt: Date.now(),
        };
        finalized.previewImage = await renderMemoryPreview(finalized, 0.62);
        await saveMemory(finalized);
        state.memories = await getAllMemories();
        state.view = 'gallery';
        state.editingMemory = null;
        state.selectedMemoryId = finalized.id;
        state.compareOriginal = false;
        render();
        showToast('추억을 갤러리에 소장했어요 ✦');
      },
    });
    return;
  }

  if (state.view === 'camera') {
    activeCleanup = mountCameraView(root, {
      onCancel: () => {
        state.view = 'gallery';
        render();
      },
      onPickFile: handleFileSelected,
      onCaptured: (rawDataUrl, presetId, adjustments) => {
        const draft = makeNewMemoryDraft(rawDataUrl, presetId, adjustments);
        draft.title = `라이트 촬영 ${todayIso()}`;
        openEditor(draft);
        showToast('촬영 완료! 이제 텍스트와 배경으로 꾸며보세요.');
      },
    });
    return;
  }

  renderGalleryView(root, state, {
    onFileSelected: handleFileSelected,
    onOpenCamera: openCamera,
    onInstallApp: handleInstallApp,
    onSelectAlbum: (albumId) => {
      state.activeAlbumId = albumId;
      render();
    },
    onCreateAlbum: openAlbumCreatorModal,
    onSearchChange: (q) => {
      state.searchQuery = q;
      render();
      const input = document.getElementById('gallery-search');
      if (input) {
        input.focus();
        input.setSelectionRange(q.length, q.length);
      }
    },
    onToggleFavFilter: () => {
      state.onlyFavorites = !state.onlyFavorites;
      render();
    },
    onToggleFavorite: async (id) => {
      const m = state.memories.find((item) => item.id === id);
      if (!m) return;
      m.favorite = !m.favorite;
      await saveMemory(m);
      state.memories = await getAllMemories();
      render();
    },
    onOpenMemory: (id) => {
      state.selectedMemoryId = id;
      state.compareOriginal = false;
      render();
    },
    onCloseMemory: () => {
      state.selectedMemoryId = null;
      state.compareOriginal = false;
      render();
    },
    onToggleCompareOriginal: () => {
      state.compareOriginal = !state.compareOriginal;
      render();
    },
    onEditMemory: (id) => {
      const m = state.memories.find((item) => item.id === id);
      if (m) openEditor(m);
    },
    onExportPng: async (memory) => {
      showToast('고화질 PNG 이미지를 만드는 중...');
      await exportMemoryPng(memory);
      showToast('고화질 PNG로 저장했어요!');
    },
    onExportPackage: (memory) => {
      exportMemoryPackage(memory);
      showToast('원본+레이어 결합 패키지(.yeobaek.json)를 저장했어요.');
    },
    onDeleteMemory: async (id) => {
      const ok = window.confirm('이 추억을 갤러리에서 삭제할까요?');
      if (!ok) return;
      await deleteMemory(id);
      state.memories = await getAllMemories();
      state.selectedMemoryId = null;
      render();
      showToast('추억을 삭제했어요.');
    },
  });
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.view === 'gallery' && state.selectedMemoryId) {
    state.selectedMemoryId = null;
    state.compareOriginal = false;
    render();
  }
});

function openInstallGuideModal() {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  const isIos = state.pwaIsIos;

  backdrop.innerHTML = `
    <div class="mini-modal">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
        <img src="./public/icons/icon-192.png" alt="여백 아이콘" style="width:48px;height:48px;border-radius:12px;border:1px solid var(--border)" />
        <div>
          <h3 style="margin:0">여백을 앱으로 설치하기</h3>
          <p class="mini-modal-sub" style="margin:2px 0 0">홈 화면에서 오프라인으로도 바로 열려요</p>
        </div>
      </div>
      ${
        isIos
          ? `
            <ol class="install-steps">
              <li>Safari 하단의 <strong>공유 버튼(□↑)</strong>을 탭하세요.</li>
              <li>아래로 내려 <strong>「홈 화면에 추가」</strong>를 선택하세요.</li>
              <li>오른쪽 상단 <strong>「추가」</strong>를 누르면 앱 아이콘이 생성됩니다.</li>
            </ol>
          `
          : `
            <ol class="install-steps">
              <li>브라우저 주소창 오른쪽의 <strong>설치 아이콘</strong> 또는 메뉴(⋮)를 여세요.</li>
              <li><strong>「앱 설치」</strong> 또는 <strong>「홈 화면에 추가」</strong>를 선택하세요.</li>
            </ol>
          `
      }
      <div class="mini-modal-actions">
        <button type="button" class="btn btn-primary" data-close>확인</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('[data-close]')?.addEventListener('click', close);
}

async function handleInstallApp() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    state.pwaInstallReady = false;
    if (outcome === 'accepted') {
      showToast('여백 앱이 홈 화면에 설치되었어요 ✦');
    }
    render();
    return;
  }
  openInstallGuideModal();
}

function setupPwa() {
  state.pwaIsStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
  state.pwaIsIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    state.pwaInstallReady = true;
    if (state.view === 'gallery') render();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    state.pwaInstallReady = false;
    state.pwaIsStandalone = true;
    showToast('여백 앱 설치가 완료되었어요!');
    if (state.view === 'gallery') render();
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((err) => {
      console.warn('Service Worker registration skipped:', err);
    });
  }
}

async function bootstrap() {
  setupPwa();
  root.innerHTML = `
    <div class="boot-screen">
      <div class="brand-mark">여백</div>
      <p>추억 앨범을 펼치는 중...</p>
    </div>
  `;
  if (document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]);
  }
  await ensureSeedData(renderMemoryPreview);
  state.albums = await getAllAlbums();
  state.memories = await getAllMemories();

  const params = new URLSearchParams(window.location.search);
  if (params.get('action') === 'camera') {
    state.view = 'camera';
  }
  render();
}

bootstrap();
