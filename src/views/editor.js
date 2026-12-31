// Interactive Photo + Text + Background + Sticker + Light RAW Touch Studio
import { hasProduct, isFeatureLocked, isProUser } from '../billing.js';
import { icons } from '../icons.js';
import {
  analyzePhotoForAutoLayout,
  createMemorySeal,
  encryptSecretNote,
} from '../patentEngine.js';
import {
  ASPECT_RATIOS,
  BACKGROUNDS,
  FILM_PRESETS,
  FONTS,
  FRAME_STYLES,
  STICKERS,
  STICKER_CATEGORIES,
  TEXT_COLORS,
  TEXT_STYLES,
} from '../presets.js';
import { renderMemoryToCanvas, svgToDataUrl } from '../renderer.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function mountEditorView(container, initialMemory, albums, callbacks) {
  // Deep clone so cancel doesn't mutate saved memory
  const draft = JSON.parse(JSON.stringify(initialMemory));
  const ui = {
    activeTab: 'frame', // 'frame' | 'text' | 'sticker' | 'tone' | 'meta'
    stickerCategory: 'tape',
    selected: null, // { type: 'text' | 'sticker', id: string }
    showOriginal: false,
    saving: false,
    lastAutoReport: null,
  };

  let dragState = null;
  let renderSeq = 0;

  function getSelectedItem() {
    if (!ui.selected) return null;
    if (ui.selected.type === 'text') {
      return (draft.edit.texts || []).find((t) => t.id === ui.selected.id) || null;
    }
    return (draft.edit.stickers || []).find((s) => s.id === ui.selected.id) || null;
  }

  function getCurrentRatio() {
    return ASPECT_RATIOS.find((r) => r.id === draft.edit.aspectRatio) || ASPECT_RATIOS[0];
  }

  // Render background + frame + photo onto the live canvas (WITHOUT texts & stickers,
  // because texts & stickers are interactive DOM overlays during editing for silky 60fps drag!
  // On PNG export / save, renderer.js composites everything identically onto Canvas.)
  async function paintBaseCanvas() {
    const canvas = container.querySelector('#editor-base-canvas');
    if (!canvas) return;
    const seq = ++renderSeq;
    const baseOnlyMemory = ui.showOriginal
      ? {
          ...draft,
          edit: {
            ...draft.edit,
            frameStyle: 'full',
            adjustments: { exposure: 0, contrast: 0, warmth: 0, saturation: 0, grain: 0, vignette: false },
            texts: [],
            stickers: [],
          },
        }
      : {
          ...draft,
          edit: {
            ...draft.edit,
            texts: [],
            stickers: [],
          },
        };

    await renderMemoryToCanvas(baseOnlyMemory, canvas, 0.72);
    if (seq !== renderSeq) return;
  }

  function syncOverlayLayer() {
    const overlay = container.querySelector('#editor-overlay-layer');
    if (!overlay) return;

    if (ui.showOriginal) {
      overlay.innerHTML = '';
      return;
    }

    const ratio = getCurrentRatio();
    const stageW = overlay.clientWidth || 360;
    const scaleToStage = stageW / ratio.width;

    const stickersHtml = (draft.edit.stickers || [])
      .map((s) => {
        const def = STICKERS.find((item) => item.id === s.stickerId);
        if (!def) return '';
        const isSel = ui.selected?.type === 'sticker' && ui.selected.id === s.id;
        const w = def.width * (s.scale || 1) * scaleToStage;
        const h = def.height * (s.scale || 1) * scaleToStage;
        return `
          <div
            class="stage-item stage-sticker ${isSel ? 'is-selected' : ''}"
            data-layer-type="sticker"
            data-layer-id="${escapeHtml(s.id)}"
            style="
              left:${(s.x * 100).toFixed(2)}%;
              top:${(s.y * 100).toFixed(2)}%;
              width:${w.toFixed(1)}px;
              height:${h.toFixed(1)}px;
              transform:translate(-50%,-50%) rotate(${s.rotation || 0}deg);
            "
          >
            <img src="${svgToDataUrl(def.svg)}" alt="${escapeHtml(def.name)}" draggable="false" />
            ${isSel ? `<button class="stage-del-btn" data-remove-layer="sticker:${escapeHtml(s.id)}" title="삭제">×</button>` : ''}
          </div>
        `;
      })
      .join('');

    const textsHtml = (draft.edit.texts || [])
      .map((t) => {
        const fontMeta = FONTS.find((f) => f.id === t.fontId) || FONTS[0];
        const safeFontFamily = (t.style === 'stamp' ? 'monospace' : fontMeta.family).replace(/"/g, "'");
        const isSel = ui.selected?.type === 'text' && ui.selected.id === t.id;
        const scaledFont = Math.max(10, (t.fontSize || 34) * scaleToStage);
        const styleClass = `text-style-${t.style || 'plain'}`;
        const alignTransform =
          t.align === 'left' ? 'translate(0%,-50%)' : t.align === 'right' ? 'translate(-100%,-50%)' : 'translate(-50%,-50%)';
        return `
          <div
            class="stage-item stage-text ${styleClass} ${isSel ? 'is-selected' : ''}"
            data-layer-type="text"
            data-layer-id="${escapeHtml(t.id)}"
            style="
              left:${(t.x * 100).toFixed(2)}%;
              top:${(t.y * 100).toFixed(2)}%;
              font-family:${safeFontFamily};
              font-size:${scaledFont.toFixed(1)}px;
              color:${escapeHtml(t.color || '#2F2924')};
              text-align:${t.align || 'center'};
              transform:${alignTransform} rotate(${t.rotation || 0}deg);
            "
          >
            <span class="stage-text-inner">${escapeHtml(t.content).replace(/\n/g, '<br/>')}</span>
            ${isSel ? `<button class="stage-del-btn" data-remove-layer="text:${escapeHtml(t.id)}" title="삭제">×</button>` : ''}
          </div>
        `;
      })
      .join('');

    overlay.innerHTML = stickersHtml + textsHtml;

    // Bind pointer dragging on items
    overlay.querySelectorAll('.stage-item').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.stage-del-btn')) return;
        e.stopPropagation();
        const type = el.dataset.layerType;
        const id = el.dataset.layerId;
        const changedSelection = ui.selected?.type !== type || ui.selected?.id !== id;
        ui.selected = { type, id };
        if (type === 'text' && ui.activeTab !== 'text') ui.activeTab = 'text';
        if (type === 'sticker' && ui.activeTab !== 'sticker') ui.activeTab = 'sticker';

        const item = getSelectedItem();
        if (!item) return;

        const rect = overlay.getBoundingClientRect();
        dragState = {
          type,
          id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          originX: item.x,
          originY: item.y,
          rectW: rect.width,
          rectH: rect.height,
        };
        el.setPointerCapture?.(e.pointerId);
        if (changedSelection) {
          renderControlsPanel();
          syncOverlayLayer();
        }
      });
    });

    overlay.querySelectorAll('[data-remove-layer]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const [type, id] = btn.dataset.removeLayer.split(':');
        removeLayer(type, id);
      });
    });
  }

  function removeLayer(type, id) {
    if (type === 'text') {
      draft.edit.texts = (draft.edit.texts || []).filter((t) => t.id !== id);
    } else {
      draft.edit.stickers = (draft.edit.stickers || []).filter((s) => s.id !== id);
    }
    if (ui.selected?.id === id) ui.selected = null;
    syncOverlayLayer();
    renderControlsPanel();
  }

  function handlePointerMove(e) {
    if (!dragState) return;
    const item = getSelectedItem();
    if (!item) return;
    const dx = (e.clientX - dragState.startClientX) / dragState.rectW;
    const dy = (e.clientY - dragState.startClientY) / dragState.rectH;
    item.x = Math.min(0.96, Math.max(0.04, dragState.originX + dx));
    item.y = Math.min(0.96, Math.max(0.04, dragState.originY + dy));

    const el = container.querySelector(
      `.stage-item[data-layer-type="${dragState.type}"][data-layer-id="${dragState.id}"]`
    );
    if (el) {
      el.style.left = `${(item.x * 100).toFixed(2)}%`;
      el.style.top = `${(item.y * 100).toFixed(2)}%`;
    }
  }

  function handlePointerUp() {
    dragState = null;
  }

  function addTextLayer(preset = {}) {
    const bg = BACKGROUNDS.find((b) => b.id === draft.edit.backgroundId) || BACKGROUNDS[0];
    const newText = {
      id: uid('txt'),
      content: preset.content || '기억하고 싶은 오늘의 여백',
      x: preset.x ?? 0.5,
      y: preset.y ?? 0.89,
      fontId: preset.fontId || 'nanum-pen',
      fontSize: preset.fontSize ?? 44,
      color: preset.color || bg.ink || '#2F2924',
      style: preset.style || 'plain',
      rotation: preset.rotation ?? 0,
      align: preset.align || 'center',
    };
    draft.edit.texts = [...(draft.edit.texts || []), newText];
    ui.selected = { type: 'text', id: newText.id };
    ui.activeTab = 'text';
    syncOverlayLayer();
    renderControlsPanel();
  }

  function addStickerLayer(stickerId) {
    const offset = ((draft.edit.stickers?.length || 0) % 4) * 0.04;
    const isTape = stickerId.startsWith('tape-');
    const newSticker = {
      id: uid('stk'),
      stickerId,
      x: isTape ? 0.24 + offset : 0.78 - offset,
      y: isTape ? 0.10 + offset : 0.84 - offset,
      scale: isTape ? 1.0 : 0.82,
      rotation: isTape ? -14 : 6,
    };
    draft.edit.stickers = [...(draft.edit.stickers || []), newSticker];
    ui.selected = { type: 'sticker', id: newSticker.id };
    syncOverlayLayer();
    renderControlsPanel();
  }

  async function runPatentBAutoLayout() {
    if (!hasProduct('patent-b')) {
      callbacks.onOpenStore?.('patent-b', '여백·색감 자동 배치 엔진 (특허 B · ₩9,900)');
      return;
    }
    try {
      const report = await analyzePhotoForAutoLayout(draft.rawImage);
      const rec = report.recommended;
      draft.edit.frameStyle = rec.frameStyle;
      draft.edit.backgroundId = rec.backgroundId;
      draft.edit.filmPreset = rec.filmPreset;
      const preset = FILM_PRESETS.find((p) => p.id === rec.filmPreset);
      if (preset) draft.edit.adjustments = { ...preset.values };

      // Adjust or add harmonious caption & non-overlapping date stamp
      const existingTexts = draft.edit.texts || [];
      if (existingTexts.length === 0) {
        draft.edit.texts = [
          {
            id: uid('txt'),
            content: draft.title || '기억하고 싶은 순간',
            x: 0.5,
            y: rec.captionY,
            fontId: 'nanum-pen',
            fontSize: 44,
            color: rec.inkColor,
            style: 'plain',
            rotation: -0.6,
            align: 'center',
          },
          {
            id: uid('txt'),
            content: `'${String(draft.date || '2026-12-31').slice(2).replace(/-/g, ' ')}`,
            x: rec.stampX,
            y: rec.stampY,
            fontId: 'noto',
            fontSize: 22,
            color: rec.stampColor,
            style: 'stamp',
            rotation: 0,
            align: 'right',
          },
        ];
      } else {
        existingTexts[0].color = rec.inkColor;
        existingTexts[0].y = rec.captionY;
      }

      ui.lastAutoReport = report;
      await paintBaseCanvas();
      syncOverlayLayer();
      renderControlsPanel();
      callbacks.onToast(`특허 B 적용: ${report.moodLabel} · ${report.zoneLabel} 배치 완료 ✦`);
    } catch (err) {
      console.error(err);
      callbacks.onToast('사진 분석 중 오류가 발생했어요.');
    }
  }

  function applyAutoEnhance() {
    // Subtle natural RAW lift: slightly brighter, warm-balanced, crisp contrast
    draft.edit.filmPreset = 'custom';
    draft.edit.adjustments = {
      exposure: 6,
      contrast: 8,
      warmth: 9,
      saturation: 8,
      grain: 6,
      vignette: false,
    };
    paintBaseCanvas();
    renderControlsPanel();
    callbacks.onToast('자연스러운 라이트 자동 보정을 적용했어요 ✨');
  }

  function renderControlsPanel() {
    const panel = container.querySelector('#editor-panel-body');
    const tabBtns = container.querySelectorAll('[data-editor-tab]');
    tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.editorTab === ui.activeTab));
    if (!panel) return;

    if (ui.activeTab === 'frame') {
      const hasPatB = hasProduct('patent-b');
      panel.innerHTML = `
        <div class="ctrl-group">
          <div class="patent-action-box">
            <div class="patent-action-text">
              <strong>✨ 특허 B · 여백·색감 자동 배치</strong>
              <span>사진의 주조색과 피사체 밀도를 분석해 배경·프레임·텍스트 위치를 원클릭 최적화합니다.</span>
            </div>
            <button class="btn ${hasPatB ? 'btn-primary' : 'btn-pro'} btn-sm btn-full" data-action="patent-b-auto">
              <span>${hasPatB ? '지금 자동 분석 & 배치 실행' : '특허 B 자동 배치 · ₩9,900'}</span>
            </button>
            ${
              ui.lastAutoReport
                ? `<div class="auto-report-pill">
                     <span class="dominant-swatch" style="background:${ui.lastAutoReport.dominantHex}"></span>
                     <span>${escapeHtml(ui.lastAutoReport.moodLabel)} · ${escapeHtml(ui.lastAutoReport.zoneLabel)}</span>
                   </div>`
                : ''
            }
          </div>
        </div>

        <div class="ctrl-group">
          <div class="ctrl-label">비율</div>
          <div class="chip-row">
            ${ASPECT_RATIOS.map(
              (r) => `
                <button class="chip-btn ${draft.edit.aspectRatio === r.id ? 'active' : ''}" data-set-ratio="${r.id}">
                  ${escapeHtml(r.label)}
                </button>`
            ).join('')}
          </div>
        </div>

        <div class="ctrl-group">
          <div class="ctrl-label">프레임 스타일</div>
          <div class="frame-grid">
            ${FRAME_STYLES.map((f) => {
              const locked = isFeatureLocked('frame', f.id);
              return `
                <button class="frame-card ${draft.edit.frameStyle === f.id ? 'active' : ''} ${locked ? 'is-locked' : ''}" data-set-frame="${f.id}">
                  ${locked ? '<span class="pro-tag">PRO</span>' : ''}
                  <span class="frame-mini frame-mini-${f.id}"></span>
                  <strong>${escapeHtml(f.name)}</strong>
                  <small>${escapeHtml(f.desc)}</small>
                </button>`;
            }).join('')}
          </div>
        </div>

        <div class="ctrl-group">
          <div class="ctrl-label">주변 배경 (종이 · 노을 · 다이어리 패턴)</div>
          <div class="bg-grid">
            ${BACKGROUNDS.map((b) => {
              const locked = isFeatureLocked('background', b.id);
              let swatchStyle = '';
              if (b.type === 'gradient') {
                swatchStyle = `background:linear-gradient(${b.angle || 145}deg, ${b.colors.join(',')});`;
              } else if (b.pattern === 'grid') {
                swatchStyle = `background-color:${b.color};background-image:linear-gradient(${b.lineColor} 1px,transparent 1px),linear-gradient(90deg,${b.lineColor} 1px,transparent 1px);background-size:10px 10px;`;
              } else if (b.pattern === 'lined') {
                swatchStyle = `background-color:${b.color};background-image:repeating-linear-gradient(transparent,transparent 7px,${b.lineColor} 8px);`;
              } else if (b.pattern === 'dots') {
                swatchStyle = `background-color:${b.color};background-image:radial-gradient(${b.lineColor} 1.2px,transparent 1.2px);background-size:8px 8px;`;
              } else if (b.pattern === 'gingham') {
                swatchStyle = `background-color:${b.color};background-image:linear-gradient(90deg,${b.lineColor} 50%,transparent 50%),linear-gradient(${b.lineColor} 50%,transparent 50%);background-size:14px 14px;`;
              } else {
                swatchStyle = `background:${b.color};`;
              }
              return `
                <button class="bg-swatch-btn ${draft.edit.backgroundId === b.id ? 'active' : ''} ${locked ? 'is-locked' : ''}" data-set-bg="${b.id}" title="${escapeHtml(b.name)}">
                  ${locked ? '<span class="pro-dot">✦</span>' : ''}
                  <span class="bg-swatch" style="${swatchStyle}"></span>
                  <span class="bg-name">${escapeHtml(b.name)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="ctrl-group">
          <div class="slider-row">
            <label>주변 여백</label>
            <input type="range" min="24" max="140" value="${draft.edit.padding ?? 72}" data-range="padding" />
            <span>${draft.edit.padding ?? 72}</span>
          </div>
          <div class="slider-row">
            <label>사진 확대</label>
            <input type="range" min="100" max="170" value="${Math.round((draft.edit.photoScale || 1) * 100)}" data-range="photoScale" />
            <span>${Math.round((draft.edit.photoScale || 1) * 100)}%</span>
          </div>
          <div class="slider-row">
            <label>사진 상하</label>
            <input type="range" min="-180" max="180" value="${draft.edit.photoOffsetY || 0}" data-range="photoOffsetY" />
            <span>${draft.edit.photoOffsetY || 0}</span>
          </div>
        </div>
      `;

      panel.querySelector('[data-action="patent-b-auto"]')?.addEventListener('click', runPatentBAutoLayout);
      panel.querySelectorAll('[data-set-ratio]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.edit.aspectRatio = btn.dataset.setRatio;
          updateStageAspect();
          paintBaseCanvas();
          syncOverlayLayer();
          renderControlsPanel();
        });
      });
      panel.querySelectorAll('[data-set-frame]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.setFrame;
          if (isFeatureLocked('frame', id)) {
            const f = FRAME_STYLES.find((x) => x.id === id);
            callbacks.onOpenStore?.('plus', `'${f?.name || '프리미엄'}' 프레임`);
            return;
          }
          draft.edit.frameStyle = id;
          paintBaseCanvas();
          renderControlsPanel();
        });
      });
      panel.querySelectorAll('[data-set-bg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.setBg;
          if (isFeatureLocked('background', id)) {
            const b = BACKGROUNDS.find((x) => x.id === id);
            callbacks.onOpenStore?.('plus', `'${b?.name || '프리미엄'}' 감성 배경`);
            return;
          }
          draft.edit.backgroundId = id;
          paintBaseCanvas();
          renderControlsPanel();
        });
      });
      panel.querySelectorAll('[data-range]').forEach((input) => {
        input.addEventListener('input', () => {
          const key = input.dataset.range;
          const val = Number(input.value);
          if (key === 'photoScale') {
            draft.edit.photoScale = val / 100;
            input.nextElementSibling.textContent = `${val}%`;
          } else {
            draft.edit[key] = val;
            input.nextElementSibling.textContent = String(val);
          }
          paintBaseCanvas();
        });
      });
      return;
    }

    if (ui.activeTab === 'text') {
      const selText = ui.selected?.type === 'text' ? getSelectedItem() : null;
      const todayStamp = `'${String(draft.date || '2026-12-31').slice(2).replace(/-/g, ' ')}`;

      panel.innerHTML = `
        <div class="ctrl-group">
          <div class="quick-btn-row">
            <button class="btn btn-primary btn-sm" data-action="add-text">
              <span class="ico-sm">${icons.plus}</span>
              <span>추억 문구 추가</span>
            </button>
            <button class="btn btn-soft btn-sm" data-action="add-date-stamp">
              <span>📅 필름 날짜</span>
            </button>
            <button class="btn btn-soft btn-sm" data-action="add-loc-tag">
              <span>📍 장소 태그</span>
            </button>
          </div>
          <p class="hint-text">추가된 텍스트는 사진이나 주변 여백 위로 자유롭게 드래그해 배치할 수 있어요.</p>
        </div>

        ${
          (draft.edit.texts || []).length > 0
            ? `
            <div class="ctrl-group">
              <div class="ctrl-label">배치된 텍스트 (${draft.edit.texts.length})</div>
              <div class="layer-list">
                ${draft.edit.texts
                  .map(
                    (t) => `
                    <button class="layer-pill ${selText?.id === t.id ? 'active' : ''}" data-select-text="${escapeHtml(t.id)}">
                      <span class="truncate">${escapeHtml(t.content.split('\n')[0] || '빈 텍스트')}</span>
                    </button>`
                  )
                  .join('')}
              </div>
            </div>
          `
            : ''
        }

        ${
          selText
            ? `
            <div class="ctrl-group selected-box">
              <div class="ctrl-label-row">
                <span class="ctrl-label">선택한 텍스트 편집</span>
                <button class="text-danger-btn" data-action="del-selected-text">삭제</button>
              </div>
              <textarea class="diary-textarea" id="text-content-input" rows="2" placeholder="추억 문구를 입력하세요...">${escapeHtml(selText.content)}</textarea>

              <div class="ctrl-label" style="margin-top:10px">폰트</div>
              <div class="font-grid">
                ${FONTS.map((f) => {
                  const locked = isFeatureLocked('font', f.id);
                  return `
                    <button
                      class="font-chip ${selText.fontId === f.id ? 'active' : ''} ${locked ? 'is-locked' : ''}"
                      data-text-font="${f.id}"
                      style="font-family:${f.family.replace(/"/g, "'")}"
                    >${escapeHtml(f.name)} ${locked ? '<em class="inline-pro">PRO</em>' : ''}</button>`;
                }).join('')}
              </div>

              <div class="ctrl-label" style="margin-top:10px">표현 스타일</div>
              <div class="chip-row">
                ${TEXT_STYLES.map(
                  (st) => `
                    <button class="chip-btn ${selText.style === st.id ? 'active' : ''}" data-text-style="${st.id}">
                      ${escapeHtml(st.name)}
                    </button>`
                ).join('')}
              </div>

              <div class="ctrl-label" style="margin-top:10px">글자 색상</div>
              <div class="color-row">
                ${TEXT_COLORS.map(
                  (c) => `
                    <button
                      class="color-dot ${selText.color === c ? 'active' : ''}"
                      data-text-color="${c}"
                      style="background:${c}"
                      aria-label="${c}"
                    ></button>`
                ).join('')}
              </div>

              <div class="slider-row" style="margin-top:10px">
                <label>크기</label>
                <input type="range" min="16" max="86" value="${selText.fontSize || 34}" data-text-range="fontSize" />
                <span>${selText.fontSize || 34}</span>
              </div>
              <div class="slider-row">
                <label>기울기</label>
                <input type="range" min="-30" max="30" value="${Math.round(selText.rotation || 0)}" data-text-range="rotation" />
                <span>${Math.round(selText.rotation || 0)}°</span>
              </div>
            </div>
          `
            : `<div class="empty-panel-tip">위 버튼을 눌러 텍스트를 추가하거나, 캔버스 위 텍스트를 탭해 꾸며보세요.</div>`
        }
      `;

      panel.querySelector('[data-action="add-text"]')?.addEventListener('click', () => addTextLayer());
      panel.querySelector('[data-action="add-date-stamp"]')?.addEventListener('click', () => {
        addTextLayer({
          content: todayStamp,
          x: 0.78,
          y: 0.74,
          fontId: 'noto',
          fontSize: 22,
          color: '#FF8A3D',
          style: 'stamp',
          align: 'right',
        });
      });
      panel.querySelector('[data-action="add-loc-tag"]')?.addEventListener('click', () => {
        addTextLayer({
          content: `📍 ${draft.location || '여행의 어느 날'}`,
          x: 0.5,
          y: 0.08,
          fontId: 'gowun',
          fontSize: 24,
          style: 'tape',
        });
      });
      panel.querySelectorAll('[data-select-text]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.selected = { type: 'text', id: btn.dataset.selectText };
          syncOverlayLayer();
          renderControlsPanel();
        });
      });

      if (selText) {
        panel.querySelector('#text-content-input')?.addEventListener('input', (e) => {
          selText.content = e.target.value;
          syncOverlayLayer();
        });
        panel.querySelectorAll('[data-text-font]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.textFont;
            if (isFeatureLocked('font', id)) {
              const f = FONTS.find((x) => x.id === id);
              callbacks.onOpenStore?.('plus', `'${f?.name || '프리미엄'}' 폰트`);
              return;
            }
            selText.fontId = id;
            syncOverlayLayer();
            renderControlsPanel();
          });
        });
        panel.querySelectorAll('[data-text-style]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selText.style = btn.dataset.textStyle;
            if (selText.style === 'stamp') selText.color = '#FF8A3D';
            syncOverlayLayer();
            renderControlsPanel();
          });
        });
        panel.querySelectorAll('[data-text-color]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selText.color = btn.dataset.textColor;
            syncOverlayLayer();
            renderControlsPanel();
          });
        });
        panel.querySelectorAll('[data-text-range]').forEach((input) => {
          input.addEventListener('input', () => {
            const key = input.dataset.textRange;
            selText[key] = Number(input.value);
            input.nextElementSibling.textContent = key === 'rotation' ? `${input.value}°` : input.value;
            syncOverlayLayer();
          });
        });
        panel.querySelector('[data-action="del-selected-text"]')?.addEventListener('click', () => {
          removeLayer('text', selText.id);
        });
      }
      return;
    }

    if (ui.activeTab === 'sticker') {
      const selSticker = ui.selected?.type === 'sticker' ? getSelectedItem() : null;
      const catStickers = STICKERS.filter((s) => s.category === ui.stickerCategory);

      panel.innerHTML = `
        <div class="ctrl-group">
          <div class="chip-row">
            ${STICKER_CATEGORIES.map(
              (c) => `
                <button class="chip-btn ${ui.stickerCategory === c.id ? 'active' : ''}" data-stk-cat="${c.id}">
                  ${escapeHtml(c.name)}
                </button>`
            ).join('')}
          </div>
          <div class="sticker-picker-grid">
            ${catStickers
              .map((s) => {
                const locked = isFeatureLocked('sticker', s.id);
                return `
                  <button class="sticker-tile ${locked ? 'is-locked' : ''}" data-add-sticker="${s.id}" title="${escapeHtml(s.name)}">
                    ${locked ? '<span class="pro-tag">PRO</span>' : ''}
                    <img src="${svgToDataUrl(s.svg)}" alt="${escapeHtml(s.name)}" />
                    <span>${escapeHtml(s.name)}</span>
                  </button>`;
              })
              .join('')}
          </div>
        </div>

        ${
          selSticker
            ? `
            <div class="ctrl-group selected-box">
              <div class="ctrl-label-row">
                <span class="ctrl-label">선택한 스티커 조절</span>
                <button class="text-danger-btn" data-action="del-selected-stk">삭제</button>
              </div>
              <div class="slider-row">
                <label>크기</label>
                <input type="range" min="40" max="180" value="${Math.round((selSticker.scale || 1) * 100)}" data-stk-range="scale" />
                <span>${Math.round((selSticker.scale || 1) * 100)}%</span>
              </div>
              <div class="slider-row">
                <label>회전</label>
                <input type="range" min="-180" max="180" value="${Math.round(selSticker.rotation || 0)}" data-stk-range="rotation" />
                <span>${Math.round(selSticker.rotation || 0)}°</span>
              </div>
            </div>
          `
            : `<div class="empty-panel-tip">스티커를 탭하면 바로 붙어요. 붙인 뒤 자유롭게 드래그해 꾸며보세요!</div>`
        }
      `;

      panel.querySelectorAll('[data-stk-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.stickerCategory = btn.dataset.stkCat;
          renderControlsPanel();
        });
      });
      panel.querySelectorAll('[data-add-sticker]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.addSticker;
          if (isFeatureLocked('sticker', id)) {
            const s = STICKERS.find((x) => x.id === id);
            callbacks.onOpenStore?.('plus', `'${s?.name || '프리미엄'}' 스티커`);
            return;
          }
          addStickerLayer(id);
        });
      });
      if (selSticker) {
        panel.querySelectorAll('[data-stk-range]').forEach((input) => {
          input.addEventListener('input', () => {
            const key = input.dataset.stkRange;
            const val = Number(input.value);
            if (key === 'scale') {
              selSticker.scale = val / 100;
              input.nextElementSibling.textContent = `${val}%`;
            } else {
              selSticker.rotation = val;
              input.nextElementSibling.textContent = `${val}°`;
            }
            syncOverlayLayer();
          });
        });
        panel.querySelector('[data-action="del-selected-stk"]')?.addEventListener('click', () => {
          removeLayer('sticker', selSticker.id);
        });
      }
      return;
    }

    if (ui.activeTab === 'tone') {
      const adj = draft.edit.adjustments || {};
      panel.innerHTML = `
        <div class="ctrl-group">
          <div class="tone-intro">
            <span>RAW 원본의 결을 살리면서 살짝만 빛과 색감을 정돈합니다.</span>
            <button class="btn btn-soft btn-sm" data-action="auto-enhance">
              <span class="ico-sm">${icons.wand}</span>
              <span>원터치 자동 보정 ${isFeatureLocked('autoEnhance') ? '<em class="inline-pro">PRO</em>' : ''}</span>
            </button>
          </div>
        </div>

        <div class="ctrl-group">
          <div class="ctrl-label">라이트 필름 톤</div>
          <div class="preset-grid">
            ${FILM_PRESETS.map((p) => {
              const locked = isFeatureLocked('film', p.id);
              return `
                <button class="preset-btn ${draft.edit.filmPreset === p.id ? 'active' : ''} ${locked ? 'is-locked' : ''}" data-set-film="${p.id}">
                  <span>${escapeHtml(p.name)}</span>
                  ${locked ? '<em class="inline-pro">PRO</em>' : ''}
                </button>`;
            }).join('')}
          </div>
        </div>

        <div class="ctrl-group">
          <div class="ctrl-label-row">
            <span class="ctrl-label">미세 조절 (5가지 핵심)</span>
            <button class="link-btn" data-action="reset-tone">원본으로 초기화</button>
          </div>
          <div class="slider-row">
            <label>밝기 · 노출</label>
            <input type="range" min="-25" max="25" value="${adj.exposure || 0}" data-adj="exposure" />
            <span>${adj.exposure || 0}</span>
          </div>
          <div class="slider-row">
            <label>대비</label>
            <input type="range" min="-25" max="25" value="${adj.contrast || 0}" data-adj="contrast" />
            <span>${adj.contrast || 0}</span>
          </div>
          <div class="slider-row">
            <label>색온도</label>
            <input type="range" min="-25" max="30" value="${adj.warmth || 0}" data-adj="warmth" />
            <span>${adj.warmth || 0}</span>
          </div>
          <div class="slider-row">
            <label>채도</label>
            <input type="range" min="-100" max="35" value="${adj.saturation || 0}" data-adj="saturation" />
            <span>${adj.saturation || 0}</span>
          </div>
          <div class="slider-row">
            <label>필름 입자</label>
            <input type="range" min="0" max="30" value="${adj.grain || 0}" data-adj="grain" />
            <span>${adj.grain || 0}</span>
          </div>
          <label class="toggle-row">
            <span>은은한 주변부 비네팅</span>
            <input type="checkbox" ${adj.vignette ? 'checked' : ''} data-adj-check="vignette" />
          </label>
        </div>
      `;

      panel.querySelector('[data-action="auto-enhance"]')?.addEventListener('click', () => {
        if (isFeatureLocked('autoEnhance')) {
          callbacks.onOpenStore?.('plus', '원터치 자동 보정');
          return;
        }
        applyAutoEnhance();
      });
      panel.querySelector('[data-action="reset-tone"]')?.addEventListener('click', () => {
        draft.edit.filmPreset = 'original';
        draft.edit.adjustments = { exposure: 0, contrast: 0, warmth: 0, saturation: 0, grain: 0, vignette: false };
        paintBaseCanvas();
        renderControlsPanel();
      });
      panel.querySelectorAll('[data-set-film]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.setFilm;
          const found = FILM_PRESETS.find((p) => p.id === id);
          if (!found) return;
          if (isFeatureLocked('film', id)) {
            callbacks.onOpenStore?.('plus', `'${found.name}' 필름 톤`);
            return;
          }
          draft.edit.filmPreset = found.id;
          draft.edit.adjustments = { ...found.values };
          paintBaseCanvas();
          renderControlsPanel();
        });
      });
      panel.querySelectorAll('[data-adj]').forEach((input) => {
        input.addEventListener('input', () => {
          draft.edit.filmPreset = 'custom';
          draft.edit.adjustments[input.dataset.adj] = Number(input.value);
          input.nextElementSibling.textContent = input.value;
          paintBaseCanvas();
        });
      });
      panel.querySelector('[data-adj-check="vignette"]')?.addEventListener('change', (e) => {
        draft.edit.adjustments.vignette = e.target.checked;
        paintBaseCanvas();
      });
      return;
    }

    // Meta / Diary info + Patent C (Integrity Seal & AES-256 Secret Vault) tab
    const hasPatC = hasProduct('patent-c');
    const isVaultLocked = Boolean(draft.vault?.encrypted);
    panel.innerHTML = `
      <div class="ctrl-group">
        <label class="field-label">
          <span>추억 제목</span>
          <input type="text" class="diary-input" id="meta-title" value="${escapeHtml(draft.title || '')}" placeholder="예: 애월 해안도로의 금빛 노을" />
        </label>
        <label class="field-label">
          <span>여행 앨범</span>
          <select class="diary-input" id="meta-album">
            ${albums
              .map(
                (a) =>
                  `<option value="${escapeHtml(a.id)}" ${draft.albumId === a.id ? 'selected' : ''}>${escapeHtml(a.emoji || '📒')} ${escapeHtml(a.name)}</option>`
              )
              .join('')}
          </select>
        </label>
        <div class="two-col">
          <label class="field-label">
            <span>장소</span>
            <input type="text" class="diary-input" id="meta-location" value="${escapeHtml(draft.location || '')}" placeholder="예: 제주 애월" />
          </label>
          <label class="field-label">
            <span>날짜</span>
            <input type="date" class="diary-input" id="meta-date" value="${escapeHtml(draft.date || '')}" />
          </label>
        </div>
        <label class="field-label">
          <span>사진 뒷면 일기 메모 ${isVaultLocked ? '<em class="inline-pro">🔒 AES-256 잠김</em>' : ''}</span>
          <textarea class="diary-textarea" id="meta-note" rows="4" ${isVaultLocked ? 'disabled' : ''} placeholder="그날의 바람, 기분, 함께했던 사람들을 자유롭게 기록해 두세요.">${
            isVaultLocked ? '비밀번호로 암호화된 상태입니다. 아래에서 잠금을 해제하면 수정할 수 있어요.' : escapeHtml(draft.note || '')
          }</textarea>
        </label>
      </div>

      <div class="ctrl-group">
        <div class="patent-action-box">
          <div class="patent-action-text">
            <strong>🛡️ 특허 C · 무결성 서명 & 비밀 일기 볼트</strong>
            <span>원본+텍스트 SHA-256 서명을 발급하거나, 일기 메모를 AES-256 비밀번호로 암호화합니다.</span>
          </div>

          <button class="btn ${hasPatC ? 'btn-soft' : 'btn-pro'} btn-sm btn-full" data-action="patent-c-seal">
            <span>${
              draft.seal?.shortCode
                ? `서명 갱신 (${draft.seal.shortCode})`
                : hasPatC
                  ? 'SHA-256 원본 무결성 서명 발급'
                  : '특허 C · 암호화·서명 볼트 (₩9,900)'
            }</span>
          </button>

          ${
            isVaultLocked
              ? `<button class="btn btn-soft btn-sm btn-full" data-action="patent-c-clear-vault">암호화 잠금 해제 (일반 메모로)</button>`
              : `
                <div class="vault-encrypt-row">
                  <input type="password" class="diary-input" id="vault-encrypt-pw" placeholder="잠금 비밀번호 (4자 이상)" />
                  <button class="btn btn-soft btn-sm" data-action="patent-c-encrypt">🔒 잠그기</button>
                </div>
              `
          }
        </div>
      </div>
    `;

    panel.querySelector('#meta-title')?.addEventListener('input', (e) => (draft.title = e.target.value));
    panel.querySelector('#meta-album')?.addEventListener('change', (e) => (draft.albumId = e.target.value));
    panel.querySelector('#meta-location')?.addEventListener('input', (e) => (draft.location = e.target.value));
    panel.querySelector('#meta-date')?.addEventListener('change', (e) => (draft.date = e.target.value));
    panel.querySelector('#meta-note')?.addEventListener('input', (e) => (draft.note = e.target.value));

    panel.querySelector('[data-action="patent-c-seal"]')?.addEventListener('click', async () => {
      if (!hasProduct('patent-c')) {
        callbacks.onOpenStore?.('patent-c', 'SHA-256 무결성 서명 & 암호화 볼트 (특허 C · ₩9,900)');
        return;
      }
      draft.seal = await createMemorySeal(draft);
      renderControlsPanel();
      callbacks.onToast(`SHA-256 서명 발급 완료 (${draft.seal.shortCode}) 🛡️`);
    });

    panel.querySelector('[data-action="patent-c-encrypt"]')?.addEventListener('click', async () => {
      if (!hasProduct('patent-c')) {
        callbacks.onOpenStore?.('patent-c', 'AES-256 비밀 일기 암호화 (특허 C · ₩9,900)');
        return;
      }
      const pw = panel.querySelector('#vault-encrypt-pw')?.value || '';
      if (!draft.note?.trim()) {
        callbacks.onToast('먼저 암호화할 일기 메모를 입력해 주세요.');
        return;
      }
      try {
        draft.vault = await encryptSecretNote(draft.note, pw);
        draft.note = '';
        renderControlsPanel();
        callbacks.onToast('일기 메모를 AES-256-GCM으로 안전하게 암호화했어요 🔒');
      } catch (err) {
        callbacks.onToast(err.message);
      }
    });

    panel.querySelector('[data-action="patent-c-clear-vault"]')?.addEventListener('click', () => {
      draft.vault = null;
      renderControlsPanel();
      callbacks.onToast('암호화 잠금을 해제했습니다.');
    });
  }

  function updateStageAspect() {
    const stage = container.querySelector('#editor-stage-frame');
    if (!stage) return;
    const r = getCurrentRatio();
    stage.style.aspectRatio = `${r.width} / ${r.height}`;
  }

  container.innerHTML = `
    <div class="editor-shell">
      <header class="editor-topbar">
        <button class="btn btn-ghost" data-action="cancel-edit">
          <span class="ico">${icons.back}</span>
          <span>갤러리</span>
        </button>
        <div class="editor-top-title">
          <strong>추억 꾸미기 스튜디오</strong>
        </div>
        <div class="editor-top-actions">
          <button class="btn btn-soft btn-sm" id="btn-compare-orig" title="원본 사진과 비교">
            <span class="ico-sm">${icons.eye}</span>
            <span>원본</span>
          </button>
          <button class="btn btn-pro btn-sm" data-action="export-draft-smart-png" title="특허 A: 레이어가 내장된 살아있는 Smart PNG 저장">
            <span class="ico-sm">${icons.layers}</span>
            <span>Smart PNG</span>
          </button>
          <button class="btn btn-soft btn-sm" data-action="export-draft-png" title="PNG 이미지로 저장">
            <span class="ico-sm">${icons.download}</span>
            <span>${isProUser() ? '2x PNG' : 'PNG'}</span>
          </button>
          <button class="btn btn-primary btn-sm" id="btn-save-memory">
            <span class="ico-sm">${icons.check}</span>
            <span>소장하기</span>
          </button>
        </div>
      </header>

      <div class="editor-workspace">
        <div class="editor-stage-area">
          <div class="stage-frame" id="editor-stage-frame">
            <canvas id="editor-base-canvas"></canvas>
            <div class="stage-overlay" id="editor-overlay-layer"></div>
          </div>
          <p class="stage-tip">텍스트와 스티커를 손가락이나 마우스로 끌어 원하는 여백에 놓아보세요</p>
        </div>

        <aside class="editor-sidebar">
          <div class="editor-tabs" role="tablist">
            <button class="editor-tab active" data-editor-tab="frame">
              <span class="ico-sm">${icons.frame}</span>
              <span>배경·프레임</span>
            </button>
            <button class="editor-tab" data-editor-tab="text">
              <span class="ico-sm">${icons.type}</span>
              <span>텍스트</span>
            </button>
            <button class="editor-tab" data-editor-tab="sticker">
              <span class="ico-sm">${icons.sparkle}</span>
              <span>스티커</span>
            </button>
            <button class="editor-tab" data-editor-tab="tone">
              <span class="ico-sm">${icons.sliders}</span>
              <span>라이트 보정</span>
            </button>
            <button class="editor-tab" data-editor-tab="meta">
              <span class="ico-sm">${icons.book}</span>
              <span>기록 정보</span>
            </button>
          </div>
          <div class="editor-panel-body" id="editor-panel-body"></div>
        </aside>
      </div>
    </div>
  `;

  // Stage deselection when clicking empty area
  container.querySelector('#editor-overlay-layer')?.addEventListener('pointerdown', (e) => {
    if (e.target.id === 'editor-overlay-layer' && ui.selected) {
      ui.selected = null;
      syncOverlayLayer();
      renderControlsPanel();
    }
  });

  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('resize', syncOverlayLayer);

  container.querySelectorAll('[data-editor-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.activeTab = btn.dataset.editorTab;
      renderControlsPanel();
    });
  });

  const compareBtn = container.querySelector('#btn-compare-orig');
  compareBtn?.addEventListener('click', () => {
    ui.showOriginal = !ui.showOriginal;
    compareBtn.classList.toggle('active', ui.showOriginal);
    paintBaseCanvas();
    syncOverlayLayer();
  });

  container.querySelector('[data-action="cancel-edit"]')?.addEventListener('click', () => {
    cleanup();
    callbacks.onCancel();
  });

  container.querySelector('[data-action="export-draft-smart-png"]')?.addEventListener('click', () => {
    callbacks.onExportSmartPng?.(draft);
  });

  container.querySelector('[data-action="export-draft-png"]')?.addEventListener('click', () => {
    callbacks.onExportPng(draft);
  });

  const saveBtn = container.querySelector('#btn-save-memory');
  saveBtn?.addEventListener('click', async () => {
    if (ui.saving) return;
    ui.saving = true;
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<span>저장 중...</span>`;
    try {
      await callbacks.onSave(draft);
      cleanup();
    } catch (err) {
      console.error(err);
      ui.saving = false;
      saveBtn.disabled = false;
      saveBtn.innerHTML = `<span class="ico-sm">${icons.check}</span><span>소장하기</span>`;
      callbacks.onToast('저장 중 오류가 발생했어요.');
    }
  });

  function cleanup() {
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    window.removeEventListener('resize', syncOverlayLayer);
  }

  updateStageAspect();
  renderControlsPanel();
  paintBaseCanvas();
  requestAnimationFrame(syncOverlayLayer);

  return cleanup;
}
