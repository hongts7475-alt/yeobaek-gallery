// Gallery, Trip Albums, Search, and Memory Detail Lightbox (with Original <-> Decorated compare)
import { icons } from '../icons.js';
import { FILM_PRESETS, FRAME_STYLES } from '../presets.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateKr(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

export function renderGalleryView(container, state, actions) {
  const {
    albums,
    memories,
    activeAlbumId,
    searchQuery,
    onlyFavorites,
    selectedMemoryId,
    compareOriginal,
    pwaIsStandalone,
    isPro,
    ownedProducts = [],
    decryptedNotes = {},
    sealStatus = {},
  } = state;
  const hasPatentA = ownedProducts.includes('patent-a');

  const filtered = memories.filter((m) => {
    if (activeAlbumId !== 'all' && m.albumId !== activeAlbumId) return false;
    if (onlyFavorites && !m.favorite) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const textContents = (m.edit?.texts || []).map((t) => t.content).join(' ').toLowerCase();
      const hay = `${m.title || ''} ${m.location || ''} ${m.note || ''} ${m.date || ''} ${textContents}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const selectedMemory = selectedMemoryId ? memories.find((m) => m.id === selectedMemoryId) : null;
  const albumMap = new Map(albums.map((a) => [a.id, a]));

  container.innerHTML = `
    <div class="gallery-shell">
      <header class="app-header">
        <div class="brand-group">
          <div class="brand-mark" aria-hidden="true">여백</div>
          <div>
            <h1 class="brand-title">여백 <span class="brand-en">YEOBAEK</span></h1>
            <p class="brand-sub">사진의 여백에 여행과 일상의 추억을 적다</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn ${ownedProducts.length > 0 ? 'btn-pro-active' : 'btn-pro'}" data-action="open-store" title="여백 특허 모듈 & 플러스 스토어">
            <span>✦ 스토어${ownedProducts.length > 0 ? ` (${ownedProducts.length})` : ''}</span>
          </button>
          ${
            !pwaIsStandalone
              ? `<button class="btn btn-ghost" data-action="install-app" title="스마트폰·PC에 앱으로 설치">
                   <span class="ico">${icons.download}</span>
                   <span>앱 설치</span>
                 </button>`
              : ''
          }
          <button class="btn btn-soft" data-action="open-camera" title="가벼운 구도·수평 가이드 카메라">
            <span class="ico">${icons.camera}</span>
            <span>라이트 촬영</span>
          </button>
          <button class="btn btn-primary" data-action="trigger-upload">
            <span class="ico">${icons.plus}</span>
            <span>사진 꾸미기</span>
          </button>
          <input type="file" id="photo-upload-input" accept="image/*,.json,.yeobaek.json" hidden />
        </div>
      </header>

      <section class="toolbar">
        <div class="album-strip" role="tablist" aria-label="여행 앨범">
          <button class="album-pill ${activeAlbumId === 'all' ? 'active' : ''}" data-album="all">
            <span>✦ 전체</span>
            <span class="pill-count">${memories.length}</span>
          </button>
          ${albums
            .map((alb) => {
              const count = memories.filter((m) => m.albumId === alb.id).length;
              return `
                <button class="album-pill ${activeAlbumId === alb.id ? 'active' : ''}" data-album="${escapeHtml(alb.id)}">
                  <span>${escapeHtml(alb.emoji || '📒')} ${escapeHtml(alb.name)}</span>
                  <span class="pill-count">${count}</span>
                </button>
              `;
            })
            .join('')}
          <button class="album-pill album-pill-add" data-action="new-album" title="새 여행 앨범 추가">
            <span class="ico-sm">${icons.folderPlus}</span>
            <span>새 앨범</span>
          </button>
        </div>

        <div class="filter-controls">
          <label class="search-box">
            <span class="ico-sm">${icons.search}</span>
            <input
              type="search"
              id="gallery-search"
              placeholder="장소, 캡션, 일기 검색..."
              value="${escapeHtml(searchQuery)}"
            />
          </label>
          <button
            class="icon-pill ${onlyFavorites ? 'active' : ''}"
            data-action="toggle-fav-filter"
            title="즐겨찾기만 보기"
          >
            <span class="ico-sm">${onlyFavorites ? icons.heartFilled : icons.heart}</span>
            <span>소장</span>
          </button>
        </div>
      </section>

      <main class="gallery-content">
        ${
          filtered.length === 0
            ? `
              <div class="empty-state">
                <div class="empty-polaroid">
                  <div class="empty-photo-slot">${icons.book}</div>
                  <div class="empty-caption">여백을 채워보세요</div>
                </div>
                <h2>아직 담긴 추억이 없어요</h2>
                <p>여행에서 찍은 사진을 불러오거나 라이트 카메라로 촬영해<br/>나만의 텍스트와 배경, 스티커로 소장해 보세요.</p>
                <div class="empty-actions">
                  <button class="btn btn-primary" data-action="trigger-upload">
                    <span class="ico">${icons.upload}</span>
                    <span>사진 불러오기</span>
                  </button>
                  <button class="btn btn-soft" data-action="open-camera">
                    <span class="ico">${icons.camera}</span>
                    <span>라이트 카메라</span>
                  </button>
                </div>
              </div>
            `
            : `
              <div class="memory-grid">
                ${filtered
                  .map((m, idx) => {
                    const alb = albumMap.get(m.albumId);
                    const layerCount = (m.edit?.texts?.length || 0) + (m.edit?.stickers?.length || 0);
                    const tilt = idx % 3 === 0 ? -0.6 : idx % 3 === 1 ? 0.5 : -0.25;
                    return `
                      <article class="memory-card" style="--tilt:${tilt}deg" data-open-memory="${escapeHtml(m.id)}">
                        <div class="memory-thumb-wrap">
                          <img
                            class="memory-thumb"
                            src="${m.previewImage || m.rawImage}"
                            alt="${escapeHtml(m.title || '추억 사진')}"
                            loading="lazy"
                          />
                          <button
                            class="card-fav-btn ${m.favorite ? 'is-fav' : ''}"
                            data-fav-id="${escapeHtml(m.id)}"
                            aria-label="즐겨찾기"
                          >
                            ${m.favorite ? icons.heartFilled : icons.heart}
                          </button>
                          ${
                            layerCount > 0
                              ? `<span class="layer-chip" title="원본 사진에 결합된 텍스트·스티커 레이어">
                                   <span class="ico-xs">${icons.layers}</span> ${layerCount}
                                 </span>`
                              : ''
                          }
                        </div>
                        <div class="memory-card-meta">
                          <div class="memory-card-top">
                            <h3 class="memory-title">${escapeHtml(m.title || '이름 없는 추억')}</h3>
                          </div>
                          <div class="memory-sub-row">
                            ${m.location ? `<span class="meta-item"><span class="ico-xs">${icons.mapPin}</span>${escapeHtml(m.location)}</span>` : ''}
                            ${m.date ? `<span class="meta-item">${formatDateKr(m.date)}</span>` : ''}
                            ${alb ? `<span class="album-tag">${escapeHtml(alb.emoji || '')} ${escapeHtml(alb.name)}</span>` : ''}
                          </div>
                        </div>
                      </article>
                    `;
                  })
                  .join('')}
              </div>
            `
        }
      </main>

      <footer class="gallery-footer">
        <span>여백 YEOBAEK · 사진 원본(RAW)과 텍스트·배경·스티커 레이어를 하나로 비파괴 보관합니다.</span>
        <div class="footer-links">
          <button class="link-btn" data-action="open-store">✦ 확장 팩 원화 정찰가 안내 (4,900원 · 9,900원)</button>
          <span>·</span>
          ${
            !pwaIsStandalone
              ? `<button class="link-btn" data-action="install-app">홈 화면에 앱 설치</button><span>·</span>`
              : ''
          }
          <button class="link-btn" data-action="trigger-upload">Smart PNG / .yeobaek 불러오기</button>
        </div>
      </footer>

      <nav class="mobile-fab-bar" aria-label="빠른 실행">
        <button class="fab-secondary" data-action="open-camera">
          <span class="ico">${icons.camera}</span>
          <span>촬영</span>
        </button>
        <button class="fab-primary" data-action="trigger-upload">
          <span class="ico">${icons.plus}</span>
          <span>새 추억 꾸미기</span>
        </button>
      </nav>
    </div>

    ${
      selectedMemory
        ? renderDetailModal(
            selectedMemory,
            albumMap.get(selectedMemory.albumId),
            compareOriginal,
            isPro,
            hasPatentA,
            decryptedNotes[selectedMemory.id],
            sealStatus[selectedMemory.id]
          )
        : ''
    }
  `;

  // Wire events
  const fileInput = container.querySelector('#photo-upload-input');
  container.querySelectorAll('[data-action="trigger-upload"]').forEach((btn) => {
    btn.addEventListener('click', () => fileInput?.click());
  });
  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) actions.onFileSelected(file);
    e.target.value = '';
  });

  container.querySelectorAll('[data-action="open-camera"]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onOpenCamera());
  });

  container.querySelectorAll('[data-action="install-app"]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onInstallApp?.());
  });

  container.querySelectorAll('[data-action="open-store"]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onOpenStore?.('patent-a', ''));
  });

  container.querySelectorAll('[data-album]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onSelectAlbum(btn.dataset.album));
  });

  container.querySelector('[data-action="new-album"]')?.addEventListener('click', () => {
    actions.onCreateAlbum();
  });

  const searchInput = container.querySelector('#gallery-search');
  searchInput?.addEventListener('input', (e) => {
    actions.onSearchChange(e.target.value);
  });

  container.querySelector('[data-action="toggle-fav-filter"]')?.addEventListener('click', () => {
    actions.onToggleFavFilter();
  });

  container.querySelectorAll('[data-fav-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      actions.onToggleFavorite(btn.dataset.favId);
    });
  });

  container.querySelectorAll('[data-open-memory]').forEach((card) => {
    card.addEventListener('click', () => {
      actions.onOpenMemory(card.dataset.openMemory);
    });
  });

  // Detail modal events
  if (selectedMemory) {
    container.querySelector('[data-action="close-modal"]')?.addEventListener('click', () => {
      actions.onCloseMemory();
    });
    container.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) actions.onCloseMemory();
    });
    container.querySelector('[data-action="toggle-compare"]')?.addEventListener('click', () => {
      actions.onToggleCompareOriginal();
    });
    container.querySelector('[data-action="edit-memory"]')?.addEventListener('click', () => {
      actions.onEditMemory(selectedMemory.id);
    });
    container.querySelector('[data-action="export-smart-png"]')?.addEventListener('click', () => {
      actions.onExportSmartPng?.(selectedMemory);
    });
    container.querySelector('[data-action="export-png"]')?.addEventListener('click', () => {
      actions.onExportPng(selectedMemory);
    });
    container.querySelector('[data-action="decrypt-vault"]')?.addEventListener('click', () => {
      const pw = container.querySelector('#vault-unlock-pw')?.value || '';
      actions.onDecryptVault?.(selectedMemory, pw);
    });
    container.querySelector('#vault-unlock-pw')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        actions.onDecryptVault?.(selectedMemory, e.target.value);
      }
    });
    container.querySelector('[data-action="lock-vault-view"]')?.addEventListener('click', () => {
      actions.onLockVaultView?.(selectedMemory.id);
    });
    container.querySelector('[data-action="export-pkg"]')?.addEventListener('click', () => {
      actions.onExportPackage(selectedMemory);
    });
    container.querySelector('[data-action="delete-memory"]')?.addEventListener('click', () => {
      actions.onDeleteMemory(selectedMemory.id);
    });
    container.querySelector('[data-action="modal-fav"]')?.addEventListener('click', () => {
      actions.onToggleFavorite(selectedMemory.id);
    });
  }
}

function renderDetailModal(m, album, compareOriginal, isPro, hasPatentA, decryptedNote, sealVerify) {
  const film = FILM_PRESETS.find((f) => f.id === m.edit?.filmPreset);
  const frame = FRAME_STYLES.find((f) => f.id === m.edit?.frameStyle);
  const textCount = m.edit?.texts?.length || 0;
  const stickerCount = m.edit?.stickers?.length || 0;

  let noteSectionHtml = '';
  if (m.vault?.encrypted) {
    if (typeof decryptedNote === 'string') {
      noteSectionHtml = `
        <div class="detail-diary-note is-unlocked">
          <div class="vault-head-row">
            <span class="vault-tag">🔓 AES-256 복호화 열람 중</span>
            <button class="link-btn" data-action="lock-vault-view">다시 잠그기</button>
          </div>
          <p>${escapeHtml(decryptedNote).replace(/\n/g, '<br/>')}</p>
        </div>
      `;
    } else {
      noteSectionHtml = `
        <div class="detail-diary-note is-vault">
          <div class="vault-tag">🔒 특허 C · AES-256 암호화된 비밀 추억 메모</div>
          <p class="vault-desc">비밀번호를 입력하면 사진과 결합된 비밀 일기를 복호화해 읽을 수 있어요.</p>
          <div class="vault-unlock-row">
            <input type="password" class="diary-input" id="vault-unlock-pw" placeholder="비밀번호 입력..." />
            <button class="btn btn-primary btn-sm" data-action="decrypt-vault">열람</button>
          </div>
        </div>
      `;
    }
  } else if (m.note) {
    noteSectionHtml = `<div class="detail-diary-note"><p>${escapeHtml(m.note).replace(/\n/g, '<br/>')}</p></div>`;
  } else {
    noteSectionHtml = `<div class="detail-diary-note is-empty"><p>기록된 메모가 아직 없어요. '이어서 꾸미기'에서 짧은 추억 메모를 남겨보세요.</p></div>`;
  }

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="추억 상세 보기">
      <div class="detail-modal">
        <div class="detail-visual">
          <div class="detail-img-stage">
            <img
              src="${compareOriginal ? m.rawImage : m.previewImage || m.rawImage}"
              alt="${escapeHtml(m.title || '추억')}"
            />
            <button class="compare-toggle-btn ${compareOriginal ? 'active' : ''}" data-action="toggle-compare">
              <span class="ico-sm">${icons.eye}</span>
              <span>${compareOriginal ? '꾸민 추억 보기' : '원본 RAW 비교'}</span>
            </button>
          </div>
        </div>

        <div class="detail-info">
          <div class="detail-head">
            <div>
              ${album ? `<span class="detail-album-badge">${escapeHtml(album.emoji || '')} ${escapeHtml(album.name)}</span>` : ''}
              <h2 class="detail-title">${escapeHtml(m.title || '이름 없는 추억')}</h2>
            </div>
            <button class="icon-btn" data-action="close-modal" aria-label="닫기">${icons.close}</button>
          </div>

          <div class="detail-meta-list">
            ${m.date ? `<span><span class="ico-xs">${icons.calendar}</span>${formatDateKr(m.date)}</span>` : ''}
            ${m.location ? `<span><span class="ico-xs">${icons.mapPin}</span>${escapeHtml(m.location)}</span>` : ''}
          </div>

          ${
            m.seal?.shortCode
              ? `<div class="seal-status-bar ${sealVerify?.valid === false ? 'is-tampered' : 'is-valid'}">
                   <span>🛡️ ${sealVerify?.valid === false ? '서명 불일치 (수정됨)' : 'SHA-256 원본 무결성 서명 확인'}</span>
                   <code>${escapeHtml(m.seal.shortCode)}</code>
                 </div>`
              : ''
          }

          ${noteSectionHtml}

          <div class="detail-tech-pills">
            <span class="tech-pill">프레임 · ${escapeHtml(frame?.name || '폴라로이드')}</span>
            <span class="tech-pill">톤 · ${escapeHtml(film?.name || '원본 RAW')}</span>
            <span class="tech-pill">결합 레이어 · 텍스트 ${textCount} · 스티커 ${stickerCount}</span>
          </div>

          <div class="detail-actions">
            <button class="btn btn-primary btn-full" data-action="edit-memory">
              <span class="ico">${icons.edit}</span>
              <span>이어서 꾸미기 (비파괴 재편집)</span>
            </button>
            <button class="btn btn-pro btn-full" data-action="export-smart-png" title="PNG 파일 내부에 원본과 레이어를 바이너리 결합">
              <span class="ico">${icons.layers}</span>
              <span>살아있는 Smart PNG 저장 ${hasPatentA ? '✦' : '<em class="inline-pro">특허 A · 9,900원</em>'}</span>
            </button>
            <div class="detail-action-row">
              <button class="btn btn-soft" data-action="export-png">
                <span class="ico">${icons.download}</span>
                <span>${isPro ? '2x PNG' : 'PNG 저장'}</span>
              </button>
              <button class="btn btn-soft" data-action="export-pkg" title="원본 사진 + 텍스트/스티커 레이어를 JSON 패키지로 백업">
                <span class="ico">${icons.package}</span>
                <span>JSON 백업 ${isPro ? '' : '<em class="inline-pro">PLUS</em>'}</span>
              </button>
            </div>
            <div class="detail-action-row subtle">
              <button class="btn btn-ghost" data-action="modal-fav">
                <span class="ico-sm">${m.favorite ? icons.heartFilled : icons.heart}</span>
                <span>${m.favorite ? '소장 중' : '소장하기'}</span>
              </button>
              <button class="btn btn-ghost danger" data-action="delete-memory">
                <span class="ico-sm">${icons.trash}</span>
                <span>삭제</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}