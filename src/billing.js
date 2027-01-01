// 여백 (YEOBAEK) 듀얼 결제·서버 라이선스 검증·무결성 보호 모듈 (v3.0)
// - 국내(KRW 정찰가): compass-ai.biz PortOne V2 서버 검증 (/api/village/code/redeem, /verify · HMAC proofToken · 최대 3대)
// - 해외(USD Polar.sh): Polar Customer Portal API (/activate 엄격 처리 · 403 한도초과 폴백 버그 원천 차단 · benefitId 매핑)
// - 보안 강화: 데모 키 자동 해제·정규식 우회·평문 localStorage 수동 주입 차단

import { BILLING_CONFIG, POLAR_CONFIG } from './polarConfig.js';

const STORAGE_KEY = 'yeobaek_entitlements_v3';
const LEGACY_KEYS = ['yeobaek_entitlements_v2', 'yeobaek_entitlement_v1'];
const DEVICE_ID_KEY = 'yeobaek_device_id_v1';

// 국내 포트원 V2 발급 코드 접두사 (live_source/village/village_api.py 와 100% 일치)
const DOMESTIC_PREFIX_TO_PRODUCT = {
  YBANALOG: 'plus',
  YBPNG: 'patent-a',
  YBLAYOUT: 'patent-b',
  YBVAULT: 'patent-c',
};

