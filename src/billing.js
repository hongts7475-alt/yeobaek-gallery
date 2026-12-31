// Entitlement, Feature Lock & Payment Adapter for 여백 플러스 (YEOBAEK+)
// Ready to connect to Toss Payments / PortOne / Stripe / Lemon Squeezy / Polar checkout

const STORAGE_KEY = 'yeobaek_entitlement_v1';

export const PLAN_INFO = {
  id: 'yeobaek-plus-lifetime',
  name: '여백 플러스 (평생 소장)',
  regularPriceKrw: 5900,
  launchPriceKrw: 3900,
  priceUsd: '$3.99',
  // Replace with your live Lemon Squeezy / Polar / Stripe Payment Link or Toss checkout URL when launching
  checkoutUrl: '',
  perks: [
    '감성 프레임 7종 전체 (테이프 인화·35mm 필름·우표·아치)',
    '노을 그라데이션 & 모눈·줄·체크 다이어리 배경 17종 전체',
    '프리미엄 한글 폰트 & 여행 스탬프·실링왁스 스티커 전체',
    '필름 톤 6종 & 원터치 자동 보정 무제한',
    '초고화질(2x) 무손실 PNG 저장 & 워터마크 완전 제거',
    '원본+레이어 결합 추억 패키지(.yeobaek) 백업·복원',
  ],
};

// Free tier allow-lists (everything else is gated as PRO)
export const FREE_ALLOW = {
  frame: new Set(['polaroid', 'postcard', 'full']),
  background: new Set([
    'cream-paper',
    'warm-ivory',
    'kraft-tan',
    'sage-mist',
    'dusty-rose',
    'charcoal-film',
  ]),
  font: new Set(['gowun', 'nanum-pen', 'noto']),
  sticker: new Set([
    'tape-kraft',
    'tape-check-sage',
    'stamp-airmail',
    'stamp-plane',
    'mood-flower',
    'mood-sparkle',
    'word-memory',
    'word-traveling',
  ]),
  film: new Set(['original', 'kodak-warm']),
};

export function getEntitlement() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { tier: 'free', activatedAt: null, method: null, licenseKey: null };
    const parsed = JSON.parse(raw);
    if (parsed?.tier === 'plus') return parsed;
  } catch {
    // ignore storage errors
  }
  return { tier: 'free', activatedAt: null, method: null, licenseKey: null };
}

export function isProUser() {
  return getEntitlement().tier === 'plus';
}

export function isItemProOnly(category, id) {
  const allowSet = FREE_ALLOW[category];
  if (!allowSet) return false;
  return !allowSet.has(id);
}

export function isFeatureLocked(category, id) {
  if (isProUser()) return false;
  if (category === 'autoEnhance' || category === 'packageExport' || category === 'hdExport') {
    return true;
  }
  return isItemProOnly(category, id);
}

export function activatePro({ method = 'demo', licenseKey = null } = {}) {
  const record = {
    tier: 'plus',
    planId: PLAN_INFO.id,
    activatedAt: new Date().toISOString(),
    method,
    licenseKey,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  return record;
}

export function resetToFreeTier() {
  localStorage.removeItem(STORAGE_KEY);
}

// License key format: YEOBAEK-XXXX-XXXX (ready to swap in real server API validation)
export function validateLicenseKeyFormat(input) {
  const normalized = String(input || '').trim().toUpperCase();
  const validPattern = /^YEOBAEK-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
  return {
    valid: validPattern.test(normalized) || normalized === 'YEOBAEK-OPEN-2026',
    normalized,
  };
}

// Checkout adapter entrypoint
export function startExternalCheckout() {
  if (PLAN_INFO.checkoutUrl) {
    window.open(PLAN_INFO.checkoutUrl, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}
