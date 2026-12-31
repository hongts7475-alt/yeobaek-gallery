// App controller for 여백 (YEOBAEK)
import {
  PRODUCTS,
  activateAllProductsForDemo,
  activateProduct,
  getOwnedProductIds,
  getProductCheckoutUrl,
  hasProduct,
  isFeatureLocked,
  isPolarConfigured,
  isProUser,
  resetAllEntitlements,
  revokeProduct,
  startProductCheckout,
  verifyAndActivateLicenseKey,
} from './billing.js';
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
import {
  decryptSecretNote,
  embedMemoryIntoPngBlob,
  extractMemoryFromPngFile,
  verifyMemorySeal,
} from './patentEngine.js';
import { getDefaultEditState } from './presets.js';
import { exportMemoryPng, exportSmartPatentPng, renderMemoryPreview } from './renderer.js';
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
  isPro: isProUser(),
  ownedProducts: getOwnedProductIds(),
  decryptedNotes: {}, // transient in-memory decrypted vault text keyed by memory.id
  sealStatus: {}, // transient SHA-256 verification status keyed by memory.id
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
    // 1. Check Patent A Smart PNG binary chunk (`yBKc`) inside uploaded PNG files!
    if (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')) {
      const extracted = await extractMemoryFromPngFile(file);
      if (extracted) {
        if (!hasProduct('patent-a')) {
          openStoreModal('patent-a', 'Smart PNG 레이어·원본 복원 (특허 A)');
          return;
        }
        const mem = {
          ...extracted,
          id: `mem-${Date.now().toString(36)}`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        mem.previewImage = await renderMemoryPreview(mem, 0.62);
        await saveMemory(mem);
        state.memories = await getAllMemories();
        state.selectedMemoryId = mem.id;
        state.compareOriginal = false;
        state.view = 'gallery';
        render();
        showToast('✨ Smart PNG(특허 A)에서 원본 사진과 결합 레이어를 복원했어요!');
        return;
      }
    }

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
      onOpenStore: (productId, reason) => openStoreModal(productId, reason),
      onExportSmartPng: async (draft) => {
        if (!hasProduct('patent-a')) {
          openStoreModal('patent-a', '살아있는 Smart PNG 저장 (특허 A · ₩9,900)');
          return;
        }
        showToast('특허 A: 레이어가 내장된 Smart PNG를 인코딩 중...');
        await exportSmartPatentPng(draft, embedMemoryIntoPngBlob);
        showToast('Smart PNG 저장 완료! 이 PNG를 다시 열면 레이어가 살아납니다 ✦');
      },
      onExportPng: async (draft) => {
        const pro = isProUser();
        showToast(pro ? '초고화질(2x) PNG를 생성하고 있어요...' : '기본 해상도 PNG를 생성하고 있어요...');
        await exportMemoryPng(draft, { isPro: pro });
        showToast(pro ? '초고화질 PNG로 저장했어요! ✦' : 'PNG 저장 완료! (여백 플러스에서 2x 무워터마크 지원)');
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
    onOpenStore: (productId = 'patent-a', reason = '') => openStoreModal(productId, reason),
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
    onOpenMemory: async (id) => {
      state.selectedMemoryId = id;
      state.compareOriginal = false;
      const mem = state.memories.find((item) => item.id === id);
      if (mem?.seal?.hash) {
        state.sealStatus[id] = await verifyMemorySeal(mem);
      }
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
    onExportSmartPng: async (memory) => {
      if (!hasProduct('patent-a')) {
        openStoreModal('patent-a', '살아있는 Smart PNG 저장 (특허 A · ₩9,900)');
        return;
      }
      showToast('특허 A: PNG 내부에 원본과 레이어를 바이너리 결합 중...');
      await exportSmartPatentPng(memory, embedMemoryIntoPngBlob);
      showToast('Smart PNG 저장 완료! 다시 불러오면 원본·레이어가 복원됩니다 ✦');
    },
    onExportPng: async (memory) => {
      const pro = isProUser();
      showToast(pro ? '초고화질(2x) PNG 이미지를 만드는 중...' : '기본 해상도 PNG 이미지를 만드는 중...');
      await exportMemoryPng(memory, { isPro: pro });
      showToast(pro ? '초고화질 PNG로 저장했어요! ✦' : 'PNG 저장 완료! (플러스에서 2x·워터마크 제거)');
    },
    onExportPackage: (memory) => {
      if (isFeatureLocked('packageExport')) {
        openStoreModal('plus', '추억 패키지(.yeobaek) 백업');
        return;
      }
      exportMemoryPackage(memory);
      showToast('원본+레이어 결합 패키지(.yeobaek.json)를 저장했어요.');
    },
    onDecryptVault: async (memory, password) => {
      try {
        const plain = await decryptSecretNote(memory.vault, password);
        state.decryptedNotes[memory.id] = plain;
        render();
        showToast('특허 C: AES-256 비밀 일기를 복호화했어요 🔓');
      } catch (err) {
        showToast(err.message || '비밀번호가 일치하지 않습니다.');
      }
    },
    onLockVaultView: (memoryId) => {
      delete state.decryptedNotes[memoryId];
      render();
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

function refreshEntitlementState() {
  state.isPro = isProUser();
  state.ownedProducts = getOwnedProductIds();
}

function openStoreModal(focusProductId = 'patent-a', triggerReason = '') {
  const existing = document.querySelector('.paywall-backdrop');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop paywall-backdrop';
  const polarLive = isPolarConfigured();

  const renderStoreContent = () => {
    const owned = new Set(getOwnedProductIds());
    // Put focused product first for immediate clarity
    const ordered = [...PRODUCTS].sort((a, b) =>
      a.id === focusProductId ? -1 : b.id === focusProductId ? 1 : 0
    );

    backdrop.innerHTML = `
      <div class="mini-modal store-modal">
        <div class="paywall-head">
          <div>
            <div class="paywall-badge">${polarLive ? '✦ POLAR.SH 실시간 결제 연동됨' : '✦ YEOBAEK STORE · Polar.sh 연동 대기(데모 모드)'}</div>
            <h3 style="margin:6px 0 0">여백 특허 모듈 & 플러스 스토어</h3>
          </div>
          <button type="button" class="icon-btn" data-close aria-label="닫기">×</button>
        </div>

        ${
          triggerReason
            ? `<p class="paywall-reason"><strong>${triggerReason}</strong></p>`
            : `<p class="mini-modal-sub">필요한 특허 기능만 골라 개별로 평생 소장하세요. (특허 A·B·C 각 ₩9,900 · Polar.sh 안전 결제)</p>`
        }

        <div class="store-grid">
          ${ordered
            .map((p) => {
              const isOwned = owned.has(p.id);
              const isFocused = p.id === focusProductId;
              const hasLink = Boolean(getProductCheckoutUrl(p.id));
              return `
                <div class="store-card ${isFocused ? 'is-focused' : ''} ${isOwned ? 'is-owned' : ''}">
                  <div class="store-card-top">
                    <span class="store-pill ${p.id.startsWith('patent') ? 'is-patent' : ''}">${p.badge}</span>
                    ${isOwned ? `<span class="owned-chip">✓ 소장 중</span>` : ''}
                  </div>
                  <h4 class="store-card-title">${p.name}</h4>
                  <p class="store-card-tagline">${p.tagline}</p>

                  <div class="store-price-row">
                    ${p.regularPriceKrw ? `<span class="price-strike">₩${p.regularPriceKrw.toLocaleString()}</span>` : ''}
                    <strong class="store-price">₩${p.priceKrw.toLocaleString()}</strong>
                    <span class="price-once">평생 소장 (${p.priceUsd})</span>
                  </div>

                  <ul class="perk-list compact">
                    ${p.perks.map((item) => `<li><span>✦</span><span>${item}</span></li>`).join('')}
                  </ul>

                  <div class="store-card-actions">
                    ${
                      isOwned
                        ? `
                          <button type="button" class="btn btn-soft btn-sm btn-full" data-revoke="${p.id}">
                            무료로 잠금 테스트
                          </button>
                        `
                        : `
                          <button type="button" class="btn btn-primary btn-sm btn-full" data-buy="${p.id}">
                            ${hasLink ? `Polar로 ${p.priceUsd} (₩${p.priceKrw.toLocaleString()}) 결제` : `₩${p.priceKrw.toLocaleString()} 구매하기`}
                          </button>
                          ${
                            !polarLive
                              ? `<button type="button" class="btn btn-soft btn-sm btn-full" data-demo="${p.id}">
                                   데모 체험 열기 (${p.demoKey})
                                 </button>`
                              : ''
                          }
                        `
                    }
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="license-divider"><span>${polarLive ? 'Polar 결제 후 받은 라이선스 키 입력' : 'Polar 라이선스 키 (또는 데모 키) 인증'}</span></div>
        <div class="license-input-row">
          <input type="text" class="diary-input" id="license-key-input" placeholder="${polarLive ? 'Polar 이메일/완료 화면의 라이선스 키 붙여넣기' : '예: YEOBAEK-PATA-2026 / PATB / PATC / OPEN'}" />
          <button type="button" class="btn btn-primary btn-sm" id="btn-verify-polar-key" data-verify-key>인증</button>
        </div>

        ${
          !polarLive
            ? `
              <div class="store-footer-bar">
                <button type="button" class="link-btn" data-demo-all>테스트: 전체 4개 상품 한 번에 열기</button>
                <button type="button" class="link-btn danger-link" data-reset-all>모두 무료 상태로 초기화</button>
              </div>
            `
            : `
              <div class="store-footer-bar">
                <span style="font-size:11.5px;color:var(--ink-muted)">결제는 Polar.sh(Merchant of Record)를 통해 안전하게 처리됩니다.</span>
                <button type="button" class="link-btn danger-link" data-reset-all>이 기기 인증 초기화</button>
              </div>
            `
        }
      </div>
    `;

    backdrop.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));

    backdrop.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.buy;
        const prod = PRODUCTS.find((x) => x.id === pid);
        const opened = startProductCheckout(pid);
        if (opened) {
          showToast(`Polar 결제창을 열었어요. 결제 후 발급된 키를 아래에 입력해 주세요!`);
          return;
        }
        activateProduct(pid, { method: 'checkout-preview' });
        refreshEntitlementState();
        renderStoreContent();
        render();
        showToast(`[Polar 연결 전 프리뷰] ${prod.name} 활성화 완료 ✦ (polarConfig.js에 링크 입력 시 실결제 전환)`);
      });
    });

    backdrop.querySelectorAll('[data-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.demo;
        const prod = PRODUCTS.find((x) => x.id === pid);
        activateProduct(pid, { method: 'demo', licenseKey: prod.demoKey });
        refreshEntitlementState();
        renderStoreContent();
        render();
        showToast(`${prod.shortName} 체험 모드가 열렸어요 ✦`);
      });
    });

    backdrop.querySelectorAll('[data-revoke]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.revoke;
        const prod = PRODUCTS.find((x) => x.id === pid);
        revokeProduct(pid);
        refreshEntitlementState();
        renderStoreContent();
        render();
        showToast(`${prod.shortName} 잠금 상태로 전환했어요.`);
      });
    });

    const verifyBtn = backdrop.querySelector('#btn-verify-polar-key');
    const keyInput = backdrop.querySelector('#license-key-input');
    const runVerify = async () => {
      if (!verifyBtn || verifyBtn.disabled) return;
      const rawKey = keyInput?.value || '';
      if (!rawKey.trim()) {
        showToast('라이선스 키를 입력해 주세요.');
        keyInput?.focus();
        return;
      }
      verifyBtn.disabled = true;
      verifyBtn.textContent = '확인 중...';
      try {
        const res = await verifyAndActivateLicenseKey(rawKey, focusProductId);
        const prod = PRODUCTS.find((x) => x.id === res.productId);
        refreshEntitlementState();
        renderStoreContent();
        render();
        showToast(
          res.provider === 'polar'
            ? `Polar 실시간 인증 완료! '${prod?.name}'이(가) 활성화되었습니다 ✦`
            : `라이선스 인증 완료! '${prod?.name}'이(가) 활성화되었습니다 ✦`
        );
      } catch (err) {
        showToast(err.message || '라이선스 인증에 실패했습니다.');
        verifyBtn.disabled = false;
        verifyBtn.textContent = '인증';
      }
    };
    verifyBtn?.addEventListener('click', runVerify);
    keyInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runVerify();
    });

    backdrop.querySelector('[data-demo-all]')?.addEventListener('click', () => {
      activateAllProductsForDemo();
      refreshEntitlementState();
      renderStoreContent();
      render();
      showToast('특허 A·B·C + 여백 플러스 전체 4개 상품이 체험 활성화되었어요 ✦');
    });

    backdrop.querySelector('[data-reset-all]')?.addEventListener('click', () => {
      resetAllEntitlements();
      refreshEntitlementState();
      renderStoreContent();
      render();
      showToast('모든 상품을 무료(잠금) 상태로 초기화했어요.');
    });
  };

  const close = () => backdrop.remove();
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  document.body.appendChild(backdrop);
  renderStoreContent();
}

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

  // Auto-open Store modal when returning from Polar Checkout Success URL (?polar_paid=1&product=patent-a)
  if (params.get('polar_paid') === '1') {
    const prodId = params.get('product') || 'patent-a';
    openStoreModal(
      prodId,
      'Polar 결제가 완료되었습니다! 이메일 또는 결제 완료 화면에서 받은 라이선스 키를 아래에 입력해 주세요.'
    );
    window.history.replaceState({}, '', window.location.pathname);
  }
}

bootstrap();