export const PRODUCTS = [
  {
    id: 'patent-a',
    skuId: 'yeobaek_smart_png',
    code: 'PATENT A',
    badge: '특허 모듈 A',
    name: '살아있는 Smart PNG 결합 엔진',
    shortName: 'Smart PNG (A)',
    priceKrw: 9900,
    priceUsd: '$7.99',
    domesticPrefix: 'YBPNG',
    polarPrefix: 'YEOBAEK-PATA',
    tagline: '표준 PNG 파일 안에 원본 사진과 텍스트·스티커 레이어를 바이너리 내장',
    perks: [
      '표준 PNG 내부 커스텀 청크(yBKc + CRC32)에 레이어·원본 직접 결합',
      '카톡·인스타·갤러리에 일반 사진처럼 그대로 공유 가능',
      'Smart PNG를 앱에 다시 불러오면 텍스트·스티커·원본 비교 즉시 복원',
    ],
  },
  {
    id: 'patent-b',
    skuId: 'yeobaek_auto_layout',
    code: 'PATENT B',
    badge: '특허 모듈 B',
    name: '여백·색감 자동 배치 엔진',
    shortName: '자동 배치 (B)',
    priceKrw: 9900,
    priceUsd: '$7.99',
    domesticPrefix: 'YBLAYOUT',
    polarPrefix: 'YEOBAEK-PATB',
    tagline: '사진의 주조색·색온도·피사체 밀도를 분석해 최적 여백과 스타일 자동 결합',
    perks: [
      '온디바이스 픽셀 분석으로 사진 주조색·밝기·색온도 자동 추출',
      '피사체 엣지 밀도가 낮은 여백 영역에 텍스트·스탬프 자동 배치',
      '사진 분위기에 어울리는 주변 배경·프레임·필름 톤 원클릭 매칭',
    ],
  },
  {
    id: 'patent-c',
    skuId: 'yeobaek_crypto_vault',
    code: 'PATENT C',
    badge: '특허 모듈 C',
    name: '암호화·무결성 서명 볼트',
    shortName: '암호화 볼트 (C)',
    priceKrw: 9900,
    priceUsd: '$7.99',
    domesticPrefix: 'YBVAULT',
    polarPrefix: 'YEOBAEK-PATC',
    tagline: '사진+텍스트 원본 증명(SHA-256) 및 비밀번호 잠금 비밀 일기(AES-256)',
    perks: [
      'Web Crypto SHA-256 기반 원본 사진+텍스트 결합 무결성 서명 발급·검증',
      'AES-256-GCM + PBKDF2 비밀번호로 나만 읽는 비밀 일기 레이어 암호화',
      'Smart PNG 및 추억 패키지 백업 시에도 암호화·서명 상태 그대로 유지',
    ],
  },
  {
    id: 'plus',
    skuId: 'yeobaek_analog_pack',
    code: 'PLUS',
    badge: '감성 꾸미기 팩',
    name: '여백 플러스 (Analog Pack 전체)',
    shortName: '여백 플러스',
    priceKrw: 4900,
    priceUsd: '$3.99',
    domesticPrefix: 'YBANALOG',
    polarPrefix: 'YEOBAEK-PLUS',
    tagline: '모든 프레임·배경·폰트·스티커·필름 톤 + 2x 초고화질 무워터마크 저장',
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

// 브라우저 기기별 고유 ID (최대 3대 기기 제한 식별용 · 개인정보 비수집)
export function getDeviceId() {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 16 && existing.length <= 100) {
      return existing;
    }
    let id = '';
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      id = `yb-${crypto.randomUUID()}`;
    } else {
      const rand = Array.from({ length: 24 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
      id = `yb-${Date.now().toString(36)}-${rand}`;
    }
    localStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  } catch {
    return 'yb-ephemeral-device-00000000';
  }
}

// 클라이언트 기기 결속 무결성 다이제스트 (단순 localStorage 수동 JSON 주입 차단)
function computeDeviceBindingDigest(deviceId, productId, provider, proofOrActivation, issuedAt) {
  const material = `YBK3|${deviceId}|${productId}|${provider}|${proofOrActivation}|${issuedAt}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < material.length; i += 1) {
    const c = material.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (c + i) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function isEntryStructurallyValid(productId, entry, deviceId) {
  if (!entry || typeof entry !== 'object') return false;
  const provider = entry.provider;
  if (provider !== 'compass-portone' && provider !== 'polar') return false;

  // 서버 발급 증빙 필수 (무증빙·데모 주입 원천 거부)
  const proofOrAct =
    provider === 'compass-portone'
      ? String(entry.proofToken || '')
      : String(entry.activationId || entry.polarKeyId || '');
  if (proofOrAct.length < 12) return false;

  if (provider === 'compass-portone' && !proofOrAct.includes('.')) return false;

  if (entry.expiresAt && Number(entry.expiresAt) > 0 && Date.now() >= Number(entry.expiresAt)) {
    return false;
  }

  const expectedSig = computeDeviceBindingDigest(
    deviceId,
    productId,
    provider,
    proofOrAct,
    entry.activatedAt || ''
  );
  return entry.sig === expectedSig;
}

function maskKey(raw) {
  const s = String(raw || '').trim();
  if (s.length <= 8) return '****';
  return `${s.slice(0, 6)}...${s.slice(-4)}`;
}

export function isDomesticPaymentsEnabled() {
  return Boolean(BILLING_CONFIG.domestic?.paymentsEnabled);
}

export function isGlobalPaymentsEnabled() {
  return Boolean(
    BILLING_CONFIG.global?.paymentsEnabled &&
      BILLING_CONFIG.global?.organizationId &&
      BILLING_CONFIG.global.organizationId.trim()
  );
}

export function isPaymentsEnabled() {
  return isDomesticPaymentsEnabled() || isGlobalPaymentsEnabled();
}

export function isPolarConfigured() {
  return Boolean(
    POLAR_CONFIG.paymentsEnabled &&
      POLAR_CONFIG.organizationId &&
      POLAR_CONFIG.organizationId.trim()
  );
}

export function getPolarApiBase() {
  return POLAR_CONFIG.sandbox ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh';
}

export function getDomesticApiBase() {
  return String(BILLING_CONFIG.domestic?.verifyApiBase || 'https://www.compass-ai.biz').replace(/\/+$/, '');
}

export function getDomesticStoreUrl(productId = '') {
  const base = BILLING_CONFIG.domestic?.storeUrl || 'https://www.compass-ai.biz/store.html#yeobaek';
  const sku = BILLING_CONFIG.domestic?.skuMap?.[productId] || '';
  if (!sku) return base;
  const [urlPart, hashPart] = base.split('#');
  const sep = urlPart.includes('?') ? '&' : '?';
  return `${urlPart}${sep}sku=${encodeURIComponent(sku)}${hashPart ? `#${hashPart}` : ''}`;
}

export function getProduct(productId) {
  return PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0];
}

export function getProductCheckoutUrl(productId) {
  if (!isGlobalPaymentsEnabled()) return '';
  return BILLING_CONFIG.global?.products?.[productId]?.checkoutUrl?.trim() || '';
}

export function getEntitlementMap() {
  const deviceId = getDeviceId();
  try {
    // 구버전 미서명 스토리지 키가 남아 있으면 보안상 정리
    for (const oldKey of LEGACY_KEYS) {
      if (localStorage.getItem(oldKey) !== null) {
        localStorage.removeItem(oldKey);
      }
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const clean = {};
    let mutated = false;
    for (const [pid, entry] of Object.entries(parsed)) {
      if (PRODUCTS.some((p) => p.id === pid) && isEntryStructurallyValid(pid, entry, deviceId)) {
        clean[pid] = entry;
      } else {
        mutated = true;
      }
    }
    if (mutated) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    }
    return clean;
  } catch {
    return {};
  }
}

function storeVerifiedEntitlement(productId, details) {
  const deviceId = getDeviceId();
  const activatedAt = details.activatedAt || new Date().toISOString();
  const provider = details.provider;
  const proofOrAct =
    provider === 'compass-portone'
      ? String(details.proofToken || '')
      : String(details.activationId || details.polarKeyId || '');

  const sig = computeDeviceBindingDigest(deviceId, productId, provider, proofOrAct, activatedAt);
  const map = getEntitlementMap();
  map[productId] = {
    activatedAt,
    verifiedAt: new Date().toISOString(),
    provider,
    method: details.method || provider,
    licenseKey: details.licenseKey || null,
    displayKey: details.displayKey || null,
    proofToken: details.proofToken || null,
    activationId: details.activationId || null,
    polarKeyId: details.polarKeyId || null,
    benefitId: details.benefitId || null,
    devicesUsed: details.devicesUsed || null,
    maxDevices: details.maxDevices || 3,
    expiresAt: details.expiresAt || null,
    sig,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  return map;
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

// 하위 호환 export 유지하되 임의 로컬 우회 호출은 영구 차단
export function activateProduct() {
  throw new Error('서버 라이선스 인증을 통해서만 활성화할 수 있습니다.');
}

export function activateAllProductsForDemo() {
  throw new Error('프로덕션 빌드에서는 데모 일괄 해제가 비활성화되어 있습니다.');
}

export function revokeProduct(productId) {
  const map = getEntitlementMap();
  delete map[productId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  return map;
}

export function resetAllEntitlements() {
  localStorage.removeItem(STORAGE_KEY);
  for (const oldKey of LEGACY_KEYS) {
    localStorage.removeItem(oldKey);
  }
}

export function isDomesticCodeFormat(rawInput) {
  const normalized = String(rawInput || '').trim().toUpperCase();
  const prefix = normalized.split('-')[0];
  return Boolean(DOMESTIC_PREFIX_TO_PRODUCT[prefix]);
}

function inferPolarProductId(keyNormalized, benefitId) {
  const productsCfg = BILLING_CONFIG.global?.products || {};
  const configuredBenefits = Object.entries(productsCfg).filter(
    ([, cfg]) => cfg?.benefitId && cfg.benefitId.trim()
  );

  // 1. Polar benefit_id가 설정된 경우 엄격 매핑 (접두사 위장 차단)
  if (configuredBenefits.length > 0) {
    if (!benefitId) return null;
    for (const [pid, cfg] of configuredBenefits) {
      if (cfg.benefitId.trim() === String(benefitId).trim()) {
        return pid;
      }
    }
    return null;
  }

  // 2. benefitId 미설정 상태에서만 키 접두사 폴백 (YEOBAEK-PATA/PATB/PATC/PLUS)
  if (keyNormalized.startsWith('YEOBAEK-PATA')) return 'patent-a';
  if (keyNormalized.startsWith('YEOBAEK-PATB')) return 'patent-b';
  if (keyNormalized.startsWith('YEOBAEK-PATC')) return 'patent-c';
  if (keyNormalized.startsWith('YEOBAEK-PLUS')) return 'plus';
  return null;
}

function getDeviceLabel() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/iPhone|iPad/i.test(ua)) return 'YEOBAEK iOS PWA';
  if (/Android/i.test(ua)) return 'YEOBAEK Android PWA';
  return 'YEOBAEK Web App';
}

async function verifyViaCompassPortOne(code, fetchImpl = fetch) {
  const apiBase = getDomesticApiBase();
  const endpoint = BILLING_CONFIG.domestic?.redeemEndpoint || '/api/village/code/redeem';
  const deviceId = getDeviceId();

  let res;
  try {
    res = await fetchImpl(`${apiBase}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, deviceId }),
    });
  } catch {
    throw new Error('인증 서버에 연결할 수 없습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) {
    throw new Error(body.error || `이용 코드 인증에 실패했습니다. (HTTP ${res.status})`);
  }
  if (body.app !== 'yeobaek' || !Array.isArray(body.features) || body.features.length === 0 || !body.proofToken) {
    throw new Error('여백(YEOBAEK) 앱에서 사용할 수 없는 이용 코드입니다.');
  }

  const unlocked = [];
  for (const feat of body.features) {
    if (PRODUCTS.some((p) => p.id === feat)) {
      storeVerifiedEntitlement(feat, {
        provider: 'compass-portone',
        method: 'portone',
        licenseKey: maskKey(code),
        displayKey: maskKey(code),
        proofToken: body.proofToken,
        devicesUsed: body.devicesUsed || 1,
        maxDevices: body.maxDevices || 3,
        expiresAt: body.expiresAt || null,
      });
      unlocked.push(feat);
    }
  }

  if (unlocked.length === 0) {
    throw new Error('이 코드에 매핑된 여백 확장 팩을 찾을 수 없습니다.');
  }

  return {
    productId: unlocked[0],
    unlockedProducts: unlocked,
    provider: 'compass-portone',
    displayKey: maskKey(code),
    devicesUsed: body.devicesUsed || 1,
    maxDevices: body.maxDevices || 3,
  };
}

