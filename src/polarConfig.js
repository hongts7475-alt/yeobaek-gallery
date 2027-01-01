// 여백 (YEOBAEK) 원화 정찰가 & 결제 게이트 설정
// [법무 준수] 서귀포시청 통신판매업 신고 완료 전까지 실결제를 전면 차단합니다.
export const POLAR_CONFIG = {
  paymentsEnabled: false,
  sandbox: false,

  // 통신판매업 신고 완료 후 결제 연동 시 활성화
  organizationId: '',

  products: {
    'patent-a': {
      checkoutUrl: '',
      benefitId: '',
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
};
