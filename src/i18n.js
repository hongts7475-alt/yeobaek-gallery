// Patent #8 (KR 10-2026-0277463) Lossless Client-Side 5-Language DOM Synchronization Engine
// Zero External Translation API Cost · 100% Offline PWA Compatible · KO / EN / ZH / JA / ES

const LANG_KEY = 'yeobaek_lang_v1';
const SUPPORTED = ['ko', 'en', 'zh', 'ja', 'es'];
const LANG_IDX = { en: 0, zh: 1, ja: 2, es: 3 };
const HAS_KO = /[\uAC00-\uD7A3]/;

const DICT = {"여백 YEOBAEK — 사진과 여백에 담는 추억 다이어리":["YEOBAEK — Analog Photo & Margin Memory Diary","留白 YEOBAEK — 照片与留白的回忆日记","余白 YEOBAEK — 写真と余白に綴る思い出ダイアリー","YEOBAEK — Diario de recuerdos en fotos y márgenes"],"사진의 여백에 여행과 일상의 추억을 적다":["Write travel and everyday memories in the margins of your photos","在照片的留白处记下旅行与日常的回忆","写真の余白に、旅と日常の思い出を綴る","Escribe recuerdos de viajes y del día a día en los márgenes de tus fotos"],"여백 YEOBAEK · 사진 원본(RAW)과 텍스트·배경·스티커 레이어를 내 기기에 비파괴 보관합니다.":["YEOBAEK · Stores your original RAW photos with text, background & sticker layers non-destructively on your device.","留白 YEOBAEK · 将原始照片与文字、背景、贴纸图层无损保存在您的设备本地。","余白 YEOBAEK · 元の写真(RAW)とテキスト・背景・ステッカーのレイヤーを端末内に非破壊で保存します。","YEOBAEK · Guarda tus fotos originales (RAW) y capas de texto, fondo y stickers sin pérdida en tu dispositivo."],"여백":["YEOBAEK","留白","余白","YEOBAEK"],"여백 아이콘":["YEOBAEK Icon","留白图标","余白アイコン","Icono de YEOBAEK"],"추억 앨범을 펼치는 중...":["Opening your memory album...","正在打开回忆相册...","思い出アルバムを開いています...","Abriendo tu álbum de recuerdos..."],"특허 모듈 A":["Patent Module A","专利模块 A","特許モジュール A","Módulo de patente A"],"살아있는 Smart PNG 결합 엔진":["Living Smart PNG Binding Engine","活体 Smart PNG 封装引擎","生きている Smart PNG 結合エンジン","Motor Smart PNG vivo"],"표준 PNG 파일 안에 원본 사진과 텍스트·스티커 레이어를 바이너리 내장":["Embeds original photo + text & sticker layers inside a standard PNG binary","在标准 PNG 文件中以二进制内嵌原图与文字·贴纸图层","標準 PNG ファイル内に元写真とテキスト・ステッカー層をバイナリ内蔵","Incrusta la foto original y capas de texto y stickers dentro de un PNG estándar"],"표준 PNG 내부 커스텀 청크(yBKc + CRC32)에 레이어·원본 직접 결합":["Binds layers & original inside custom PNG chunk (yBKc + CRC32)","在标准 PNG 自定义块 (yBKc + CRC32) 中直接封装图层与原图","標準 PNG 内のカスタムチャンク (yBKc + CRC32) にレイヤーと原画を直接結合","Vincula capas y original dentro del bloque personalizado PNG (yBKc + CRC32)"],"카톡·인스타·갤러리에 일반 사진처럼 그대로 공유 가능":["Share to Instagram, messengers, or gallery just like a normal photo","可像普通照片一样直接分享至微信、Instagram 与相册","SNS・メッセージ・ギャラリーへ通常の写真と同じように共有可能","Compártelo en Instagram, chats o galería como una foto normal"],"Smart PNG를 앱에 다시 불러오면 텍스트·스티커·원본 비교 즉시 복원":["Re-open Smart PNG in-app to instantly restore text, stickers & original compare","在应用中重新打开 Smart PNG 即可秒速还原文字、贴纸与原图对比","Smart PNG をアプリで再読込すると文字・ステッカー・原画比較を即座に復元","Al reabrir el Smart PNG se restauran al instante texto, stickers y comparación original"],"특허 모듈 B":["Patent Module B","专利模块 B","特許モジュール B","Módulo de patente B"],"여백·색감 자동 배치 엔진":["Auto Margin & Color Layout Engine","留白与色调自动排版引擎","余白・色味自動レイアウトエンジン","Motor de diseño automático de margen y color"],"자동 배치 (B)":["Auto Layout (B)","自动排版 (B)","自動配置 (B)","Auto diseño (B)"],"사진의 주조색·색온도·피사체 밀도를 분석해 최적 여백과 스타일 자동 결합":["Analyzes dominant color, warmth & subject density to pick optimal margins & style","分析照片主色调、色温与主体密度，自动匹配最佳留白与风格","写真の主調色・色温度・被写体密度を分析し最適な余白とスタイルを自動結合","Analiza color dominante, calidez y densidad del sujeto para elegir el mejor margen y estilo"],"온디바이스 픽셀 분석으로 사진 주조색·밝기·색온도 자동 추출":["On-device pixel analysis extracts dominant color, brightness & color temperature","端侧像素分析自动提取照片主色、亮度与色温","オンデバイスピクセル解析で主調色・明るさ・色温度を自動抽出","El análisis en el dispositivo extrae color dominante, brillo y temperatura"],"피사체 엣지 밀도가 낮은 여백 영역에 텍스트·스탬프 자동 배치":["Places text & stamps automatically in low-edge-density breathing space","在主体边缘密度较低的留白区自动放置文字与邮戳","被写体エッジ密度が低い余白エリアに文字とスタンプを自動配置","Coloca texto y sellos automáticamente en áreas despejadas de baja densidad"],"사진 분위기에 어울리는 주변 배경·프레임·필름 톤 원클릭 매칭":["One-tap matching of paper background, frame & film tone to your photo mood","一键匹配契合照片氛围的背景、相框与胶片色调","写真の雰囲気に合う背景・フレーム・フィルム調をワンタップで提案","Combina con un toque fondo, marco y tono fílmico acordes a tu foto"],"특허 모듈 C":["Patent Module C","专利模块 C","特許モジュール C","Módulo de patente C"],"암호화·무결성 서명 볼트":["Encryption & Integrity Vault","加密与完整性签名保险库","暗号化・完全性署名ボールト","Bóveda de cifrado y firma"],"암호화 볼트 (C)":["Crypto Vault (C)","加密保险库 (C)","暗号化ボールト (C)","Bóveda Cripto (C)"],"사진+텍스트 원본 증명(SHA-256) 및 비밀번호 잠금 비밀 일기(AES-256)":["Photo+text authenticity seal (SHA-256) & password-locked secret diary (AES-256)","照片+文字原件证明 (SHA-256) 及密码锁私密日记 (AES-256)","写真＋文字の原本証明 (SHA-256) とパスワード保護の秘密日記 (AES-256)","Sello de autenticidad foto+texto (SHA-256) y diario secreto con clave (AES-256)"],"Web Crypto SHA-256 기반 원본 사진+텍스트 결합 무결성 서명 발급·검증":["Issues & verifies Web Crypto SHA-256 photo+text integrity seals","基于 Web Crypto SHA-256 签发与校验原图+文字完整性签名","Web Crypto SHA-256 による原画＋テキスト結合の完全性署名を発行・検証","Emite y verifica sellos de integridad Web Crypto SHA-256 para foto y texto"],"AES-256-GCM + PBKDF2 비밀번호로 나만 읽는 비밀 일기 레이어 암호화":["Encrypts private diary notes with AES-256-GCM + PBKDF2 password","使用 AES-256-GCM + PBKDF2 密码加密仅自己可读的私密日记层","AES-256-GCM + PBKDF2 パスワードで自分だけの秘密日記を暗号化","Cifra tus notas privadas con contraseña AES-256-GCM + PBKDF2"],"Smart PNG 및 추억 패키지 백업 시에도 암호화·서명 상태 그대로 유지":["Preserves encryption & signature state across Smart PNG and package backups","在 Smart PNG 与回忆包备份中完整保留加密与签名状态","Smart PNG や思い出パッケージのバックアップでも暗号化・署名状態を維持","Conserva el cifrado y la firma en copias Smart PNG y paquetes de respaldo"],"감성 꾸미기 팩":["Analog Pack","质感装饰包","アナログ装飾パック","Pack Analógico"],"여백 플러스 (Analog Pack 전체)":["YEOBAEK Plus (Full Analog Pack)","留白 Plus（全套复古装饰包）","余白プラス（Analog Pack 全収録）","YEOBAEK Plus (Pack Analógico completo)"],"여백 플러스":["YEOBAEK Plus","留白 Plus","余白プラス","YEOBAEK Plus"],"모든 프레임·배경·폰트·스티커·필름 톤 + 2x 초고화질 무워터마크 저장":["All frames, backgrounds, fonts, stickers, film tones + 2x watermark-free export","全部相框、背景、字体、贴纸、胶片色调 + 2x 超清无水印保存","全フレーム・背景・フォント・ステッカー・フィルム調 + 2x 超高画質透かしなし保存","Todos los marcos, fondos, fuentes, stickers, tonos fílmicos + exportación 2x sin marca de agua"],"감성 프레임 7종 & 노을·다이어리 배경 17종 전체 잠금 해제":["Unlocks all 7 analog frames & 17 sunset/diary paper backgrounds","解锁全部 7 款复古相框与 17 款晚霞·手账背景","全7種のアナログフレーム＆17種の夕焼け・ダイアリー背景を解放","Desbloquea los 7 marcos analógicos y 17 fondos de papel y atardecer"],"프리미엄 한글 폰트, 여행 스탬프·실링왁스 스티커 & 필름 톤 6종":["Premium editorial fonts, travel stamps, wax seals & 6 film tones","精选编辑字体、旅行邮戳、火漆印贴纸与 6 款胶片色调","プレミアムフォント、旅スタンプ・シーリングワックス＆フィルム調6種","Fuentes editoriales premium, sellos de viaje, lacre y 6 tonos fílmicos"],"초고화질(2x) 무워터마크 PNG 저장 & 원터치 자동 보정":["2x ultra-HD watermark-free PNG export & one-tap auto-enhance","2x 超清无水印 PNG 导出与一键自动调色","超高画質(2x)透かしなし PNG 保存＆ワンタッチ自動補正","Exportación PNG 2x Ultra-HD sin marca de agua y mejora automática en 1 toque"],"서버 라이선스 인증을 통해서만 활성화할 수 있습니다.":["Activation requires server license verification.","仅可通过服务器许可验证激活。","サーバーライセンス認証でのみ有効化できます。","La activación requiere verificación de licencia en servidor."],"프로덕션 빌드에서는 데모 일괄 해제가 비활성화되어 있습니다.":["Demo unlock-all is disabled in production builds.","正式版已禁用演示一键解锁。","本番ビルドではデモ一括解除は無効です。","El desbloqueo de demostración está desactivado en producción."],"인증 서버에 연결할 수 없습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.":["Cannot reach the license server. Check your internet connection and try again.","无法连接认证服务器，请检查网络连接后重试。","認証サーバーに接続できません。通信環境をご確認のうえ再試行してください。","No se puede conectar al servidor de licencias. Revisa tu conexión e inténtalo de nuevo."],"여백(YEOBAEK) 앱에서 사용할 수 없는 이용 코드입니다.":["This access code is not valid for YEOBAEK.","此激活码不适用于留白 (YEOBAEK) 应用。","この利用コードは余白 (YEOBAEK) では使用できません。","Este código no es válido para la app YEOBAEK."],"이 코드에 매핑된 여백 확장 팩을 찾을 수 없습니다.":["No YEOBAEK expansion pack matched this code.","未找到该代码对应的留白扩展包。","このコードに対応する拡張パックが見つかりません。","No se encontró ningún pack de YEOBAEK asociado a este código."],"해외 Polar 라이선스 인증이 현재 비활성화되어 있습니다. 국내 스토어 이용 코드(YBANALOG·YBPNG·YBLAYOUT·YBVAULT)를 입력해 주세요.":["Global Polar checkout is currently paused. Enter an issued access code (YBANALOG·YBPNG·YBLAYOUT·YBVAULT).","海外 Polar 认证当前暂未开放，请输入已发放的激活码（YBANALOG·YBPNG·YBLAYOUT·YBVAULT）。","海外 Polar 認証は現在停止中です。発行済みの利用コード（YBANALOG·YBPNG·YBLAYOUT·YBVAULT）をご入力ください。","La validación Polar está en pausa temporal. Ingresa tu código emitido (YBANALOG·YBPNG·YBLAYOUT·YBVAULT)."],"Polar 인증 서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.":["Cannot reach Polar verification server. Please check your internet connection.","无法连接 Polar 认证服务器，请检查网络。","Polar 認証サーバーに接続できません。通信環境をご確認ください。","No se puede conectar al servidor de Polar. Revisa tu conexión."],"유효하지 않은 Polar 라이선스 키입니다. 키를 다시 확인해 주세요.":["Invalid Polar license key. Please double-check and try again.","无效的 Polar 许可证密钥，请仔细核对。","無効な Polar ライセンスキーです。入力内容をご確認ください。","Clave de licencia Polar no válida. Verifícala e inténtalo de nuevo."],"이 라이선스 키에 해당하는 여백 상품을 확인할 수 없습니다. 고객센터로 문의해 주세요.":["Could not match this license key to a YEOBAEK pack. Please contact support.","无法确认该密钥对应的留白商品，请联系客服。","このキーに該当する余白商品を確認できません。サポートまでお問い合わせください。","No se pudo asociar esta clave a un producto YEOBAEK. Contacta a soporte."],"Polar 서버 응답에 유효한 인증 식별자가 없습니다.":["Missing valid activation ID in Polar server response.","Polar 服务器响应缺少有效认证标识。","Polar サーバー応答に有効な認証IDがありません。","La respuesta de Polar no contiene un ID de activación válido."],"이용 코드 또는 라이선스 키를 입력해 주세요.":["Please enter your access code or license key.","请输入激活码或许可证密钥。","利用コードまたはライセンスキーを入力してください。","Ingresa tu código de acceso o clave de licencia."],"✦ 여백 (YEOBAEK) 원화 정찰가 공식 스토어":["✦ YEOBAEK Official Fixed-Price Store","✦ 留白 (YEOBAEK) 官方明码标价商店","✦ 余白 (YEOBAEK) 公式定価ストア","✦ Tienda Oficial de Precio Fijo YEOBAEK"],"✦ 원화 정찰가 안내 · 통신판매업 신고 준비 중":["✦ Transparent Pricing · Store Opening Soon","✦ 透明明码标价指南 · 正式支付筹备中","✦ 定価のご案内 · 正式決済準備中","✦ Precios transparentes · Pagos disponibles pronto"],"여백 특허 모듈 & 플러스 스토어":["YEOBAEK Patent Modules & Plus Store","留白专利模块与 Plus 商店","余白 特許モジュール＆プラスストア","Módulos de patente y Tienda Plus"],"닫기":["Close","关闭","閉じる","Cerrar"],"기본 기능은 평생 무료입니다. 필요한 확장 팩만 1회 단건 정찰가(여백 플러스 4,900원 · 특허 A·B·C 각 9,900원, VAT 포함 · 최대 3대 기기 · 자동결제 없음 · 미사용 7일 100% 환불)로 소장하세요.":["Core features are free forever. Own only the expansion packs you need with a single one-time payment (Plus $3.99 / ₩4,900 · Patent A/B/C $7.99 / ₩9,900 each · up to 3 devices · no subscription · 7-day unused 100% refund).","基础功能永久免费。按需一次性买断扩展包（Plus 4,900韩元 / 专利 A·B·C 各 9,900韩元，含税 · 最多3台设备 · 无自动续费 · 未使用7天100%退款）。","基本機能は永久無料です。必要な拡張パックだけ1回買い切り定価（プラス 4,900ウォン・特許 A/B/C 各 9,900ウォン・税込・最大3台・自動更新なし・未使用7日100%返金）で永続所有できます。","Las funciones básicas son gratis para siempre. Adquiere solo los packs que necesites con pago único (Plus ₩4,900 · Patente A/B/C ₩9,900 c/u · hasta 3 dispositivos · sin suscripción · reembolso 100% en 7 días sin uso)."],"기본 기능은 평생 무료입니다. 현재 서귀포시청 통신판매업 신고 진행 중으로 결제를 받지 않으며, 정식 신고 완료 후 원화 정찰가(여백 플러스 4,900원 · 특허 A·B·C 각 9,900원, VAT 포함 · 자동결제 없음)로 개시됩니다.":["Core features are free forever. Paid checkout is temporarily paused during Korean e-commerce registration and will open soon at transparent one-time prices (Plus ₩4,900 / $3.99 · Patent A/B/C ₩9,900 / $7.99 each · no subscription).","基础功能永久免费。当前正在办理韩国电商备案，暂不收款；备案完成后将按透明买断价开放（Plus 4,900韩元 · 专利 A·B·C 各 9,900韩元 · 无自动续费）。","基本機能は永久無料です。現在オンライン販売届出手続き中のため決済を停止しており、手続き完了後に買い切り定価（プラス 4,900ウォン・特許 A/B/C 各 9,900ウォン・自動更新なし）で開始します。","Las funciones básicas son gratis para siempre. Los pagos están temporalmente pausados durante el registro comercial y abrirán pronto con pago único transparente (Plus ₩4,900 · Patente A/B/C ₩9,900 c/u · sin suscripción)."],"✓ 소장 중":["✓ Owned","✓ 已拥有","✓ 所有済み","✓ Adquirido"],"✓ 이 기기에서 인증 완료":["✓ Verified on this device","✓ 已在本设备认证","✓ この端末で認証済み","✓ Verificado en este dispositivo"],"정식 결제 준비 중 (통신판매업 신고 후 개시)":["Checkout Opening Soon (Pending Registration)","正式支付筹备中（备案完成后开放）","正式決済準備中（届出完了後に開始）","Pago disponible pronto (en registro)"],"발급받은 이용 코드 인증 (최대 3대 기기)":["Verify Issued Access Code (Up to 3 Devices)","验证已发放的激活码（最多3台设备）","発行済み利用コードを認証（最大3台）","Verificar código de acceso (hasta 3 dispositivos)"],"예: YBANALOG-... / YBPNG-... / YBLAYOUT-... / YBVAULT-...":["e.g. YBANALOG-... / YBPNG-... / YBLAYOUT-... / YBVAULT-...","例：YBANALOG-... / YBPNG-... / YBLAYOUT-... / YBVAULT-...","例：YBANALOG-... / YBPNG-... / YBLAYOUT-... / YBVAULT-...","Ej.: YBANALOG-... / YBPNG-... / YBLAYOUT-... / YBVAULT-..."],"인증":["Verify","验证","認証","Verificar"],"특허·저작권 고지":["Patent & Copyright Notice","专利与版权声明","特許・著作権告知","Aviso de patentes y derechos"],"이 기기 인증 초기화":["Reset Device License","重置本设备认证","この端末の認証をリセット","Restablecer licencia local"],"통신판매업 신고 진행 중으로 현재 결제를 받지 않습니다. 기본 기능은 무료로 이용하실 수 있으며 청구된 금액은 없습니다.":["Paid checkout is paused pending e-commerce registration. All core features remain free with zero charges.","当前正在办理电商备案，暂不收款。所有基础功能均可免费使用，不会产生任何费用。","届出手続き中のため現在決済は受け付けておりません。基本機能は無料でご利用いただけます。","El pago está en pausa durante el registro comercial. Todas las funciones básicas siguen gratis sin cargos."],"컴퍼스에이아이 공식 스토어 결제창을 열었습니다. 발급된 이용 코드를 아래에 입력해 주세요.":["Opened compass-ai official store checkout. Enter your issued access code below.","已打开 compass-ai 官方商店支付窗口，请在下方输入获得的激活码。","compass-ai 公式ストアの決済画面を開きました。発行された利用コードを下に貼り付けてください。","Se abrió la tienda oficial de compass-ai. Ingresa abajo tu código de acceso."],"Polar.sh 해외 결제창을 열었습니다. 이메일로 받은 라이선스 키를 아래에 입력해 주세요.":["Opened Polar.sh global checkout. Enter the license key from your email below.","已打开 Polar.sh 全球支付窗口，请在下方输入邮件收到的许可证密钥。","Polar.sh 海外決済画面を開きました。メールで届いたライセンスキーを下に入力してください。","Se abrió el pago global Polar.sh. Ingresa abajo la clave enviada a tu correo."],"확인 중...":["Verifying...","验证中...","確認中...","Verificando..."],"라이선스 인증에 실패했습니다.":["License verification failed.","许可证验证失败。","ライセンス認証に失敗しました。","Error al verificar la licencia."],"이 기기에 저장된 인증 정보를 초기화했어요.":["Cleared license data on this device.","已清除本设备的认证信息。","この端末に保存された認証情報を初期化しました。","Se borró la licencia de este dispositivo."],"Polar 결제가 완료되었습니다. 이메일 또는 결제 완료 화면에서 받은 라이선스 키를 아래에 입력해 주세요.":["Polar checkout complete! Enter the license key from your email or receipt below.","Polar 付款已完成，请在下方输入邮件或完成页上的许可证密钥。","Polar 決済が完了しました。メールまたは完了画面のライセンスキーを下に入力してください。","Pago de Polar completado. Ingresa abajo la clave de tu correo o recibo."],"취소되었거나 유효하지 않은 이용권이 있어 권한을 갱신했습니다.":["Refreshed entitlements due to a cancelled or invalid license.","检测到已取消或无效的许可，已刷新权限。","キャンセルまたは無効な利用権が見つかったため権限を更新しました。","Se actualizaron los permisos por una licencia cancelada o inválida."],"1회 단건 영구 소장 · 자동결제 없음 · 미사용 7일 이내 100% 환불 (VAT 포함)":["One-time lifetime purchase · No auto-renewal · 100% refund within 7 days unused (VAT incl.)","一次性永久买断 · 无自动续费 · 未使用7天内100%全额退款（含税）","1回買い切り永続所有 · 自動更新なし · 未使用7日以内100%返金（税込）","Pago único vitalicio · Sin renovación automática · Reembolso 100% en 7 días sin uso (IVA incl.)"],"해외 결제는 USD 기준(Polar.sh MoR)이며, 결제 시점 환율 및 카드사 해외결제 수수료에 따라 실제 원화 청구 금액이 달라질 수 있습니다.":["Global payments are billed in USD via Polar.sh (MoR); local card charges depend on exchange rates and issuer fees.","海外支付通过 Polar.sh (MoR) 以美元结算，实际扣款视汇率与发卡行手续费而定。","海外決済は USD 建て（Polar.sh MoR）となり、為替レートやカード手数料により請求額が変わる場合があります。","Los pagos globales se facturan en USD vía Polar.sh (MoR); el cargo final depende del tipo de cambio y tu banco."],"제주 해안도로":["Jeju Coastal Road","济州海岸公路","済州海岸道路","Costa de Jeju"],"교토 가을 산책":["Kyoto Autumn Walk","京都秋日漫步","京都・秋の散策","Paseo otoñal en Kioto"],"소소한 일상":["Everyday Moments","日常点滴","ささやかな日常","Momentos cotidianos"],"애월 해안도로의 금빛 노을":["Golden Sunset on Aewol Coast","涯月海岸公路的金色晚霞","涯月海岸道路の黄金色の夕焼け","Atardecer dorado en la costa de Aewol"],"제주 애월읍":["Aewol, Jeju","韩国济州涯月邑","済州・涯月邑","Aewol, Jeju"],"바람이 조금 차가웠지만 돌담 너머로 내려앉던 주황빛 노을이 오래 남았다. 차를 세우고 한참을 바다 소리만 들었던 저녁.":["The breeze was crisp, yet the amber sunset sinking beyond the stone walls lingered long. An evening spent parked by the sea, just listening to the waves.","海风微凉，但落在石墙后的橘色晚霞令人难忘。停下车静静听海的傍晚。","風は少し冷たかったけれど、石垣の向こうに沈むオレンジ色の夕焼けが心に残った。車を停めて波の音だけを聴いた夜。","La brisa era fresca, pero el atardecer ámbar tras los muros de piedra quedó grabado. Una tarde estacionados escuchando solo el mar."],"바다에 노을이 녹아내리던 저녁":["An evening when sunset melted into the sea","晚霞融进大海的傍晚","海に夕焼けが溶けた夜","La tarde en que el ocaso se fundió en el mar"],"해 질 녘 교토의 좁은 골목":["Dusk in a Quiet Kyoto Alley","黄昏时的京都小巷","夕暮れの京都の細い路地","Atardecer en un callejón de Kioto"],"일본 교토 히가시야마":["Higashiyama, Kyoto","日本京都东山","日本・京都 東山","Higashiyama, Kioto"],"사람들이 빠져나간 오후 네 시 반, 나무 문살에 비스듬히 걸린 햇살과 붉은 단풍잎 몇 장. 필름 카메라 셔터 소리가 잘 어울렸던 골목.":["At 4:30 PM as the crowd faded, slanted light across wooden lattices and a few crimson maple leaves. An alley made for a film shutter click.","四点半人潮散去后，斜照在木格门上的阳光与几片红枫。很适合胶片快门声的小巷。","人波が引いた午後4時半、木の格子戸に斜めに差す光と赤いもみじ。フィルムカメラのシャッター音が似合う路地。","A las 4:30 p. m., cuando la multitud se disipa, luz oblicua sobre celosías de madera y hojas de arce rojo. Un callejón hecho para película analógica."],"교토, 오후 네 시의 햇살":["Kyoto, 4 PM Sunlight","京都，午后四点的阳光","京都、午後四時の陽だまり","Kioto, luz de las cuatro"],"창가 자리의 따뜻한 라떼와 크루아상":["Warm Latte & Croissant by the Window","窗边的热拿铁与可颂","窓辺の温かいラテとクロワッサン","Latte tibio y croissant junto a la ventana"],"서촌 작은 카페":["Small Cafe in Seochon","西村小咖啡馆","西村の小さなカフェ","Pequeño café en Seochon"],"여행 다녀온 사진을 정리하려고 노트와 연필을 챙겨 나온 토요일 아침. 창틀 그림자가 테이블 위에 길게 누워 있었다.":["Saturday morning with a notebook and pencil to sort travel photos. Window frame shadows stretched softly across the table.","周六早晨带着笔记本和铅笔整理旅行照片，窗框的影子静静铺在桌上。","旅の写真を整理しようとノートと鉛筆を持って出た土曜の朝。窓枠の影がテーブルの上に長く伸びていた。","Mañana de sábado con cuaderno y lápiz para ordenar fotos de viaje. Las sombras de la ventana se alargaban sobre la mesa."],"천천히 흘러가는 토요일 아침 ☕":["A slow-flowing Saturday morning ☕","缓缓流淌的周六早晨 ☕","ゆったり流れる土曜の朝 ☕","Una mañana de sábado sin prisa ☕"],"올바른 여백 추억 패키지(.yeobaek.json) 파일이 아닙니다.":["Not a valid YEOBAEK memory package (.yeobaek.json) file.","不是有效的留白回忆包（.yeobaek.json）文件。","有効な余白思い出パッケージ（.yeobaek.json）ではありません。","No es un paquete válido de YEOBAEK (.yeobaek.json)."],"새 여행 앨범 만들기":["Create New Album","新建旅行相册","新しい旅アルバムを作成","Crear nuevo álbum"],"여행지나 테마별로 추억 사진을 깔끔하게 모아보세요.":["Organize your photo memories neatly by destination or theme.","按目的地或主题整洁收藏你的回忆照片。","旅先やテーマごとに思い出の写真をすっきりまとめましょう。","Organiza tus recuerdos por destino o tema."],"예: 부산 여름 바다, 유럽 배낭여행":["e.g. Summer Sea, Europe Trip","例：夏日海边、欧洲背包行","例：夏の海、ヨーロッパ旅","Ej.: Playa de verano, Viaje a Europa"],"취소":["Cancel","取消","キャンセル","Cancelar"],"앨범 만들기":["Create Album","创建相册","アルバムを作成","Crear álbum"],"Smart PNG 레이어·원본 복원 (특허 A · 9,900원)":["Restore Smart PNG Layers & Original (Patent A)","还原 Smart PNG 图层与原图（专利 A）","Smart PNG レイヤー・原画復元（特許 A）","Restaurar capas y original Smart PNG (Patente A)"],"✨ Smart PNG(특허 A)에서 원본 사진과 결합 레이어를 복원했어요!":["✨ Restored original photo & layers from Smart PNG (Patent A)!","✨ 已从 Smart PNG（专利 A）还原原图与结合图层！","✨ Smart PNG（特許 A）から元写真とレイヤーを復元しました！","✨ ¡Foto original y capas restauradas desde Smart PNG (Patente A)!"],"추억 패키지(.yeobaek)를 갤러리에 불러왔어요!":["Imported memory package (.yeobaek) into gallery!","已将回忆包（.yeobaek）导入相册！","思い出パッケージ（.yeobaek）をギャラリーに読み込みました！","¡Paquete de recuerdos (.yeobaek) importado a la galería!"],"사진을 불러오지 못했어요.":["Could not load the photo.","无法加载照片。","写真を読み込めませんでした。","No se pudo cargar la foto."],"살아있는 Smart PNG 저장 (특허 A · 9,900원)":["Save Living Smart PNG (Patent A)","保存活体 Smart PNG（专利 A）","生きている Smart PNG 保存（特許 A）","Guardar Smart PNG vivo (Patente A)"],"특허 A: 레이어가 내장된 Smart PNG를 인코딩 중...":["Patent A: Encoding Smart PNG with embedded layers...","专利 A：正在编码内嵌图层的 Smart PNG...","特許 A：レイヤー内蔵 Smart PNG をエンコード中...","Patente A: Codificando Smart PNG con capas incrustadas..."],"Smart PNG 저장 완료! 이 PNG를 다시 열면 레이어가 살아납니다 ✦":["Smart PNG saved! Re-open this PNG anytime to edit layers ✦","Smart PNG 保存完成！重新打开即可继续编辑图层 ✦","Smart PNG 保存完了！この PNG を再び開くとレイヤーが甦ります ✦","¡Smart PNG guardado! Vuelve a abrirlo para editar las capas ✦"],"초고화질(2x) PNG를 생성하고 있어요...":["Generating Ultra-HD (2x) PNG...","正在生成超清（2x）PNG...","超高画質（2x）PNG を生成中...","Generando PNG Ultra-HD (2x)..."],"기본 해상도 PNG를 생성하고 있어요...":["Generating standard PNG...","正在生成标准分辨率 PNG...","標準解像度 PNG を生成中...","Generando PNG estándar..."],"초고화질 PNG로 저장했어요! ✦":["Saved Ultra-HD PNG! ✦","已保存超清 PNG！✦","超高画質 PNG で保存しました！✦","¡PNG Ultra-HD guardado! ✦"],"PNG 저장 완료! (여백 플러스에서 2x 무워터마크 지원)":["PNG saved! (2x watermark-free available in YEOBAEK Plus)","PNG 保存完成！（留白 Plus 支持 2x 无水印）","PNG 保存完了！（余白プラスで 2x 透かしなし対応）","¡PNG guardado! (2x sin marca de agua en YEOBAEK Plus)"],"오늘의 여백":["Today's Margin","今日留白","今日の余白","Margen de hoy"],"추억을 갤러리에 소장했어요 ✦":["Memory saved to your gallery ✦","已将回忆收藏至相册 ✦","思い出をギャラリーに保存しました ✦","Recuerdo guardado en tu galería ✦"],"촬영 완료! 이제 텍스트와 배경으로 꾸며보세요.":["Shot captured! Now decorate with text and backgrounds.","拍摄完成！现在用文字和背景装点一下吧。","撮影完了！テキストと背景で飾ってみましょう。","¡Foto tomada! Ahora decórala con texto y fondos."],"특허 A: PNG 내부에 원본과 레이어를 바이너리 결합 중...":["Patent A: Embedding original & layers inside PNG binary...","专利 A：正在将原图与图层二进制封装至 PNG...","特許 A：PNG 内部に原画とレイヤーをバイナリ結合中...","Patente A: Incrustando original y capas en el binario PNG..."],"Smart PNG 저장 완료! 다시 불러오면 원본·레이어가 복원됩니다 ✦":["Smart PNG saved! Reload anytime to restore original & layers ✦","Smart PNG 保存完成！重新导入即可还原原图与图层 ✦","Smart PNG 保存完了！再読込で原画・レイヤーが復元されます ✦","¡Smart PNG guardado! Vuelve a cargarlo para restaurar original y capas ✦"],"초고화질(2x) PNG 이미지를 만드는 중...":["Creating Ultra-HD (2x) PNG image...","正在制作超清（2x）PNG 图片...","超高画質（2x）PNG 画像を作成中...","Creando imagen PNG Ultra-HD (2x)..."],"기본 해상도 PNG 이미지를 만드는 중...":["Creating standard PNG image...","正在制作标准分辨率 PNG 图片...","標準解像度 PNG 画像を作成中...","Creando imagen PNG estándar..."],"PNG 저장 완료! (플러스에서 2x·워터마크 제거)":["PNG saved! (2x & watermark-free in Plus)","PNG 保存完成！（Plus 支持 2x 去水印）","PNG 保存完了！（プラスで 2x・透かし除去）","¡PNG guardado! (2x y sin marca de agua en Plus)"],"추억 패키지(.yeobaek) 백업":["Backup Memory Package (.yeobaek)","备份回忆包（.yeobaek）","思い出パッケージ（.yeobaek）バックアップ","Respaldar paquete (.yeobaek)"],"원본+레이어 결합 패키지(.yeobaek.json)를 저장했어요.":["Saved original+layers package (.yeobaek.json).","已保存原图+图层打包文件（.yeobaek.json）。","原画＋レイヤー結合パッケージ（.yeobaek.json）を保存しました。","Paquete original+capas (.yeobaek.json) guardado."],"특허 C: AES-256 비밀 일기를 복호화했어요 🔓":["Patent C: Decrypted AES-256 secret diary 🔓","专利 C：已解密 AES-256 私密日记 🔓","特許 C：AES-256 秘密日記を復号しました 🔓","Patente C: Diario secreto AES-256 descifrado 🔓"],"비밀번호가 일치하지 않습니다.":["Incorrect password.","密码不正确。","パスワードが一致しません。","Contraseña incorrecta."],"이 추억을 갤러리에서 삭제할까요?":["Delete this memory from your gallery?","要从相册中删除这条回忆吗？","この思い出をギャラリーから削除しますか？","¿Eliminar este recuerdo de tu galería?"],"추억을 삭제했어요.":["Memory deleted.","已删除该回忆。","思い出を削除しました。","Recuerdo eliminado."],"여백을 앱으로 설치하기":["Install YEOBAEK as an App","将留白安装为应用","余白をアプリとしてインストール","Instalar YEOBAEK como app"],"홈 화면에서 오프라인으로도 바로 열려요":["Launch instantly from your home screen, even offline","可从主屏幕直接离线打开","ホーム画面からオフラインでもすぐ開けます","Ábrela al instante desde tu inicio, incluso sin conexión"],"확인":["OK","确定","確認","Aceptar"],"여백 앱이 홈 화면에 설치되었어요 ✦":["YEOBAEK has been installed to your home screen ✦","留白应用已安装至主屏幕 ✦","余白アプリがホーム画面にインストールされました ✦","YEOBAEK se instaló en tu pantalla de inicio ✦"],"여백 앱 설치가 완료되었어요!":["YEOBAEK app installed!","留白应用安装完成！","余白アプリのインストールが完了しました！","¡App YEOBAEK instalada!"],"앱 설치":["Install App","安装应用","アプリ導入","Instalar app"],"유효한 PNG 데이터가 아닙니다.":["Invalid PNG data.","不是有效的 PNG 数据。","有効な PNG データではありません。","Datos PNG no válidos."],"PNG IEND 청크를 찾을 수 없습니다.":["PNG IEND chunk not found.","未找到 PNG IEND 数据块。","PNG の IEND チャンクが見つかりません。","No se encontró el bloque IEND del PNG."],"Smart PNG 결합 청크의 CRC 무결성이 손상되었습니다.":["Smart PNG chunk CRC integrity is corrupted.","Smart PNG 封装块的 CRC 校验已损坏。","Smart PNG 結合チャンクの CRC 完全性が破損しています。","La integridad CRC del bloque Smart PNG está dañada."],"비밀번호는 4자 이상 입력해 주세요.":["Password must be at least 4 characters.","请输入至少 4 位密码。","パスワードは4文字以上で入力してください。","La contraseña debe tener al menos 4 caracteres."],"따뜻한 데일리 톤":["Warm Daily Tone","温暖日常色调","温かいデイリートーン","Tono diario cálido"],"깊은 야경·무드 톤":["Deep Night Mood","深邃夜景氛围","深い夜景ムード","Ambiente nocturno profundo"],"따뜻한 노을·골든아워":["Warm Golden Hour","温暖晚霞黄金时刻","温かい夕焼け・ゴールデンアワー","Hora dorada cálida"],"싱그러운 자연·숲 톤":["Fresh Forest Nature","清新自然森林调","爽やかな自然・森トーン","Naturaleza fresca de bosque"],"청량한 바다·하늘 톤":["Crisp Sea & Sky","清透海天色调","清涼な海・空トーン","Mar y cielo frescos"],"부드러운 하이키 채광":["Soft High-Key Light","柔和明亮采光","柔らかなハイキー採光","Luz suave luminosa"],"차분한 아날로그 스냅":["Calm Analog Snap","沉静胶片抓拍","落ち着いたアナログスナップ","Instantánea analógica serena"],"상단 저밀도 여백":["Top Quiet Margin","顶部低密度留白","上部低密度余白","Margen superior despejado"],"하단 저밀도 여백":["Bottom Quiet Margin","底部低密度留白","下部低密度余白","Margen inferior despejado"],"폴라로이드 3:4":["Polaroid 3:4","拍立得 3:4","ポラロイド 3:4","Polaroid 3:4"],"엽서 4:5":["Postcard 4:5","明信片 4:5","ポストカード 4:5","Postal 4:5"],"정사각 1:1":["Square 1:1","正方形 1:1","スクエア 1:1","Cuadrado 1:1"],"스토리 9:16":["Story 9:16","故事 9:16","ストーリー 9:16","Historia 9:16"],"폴라로이드":["Polaroid","拍立得","ポラロイド","Polaroid"],"하단 넓은 여백":["Wide bottom margin","底部宽留白","下部広め余白","Margen inferior amplio"],"테이프 인화":["Taped Print","胶带相纸","テーププリント","Foto con cinta"],"모서리 마스킹테이프":["Corner masking tape","四角和纸胶带","四隅マスキングテープ","Cinta en esquinas"],"감성 엽서":["Art Postcard","文艺明信片","感性ポストカード","Postal artística"],"균일한 종이 여백":["Even paper margin","均匀纸面留白","均一な紙余白","Margen parejo"],"35mm 필름":["35mm Film","35mm 胶卷","35mm フィルム","Película 35mm"],"필름 스프로킷 프레임":["Film sprocket frame","胶片齿孔边框","フィルムスプロケット枠","Marco con perforaciones"],"우표 컷":["Stamp Cut","邮票锯齿","切手カット","Sello postal"],"톱니 우표 테두리":["Perforated stamp edge","锯齿邮票边框","ギザギザ切手枠","Borde troquelado"],"아치 윈도우":["Arch Window","拱形画窗","アーチウィンドウ","Ventana arco"],"부드러운 아치 창":["Soft arched window","柔和拱门视窗","柔らかなアーチ窓","Arco suave"],"풀 프레임":["Full Frame","满幅画面","フルフレーム","Pantalla completa"],"여백 없이 가득":["Edge-to-edge fill","无留白满屏","余白なし全面","Sin márgenes"],"크림 페이퍼":["Cream Paper","奶油纸","クリームペーパー","Papel crema"],"웜 아이보리":["Warm Ivory","暖象牙白","ウォームアイボリー","Marfil cálido"],"크라프트지":["Kraft Paper","牛皮纸","クラフト紙","Papel kraft"],"세이지 그린":["Sage Green","鼠尾草绿","セージグリーン","Verde salvia"],"더스티 로즈":["Dusty Rose","烟灰玫瑰","ダスティローズ","Rosa empolvado"],"아침 하늘":["Morning Sky","清晨晴空","朝の空","Cielo matutino"],"필름 차콜":["Film Charcoal","胶片炭黑","フィルムチャコール","Carbón fílmico"],"에스프레소":["Espresso","浓缩咖啡","エスプレッソ","Espresso"],"제주 노을":["Jeju Sunset","济州晚霞","済州の夕焼け","Ocaso en Jeju"],"새벽 안개":["Dawn Mist","晨雾","夜明けの霧","Niebla del alba"],"숲속 아침":["Forest Morning","林间清晨","森の朝","Mañana en el bosque"],"밤바다":["Night Sea","夜海","夜の海","Mar nocturno"],"모눈 다이어리":["Grid Diary","方格手账","方眼ダイアリー","Diario cuadriculado"],"줄노트":["Lined Note","横线本","罫線ノート","Cuaderno rayado"],"도트 저널":["Dot Journal","点阵手账","ドットジャーナル","Diario de puntos"],"베이지 체크":["Beige Check","米色格纹","ベージュチェック","Cuadros beige"],"소다 체크":["Soda Check","苏打格纹","ソーダチェック","Cuadros soda"],"고운바탕":["Gowun Serif","高韵宋体","ゴウン明朝","Gowun Serif"],"나눔손글씨":["Nanum Script","手写笔迹","手書きペン字","Manuscrita Nanum"],"기억하고 싶은 순간":["A moment to remember","想铭记的瞬间","覚えていたい瞬間","Un momento para recordar"],"개구 다꾸체":["Gaegu Diary","手账可爱体","手書き日記体","Diario Gaegu"],"바람이 좋았던 날":["A breezy good day","微风拂面的日子","風が心地よかった日","Un día de buena brisa"],"송명 에디토리얼":["Song Editorial","松明杂志体","宋明エディトリアル","Editorial Song"],"깔끔 고딕":["Clean Sans","简洁黑体","すっきりゴシック","Sans limpia"],"여행의 기록":["Travel Notes","旅行记录","旅の記録","Notas de viaje"],"기본":["Classic","默认","基本","Clásico"],"형광펜":["Highlighter","荧光笔","蛍光ペン","Resaltador"],"종이 라벨":["Paper Label","纸质标签","紙ラベル","Etiqueta de papel"],"반투명 박스":["Frosted Box","半透明框","半透明ボックス","Caja translúcida"],"필름 날짜":["Film Date","胶片日期","フィルム日付","Fecha fílmica"],"원본 RAW":["Original RAW","原图 RAW","原本 RAW","RAW original"],"코닥 웜":["Kodak Warm","柯达暖调","コダック暖調","Kodak cálido"],"후지 청량":["Fuji Crisp","富士清透","富士クリア","Fuji fresco"],"노을빛":["Sunset Glow","晚霞余晖","夕焼け光","Brillo de ocaso"],"흐린날 보정":["Cloudy Lift","阴天提亮","曇天補正","Ajuste nublado"],"흑백 필름":["B&W Film","黑白胶片","モノクロフィルム","Película B/N"],"마스킹 테이프":["Masking Tape","和纸胶带","マスキングテープ","Cinta washi"],"여행 스탬프":["Travel Stamps","旅行邮戳","旅スタンプ","Sellos de viaje"],"감성 오브제":["Analog Objects","质感小物","アナログ小物","Objetos analógicos"],"손글씨 데코":["Handwritten Deco","手写装饰","手書きデコ","Deco manuscrita"],"크라프트 테이프":["Kraft Tape","牛皮胶带","クラフトテープ","Cinta kraft"],"세이지 체크 테이프":["Sage Check Tape","鼠尾草格纹胶带","セージチェックテープ","Cinta cuadros salvia"],"로즈 도트 테이프":["Rose Dot Tape","玫瑰波点胶带","ローズドットテープ","Cinta puntos rosa"],"스트라이프 테이프":["Stripe Tape","条纹胶带","ストライプテープ","Cinta a rayas"],"항공우편 스탬프":["Airmail Stamp","航空邮戳","エアメールスタンプ","Sello aéreo"],"여권 도장":["Passport Stamp","护照印章","パスポート印","Sello de pasaporte"],"빈티지 티켓":["Vintage Ticket","复古车票","ヴィンテージ切符","Boleto vintage"],"종이비행기":["Paper Plane","纸飞机","紙飛行機","Avión de papel"],"들꽃 한 송이":["Wildflower","一朵野花","野花一輪","Flor silvestre"],"반짝임":["Sparkle","星芒","きらめき","Destello"],"실링 왁스 하트":["Wax Seal Heart","爱心火漆印","シーリングワックスハート","Corazón de lacre"],"커피 한 잔":["Cup of Coffee","一杯咖啡","コーヒー一杯","Taza de café"],"필름 카메라":["Film Camera","胶片相机","フィルムカメラ","Cámara de rollo"],"초승달과 별":["Crescent & Stars","新月与繁星","三日月と星","Luna y estrellas"],"오늘을 기억해":["Remember Today","铭记今天","今日を覚えて","Recuerda hoy"],"이 브라우저에서는 카메라에 접근할 수 없어요. 아래에서 사진을 불러오거나 샘플로 체험해 보세요.":["Camera access is unavailable in this browser. Import a photo below or try a sample.","当前浏览器无法访问相机，请在下方导入照片或体验示例。","このブラウザではカメラにアクセスできません。下から写真を読み込むかサンプルをお試しください。","Este navegador no permite acceso a la cámara. Importa una foto abajo o prueba un ejemplo."],"카메라가 연결되어 있지 않거나 권한이 허용되지 않았어요. 기기 사진 불러오기로 바로 꾸밀 수 있어요.":["No camera found or permission denied. You can import a photo from your device to start right away.","未检测到相机或未授权，可直接从设备导入照片开始装饰。","カメラが未接続か権限がありません。端末の写真読み込みからすぐ編集できます。","No se detectó cámara o falta permiso. Puedes importar una foto de tu dispositivo ahora."],"3분할 구도 그리드":["Rule-of-thirds grid","三分法构图线","三分割構図グリッド","Cuadrícula de tercios"],"구도선":["Grid","构图线","構図線","Rejilla"],"수평 가이드라인":["Horizon level guide","水平参考线","水平ガイドライン","Guía de horizonte"],"━ 수평":["━ Level","━ 水平","━ 水平","━ Nivel"],"3초 타이머":["3s Timer","3秒定时","3秒タイマー","Temporizador 3s"],"노출 EV":["Exposure EV","曝光 EV","露出 EV","Exposición EV"],"앨범에서 사진 불러오기":["Import from album","从相册导入照片","アルバムから写真を読込","Importar del álbum"],"불러오기":["Import","导入","読込","Importar"],"촬영하기":["Shutter","拍摄","撮影","Disparar"],"전면/후면 전환":["Switch Front/Back","切换前后镜头","前面/背面切替","Cambiar cámara"],"전환":["Flip","切换","切替","Girar"],"삭제":["Delete","删除","削除","Eliminar"],"기억하고 싶은 오늘의 여백":["Today's margin worth keeping","值得珍藏的今日留白","残したい今日の余白","El margen de hoy para recordar"],"여백·색감 자동 배치 엔진 (특허 B · ₩9,900)":["Auto Margin & Color Engine (Patent B)","留白·色调自动排版引擎（专利 B）","余白・色味自動配置エンジン（特許 B）","Motor de diseño automático (Patente B)"],"사진 분석 중 오류가 발생했어요.":["An error occurred while analyzing the photo.","分析照片时发生错误。","写真の分析中にエラーが発生しました。","Error al analizar la foto."],"자연스러운 라이트 자동 보정을 적용했어요 ✨":["Applied natural light auto-enhance ✨","已应用自然轻柔自动调色 ✨","自然なライト自動補正を適用しました ✨","Mejora automática natural aplicada ✨"],"✨ 특허 B · 여백·색감 자동 배치":["✨ Patent B · Auto Margin & Color","✨ 专利 B · 留白与色调自动排版","✨ 特許 B · 余白・色味自動配置","✨ Patente B · Auto margen y color"],"사진의 주조색과 피사체 밀도를 분석해 배경·프레임·텍스트 위치를 원클릭 최적화합니다.":["Analyzes dominant color & subject density to optimize background, frame & text position in one tap.","分析照片主色与主体密度，一键优化背景、相框与文字位置。","写真の主調色と被写体密度を解析し、背景・フレーム・文字位置をワンクリック最適化します。","Analiza color y densidad del sujeto para optimizar fondo, marco y posición del texto en 1 toque."],"비율":["Aspect Ratio","画幅比例","比率","Proporción"],"프레임 스타일":["Frame Style","相框样式","フレームスタイル","Estilo de marco"],"주변 배경 (종이 · 노을 · 다이어리 패턴)":["Background (Paper · Sunset · Diary Pattern)","背景材质（纸张·晚霞·手账图案）","周辺背景（紙・夕焼け・ダイアリー柄）","Fondo (Papel · Ocaso · Diario)"],"주변 여백":["Outer Margin","四周留白","周辺余白","Margen exterior"],"사진 확대":["Photo Zoom","照片缩放","写真拡大","Zoom de foto"],"사진 상하":["Vertical Shift","上下位移","写真上下","Desplazamiento vertical"],"추억 문구 추가":["Add Caption","添加回忆文字","思い出テキスト追加","Añadir texto"],"📅 필름 날짜":["📅 Film Date","📅 胶片日期","📅 フィルム日付","📅 Fecha fílmica"],"📍 장소 태그":["📍 Place Tag","📍 地点标签","📍 場所タグ","📍 Etiqueta lugar"],"추가된 텍스트는 사진이나 주변 여백 위로 자유롭게 드래그해 배치할 수 있어요.":["Drag added text freely anywhere onto the photo or margins.","添加的文字可自由拖拽至照片或四周留白的任意位置。","追加したテキストは写真や余白の上へ自由にドラッグ配置できます。","Arrastra libremente el texto sobre la foto o los márgenes."],"추억 문구를 입력하세요...":["Write your memory caption...","输入回忆文字...","思い出の言葉を入力...","Escribe tu recuerdo..."],"RAW 원본의 결을 살리면서 살짝만 빛과 색감을 정돈합니다.":["Gently refines light and tone while keeping your original RAW texture.","保留 RAW 原片质感的同时，轻柔修饰光线与色调。","RAW原画の質感を保ちながら、光と色味をさりげなく整えます。","Ajusta luz y color suavemente preservando la textura RAW original."],"라이트 필름 톤":["Light Film Tones","轻盈胶片色调","ライトフィルム調","Tonos fílmicos suaves"],"미세 조절 (5가지 핵심)":["Fine-Tune (5 Essentials)","精细调节（5项核心）","微調整（5つの基本）","Ajuste fino (5 esenciales)"],"원본으로 초기화":["Reset to Original","恢复原图","原本にリセット","Restablecer original"],"밝기 · 노출":["Brightness · Exposure","亮度 · 曝光","明るさ・露出","Brillo · Exposición"],"대비":["Contrast","对比度","コントラスト","Contraste"],"색온도":["Warmth","色温","色温度","Temperatura"],"채도":["Saturation","饱和度","彩度","Saturación"],"필름 입자":["Film Grain","胶片颗粒","フィルム粒子","Grano fílmico"],"은은한 주변부 비네팅":["Subtle Vignette","柔和四周暗角","さりげない周辺減光","Viñeta sutil"],"원터치 자동 보정":["One-Tap Auto Enhance","一键自动调色","ワンタッチ自動補正","Auto mejora 1 toque"],"추억 제목":["Memory Title","回忆标题","思い出のタイトル","Título del recuerdo"],"예: 애월 해안도로의 금빛 노을":["e.g. Golden Sunset on Aewol Coast","例：涯月海岸的金色晚霞","例：涯月海岸の黄金の夕焼け","Ej.: Atardecer dorado en la costa"],"여행 앨범":["Album","旅行相册","旅アルバム","Álbum"],"장소":["Location","地点","場所","Lugar"],"예: 제주 애월":["e.g. Aewol, Jeju","例：济州涯月","例：済州・涯月","Ej.: Aewol, Jeju"],"날짜":["Date","日期","日付","Fecha"],"사진 뒷면 일기 메모":["Back-of-Photo Diary Note","照片背面日记备忘","写真裏の日記メモ","Nota de diario al reverso"],"그날의 바람, 기분, 함께했던 사람들을 자유롭게 기록해 두세요.":["Freely record the breeze, mood, and people you shared that day with.","自由记下那天的微风、心情与同行之人。","その日の風、気持ち、一緒にいた人たちを自由に書き残しましょう。","Guarda libremente la brisa, el ánimo y las personas de ese día."],"🛡️ 특허 C · 무결성 서명 & 비밀 일기 볼트":["🛡️ Patent C · Integrity Seal & Secret Diary Vault","🛡️ 专利 C · 完整性签名与私密日记库","🛡️ 特許 C · 完全性署名＆秘密日記ボールト","🛡️ Patente C · Sello de integridad y bóveda privada"],"원본+텍스트 SHA-256 서명을 발급하거나, 일기 메모를 AES-256 비밀번호로 암호화합니다.":["Issue a SHA-256 original+text integrity seal or lock your diary note with an AES-256 password.","签发原图+文字 SHA-256 签名，或用 AES-256 密码加密日记备忘。","原画＋文字の SHA-256 署名を発行、または日記メモを AES-256 パスワードで暗号化します。","Emite un sello SHA-256 o cifra tu diario con contraseña AES-256."],"SHA-256 원본 무결성 서명 발급":["Issue SHA-256 Integrity Seal","签发 SHA-256 原件签名","SHA-256 原本署名を発行","Emitir sello SHA-256"],"특허 C · 암호화·서명 볼트 (₩9,900)":["Patent C · Crypto & Seal Vault","专利 C · 加密签名保险库","特許 C · 暗号化・署名ボールト","Patente C · Bóveda Cripto"],"잠금 비밀번호 (4자 이상)":["Lock Password (4+ chars)","锁定密码（至少4位）","ロックパスワード（4文字以上）","Contraseña (4+ caracteres)"],"SHA-256 무결성 서명 & 암호화 볼트 (특허 C · ₩9,900)":["SHA-256 Seal & Crypto Vault (Patent C)","SHA-256 签名与加密库（专利 C）","SHA-256 署名＆暗号化ボールト（特許 C）","Sello SHA-256 y Bóveda (Patente C)"],"AES-256 비밀 일기 암호화 (특허 C · ₩9,900)":["AES-256 Secret Diary Encryption (Patent C)","AES-256 私密日记加密（专利 C）","AES-256 秘密日記暗号化（特許 C）","Cifrado diario AES-256 (Patente C)"],"먼저 암호화할 일기 메모를 입력해 주세요.":["Please write a diary note to encrypt first.","请先输入需要加密的日记内容。","先に暗号化する日記メモを入力してください。","Primero escribe una nota de diario para cifrar."],"일기 메모를 AES-256-GCM으로 안전하게 암호화했어요 🔒":["Diary note safely encrypted with AES-256-GCM 🔒","已使用 AES-256-GCM 安全加密日记 🔒","日記メモを AES-256-GCM で安全に暗号化しました 🔒","Diario cifrado con seguridad AES-256-GCM 🔒"],"암호화 잠금을 해제했습니다.":["Encryption lock removed.","已解除加密锁定。","暗号化ロックを解除しました。","Cifrado desbloqueado."],"갤러리":["Gallery","相册","ギャラリー","Galería"],"추억 꾸미기 스튜디오":["Memory Studio","回忆装饰工作室","思い出スタジオ","Estudio de recuerdos"],"원본 사진과 비교":["Compare with original","与原图对比","元写真と比較","Comparar con original"],"원본":["Original","原图","原本","Original"],"특허 A: 레이어가 내장된 살아있는 Smart PNG 저장":["Patent A: Save Living Smart PNG with embedded layers","专利 A：保存内嵌图层的活体 Smart PNG","特許 A：レイヤー内蔵 Smart PNG を保存","Patente A: Guardar Smart PNG vivo con capas"],"PNG 이미지로 저장":["Save as PNG","保存为 PNG","PNG 画像として保存","Guardar como PNG"],"소장하기":["Save","收藏","保存する","Guardar"],"텍스트와 스티커를 손가락이나 마우스로 끌어 원하는 여백에 놓아보세요":["Drag text and stickers onto any margin with finger or mouse","用手指或鼠标拖动文字与贴纸，放在心仪的留白位置","テキストやステッカーを指・マウスで好きな余白へドラッグ配置できます","Arrastra texto y stickers con el dedo o ratón al margen que prefieras"],"배경·프레임":["Frame & BG","背景·相框","背景・枠","Marco y fondo"],"텍스트":["Text","文字","テキスト","Texto"],"스티커":["Stickers","贴纸","ステッカー","Stickers"],"라이트 보정":["Light Tone","轻柔调色","ライト補正","Tono suave"],"기록 정보":["Diary Info","记录信息","記録情報","Diario"],"저장 중...":["Saving...","保存中...","保存中...","Guardando..."],"저장 중 오류가 발생했어요.":["An error occurred while saving.","保存时发生错误。","保存中にエラーが発生しました。","Error al guardar."],"스마트폰·PC에 앱으로 설치":["Install on phone or PC","在手机或电脑上安装应用","スマホ・PCにアプリとしてインストール","Instalar en móvil o PC"],"가벼운 구도·수평 가이드 카메라":["Light grid & level camera","轻量构图与水平线相机","軽量構図・水平ガイドカメラ","Cámara ligera con rejilla y nivel"],"라이트 촬영":["Light Cam","轻拍摄","ライト撮影","Cámara"],"사진 꾸미기":["New Memory","装饰照片","写真を飾る","Decorar foto"],"✦ 전체":["✦ All","✦ 全部","✦ すべて","✦ Todo"],"새 여행 앨범 추가":["Add new album","新建旅行相册","新しい旅アルバムを追加","Añadir nuevo álbum"],"새 앨범":["New Album","新建相册","新規アルバム","Nuevo álbum"],"장소, 캡션, 일기 검색...":["Search place, caption, diary...","搜索地点、标题或日记...","場所・キャプション・日記を検索...","Buscar lugar, título o diario..."],"즐겨찾기만 보기":["Favorites only","仅看收藏","お気に入りのみ表示","Solo favoritos"],"소장":["Saved","收藏","保存数","Guardados"],"즐겨찾기":["Favorites","喜欢","お気に入り","Favoritos"],"원본 사진에 결합된 텍스트·스티커 레이어":["Text & sticker layers bound to original photo","与原图结合的文字·贴纸图层","元写真に結合された文字・ステッカー層","Capas de texto y stickers vinculadas al original"],"✦ 확장 팩 원화 정찰가 안내 (4,900원 · 9,900원)":["✦ Expansion Pack Fixed Pricing (₩4,900 · ₩9,900)","✦ 扩展包明码标价说明（4,900·9,900韩元）","✦ 拡張パック定価のご案内（4,900・9,900ウォン）","✦ Precios fijos de packs (₩4,900 · ₩9,900)"],"Smart PNG / .yeobaek 불러오기":["Import Smart PNG / .yeobaek","导入 Smart PNG / .yeobaek","Smart PNG / .yeobaek 読込","Importar Smart PNG / .yeobaek"],"특허·저작권 권리 고지 (compass-ai)":["Patent & Copyright Notice (compass-ai)","专利与版权声明（compass-ai）","特許・著作権告知（compass-ai）","Aviso de patentes y derechos (compass-ai)"],"빠른 실행":["Quick Actions","快捷操作","クイック操作","Accesos rápidos"],"촬영":["Camera","拍摄","撮影","Cámara"],"새 추억 꾸미기":["Decorate Photo","新建回忆装饰","新しい思い出を作る","Crear recuerdo"],"🔓 AES-256 복호화 열람 중":["🔓 Viewing Decrypted AES-256 Note","🔓 正在查看已解密的 AES-256 日记","🔓 AES-256 復号閲覧中","🔓 Viendo nota AES-256 descifrada"],"다시 잠그기":["Lock Again","重新锁定","再ロック","Bloquear"],"🔒 특허 C · AES-256 암호화된 비밀 추억 메모":["🔒 Patent C · AES-256 Encrypted Secret Diary","🔒 专利 C · AES-256 加密私密日记","🔒 特許 C · AES-256 暗号化秘密メモ","🔒 Patente C · Diario cifrado AES-256"],"비밀번호를 입력하면 사진과 결합된 비밀 일기를 복호화해 읽을 수 있어요.":["Enter your password to decrypt and read the secret diary attached to this photo.","输入密码即可解密阅读绑定在这张照片上的私密日记。","パスワードを入力すると写真に結合された秘密日記を復号して読めます。","Ingresa tu contraseña para descifrar y leer el diario secreto de esta foto."],"비밀번호 입력...":["Enter password...","输入密码...","パスワードを入力...","Ingresa contraseña..."],"열람":["Unlock","查看","閲覧","Abrir"],"기록된 메모가 아직 없어요. '이어서 꾸미기'에서 짧은 추억 메모를 남겨보세요.":["No diary note yet. Tap 'Continue Editing' to jot down a short memory.","尚未写下备忘，点击“继续编辑”留下一段回忆吧。","メモはまだありません。「続けて編集」から短い思い出を残してみましょう。","Aún no hay nota. Pulsa 'Seguir editando' para escribir un breve recuerdo."],"추억 상세 보기":["Memory Details","回忆详情","思い出の詳細","Detalles del recuerdo"],"서명 불일치 (수정됨)":["Signature Mismatch (Modified)","签名不匹配（已修改）","署名不一致（変更あり）","Firma no coincide (modificado)"],"SHA-256 원본 무결성 서명 확인":["SHA-256 Original Integrity Verified","SHA-256 原件完整性签名已验证","SHA-256 原本完全性署名を確認済み","Sello de integridad SHA-256 verificado"],"이어서 꾸미기 (비파괴 재편집)":["Continue Editing (Non-Destructive)","继续编辑（无损重编）","続けて編集（非破壊再編集）","Seguir editando (sin pérdida)"],"PNG 파일 내부에 원본과 레이어를 바이너리 결합":["Bind original & layers inside PNG binary","在 PNG 文件内二进制封装原图与图层","PNG 内部に原画とレイヤーをバイナリ結合","Incrusta original y capas dentro del PNG"],"원본 사진 + 텍스트/스티커 레이어를 JSON 패키지로 백업":["Back up original photo + text/sticker layers as JSON","将原图与文字/贴纸图层备份为 JSON 包","元写真＋テキスト/ステッカー層を JSON でバックアップ","Respalda foto original + capas en paquete JSON"],"살아있는 Smart PNG 저장":["Save Living Smart PNG","保存活体 Smart PNG","生きている Smart PNG 保存","Guardar Smart PNG vivo"],"JSON 백업":["JSON Backup","JSON 备份","JSON バックアップ","Respaldo JSON"],"스토어":["Store","商店","ストア","Tienda"],"국내 결제":["KR Checkout","韩国支付","韓国内決済","Pago KR"],"해외 결제":["Global Checkout","海外支付","海外決済","Pago global"],"원":[" KRW","韩元","ウォン"," KRW"],"개":["","个","個",""],"대":["","台","台",""]};

