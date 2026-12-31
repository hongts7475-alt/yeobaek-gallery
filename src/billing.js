// Modular Store, Individual Product Entitlements & Checkout Adapter
// Products:
// 1. plus     : 여백 플러스 (꾸미기 팩) ₩3,900 (정가 ₩5,900)
// 2. patent-a : [특허 A] 살아있는 Smart PNG 결합 엔진 ₩9,900
// 3. patent-b : [특허 B] 여백·색감 자동 배치 엔진 ₩9,900
// 4. patent-c : [특허 C] 암호화·무결성 서명 볼트 ₩9,900

const STORAGE_KEY = 'yeobaek_entitlements_v2';
const LEGACY_KEY = 'yeobaek_entitlement_v1';

export const PRODUCTS = [
  {
    id: 'patent-a',
    code: 'PATENT A',
    badge: '특허 모듈 A',
    name: '살아있는 Smart PNG 결합 엔진',
    shortName: 'Smart PNG (A)',
    priceKrw: 9900,
    priceUsd: '$7.99',
    tagline: '표준 PNG 파일 안에 원본 사진과 텍스트·스티커 레이어를 바이너리 내장',
    checkoutUrl: '',
    demoKey: 'YEOBAEK-PATA-2026',
    perks: [
      '표준 PNG 내부 커스텀 청크(yBKc + CRC32)에 레이어·원본 직접 결합',
      '카톡·인스타·갤러리에 일반 사진처럼 그대로 공유 가능',
      'Smart PNG를 앱에 다시 불러오면 텍스트·스티커·원본 비교 즉시 복원',
    ],
  },
  {
    id: 'patent-b',
    code: 'PATENT B',
    badge: '특허 모듈 B',
    name: '여백·색감 자동 배치 엔진',
    shortName: '자동 배치 (B)',
    priceKrw: 9900,
    priceUsd: '$7.99',
    tagline: '사진의 주조색·색온도·피사체 밀도를 분석해 최적 여백과 스타일 자동 결합',
    checkoutUrl: '',
    demoKey: 'YEOBAEK-PATB-2026',
    perks: [
      '온디바이스 픽셀 분석으로 사진 주조색·밝기·색온도 자동 추출',
      '피사체 엣지 밀도가 낮은 여백 영역에 텍스트·스탬프 자동 배치',
      '사진 분위기에 어울리는 주변 배경·프레임·필름 톤 원클릭 매칭',
    ],
  },
  {
    id: 'patent-c',
    code: 'PATENT C',
    badge: '특허 모듈 C',
    name: '암호화·무결성 서명 볼트',
    shortName: '암호화 볼트 (C)',
    priceKrw: 9900,
    priceUsd: '$7.99',
    tagline: '사진+텍스트 원본 증명(SHA-256) 및 비밀번호 잠금 비밀 일기(AES-256)',
    checkoutUrl: '',
    demoKey: 'YEOBAEK-PATC-2026',
    perks: [
      'Web Crypto SHA-256 기반 원본 사진+텍스트 결합 무결성 서명 발급·검증',
      'AES-256-GCM + PBKDF2 비밀번호로 나만 읽는 비밀 일기 레이어 암호화',
      'Smart PNG 및 추억 패키지 백업 시에도 암호화·서명 상태 그대로 유지',
    ],
  },
  {
    id: 'plus',
    code: 'PLUS',
    badge: '감성 꾸미기 팩',
    name: '여백 플러스 (꾸미기 에셋 전체)',
    shortName: '여백 플러스',
    regularPriceKrw: 5900,
    priceKrw: 3900,
    priceUsd: '$3.99',
    tagline: '모든 프레임·배경·폰트·스티커·필름 톤 + 2x 초고화질 무워터마크 저장',
    checkoutUrl: '',
    demoKey: 'YEOBAEK-OPEN-2026',
    perks: [
      '감성 프레임 7종 & 노을·다이어리 배경 17종 전체 잠금 해제',
      '프리미엄 한글 폰트, 여행 스탬프·실링왁스 스티커 & 필름 톤 6종',
      '초고화질(2x) 무워터마크 PNG 저장 & 원터치 자동 보정',
    ],
  },
];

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

export function getProduct(productId) {
  return PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0];
}

export function getEntitlementMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
    // Migrate v1 plus entitlement cleanly if present
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const lp = JSON.parse(legacy);
      if (lp?.tier === 'plus') {
        const migrated = {
          plus: { activatedAt: lp.activatedAt || new Date().toISOString(), method: lp.method || 'migrated', licenseKey: lp.licenseKey || null },
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function hasProduct(productId) {
  return Boolean(getEntitlementMap()[productId]);
}

export function isProUser() {
  return hasProduct('plus');
}

export function getOwnedProductIds() {
  return Object.keys(getEntitlementMap());
}

export function isItemProOnly(category, id) {
  const allowSet = FREE_ALLOW[category];
  if (!allowSet) return false;
  return !allowSet.has(id);
}

export function isFeatureLocked(category, id) {
  if (category === 'patent-a' || category === 'patent-b' || category === 'patent-c') {
    return !hasProduct(category);
  }
  if (isProUser()) return false;
  if (category === 'autoEnhance' || category === 'packageExport' || category === 'hdExport') {
    return true;
  }
  return isItemProOnly(category, id);
}

export function activateProduct(productId, { method = 'demo', licenseKey = null } = {}) {
  const map = getEntitlementMap();
  map[productId] = {
    activatedAt: new Date().toISOString(),
    method,
    licenseKey,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  return map;
}

export function activateAllProductsForDemo() {
  const map = getEntitlementMap();
  const now = new Date().toISOString();
  for (const p of PRODUCTS) {
    map[p.id] = { activatedAt: now, method: 'demo-all', licenseKey: p.demoKey };
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  return map;
}

export function revokeProduct(productId) {
  const map = getEntitlementMap();
  delete map[productId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  return map;
}

export function resetAllEntitlements() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_KEY);
}

// Validates product-specific license keys (e.g. YEOBAEK-PATA-2026, YEOBAEK-PATB-2026, YEOBAEK-PATC-2026, YEOBAEK-OPEN-2026)
export function resolveLicenseKey(input) {
  const normalized = String(input || '').trim().toUpperCase();
  for (const p of PRODUCTS) {
    if (normalized === p.demoKey) {
      return { valid: true, productId: p.id, normalized };
    }
  }
  if (/^YEOBAEK-PATA-[A-Z0-9]{4}$/.test(normalized)) return { valid: true, productId: 'patent-a', normalized };
  if (/^YEOBAEK-PATB-[A-Z0-9]{4}$/.test(normalized)) return { valid: true, productId: 'patent-b', normalized };
  if (/^YEOBAEK-PATC-[A-Z0-9]{4}$/.test(normalized)) return { valid: true, productId: 'patent-c', normalized };
  if (/^YEOBAEK-PLUS-[A-Z0-9]{4}$/.test(normalized) || /^YEOBAEK-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalized)) {
    return { valid: true, productId: 'plus', normalized };
  }
  return { valid: false, productId: null, normalized };
}

export function startProductCheckout(productId) {
  const prod = getProduct(productId);
  if (prod?.checkoutUrl) {
    window.open(prod.checkoutUrl, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}
