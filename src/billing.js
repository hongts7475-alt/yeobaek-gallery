// Modular Store & Individual Product Entitlements (원화 정찰가 · 통신판매업 신고 전 결제 차단)
// Products (부가세 포함 · 1회 단건 · 자동결제 없음):
// 1. patent-a : [특허 A] 살아있는 Smart PNG 결합 엔진 9,900원
// 2. patent-b : [특허 B] 여백·색감 자동 배치 엔진 9,900원
// 3. patent-c : [특허 C] 암호화·무결성 서명 볼트 9,900원
// 4. plus     : 여백 플러스 (Analog Pack) 4,900원

import { POLAR_CONFIG } from './polarConfig.js';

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
    tagline: '표준 PNG 파일 안에 원본 사진과 텍스트·스티커 레이어를 바이너리 내장',
    keyPrefix: 'YEOBAEK-PATA-',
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
    tagline: '사진의 주조색·색온도·피사체 밀도를 분석해 최적 여백과 스타일 자동 결합',
    keyPrefix: 'YEOBAEK-PATB-',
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
    tagline: '사진+텍스트 원본 증명(SHA-256) 및 비밀번호 잠금 비밀 일기(AES-256)',
    keyPrefix: 'YEOBAEK-PATC-',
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
    priceKrw: 4900,
    tagline: '모든 프레임·배경·폰트·스티커·필름 톤 + 2x 초고화질 무워터마크 저장',
    keyPrefix: 'YEOBAEK-PLUS-',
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

export function isPaymentsEnabled() {
  return Boolean(POLAR_CONFIG.paymentsEnabled);
}

export function isPolarConfigured() {
  return Boolean(POLAR_CONFIG.paymentsEnabled && POLAR_CONFIG.organizationId && POLAR_CONFIG.organizationId.trim());
}

export function getPolarApiBase() {
  return POLAR_CONFIG.sandbox ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh';
}

export function getProduct(productId) {
  return PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0];
}

export function getProductCheckoutUrl(productId) {
  if (!POLAR_CONFIG.paymentsEnabled) return '';
  return POLAR_CONFIG.products?.[productId]?.checkoutUrl?.trim() || '';
}

export function getEntitlementMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const lp = JSON.parse(legacy);
      if (lp?.tier === 'plus') {
        const migrated = {
          plus: {
            activatedAt: lp.activatedAt || new Date().toISOString(),
            method: lp.method || 'migrated',
            licenseKey: lp.licenseKey || null,
          },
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

export function activateProduct(
  productId,
  { method = 'demo', licenseKey = null, activationId = null, displayKey = null } = {}
) {
  const map = getEntitlementMap();
  map[productId] = {
    activatedAt: new Date().toISOString(),
    method,
    licenseKey,
    activationId,
    displayKey,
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

function inferProductIdFromKeyOrBenefit(keyNormalized, benefitId) {
  // 1. Exact Polar benefit_id mapping (highest priority)
  if (benefitId) {
    for (const [pid, cfg] of Object.entries(POLAR_CONFIG.products || {})) {
      if (cfg?.benefitId && cfg.benefitId.trim() === benefitId) {
        return pid;
      }
    }
  }
  // 2. Key prefix fallback (matches with or without separator after prefix)
  if (keyNormalized.startsWith('YEOBAEK-PATA')) return 'patent-a';
  if (keyNormalized.startsWith('YEOBAEK-PATB')) return 'patent-b';
  if (keyNormalized.startsWith('YEOBAEK-PATC')) return 'patent-c';
  if (keyNormalized.startsWith('YEOBAEK-PLUS') || keyNormalized === 'YEOBAEK-OPEN-2026') return 'plus';
  return null;
}

function getDeviceLabel() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad/i.test(ua)) return 'YEOBAEK iOS PWA';
  if (/Android/i.test(ua)) return 'YEOBAEK Android PWA';
  return 'YEOBAEK Web App';
}

/**
 * Verifies a license key via live Polar.sh Customer Portal API when configured,
 * or via local demo keys while Polar organizationId is not yet set.
 */
export async function verifyAndActivateLicenseKey(rawInput, fallbackProductId = null) {
  const key = String(rawInput || '').trim();
  if (!key) {
    throw new Error('라이선스 키를 입력해 주세요.');
  }
  const normalized = key.toUpperCase();

  // Always allow built-in founder demo keys when Polar is NOT yet configured
  if (!isPolarConfigured()) {
    for (const p of PRODUCTS) {
      if (normalized === p.demoKey) {
        activateProduct(p.id, { method: 'demo-key', licenseKey: normalized });
        return { productId: p.id, provider: 'demo', displayKey: normalized };
      }
    }
    const inferred = inferProductIdFromKeyOrBenefit(normalized, null);
    if (inferred && /^YEOBAEK-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalized)) {
      activateProduct(inferred, { method: 'demo-key', licenseKey: normalized });
      return { productId: inferred, provider: 'demo', displayKey: normalized };
    }
    throw new Error('유효한 체험·이용 코드를 입력해 주세요. (예: YEOBAEK-PATA-2026)');
  }

  // Live Polar.sh Customer Portal API verification (no backend server required!)
  const apiBase = getPolarApiBase();
  const orgId = POLAR_CONFIG.organizationId.trim();

  // Step 1: Try /activate first (works seamlessly when activation limits are configured),
  // fallback to /validate if activation isn't required or already active.
  let data = null;
  let activationId = null;

  const activateRes = await fetch(`${apiBase}/v1/customer-portal/license-keys/activate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key,
      organization_id: orgId,
      label: getDeviceLabel(),
    }),
  });

  if (activateRes.ok) {
    const actJson = await activateRes.json();
    activationId = actJson.id || null;
    data = actJson.license_key || actJson;
  } else {
    // Fallback to /validate (e.g. if benefit has no activation limit enabled)
    const valRes = await fetch(`${apiBase}/v1/customer-portal/license-keys/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key,
        organization_id: orgId,
      }),
    });
    if (!valRes.ok) {
      const errBody = await valRes.json().catch(() => ({}));
      const detail = errBody?.detail || errBody?.error_description || '';
      if (valRes.status === 404) {
        throw new Error('유효하지 않은 Polar 라이선스 키입니다. 키를 다시 확인해 주세요.');
      }
      if (valRes.status === 403 || String(detail).toLowerCase().includes('limit')) {
        throw new Error('이 라이선스 키의 최대 기기 활성화 횟수를 초과했습니다.');
      }
      throw new Error(detail ? `Polar 인증 실패: ${detail}` : `Polar 인증 실패 (HTTP ${valRes.status})`);
    }
    const valJson = await valRes.json();
    data = valJson.license_key || valJson;
  }

  if (!data || (data.status && data.status !== 'granted')) {
    throw new Error(`만료되었거나 비활성화된 라이선스 키입니다. (상태: ${data?.status || 'unknown'})`);
  }

  const productId =
    inferProductIdFromKeyOrBenefit(normalized, data.benefit_id) || fallbackProductId || 'plus';

  activateProduct(productId, {
    method: 'polar',
    licenseKey: data.display_key || key.slice(-8),
    activationId,
    displayKey: data.display_key || null,
  });

  return {
    productId,
    provider: 'polar',
    displayKey: data.display_key || key,
  };
}

export function startProductCheckout(productId) {
  if (!POLAR_CONFIG.paymentsEnabled) {
    return false;
  }
  const url = getProductCheckoutUrl(productId);
  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}