const SORTED_KEYS = Object.keys(DICT).sort((a, b) => b.length - a.length);

// Dynamic interpolated pattern translators (applied before & after phrase substitution)
function applyPatterns(s, lang) {
  const idx = LANG_IDX[lang];
  if (idx === undefined) return s;

  // 1. Store button: ✦ 스토어 (2) / ✦ 스토어
  s = s.replace(/✦\s*스토어(?:\s*\((\d+)\))?/g, (_, n) => {
    const lbl = ['Store', '商店', 'ストア', 'Tienda'][idx];
    return n ? `✦ ${lbl} (${n})` : `✦ ${lbl}`;
  });
  // 2. Price with KRW: 4,900원 / 9,900원
  s = s.replace(/([\d,]+)원/g, (_, num) => {
    return [`₩${num}`, `${num}韩元`, `${num}ウォン`, `₩${num}`][idx];
  });
  // 3. Registered devices: (등록 기기 1/3대)
  s = s.replace(/\(등록\s*기기\s*(\d+)\s*\/\s*(\d+)\s*대\)/g, (_, a, b) => {
    return [`(Devices ${a}/${b})`, `（已登记设备 ${a}/${b} 台）`, `（登録端末 ${a}/${b} 台）`, `(Dispositivos ${a}/${b})`][idx];
  });
  // 4. Server activation toast
  s = s.replace(/서버 인증 완료!\s*'([^']+)'이\(가\) 활성화되었습니다\s*([^✦]*)✦/g, (_, name, extra) => {
    const n = translateText(name, lang);
    const ex = translateText(extra.trim(), lang);
    const tail = ex ? ` ${ex}` : '';
    return [
      `Server verified! '${n}' activated${tail} ✦`,
      `服务器认证完成！“${n}”已激活${tail} ✦`,
      `サーバー認証完了！「${n}」を有効化しました${tail} ✦`,
      `¡Servidor verificado! '${n}' activado${tail} ✦`,
    ][idx];
  });
  // 5. Album created toast
  s = s.replace(/'([^']+)'\s*앨범을 만들었어요\./g, (_, name) => {
    const n = translateText(name, lang);
    return [`Created album '${n}'.`, `已创建“${n}”相册。`, `「${n}」アルバムを作成しました。`, `Álbum '${n}' creado.`][idx];
  });
  // 6. Patent B applied toast
  s = s.replace(/특허 B 적용:\s*(.+)\s+·\s+([^·✦]+?)\s+배치 완료\s*✦/g, (_, a, b) => {
    const ta = translateText(a.trim(), lang);
    const tb = translateText(b.trim(), lang);
    return [`Patent B applied: ${ta} · ${tb} ✦`, `专利 B 已应用：${ta} · ${tb} ✦`, `特許 B 適用：${ta}・${tb} 配置完了 ✦`, `Patente B aplicada: ${ta} · ${tb} ✦`][idx];
  });
  // 7. SHA-256 signature issued toast
  s = s.replace(/SHA-256 서명 발급 완료\s*\(([^)]+)\)\s*🛡️/g, (_, hash) => {
    return [`SHA-256 seal issued (${hash}) 🛡️`, `SHA-256 签名签发完成（${hash}）🛡️`, `SHA-256 署名を発行しました（${hash}）🛡️`, `Sello SHA-256 emitido (${hash}) 🛡️`][idx];
  });
  // 8. Combined layers summary
  s = s.replace(/결합 레이어\s*·\s*텍스트\s*(\d+)\s*·\s*스티커\s*(\d+)/g, (_, a, b) => {
    return [`Layers · Text ${a} · Stickers ${b}`, `结合图层 · 文字 ${a} · 贴纸 ${b}`, `結合レイヤー・テキスト ${a}・ステッカー ${b}`, `Capas · Texto ${a} · Stickers ${b}`][idx];
  });
  // 9. Frame / Tone meta
  s = s.replace(/프레임\s*·\s*(.+)/g, (_, v) => {
    const tv = translateText(v.trim(), lang);
    return [`Frame · ${tv}`, `相框 · ${tv}`, `フレーム・${tv}`, `Marco · ${tv}`][idx];
  });
  s = s.replace(/톤\s*·\s*(.+)/g, (_, v) => {
    const tv = translateText(v.trim(), lang);
    return [`Tone · ${tv}`, `色调 · ${tv}`, `トーン・${tv}`, `Tono · ${tv}`][idx];
  });
  // 10. Quoted frame/background/font/sticker/film-tone labels
  s = s.replace(/'([^']+)'\s*(프레임|감성 배경|폰트|스티커|필름 톤)/g, (_, name, kind) => {
    const tn = translateText(name, lang);
    const kindMap = {
      '프레임': ['Frame', '相框', 'フレーム', 'Marco'],
      '감성 배경': ['Background', '质感背景', '背景', 'Fondo'],
      '폰트': ['Font', '字体', 'フォント', 'Fuente'],
      '스티커': ['Sticker', '贴纸', 'ステッカー', 'Sticker'],
      '필름 톤': ['Film Tone', '胶片色调', 'フィルム調', 'Tono fílmico'],
    };
    const tk = kindMap[kind][idx];
    return [`'${tn}' ${tk}`, `“${tn}”${tk}`, `「${tn}」${tk}`, `${tk} '${tn}'`][idx];
  });
  // 11. Polar / HTTP errors
  s = s.replace(/이용 코드 인증에 실패했습니다\.\s*\(HTTP\s*([^)]+)\)/g, (_, c) => {
    return [`Access code verification failed. (HTTP ${c})`, `激活码验证失败。（HTTP ${c}）`, `利用コード認証に失敗しました。（HTTP ${c}）`, `Error al verificar código. (HTTP ${c})`][idx];
  });
  s = s.replace(/이 라이선스 키의 최대 기기 활성화 횟수\((\d+)대\)를 초과했거나 사용이 제한된 키입니다\./g, (_, n) => {
    return [
      `This license key exceeded its maximum activations (${n} devices) or is restricted.`,
      `此许可证密钥已超出最大激活设备数（${n}台）或已被限制使用。`,
      `このライセンスキーは最大有効化台数（${n}台）を超過したか利用制限中です。`,
      `Esta clave superó el máximo de activaciones (${n} dispositivos) o está restringida.`,
    ][idx];
  });
  s = s.replace(/Polar 라이선스 확인에 실패했습니다\.\s*\(HTTP\s*([^)]+)\)/g, (_, c) => {
    return [`Polar license check failed. (HTTP ${c})`, `Polar 许可证核验失败。（HTTP ${c}）`, `Polar ライセンス確認に失敗しました。（HTTP ${c}）`, `Error al comprobar licencia Polar. (HTTP ${c})`][idx];
  });
  s = s.replace(/Polar 인증 실패:\s*(.+)/g, (_, m) => {
    return [`Polar auth failed: ${m}`, `Polar 认证失败：${m}`, `Polar 認証失敗：${m}`, `Error Polar: ${m}`][idx];
  });
  s = s.replace(/Polar 인증 실패\s*\(HTTP\s*([^)]+)\)/g, (_, c) => {
    return [`Polar auth failed (HTTP ${c})`, `Polar 认证失败（HTTP ${c}）`, `Polar 認証失敗（HTTP ${c}）`, `Error Polar (HTTP ${c})`][idx];
  });
  s = s.replace(/만료되었거나 비활성화된 라이선스 키입니다\.\s*\(상태:\s*([^)]+)\)/g, (_, st) => {
    return [`Expired or inactive license key. (Status: ${st})`, `许可证密钥已过期或停用。（状态：${st}）`, `期限切れまたは無効なライセンスキーです。（状態：${st}）`, `Clave caducada o inactiva. (Estado: ${st})`][idx];
  });
  // 12. Light shot timestamp
  s = s.replace(/라이트 촬영\s+(.+)/g, (_, d) => {
    return [`Light Shot ${d}`, `轻拍摄 ${d}`, `ライト撮影 ${d}`, `Toma rápida ${d}`][idx];
  });

  return s;
}

