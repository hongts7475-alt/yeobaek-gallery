// Polar.sh 실결제 & 실시간 라이선스 키 연동 설정 (Live)
export const POLAR_CONFIG = {
  sandbox: false,

  // Polar Organization ID (공개 식별자)
  organizationId: '4e855906-2a79-4e3c-ae1b-4d2fc94cad7a',

  // 상품별 Polar Checkout Link (라이선스 키는 YEOBAEK-PATA/PATB/PATC/PLUS prefix로 자동 매핑)
  products: {
    'patent-a': {
      checkoutUrl: 'https://buy.polar.sh/polar_cl_6tYCE3Locz7zfEp147hBeLic3hPBCJhOIyCTK2golSm',
      benefitId: '',
    },
    'patent-b': {
      checkoutUrl: 'https://buy.polar.sh/polar_cl_NogL3x6ALNJHKpQssx1c7hkvCJDRymltLDGaf2ELCH5',
      benefitId: '',
    },
    'patent-c': {
      checkoutUrl: 'https://buy.polar.sh/polar_cl_2ya2bNHX0ArazgXAm5Ahk1FuSPQwU8B2DZp5J3Zk2cg',
      benefitId: '',
    },
    plus: {
      checkoutUrl: 'https://buy.polar.sh/polar_cl_1tUYZk1mBvBwxGpmZD9wZt2dOQZr0ujijUePs1alfhq',
      benefitId: '',
    },
  },
};
