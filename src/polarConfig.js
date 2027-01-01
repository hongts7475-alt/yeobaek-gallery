// 여백 (YEOBAEK) 듀얼 결제 & 라이선스 검증 설정 (v3.0 — 국내 포트원 V2 KRW / 해외 Polar USD 분리)
// [보안 불변 원칙] 이 파일은 브라우저에 공개되므로 API Secret, Webhook Secret, 개인키는 절대 넣지 마세요.
// [법무 준수] 서귀포시청 통신판매업 신고 완료 전까지 domestic.paymentsEnabled는 false로 유지합니다.

export const BILLING_CONFIG = {
  // 1) 국내 원화 정찰가 결제 (PortOne V2 · compass-ai.biz 서버 검증 · 최대 3대 기기)
  domestic: {
    provider: 'portone',
    paymentsEnabled: false, // 2027-01-04 통신판매업 신고 완료 후 true로 전환
    storeUrl: 'https://www.compass-ai.biz/store.html#yeobaek',
    verifyApiBase: 'https://www.compass-ai.biz',
    redeemEndpoint: '/api/village/code/redeem',
    verifyEndpoint: '/api/village/code/verify',
    maxDevices: 3,
    refundNotice: '1회 단건 영구 소장 · 자동결제 없음 · 미사용 7일 이내 100% 환불 (VAT 포함)',
    skuMap: {
      plus: 'yeobaek_analog_pack',
      'patent-a': 'yeobaek_smart_png',
      'patent-b': 'yeobaek_auto_layout',
      'patent-c': 'yeobaek_crypto_vault',
    },
  },

  // 2) 해외 달러 결제 (Polar.sh Merchant of Record · Q1 글로벌 런칭용 · 최대 3대 기기)
  global: {
    provider: 'polar',
    paymentsEnabled: false, // 글로벌 런칭 시 true로 전환
    sandbox: false,
    // Polar Organization ID (공개 식별자만 입력 · API 토큰 금지)
    organizationId: '',
    maxDevices: 3,
    fxNotice:
      '해외 결제는 USD 기준(Polar.sh MoR)이며, 결제 시점 환율 및 카드사 해외결제 수수료에 따라 실제 원화 청구 금액이 달라질 수 있습니다.',
    products: {
      'patent-a': {
        checkoutUrl: '',
        benefitId: '', // Polar 대시보드 → Benefits → License Key Benefit UUID 입력 (엄격 매핑용)
      },
      'patent-b': {
        checkoutUrl: '',
        benefitId: '',
      },
      'patent-c': {
        checkoutUrl: '',
        benefitId: '',
      },
      plus: {
        checkoutUrl: '',
        benefitId: '',
      },
    },
  },

  // 3) 공식 지식재산권(특허·저작권·영업비밀) 고지 주소
  ipNoticeUrl: 'https://www.compass-ai.biz/patents.html',
  supportPhone: '010-6385-9553',
  supportEmail: 'jocheon.sarangbang@gmail.com',
};

// 기존 import { POLAR_CONFIG } 호환성 유지용 별칭
export const POLAR_CONFIG = {
  get paymentsEnabled() {
    return Boolean(BILLING_CONFIG.global.paymentsEnabled);
  },
  get sandbox() {
    return Boolean(BILLING_CONFIG.global.sandbox);
  },
  get organizationId() {
    return BILLING_CONFIG.global.organizationId;
  },
  get products() {
    return BILLING_CONFIG.global.products;
  },
};