export function translateText(text, lang = currentLang) {
  if (!text || lang === 'ko' || !HAS_KO.test(text)) return text;
  const idx = LANG_IDX[lang];
  if (idx === undefined) return text;

  const trimmed = text.trim();
  if (DICT[trimmed]) {
    const lead = text.match(/^\s*/)[0];
    const trail = text.match(/\s*$/)[0];
    return lead + DICT[trimmed][idx] + trail;
  }

  let out = applyPatterns(text, lang);
  if (!HAS_KO.test(out)) return out;

  const trimmedAfter = out.trim();
  if (DICT[trimmedAfter]) {
    const lead = out.match(/^\s*/)[0];
    const trail = out.match(/\s*$/)[0];
    return lead + DICT[trimmedAfter][idx] + trail;
  }

  for (let i = 0; i < SORTED_KEYS.length; i++) {
    const k = SORTED_KEYS[i];
    if (out.includes(k)) {
      out = out.split(k).join(DICT[k][idx]);
      if (!HAS_KO.test(out)) break;
    }
  }
  return out;
}

export function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && SUPPORTED.includes(saved)) return saved;
  } catch {}
  const nav = (typeof navigator !== 'undefined' && (navigator.language || navigator.userLanguage || '')) || 'ko';
  const low = nav.toLowerCase();
  if (low.startsWith('en')) return 'en';
  if (low.startsWith('zh')) return 'zh';
  if (low.startsWith('ja')) return 'ja';
  if (low.startsWith('es')) return 'es';
  return 'ko';
}

