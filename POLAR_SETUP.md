# Polar.sh 실결제 연동 가이드 (여백 YEOBAEK)

백엔드 서버 없이 GitHub Pages에서 바로 실시간 결제를 받기 위한 5분 설정 가이드입니다.

## 1단계. Polar 가입 및 한국 정산 계좌 연결
1. https://polar.sh 접속 후 GitHub 계정으로 로그인하고 Organization(예: `yeobaek`)을 생성합니다.
2. **Finance → Payout Account**에서 국가를 **South Korea (대한민국)**로 선택해 Stripe Connect Express 한국 은행 계좌 정산을 연결합니다.
3. **Settings → General**에서 **`Organization ID`**(UUID)를 복사해 둡니다.

## 2단계. 상품 4개 + License Key Benefit 생성
**Products → New Product**에서 아래 4개의 **One-time purchase (일회성 결제)** 상품을 만들고, 각각 **Benefits → Add Benefit → License Keys**를 추가합니다.

| 앱 상품 ID | Polar 상품명 (예시) | 가격 (USD) | License Key Prefix (권장) | 기기 활성화 제한 (권장) |
| :--- | :--- | :---: | :--- | :---: |
| `patent-a` | YEOBAEK Patent A — Smart PNG | `$7.99` *(약 ₩9,900)* | `YEOBAEK-PATA-` | 3 activations |
| `patent-b` | YEOBAEK Patent B — Auto Layout | `$7.99` *(약 ₩9,900)* | `YEOBAEK-PATB-` | 3 activations |
| `patent-c` | YEOBAEK Patent C — Crypto Vault | `$7.99` *(약 ₩9,900)* | `YEOBAEK-PATC-` | 3 activations |
| `plus` | YEOBAEK Plus — Analog Pack | `$3.99` *(약 ₩3,900~₩5,900)* | `YEOBAEK-PLUS-` | 3 activations |

## 3단계. Checkout Link 4개 발급 (Success URL 설정)
**Products → Checkout Links → New Checkout Link**에서 상품별로 링크를 생성합니다.
- `patent-a` Success URL: `https://hongts7475-alt.github.io/yeobaek-gallery/?polar_paid=1&product=patent-a`
- `patent-b` Success URL: `https://hongts7475-alt.github.io/yeobaek-gallery/?polar_paid=1&product=patent-b`
- `patent-c` Success URL: `https://hongts7475-alt.github.io/yeobaek-gallery/?polar_paid=1&product=patent-c`
- `plus` Success URL: `https://hongts7475-alt.github.io/yeobaek-gallery/?polar_paid=1&product=plus`

## 4단계. `src/polarConfig.js`에 값 붙여넣기
`src/polarConfig.js`에 복사한 `organizationId`, 각 상품의 `checkoutUrl`과 `benefitId`를 입력하고 푸시하면 즉시 실결제 모드로 전환됩니다!

> 먼저 테스트 카드(4242...)로 결제부터 검증하고 싶다면 https://sandbox.polar.sh 에서 위와 동일하게 만들고 `POLAR_CONFIG.sandbox = true`로 설정해 테스트할 수 있습니다.
