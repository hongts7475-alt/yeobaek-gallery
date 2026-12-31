// Polar.sh 결제 & 실시간 라이선스 키 연동 설정 파일
// Polar 대시보드(https://polar.sh 또는 테스트용 https://sandbox.polar.sh)에서
// 상품 4개와 License Key Benefit을 만든 뒤 아래 값만 채워 넣으면 실결제가 즉시 작동합니다.

export const POLAR_CONFIG = {
  // true: https://sandbox-api.polar.sh (테스트 결제용)
  // false: https://api.polar.sh (실제 라이브 결제용)
  sandbox: false,

  // Polar 대시보드 → Settings → General → Organization ID (공개 식별자, 프론트엔드 노출 안전)
  organizationId: '',

  // 각 상품별 Polar Checkout Link 및 License Key Benefit ID
  products: {
    'patent-a': {
      checkoutUrl: '', // 예: 'https://buy.polar.sh/polar_cl_xxxxxxxx'
      benefitId: '',   // 예: '32a8eda4-56cf-4a94-8228-792d324a519e'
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