let currentLang = detectInitialLang();
const origTextMap = new WeakMap();
const lastTranslatedMap = new WeakMap();
const origAttrMap = new WeakMap();
const lastAttrMap = new WeakMap();
let origTitle = typeof document !== 'undefined' ? document.title : '';
let observer = null;
let isApplying = false;

export function getLang() {
  return currentLang;
}

export function t(str) {
  return translateText(str, currentLang);
}

function shouldSkipNode(el) {
  if (!el) return true;
  if (el.nodeType === 1) {
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return true;
    if (el.getAttribute('data-no-i18n') === '1') return true;
  }
  let cur = el.parentElement;
  while (cur) {
    if (cur.getAttribute && cur.getAttribute('data-no-i18n') === '1') return true;
    if (cur.tagName === 'SCRIPT' || cur.tagName === 'STYLE') return true;
    cur = cur.parentElement;
  }
  return false;
}

function translateElementAttrs(el) {
  if (!el || el.nodeType !== 1 || shouldSkipNode(el)) return;
  const attrs = ['placeholder', 'title', 'aria-label', 'alt'];
  let origs = origAttrMap.get(el);
  let lasts = lastAttrMap.get(el);
  for (const attr of attrs) {
    if (!el.hasAttribute(attr)) continue;
    const val = el.getAttribute(attr);
    if (!val) continue;
    if (!origs) { origs = {}; origAttrMap.set(el, origs); }
    if (!lasts) { lasts = {}; lastAttrMap.set(el, lasts); }
    if (origs[attr] === undefined || (val !== lasts[attr] && HAS_KO.test(val))) {
      if (HAS_KO.test(val)) origs[attr] = val;
    }
    if (origs[attr] !== undefined) {
      const target = currentLang === 'ko' ? origs[attr] : translateText(origs[attr], currentLang);
      if (val !== target) el.setAttribute(attr, target);
      lasts[attr] = target;
    }
  }
}

