// Light Camera: Simple, helpful capture aids (Rule of Thirds grid, Horizon Level Guide, EV exposure, 3s timer, live film tone)
import { icons } from '../icons.js';
import { FILM_PRESETS } from '../presets.js';
import { buildPhotoFilterCss } from '../renderer.js';

export function mountCameraView(container, callbacks) {
  let stream = null;
  let facingMode = 'environment';
  let showGrid = true;
  let showLevel = true;
  let timerSec = 0; // 0 or 3
  let ev = 0; // -15 .. +15
  let selectedPresetId = 'original';
  let tiltDeg = 0;
  let countdown = 0;
  let countdownTimer = null;
  let cameraError = '';

  function getSelectedPreset() {
    return FILM_PRESETS.find((p) => p.id === selectedPresetId) || FILM_PRESETS[0];
  }

  function updateVideoFilter() {
    const video = container.querySelector('#cam-video');
    if (!video) return;
    const preset = getSelectedPreset();
    const adj = {
      ...preset.values,
      exposure: (preset.values.exposure || 0) + ev,
    };
    video.style.filter = buildPhotoFilterCss(adj);
  }

  function onDeviceOrientation(e) {
    if (typeof e.gamma === 'number' && !Number.isNaN(e.gamma)) {
      tiltDeg = Math.max(-25, Math.min(25, e.gamma));
      const bar = container.querySelector('#horizon-bar');
      if (bar) {
        bar.style.transform = `translate(-50%, -50%) rotate(${-tiltDeg.toFixed(1)}deg)`;
        bar.classList.toggle('is-level', Math.abs(tiltDeg) <= 1.8);
      }
    }
  }

  async function startCamera() {
    stopStream();
    cameraError = '';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      cameraError = '이 브라우저에서는 카메라에 접근할 수 없어요. 아래에서 사진을 불러오거나 샘플로 체험해 보세요.';
      renderView();
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      });
      const video = container.querySelector('#cam-video');
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => {});
        updateVideoFilter();
      }
    } catch (err) {
      cameraError = '카메라가 연결되어 있지 않거나 권한이 허용되지 않았어요. 기기 사진 불러오기로 바로 꾸밀 수 있어요.';
      renderView();
    }
  }

  function stopStream() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
  }

  function triggerShutter() {
    const video = container.querySelector('#cam-video');
    if (!video || !video.videoWidth) return;

    if (timerSec > 0 && countdown === 0) {
      countdown = timerSec;
      updateCountdownBadge();
      countdownTimer = setInterval(() => {
        countdown -= 1;
        updateCountdownBadge();
        if (countdown <= 0) {
          clearInterval(countdownTimer);
          countdownTimer = null;
          captureFrame(video);
        }
      }, 1000);
      return;
    }
    captureFrame(video);
  }

  function updateCountdownBadge() {
    const badge = container.querySelector('#cam-countdown');
    if (!badge) return;
    badge.textContent = countdown > 0 ? String(countdown) : '';
    badge.classList.toggle('show', countdown > 0);
  }

  function captureFrame(video) {
    // Capture clean RAW frame without baking filter permanently — filter is handed off non-destructively!
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Subtle flash
    const flash = container.querySelector('#cam-flash');
    flash?.classList.add('flash-now');

    const rawDataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const preset = getSelectedPreset();
    const initialAdjustments = {
      ...preset.values,
      exposure: (preset.values.exposure || 0) + ev,
    };

    setTimeout(() => {
      cleanup();
      callbacks.onCaptured(rawDataUrl, selectedPresetId, initialAdjustments);
    }, 180);
  }

  function renderView() {
    container.innerHTML = `
      <div class="camera-shell">
        <header class="camera-topbar">
          <button class="cam-pill-btn" data-action="close-camera">
            <span class="ico-sm">${icons.back}</span>
            <span>닫기</span>
          </button>
          <div class="camera-aids">
            <button class="cam-pill-btn ${showGrid ? 'active' : ''}" data-action="toggle-grid" title="3분할 구도 그리드">
              <span class="ico-sm">${icons.grid}</span>
              <span>구도선</span>
            </button>
            <button class="cam-pill-btn ${showLevel ? 'active' : ''}" data-action="toggle-level" title="수평 가이드라인">
              <span>━ 수평</span>
            </button>
            <button class="cam-pill-btn ${timerSec ? 'active' : ''}" data-action="toggle-timer" title="3초 타이머">
              <span class="ico-sm">${icons.timer}</span>
              <span>${timerSec ? '3초' : 'OFF'}</span>
            </button>
          </div>
        </header>

        <div class="camera-viewport">
          ${
            cameraError
              ? `
                <div class="camera-fallback">
                  <div class="fallback-icon">${icons.camera}</div>
                  <h3>라이트 카메라 안내</h3>
                  <p>${cameraError}</p>
                  <div class="fallback-actions">
                    <button class="btn btn-primary" data-action="pick-local-photo">
                      <span class="ico">${icons.upload}</span>
                      <span>기기에서 사진 불러오기</span>
                    </button>
                    <button class="btn btn-soft" data-action="retry-camera">
                      <span class="ico">${icons.rotate}</span>
                      <span>카메라 다시 연결</span>
                    </button>
                  </div>
                </div>
              `
              : `
                <video id="cam-video" playsinline autoplay muted class="${facingMode === 'user' ? 'is-mirrored' : ''}"></video>
                ${
                  showGrid
                    ? `<div class="cam-grid-overlay" aria-hidden="true">
                         <span class="v1"></span><span class="v2"></span>
                         <span class="h1"></span><span class="h2"></span>
                       </div>`
                    : ''
                }
                ${
                  showLevel
                    ? `<div class="cam-level-overlay" aria-hidden="true">
                         <div class="horizon-ref"></div>
                         <div class="horizon-bar is-level" id="horizon-bar"></div>
                       </div>`
                    : ''
                }
                <div class="cam-countdown" id="cam-countdown"></div>
                <div class="cam-flash" id="cam-flash"></div>
              `
          }
        </div>

        <footer class="camera-bottom">
          <div class="cam-ev-row">
            <span>노출 EV</span>
            <input type="range" min="-15" max="15" value="${ev}" id="cam-ev-slider" />
            <span id="cam-ev-val">${ev > 0 ? '+' : ''}${(ev / 10).toFixed(1)}</span>
          </div>

          <div class="cam-tone-strip">
            ${FILM_PRESETS.map(
              (p) => `
                <button class="cam-tone-chip ${selectedPresetId === p.id ? 'active' : ''}" data-cam-tone="${p.id}">
                  ${p.name}
                </button>`
            ).join('')}
          </div>

          <div class="cam-shutter-bar">
            <button class="cam-side-btn" data-action="pick-local-photo" title="앨범에서 사진 불러오기">
              <span class="ico">${icons.upload}</span>
              <span>불러오기</span>
            </button>
            <button class="shutter-btn" data-action="capture" ${cameraError ? 'disabled' : ''} aria-label="촬영하기">
              <span class="shutter-inner"></span>
            </button>
            <button class="cam-side-btn" data-action="flip-camera" title="전면/후면 전환">
              <span class="ico">${icons.flipCamera}</span>
              <span>전환</span>
            </button>
          </div>
          <input type="file" id="cam-file-input" accept="image/*" hidden />
        </footer>
      </div>
    `;

    // Re-attach stream if active
    const video = container.querySelector('#cam-video');
    if (video && stream) {
      video.srcObject = stream;
      video.play().catch(() => {});
      updateVideoFilter();
    }

    container.querySelector('[data-action="close-camera"]')?.addEventListener('click', () => {
      cleanup();
      callbacks.onCancel();
    });
    container.querySelector('[data-action="toggle-grid"]')?.addEventListener('click', () => {
      showGrid = !showGrid;
      renderView();
    });
    container.querySelector('[data-action="toggle-level"]')?.addEventListener('click', () => {
      showLevel = !showLevel;
      renderView();
    });
    container.querySelector('[data-action="toggle-timer"]')?.addEventListener('click', () => {
      timerSec = timerSec === 0 ? 3 : 0;
      renderView();
    });
    container.querySelector('[data-action="flip-camera"]')?.addEventListener('click', () => {
      facingMode = facingMode === 'environment' ? 'user' : 'environment';
      startCamera();
    });
    container.querySelector('[data-action="retry-camera"]')?.addEventListener('click', startCamera);
    container.querySelector('[data-action="capture"]')?.addEventListener('click', triggerShutter);

    const fileInput = container.querySelector('#cam-file-input');
    container.querySelectorAll('[data-action="pick-local-photo"]').forEach((btn) => {
      btn.addEventListener('click', () => fileInput?.click());
    });
    fileInput?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) {
        cleanup();
        callbacks.onPickFile(f);
      }
    });

    const evSlider = container.querySelector('#cam-ev-slider');
    const evVal = container.querySelector('#cam-ev-val');
    evSlider?.addEventListener('input', () => {
      ev = Number(evSlider.value);
      if (evVal) evVal.textContent = `${ev > 0 ? '+' : ''}${(ev / 10).toFixed(1)}`;
      updateVideoFilter();
    });

    container.querySelectorAll('[data-cam-tone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPresetId = btn.dataset.camTone;
        container.querySelectorAll('[data-cam-tone]').forEach((b) =>
          b.classList.toggle('active', b.dataset.camTone === selectedPresetId)
        );
        updateVideoFilter();
      });
    });
  }

  function cleanup() {
    if (countdownTimer) clearInterval(countdownTimer);
    stopStream();
    window.removeEventListener('deviceorientation', onDeviceOrientation);
  }

  window.addEventListener('deviceorientation', onDeviceOrientation);
  renderView();
  startCamera();

  return cleanup;
}