async function verifyViaPolar(key, normalized, fallbackProductId, fetchImpl = fetch) {
  if (!isPolarConfigured()) {
    throw new Error(
      '해외 Polar 라이선스 인증이 현재 비활성화되어 있습니다. 국내 스토어 이용 코드(YBANALOG·YBPNG·YBLAYOUT·YBVAULT)를 입력해 주세요.'
    );
  }

  const apiBase = getPolarApiBase();
  const orgId = BILLING_CONFIG.global.organizationId.trim();

  let activateRes;
  try {
    activateRes = await fetchImpl(`${apiBase}/v1/customer-portal/license-keys/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key,
        organization_id: orgId,
        label: getDeviceLabel(),
      }),
    });
  } catch {
    throw new Error('Polar 인증 서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.');
  }

  let data = null;
  let activationId = null;

  if (activateRes.ok) {
    const actJson = await activateRes.json();
    activationId = actJson.id || null;
    data = actJson.license_key || actJson;
  } else {
    const errBody = await activateRes.json().catch(() => ({}));
    const rawDetail =
      typeof errBody?.detail === 'string'
        ? errBody.detail
        : JSON.stringify(errBody?.detail || errBody?.error_description || errBody?.error || '');
    const lower = rawDetail.toLowerCase();

    // [P1 치명적 버그 수정] 403/422 또는 기기 수 한도 초과는 절대 /validate로 폴백하지 않고 즉시 차단!
    if (
      activateRes.status === 403 ||
      activateRes.status === 422 ||
      lower.includes('limit') ||
      lower.includes('exceed') ||
      lower.includes('maximum') ||
      lower.includes('revoked') ||
      lower.includes('disabled')
    ) {
      throw new Error(
        `이 라이선스 키의 최대 기기 활성화 횟수(${BILLING_CONFIG.global.maxDevices || 3}대)를 초과했거나 사용이 제한된 키입니다.`
      );
    }

    if (activateRes.status === 404) {
      throw new Error('유효하지 않은 Polar 라이선스 키입니다. 키를 다시 확인해 주세요.');
    }

    // 오직 활성화 옵션이 꺼져 있는 상품(400 not activatable)일 때만 제한적으로 /validate 허용
    if (activateRes.status === 400 && (lower.includes('not activat') || lower.includes('activation'))) {
      const valRes = await fetchImpl(`${apiBase}/v1/customer-portal/license-keys/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, organization_id: orgId }),
      });
      if (!valRes.ok) {
        throw new Error(`Polar 라이선스 확인에 실패했습니다. (HTTP ${valRes.status})`);
      }
      const valJson = await valRes.json();
      data = valJson.license_key || valJson;
    } else {
      throw new Error(rawDetail ? `Polar 인증 실패: ${rawDetail}` : `Polar 인증 실패 (HTTP ${activateRes.status})`);
    }
  }

  if (!data || (data.status && data.status !== 'granted')) {
    throw new Error(`만료되었거나 비활성화된 라이선스 키입니다. (상태: ${data?.status || 'unknown'})`);
  }

  const productId = inferPolarProductId(normalized, data.benefit_id) || (
    !Object.values(BILLING_CONFIG.global?.products || {}).some((c) => c?.benefitId) ? fallbackProductId : null
  );
  if (!productId || !PRODUCTS.some((p) => p.id === productId)) {
    throw new Error('이 라이선스 키에 해당하는 여백 상품을 확인할 수 없습니다. 고객센터로 문의해 주세요.');
  }

  const polarKeyId = String(data.id || activationId || '');
  if (polarKeyId.length < 12 && !activationId) {
    throw new Error('Polar 서버 응답에 유효한 인증 식별자가 없습니다.');
  }

  storeVerifiedEntitlement(productId, {
    provider: 'polar',
    method: 'polar',
    licenseKey: data.display_key || maskKey(key),
    displayKey: data.display_key || maskKey(key),
    activationId,
    polarKeyId,
    benefitId: data.benefit_id || null,
    devicesUsed: data.usage || null,
    maxDevices: data.limit_activations || BILLING_CONFIG.global.maxDevices || 3,
  });

  return {
    productId,
    unlockedProducts: [productId],
    provider: 'polar',
    displayKey: data.display_key || maskKey(key),
    devicesUsed: data.usage || null,
    maxDevices: data.limit_activations || 3,
  };
}