function translateSubtree(rootEl) {
  if (typeof document === 'undefined' || !rootEl) return;
  isApplying = true;
  try {
    if (rootEl.nodeType === 1) translateElementAttrs(rootEl);
    if (rootEl.querySelectorAll) {
      rootEl.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(translateElementAttrs);
    }
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (shouldSkipNode(parent)) continue;
      const val = node.nodeValue;
      if (!val || !val.trim()) continue;
      const prevTranslated = lastTranslatedMap.get(node);
      if (!origTextMap.has(node) || (val !== prevTranslated && HAS_KO.test(val))) {
        if (HAS_KO.test(val)) origTextMap.set(node, val);
      }
      const orig = origTextMap.get(node);
      if (orig !== undefined) {
        const target = currentLang === 'ko' ? orig : translateText(orig, currentLang);
        if (node.nodeValue !== target) node.nodeValue = target;
        lastTranslatedMap.set(node, target);
      }
    }
  } finally {
    isApplying = false;
  }
}

function buildLangSelect() {
  const sel = document.createElement('select');
  sel.className = 'yb-lang-select';
  sel.setAttribute('data-no-i18n', '1');
  sel.setAttribute('aria-label', 'Language');
  const opts = [
    ['ko', '🌐 한국어'],
    ['en', '🌐 EN'],
    ['zh', '🌐 中文'],
    ['ja', '🌐 日本語'],
    ['es', '🌐 ES'],
  ];
  for (const [val, label] of opts) {
    const o = document.createElement('option');
    o.value = val;
    o.textContent = label;
    if (val === currentLang) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener('change', (e) => setLang(e.target.value));
  return sel;
}

function ensureLangSwitcherMounted() {
  if (typeof document === 'undefined') return;
  const targets = document.querySelectorAll('.header-actions, .editor-header-actions, .camera-topbar');
  targets.forEach((box) => {
    const existing = box.querySelector('.yb-lang-select');
    if (existing) {
      if (existing.value !== currentLang) existing.value = currentLang;
    } else {
      box.prepend(buildLangSelect());
    }
  });
}

export function setLang(lang) {
  if (!SUPPORTED.includes(lang)) return;
  currentLang = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch {}
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    if (origTitle) document.title = lang === 'ko' ? origTitle : translateText(origTitle, lang);
    translateSubtree(document.body);
    ensureLangSwitcherMounted();
    document.querySelectorAll('.yb-lang-select').forEach((s) => { s.value = lang; });
  }
}

export function initI18n() {
  if (typeof document === 'undefined') return;
  if (!origTitle) origTitle = document.title;
  document.documentElement.lang = currentLang;
  if (origTitle) document.title = currentLang === 'ko' ? origTitle : translateText(origTitle, currentLang);
  ensureLangSwitcherMounted();
  translateSubtree(document.body);

  if (!observer && typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver((mutations) => {
      if (isApplying) return;
      for (const m of mutations) {
        if (m.type === 'childList') {
          m.addedNodes.forEach((n) => {
            if (n.nodeType === 1) translateSubtree(n);
            else if (n.nodeType === 3 && n.parentElement) translateSubtree(n.parentElement);
          });
        } else if (m.type === 'characterData' && m.target?.parentElement) {
          translateSubtree(m.target.parentElement);
        }
      }
      ensureLangSwitcherMounted();
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
}
