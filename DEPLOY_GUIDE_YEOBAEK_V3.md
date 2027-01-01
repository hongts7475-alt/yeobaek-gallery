# 여백 (YEOBAEK) v3.0 보안 · 듀얼 결제 · Vite 난독화 적용 가이드

> 작성일: 2027-01-02 · 상태: 초안 완료 (대표 승인 후 실서버·GitHub 반영)

## 1. 이번에 해결된 핵심 항목 (3안 전체)
1. **국내 포트원 V2 서버 검증 연동 (`live_source/village/code_redeem.py`, `cors_policy.py`)**
   - `store.html` 결제 완료 시 발급되는 `YBANALOG-` / `YBPNG-` / `YBLAYOUT-` / `YBVAULT-` 코드를 `POST /api/village/code/redeem`에서 검증하고 **최대 3대 기기** 제한(`BEGIN IMMEDIATE` 원자 처리) + 서버 HMAC-SHA256 `proofToken`을 발급합니다.
   - `POST /api/village/code/verify`로 온라인 복귀 시 `proofToken` 위변조·환불 여부를 조용히 재검증합니다(오프라인 시에는 기존 인증 유지).
   - `cors_policy.py`에 `https://hongts7475-alt.github.io`를 허용 목록에 추가했습니다.
2. **로컬 우회·데모 키·Polar 403 폴백 버그 완전 제거 (`src/billing.js`, `src/main.js`)**
   - 하드코딩 데모 키(`YEOBAEK-PATA-2026` 등) 및 정규식 우회(`YEOBAEK-PATA-AAAA`) 전면 제거.
   - `localStorage` 수동 JSON 주입 차단(기기 결속 다이제스트 + 서버 증빙 필수).
   - Polar `/activate`가 `403`/`422`/기기 수 초과를 반환할 때 `/validate`로 폴백해 3대 제한이 뚫리던 버그 수정.
3. **Vite 번들링 + 특허/결제 청크 난독화 + IP 권리 고지 (`vite.config.js`, `scripts/obfuscate-dist.mjs`, `.github/workflows/deploy-pages.yml`, `src/views/gallery.js`)**
   - `sourcemap: false` + Terser + `patent-core`·`billing-core` 전용 난독화로 브라우저 평문 노출을 대폭 줄이고, `sw.js`에 해시된 에셋을 자동 주입합니다.
   - 앱 하단 푸터와 스토어 모달에 `https://www.compass-ai.biz/patents.html` 특허·저작권 권리 고지 링크를 배치했습니다.

## 2. 반영 절차 (대표 승인 후 순서대로 실행)
1. **컴퍼스에이아이 서버 반영 (`compass-ai.biz`)**:
   - `live_source/village/cors_policy.py`와 `live_source/village/code_redeem.py` 배포 후 `compass-village` 서비스 재시작.
   - 선택 사항: `/etc/compass-village.env`에 `COMPASS_LICENSE_SIGNING_SECRET=<64자리 랜덤 hex>`를 추가(미설정 시 `/var/lib/compass-village/.license_hmac_key`가 자동 생성되어 안전하게 유지됨).
2. **`yeobaek-gallery` 저장소 적용**:
   - 이 폴더(`outputs/drafts/yeobaek_security_v3/`)의 `src/`, `scripts/`, `sw.js`, `package.json`, `vite.config.js`, `.github/workflows/deploy-pages.yml`을 `yeobaek-gallery` 저장소에 복사.
   - 로컬 확인: `npm install && npm run build:secure` 실행 후 `dist/assets/patent-core-*.js` 난독화 및 앱 동작 확인.
   - GitHub 저장소 **Settings → Pages → Source**를 `GitHub Actions`로 전환하면 `dist/`만 배포됩니다.
   - **중요(IP 보호):** `hongts7475-alt/yeobaek-gallery` 저장소 자체가 Public이면 GitHub 코드 탭에서 원본 `src/patentEngine.js`를 볼 수 있습니다. **원본 개발 저장소는 Private으로 두고, 배포용 Public 저장소(또는 GitHub Pro Private Pages)에 `dist/`만 올리는 구조**를 강력히 권장합니다.
3. **1/4(월) 통신판매업 신고 완료 후 결제 개시 체크리스트**:
   - `src/polarConfig.js`의 `BILLING_CONFIG.domestic.paymentsEnabled`를 `true`로 변경 후 재배포.
   - 추후 Q1 글로벌 런칭 시 `BILLING_CONFIG.global.paymentsEnabled = true`, `organizationId`, 4개 상품의 `checkoutUrl`과 `benefitId`(Polar 대시보드 Benefits UUID)를 모두 입력.