/**
 * 통합 라이선스 검증 (국내 PortOne V2 코드 & 해외 Polar 키 자동 분기 · 로컬 우회 0건)
 */
export async function verifyAndActivateLicenseKey(rawInput, fallbackProductId = null, fetchImpl = fetch) {
  const key = String(rawInput || '').trim();
  if (!key) {
    throw new Error('이용 코드 또는 라이선스 키를 입력해 주세요.');
  }
  const normalized = key.toUpperCase();

  // 1) 국내 포트원 V2 코드 (YBANALOG- / YBPNG- / YBLAYOUT- / YBVAULT-) → compass-ai.biz 서버 검증
  if (isDomesticCodeFormat(normalized)) {
    return verifyViaCompassPortOne(normalized, fetchImpl);
  }

  // 2) 해외 Polar 라이선스 키 → Polar Customer Portal API 검증
  if (normalized.startsWith('YEOBAEK-') || isPolarConfigured()) {
    return verifyViaPolar(key, normalized, fallbackProductId, fetchImpl);
  }

  // 3) 그 외 형식은 국내 서버에 한 번 확인해 일관된 거절 메시지 반환 (로컬 우회 절대 금지)
  return verifyViaCompassPortOne(normalized, fetchImpl);
}

/**
 * 온라인 복귀 시 보관된 서버 증빙 토큰(proofToken)의 위변조·환불 여부를 조용히 재검증합니다.
 * 오프라인·일시적 네트워크 장애 시에는 기존 소장 권한을 유지해 PWA 오프라인 경험을 해치지 않습니다.
 */
