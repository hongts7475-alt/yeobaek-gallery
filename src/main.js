// App controller for 여백 (YEOBAEK) — v3.0 (듀얼 결제 · 서버 검증 · IP 권리 고지 · 프로덕션 보안 강화)
import {
  PRODUCTS,
  getOwnedProductIds,
  getProductCheckoutUrl,
  hasProduct,
  isDomesticPaymentsEnabled,
  isFeatureLocked,
  isGlobalPaymentsEnabled,
  isProUser,
  resetAllEntitlements,
  revalidateStoredEntitlements,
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
import { BILLING_CONFIG } from './polarConfig.js';
import { getDefaultEditState } from './presets.js';
import { initI18n, t } from './i18n.js';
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
  decryptedNotes: {},
  sealStatus: {},
};

let deferredInstallPrompt = null;
let activeCleanup = null;

function showToast(message) {
  if (!toastRoot) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = t(message);
  toastRoot.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }, 2800);
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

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
    if (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png')) {
      const extracted = await extractMemoryFromPngFile(file);
      if (extracted) {
        if (!hasProduct('patent-a')) {
          openStoreModal('patent-a', 'Smart PNG 레이어·원본 복원 (특허 A · 9,900원)');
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
          openStoreModal('patent-a', '살아있는 Smart PNG 저장 (특허 A · 9,900원)');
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
        openStoreModal('patent-a', '살아있는 Smart PNG 저장 (특허 A · 9,900원)');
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
      const ok = window.confirm(t('이 추억을 갤러리에서 삭제할까요?'));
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
  const domesticLive = isDomesticPaymentsEnabled();
  const globalLive = isGlobalPaymentsEnabled();

  const renderStoreContent = () => {
    const owned = new Set(getOwnedProductIds());
    const ordered = [...PRODUCTS].sort((a, b) =>
      a.id === focusProductId ? -1 : b.id === focusProductId ? 1 : 0
    );

    const badgeText = domesticLive
      ? '✦ 여백 (YEOBAEK) 원화 정찰가 공식 스토어'
      : '✦ 원화 정찰가 안내 · 통신판매업 신고 준비 중';

    backdrop.innerHTML = `
      <div class="mini-modal store-modal">
        <div class="paywall-head">
          <div>
            <div class="paywall-badge">${badgeText}</div>
            <h3 style="margin:6px 0 0">여백 특허 모듈 & 플러스 스토어</h3>
          </div>
          <button type="button" class="icon-btn" data-close aria-label="닫기">×</button>
        </div>

        ${
          triggerReason
            ? `<p class="paywall-reason"><strong>${triggerReason}</strong></p>`
            : `<p class="mini-modal-sub">${
                domesticLive
                  ? '기본 기능은 평생 무료입니다. 필요한 확장 팩만 1회 단건 정찰가(여백 플러스 4,900원 · 특허 A·B·C 각 9,900원, VAT 포함 · 최대 3대 기기 · 자동결제 없음 · 미사용 7일 100% 환불)로 소장하세요.'
                  : '기본 기능은 평생 무료입니다. 현재 서귀포시청 통신판매업 신고 진행 중으로 결제를 받지 않으며, 정식 신고 완료 후 원화 정찰가(여백 플러스 4,900원 · 특허 A·B·C 각 9,900원, VAT 포함 · 자동결제 없음)로 개시됩니다.'
              }</p>`
        }

        <div class="store-grid">
          ${ordered
            .map((p) => {
              const isOwned = owned.has(p.id);
              const isFocused = p.id === focusProductId;
              const hasPolarLink = Boolean(getProductCheckoutUrl(p.id));
              return `
                <div class="store-card ${isFocused ? 'is-focused' : ''} ${isOwned ? 'is-owned' : ''}">
                  <div class="store-card-top">
                    <span class="store-pill ${p.id.startsWith('patent') ? 'is-patent' : ''}">${p.badge}</span>
                    ${isOwned ? `<span class="owned-chip">✓ 소장 중</span>` : ''}
                  </div>
                  <h4 class="store-card-title">${p.name}</h4>
                  <p class="store-card-tagline">${p.tagline}</p>

                  <div class="store-price-row">
                    <strong class="store-price">${p.priceKrw.toLocaleString()}원</strong>
                    <span class="price-once">1회 영구 소장 · VAT 포함 · 최대 3대</span>
                  </div>

                  <ul class="perk-list compact">
                    ${p.perks.map((item) => `<li><span>✦</span><span>${item}</span></li>`).join('')}
                  </ul>

                  <div class="store-card-actions">
                    ${
                      isOwned
                        ? `
                          <button type="button" class="btn btn-soft btn-sm btn-full" disabled>
                            ✓ 이 기기에서 인증 완료
                          </button>
                        `
                        : `
                          <button type="button" class="btn ${domesticLive ? 'btn-primary' : 'btn-soft'} btn-sm btn-full" data-buy-domestic="${p.id}">
                            ${domesticLive ? `${p.priceKrw.toLocaleString()}원 국내 결제 (포트원 V2)` : '정식 결제 준비 중 (통신판매업 신고 후 개시)'}
                          </button>
                          ${
                            globalLive && hasPolarLink
                              ? `<button type="button" class="btn btn-soft btn-sm btn-full" data-buy-global="${p.id}" style="margin-top:6px">
                                   Global Checkout (${p.priceUsd} · Polar.sh)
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

        ${
          globalLive
            ? `<p style="font-size:11.5px;color:var(--ink-muted);margin:10px 0 0">${BILLING_CONFIG.global.fxNotice}</p>`
            : ''
        }

        <div class="license-divider"><span>발급받은 이용 코드 인증 (최대 3대 기기)</span></div>
        <div class="license-input-row">
          <input type="text" class="diary-input" id="license-key-input" placeholder="예: YBANALOG-... / YBPNG-... / YBLAYOUT-... / YBVAULT-..." />
          <button type="button" class="btn btn-primary btn-sm" id="btn-verify-polar-key" data-verify-key>인증</button>
        </div>

        <div class="store-footer-bar">
          <span style="font-size:11.5px;color:var(--ink-muted)">
            ${
              domesticLive
                ? `자동결제 없음 · 미사용 7일 100% 환불 · 문의 ${BILLING_CONFIG.supportPhone}`
                : `통신판매업 신고 준비 중으로 현재 결제를 받지 않습니다 (청구 0원 · 문의 ${BILLING_CONFIG.supportPhone}).`
            }
            · <a href="${BILLING_CONFIG.ipNoticeUrl}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline">특허·저작권 고지</a>
          </span>
          <button type="button" class="link-btn danger-link" data-reset-all>이 기기 인증 초기화</button>
        </div>
      </div>
    `;

    backdrop.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));

    backdrop.querySelectorAll('[data-buy-domestic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isDomesticPaymentsEnabled()) {
          showToast('통신판매업 신고 진행 중으로 현재 결제를 받지 않습니다. 기본 기능은 무료로 이용하실 수 있으며 청구된 금액은 없습니다.');
          return;
        }
        const pid = btn.dataset.buyDomestic;
        const opened = startProductCheckout(pid, 'domestic');
        if (opened) {
          showToast('컴퍼스에이아이 공식 스토어 결제창을 열었습니다. 발급된 이용 코드를 아래에 입력해 주세요.');
        }
      });
    });

    backdrop.querySelectorAll('[data-buy-global]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.buyGlobal;
        const opened = startProductCheckout(pid, 'global');
        if (opened) {
          showToast('Polar.sh 해외 결제창을 열었습니다. 이메일로 받은 라이선스 키를 아래에 입력해 주세요.');
        }
      });
    });

    const verifyBtn = backdrop.querySelector('#btn-verify-polar-key');
    const keyInput = backdrop.querySelector('#license-key-input');
    const runVerify = async () => {
      if (!verifyBtn || verifyBtn.disabled) return;
      const rawKey = keyInput?.value || '';
      if (!rawKey.trim()) {
        showToast('이용 코드 또는 라이선스 키를 입력해 주세요.');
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
        const devSuffix = res.devicesUsed ? ` (등록 기기 ${res.devicesUsed}/${res.maxDevices || 3}대)` : '';
        showToast(`서버 인증 완료! '${prod?.name}'이(가) 활성화되었습니다${devSuffix} ✦`);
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

    backdrop.querySelector('[data-reset-all]')?.addEventListener('click', () => {
      resetAllEntitlements();
      refreshEntitlementState();
      renderStoreContent();
      render();
      showToast('이 기기에 저장된 인증 정보를 초기화했어요.');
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
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }
}

async function bootstrap() {
  initI18n();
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

  // 결제 복귀 파라미터 정리 (URL 파라미터만으로 잠금 해제하지 않음)
  if (params.get('polar_paid') === '1') {
    if (isGlobalPaymentsEnabled()) {
      const prodId = params.get('product') || 'patent-a';
      openStoreModal(
        prodId,
        'Polar 결제가 완료되었습니다. 이메일 또는 결제 완료 화면에서 받은 라이선스 키를 아래에 입력해 주세요.'
      );
    }
    window.history.replaceState({}, '', window.location.pathname);
  }

  // 온라인 상태일 때 서버 발급 증빙(proofToken) 무결성·환불 여부 백그라운드 재검증
  revalidateStoredEntitlements()
    .then((res) => {
      if (res.revoked && res.revoked.length > 0) {
        refreshEntitlementState();
        render();
        showToast('취소되었거나 유효하지 않은 이용권이 있어 권한을 갱신했습니다.');
      }
    })
    .catch(() => {});
}

bootstrap();