export async function revalidateStoredEntitlements(fetchImpl = fetch) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { checked: 0, revoked: [] };
  }
  const map = getEntitlementMap();
  const entries = Object.entries(map);
  if (entries.length === 0) return { checked: 0, revoked: [] };

  const deviceId = getDeviceId();
  const apiBase = getDomesticApiBase();
  const verifyPath = BILLING_CONFIG.domestic?.verifyEndpoint || '/api/village/code/verify';
  const revoked = [];
  let checked = 0;

  for (const [productId, entry] of entries) {
    if (entry.provider === 'compass-portone' && entry.proofToken) {
      checked += 1;
      try {
        const res = await fetchImpl(`${apiBase}${verifyPath}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ proofToken: entry.proofToken, deviceId }),
        });
        if (res.status === 403 || res.status === 410) {
          revokeProduct(productId);
          revoked.push(productId);
        } else if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data && data.valid === false) {
            revokeProduct(productId);
            revoked.push(productId);
          }
        }
      } catch {
        // 오프라인/네트워크 오류 시 기존 인증 유지
      }
    }
  }

  return { checked, revoked };
}

export function startDomesticCheckout(productId) {
  if (!isDomesticPaymentsEnabled()) return false;
  const url = getDomesticStoreUrl(productId);
  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}

export function startProductCheckout(productId, channel = 'auto') {
  if (channel === 'domestic') return startDomesticCheckout(productId);
  if (channel === 'global') {
    if (!isGlobalPaymentsEnabled()) return false;
    const url = getProductCheckoutUrl(productId);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return true;
    }
    return false;
  }
  if (isDomesticPaymentsEnabled()) return startDomesticCheckout(productId);
  if (isGlobalPaymentsEnabled()) {
    const url = getProductCheckoutUrl(productId);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return true;
    }
  }
  return false;
}
