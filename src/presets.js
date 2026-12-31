// Presets for Backgrounds, Frames, Fonts, Text Styles, SVG Stickers, and Light RAW Film Tones

export const ASPECT_RATIOS = [
  { id: '3:4', label: '폴라로이드 3:4', width: 900, height: 1200 },
  { id: '4:5', label: '엽서 4:5', width: 960, height: 1200 },
  { id: '1:1', label: '정사각 1:1', width: 1080, height: 1080 },
  { id: '9:16', label: '스토리 9:16', width: 900, height: 1600 },
];

export const FRAME_STYLES = [
  { id: 'polaroid', name: '폴라로이드', desc: '하단 넓은 여백' },
  { id: 'taped', name: '테이프 인화', desc: '모서리 마스킹테이프' },
  { id: 'postcard', name: '감성 엽서', desc: '균일한 종이 여백' },
  { id: 'film', name: '35mm 필름', desc: '필름 스프로킷 프레임' },
  { id: 'stamp', name: '우표 컷', desc: '톱니 우표 테두리' },
  { id: 'arch', name: '아치 윈도우', desc: '부드러운 아치 창' },
  { id: 'full', name: '풀 프레임', desc: '여백 없이 가득' },
];

export const BACKGROUNDS = [
  // Paper solids
  { id: 'cream-paper', name: '크림 페이퍼', type: 'solid', color: '#FAF6EE', pattern: 'paper', ink: '#2F2924' },
  { id: 'warm-ivory', name: '웜 아이보리', type: 'solid', color: '#F3EADB', pattern: 'paper', ink: '#3A3128' },
  { id: 'kraft-tan', name: '크라프트지', type: 'solid', color: '#DFCBB2', pattern: 'paper', ink: '#3B2C1E' },
  { id: 'sage-mist', name: '세이지 그린', type: 'solid', color: '#DFE6DC', pattern: 'paper', ink: '#28362B' },
  { id: 'dusty-rose', name: '더스티 로즈', type: 'solid', color: '#F0DFDC', pattern: 'paper', ink: '#4A2C2A' },
  { id: 'sky-linen', name: '아침 하늘', type: 'solid', color: '#DEE7F0', pattern: 'paper', ink: '#243447' },
  { id: 'charcoal-film', name: '필름 차콜', type: 'solid', color: '#242220', pattern: 'paper', ink: '#F5EFE4' },
  { id: 'espresso', name: '에스프레소', type: 'solid', color: '#382B24', pattern: 'paper', ink: '#F6EDE2' },

  // Gradients
  { id: 'sunset-peach', name: '제주 노을', type: 'gradient', colors: ['#FCE6D4', '#F3BFA8', '#DF9988'], angle: 155, ink: '#3B241E' },
  { id: 'dawn-mist', name: '새벽 안개', type: 'gradient', colors: ['#E8EEF5', '#F4ECE6', '#F8E3D4'], angle: 140, ink: '#2F3640' },
  { id: 'forest-fog', name: '숲속 아침', type: 'gradient', colors: ['#E4ECE3', '#CDD9C9', '#EAE4D3'], angle: 160, ink: '#293729' },
  { id: 'midnight-ink', name: '밤바다', type: 'gradient', colors: ['#1E2738', '#2E3B4E', '#4A4352'], angle: 165, ink: '#F4EFE6' },

  // Diary Patterns
  { id: 'grid-note', name: '모눈 다이어리', type: 'pattern', color: '#FAF7F0', lineColor: 'rgba(139, 121, 102, 0.18)', pattern: 'grid', ink: '#332C26' },
  { id: 'lined-note', name: '줄노트', type: 'pattern', color: '#FBF8F1', lineColor: 'rgba(143, 123, 100, 0.22)', pattern: 'lined', ink: '#352E28' },
  { id: 'dot-journal', name: '도트 저널', type: 'pattern', color: '#F8F4EC', lineColor: 'rgba(130, 112, 95, 0.28)', pattern: 'dots', ink: '#352E28' },
  { id: 'gingham-beige', name: '베이지 체크', type: 'pattern', color: '#FAF5EB', lineColor: 'rgba(205, 179, 149, 0.24)', pattern: 'gingham', ink: '#3D3125' },
  { id: 'gingham-blue', name: '소다 체크', type: 'pattern', color: '#F4F8FB', lineColor: 'rgba(144, 177, 206, 0.22)', pattern: 'gingham', ink: '#26384A' },
];

export const FONTS = [
  { id: 'gowun', name: '고운바탕', family: '"Gowun Batang", Georgia, serif', sample: '오늘의 여백' },
  { id: 'nanum-pen', name: '나눔손글씨', family: '"Nanum Pen Script", cursive', sample: '기억하고 싶은 순간' },
  { id: 'gaegu', name: '개구 다꾸체', family: '"Gaegu", cursive', sample: '바람이 좋았던 날' },
  { id: 'song-myung', name: '송명 에디토리얼', family: '"Song Myung", serif', sample: 'JEJU 2026' },
  { id: 'noto', name: '깔끔 고딕', family: '"Noto Sans KR", sans-serif', sample: '여행의 기록' },
];

export const TEXT_STYLES = [
  { id: 'plain', name: '기본' },
  { id: 'highlight', name: '형광펜' },
  { id: 'tape', name: '종이 라벨' },
  { id: 'pill', name: '반투명 박스' },
  { id: 'stamp', name: '필름 날짜' },
];

export const TEXT_COLORS = [
  '#2F2924',
  '#5C4A3B',
  '#8C4A32',
  '#3A5243',
  '#2C4257',
  '#FAF6EE',
  '#FF8A3D',
  '#C95B6B',
];

// Crisp Light RAW Photo Tone Presets (Subtle, tasteful, not over-processed)
export const FILM_PRESETS = [
  {
    id: 'original',
    name: '원본 RAW',
    values: { exposure: 0, contrast: 0, warmth: 0, saturation: 0, grain: 0, vignette: false },
  },
  {
    id: 'kodak-warm',
    name: '코닥 웜',
    values: { exposure: 4, contrast: 6, warmth: 16, saturation: 6, grain: 14, vignette: true },
  },
  {
    id: 'fuji-daylight',
    name: '후지 청량',
    values: { exposure: 5, contrast: 4, warmth: -10, saturation: 10, grain: 10, vignette: false },
  },
  {
    id: 'golden-hour',
    name: '노을빛',
    values: { exposure: 3, contrast: 8, warmth: 24, saturation: 12, grain: 12, vignette: true },
  },
  {
    id: 'soft-matte',
    name: '흐린날 보정',
    values: { exposure: 10, contrast: -6, warmth: 8, saturation: -4, grain: 8, vignette: false },
  },
  {
    id: 'mono-film',
    name: '흑백 필름',
    values: { exposure: 2, contrast: 14, warmth: 0, saturation: -100, grain: 22, vignette: true },
  },
];

// Hand-crafted crisp SVG vector stickers (scale cleanly at 2x canvas export!)
export const STICKER_CATEGORIES = [
  { id: 'tape', name: '마스킹 테이프' },
  { id: 'travel', name: '여행 스탬프' },
  { id: 'mood', name: '감성 오브제' },
  { id: 'words', name: '손글씨 데코' },
];

export const STICKERS = [
  // Tapes
  {
    id: 'tape-kraft',
    category: 'tape',
    name: '크라프트 테이프',
    width: 170,
    height: 46,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 46">
      <path d="M4 3 L165 5 L162 12 L167 19 L163 27 L166 36 L163 43 L6 41 L9 33 L3 25 L8 17 L2 10 Z" fill="#D8B88C" fill-opacity="0.82" stroke="#B89364" stroke-opacity="0.35" stroke-width="1"/>
      <line x1="12" y1="14" x2="156" y2="15" stroke="#FFF8EB" stroke-opacity="0.22" stroke-width="1"/>
      <line x1="14" y1="30" x2="154" y2="31" stroke="#8C6B43" stroke-opacity="0.14" stroke-width="1"/>
    </svg>`,
  },
  {
    id: 'tape-check-sage',
    category: 'tape',
    name: '세이지 체크 테이프',
    width: 170,
    height: 46,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 46">
      <defs>
        <pattern id="sg" width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="#DCE5D8"/>
          <rect width="7" height="14" fill="#B5C8AE" fill-opacity="0.5"/>
          <rect width="14" height="7" fill="#B5C8AE" fill-opacity="0.5"/>
        </pattern>
      </defs>
      <path d="M5 4 L166 4 L162 13 L167 23 L162 34 L166 42 L5 42 L9 33 L3 23 L8 13 Z" fill="url(#sg)" fill-opacity="0.88" stroke="#99B092" stroke-opacity="0.4"/>
    </svg>`,
  },
  {
    id: 'tape-rose-dot',
    category: 'tape',
    name: '로즈 도트 테이프',
    width: 170,
    height: 46,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 46">
      <defs>
        <pattern id="rd" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="#F2D7D3"/>
          <circle cx="8" cy="8" r="2.2" fill="#D58F86" fill-opacity="0.7"/>
        </pattern>
      </defs>
      <path d="M4 5 L165 4 L161 15 L166 26 L162 36 L165 42 L5 42 L8 32 L3 21 L8 12 Z" fill="url(#rd)" fill-opacity="0.86"/>
    </svg>`,
  },
  {
    id: 'tape-cream-stripe',
    category: 'tape',
    name: '스트라이프 테이프',
    width: 170,
    height: 46,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 46">
      <defs>
        <pattern id="cs" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="12" height="12" fill="#F5EFE3"/>
          <rect width="4" height="12" fill="#C9A882" fill-opacity="0.55"/>
        </pattern>
      </defs>
      <path d="M5 4 L166 5 L162 15 L166 25 L162 35 L165 42 L4 41 L8 31 L3 21 L8 11 Z" fill="url(#cs)" fill-opacity="0.9"/>
    </svg>`,
  },

  // Travel stamps
  {
    id: 'stamp-airmail',
    category: 'travel',
    name: '항공우편 스탬프',
    width: 148,
    height: 92,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 148 92">
      <rect x="4" y="4" width="140" height="84" rx="6" fill="none" stroke="#B65143" stroke-width="2.5" stroke-dasharray="6 3"/>
      <rect x="11" y="11" width="126" height="70" rx="3" fill="none" stroke="#B65143" stroke-width="1.2"/>
      <text x="74" y="41" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" fill="#B65143" letter-spacing="2.5">PAR AVION</text>
      <line x1="28" y1="50" x2="120" y2="50" stroke="#B65143" stroke-width="1"/>
      <text x="74" y="68" text-anchor="middle" font-family="sans-serif" font-size="10.5" fill="#B65143" letter-spacing="2">MEMORY POST</text>
    </svg>`,
  },
  {
    id: 'stamp-round-trip',
    category: 'travel',
    name: '여권 도장',
    width: 120,
    height: 120,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="54" fill="none" stroke="#3C5A72" stroke-width="2.4" stroke-opacity="0.88"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#3C5A72" stroke-width="1.1" stroke-dasharray="3 3" stroke-opacity="0.8"/>
      <path d="M40 58 L60 44 L80 58 M60 44 L60 76 M50 67 L70 67" fill="none" stroke="#3C5A72" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="60" y="32" text-anchor="middle" font-family="Georgia, serif" font-size="10" font-weight="700" fill="#3C5A72" letter-spacing="2">BON VOYAGE</text>
      <text x="60" y="95" text-anchor="middle" font-family="sans-serif" font-size="9" fill="#3C5A72" letter-spacing="1.8">ARCHIVED</text>
    </svg>`,
  },
  {
    id: 'stamp-ticket',
    category: 'travel',
    name: '빈티지 티켓',
    width: 156,
    height: 76,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 76">
      <path d="M12 6 H144 V26 A12 12 0 0 0 144 50 V70 H12 V50 A12 12 0 0 0 12 26 Z" fill="#F4E6CA" stroke="#9B7A54" stroke-width="2"/>
      <line x1="110" y1="12" x2="110" y2="64" stroke="#9B7A54" stroke-width="1.2" stroke-dasharray="4 3"/>
      <text x="61" y="34" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="700" fill="#5D442B" letter-spacing="1.5">ADMIT ONE</text>
      <text x="61" y="53" text-anchor="middle" font-family="monospace" font-size="10" fill="#8A6844">NO. 0428 • TRIP</text>
      <text x="128" y="42" text-anchor="middle" font-family="Georgia, serif" font-size="10" font-weight="700" fill="#8A6844" transform="rotate(-90 128 38)">TICKET</text>
    </svg>`,
  },
  {
    id: 'stamp-plane',
    category: 'travel',
    name: '종이비행기',
    width: 112,
    height: 82,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 82">
      <path d="M10 66 Q32 58 46 46" fill="none" stroke="#6E5A49" stroke-width="1.8" stroke-dasharray="4 4" stroke-linecap="round"/>
      <path d="M44 43 L98 16 L76 62 L62 49 L44 43 Z" fill="#FAF4E8" stroke="#4D3E32" stroke-width="2" stroke-linejoin="round"/>
      <path d="M98 16 L62 49 L62 64 L71 54" fill="none" stroke="#4D3E32" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`,
  },

  // Mood objects
  {
    id: 'mood-flower',
    category: 'mood',
    name: '들꽃 한 송이',
    width: 96,
    height: 116,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 116">
      <path d="M48 54 Q45 84 52 108" fill="none" stroke="#5D7558" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M48 80 Q32 76 28 66 Q40 66 48 76" fill="#8AA382" stroke="#5D7558" stroke-width="1.5"/>
      <path d="M49 88 Q65 82 70 72 Q58 72 49 82" fill="#8AA382" stroke="#5D7558" stroke-width="1.5"/>
      <g fill="#F8E2D8" stroke="#B57A6C" stroke-width="1.4">
        <ellipse cx="48" cy="24" rx="9" ry="14"/>
        <ellipse cx="48" cy="52" rx="9" ry="14"/>
        <ellipse cx="34" cy="38" rx="14" ry="9"/>
        <ellipse cx="62" cy="38" rx="14" ry="9"/>
      </g>
      <circle cx="48" cy="38" r="8" fill="#E9B959" stroke="#B88732" stroke-width="1.4"/>
    </svg>`,
  },
  {
    id: 'mood-sparkle',
    category: 'mood',
    name: '반짝임',
    width: 94,
    height: 94,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 94 94">
      <path d="M44 10 Q46 38 74 40 Q46 42 44 70 Q42 42 14 40 Q42 38 44 10 Z" fill="#E7BA5A" stroke="#B0812B" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M74 60 Q75 70 85 71 Q75 72 74 82 Q73 72 63 71 Q73 70 74 60 Z" fill="#F2D082" stroke="#B0812B" stroke-width="1.3"/>
      <circle cx="24" cy="68" r="3.5" fill="#E7BA5A"/>
    </svg>`,
  },
  {
    id: 'mood-heart-wax',
    category: 'mood',
    name: '실링 왁스 하트',
    width: 96,
    height: 96,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <path d="M48 10 C67 8 83 21 86 41 C89 60 76 82 55 86 C34 90 12 75 10 53 C8 32 23 12 48 10 Z" fill="#B64E46" stroke="#8E352E" stroke-width="2"/>
      <circle cx="48" cy="48" r="29" fill="none" stroke="#D2776F" stroke-width="1.5" stroke-opacity="0.7"/>
      <path d="M48 62 C36 53 31 45 34 38 C37 32 45 34 48 40 C51 34 59 32 62 38 C65 45 60 53 48 62 Z" fill="#DF8F88" fill-opacity="0.78"/>
    </svg>`,
  },
  {
    id: 'mood-coffee',
    category: 'mood',
    name: '커피 한 잔',
    width: 100,
    height: 100,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <path d="M36 28 Q33 20 38 14 M50 26 Q47 18 52 12 M64 28 Q61 20 66 14" fill="none" stroke="#8A6C55" stroke-width="2" stroke-linecap="round"/>
      <path d="M24 38 H70 V64 C70 76 60 82 47 82 C34 82 24 76 24 64 Z" fill="#FAF4E8" stroke="#5A4535" stroke-width="2.2"/>
      <path d="M70 44 H78 C84 44 86 58 78 62 H70" fill="none" stroke="#5A4535" stroke-width="2.2"/>
      <ellipse cx="47" cy="38" rx="23" ry="5" fill="#A97B56" stroke="#5A4535" stroke-width="2"/>
      <ellipse cx="47" cy="84" rx="30" ry="5" fill="#E6D8C4" stroke="#5A4535" stroke-width="1.8"/>
    </svg>`,
  },
  {
    id: 'mood-camera',
    category: 'mood',
    name: '필름 카메라',
    width: 112,
    height: 86,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 86">
      <rect x="12" y="22" width="88" height="54" rx="8" fill="#3B3530" stroke="#24201C" stroke-width="2"/>
      <rect x="12" y="22" width="88" height="16" rx="6" fill="#DDD3C5" stroke="#24201C" stroke-width="2"/>
      <rect x="34" y="12" width="28" height="11" rx="3" fill="#DDD3C5" stroke="#24201C" stroke-width="2"/>
      <circle cx="58" cy="52" r="18" fill="#5A534C" stroke="#E8DFD1" stroke-width="2.4"/>
      <circle cx="58" cy="52" r="11" fill="#232930"/>
      <circle cx="54" cy="48" r="3" fill="#FFFFFF" fill-opacity="0.65"/>
      <rect x="82" y="17" width="10" height="5" rx="2" fill="#B55A4A"/>
    </svg>`,
  },
  {
    id: 'mood-moon',
    category: 'mood',
    name: '초승달과 별',
    width: 96,
    height: 96,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
      <path d="M58 18 A30 30 0 1 0 78 64 A23 23 0 1 1 58 18 Z" fill="#F1CF7A" stroke="#BA923A" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="68" cy="30" r="3.2" fill="#F1CF7A"/>
      <circle cx="77" cy="44" r="2.2" fill="#F1CF7A"/>
    </svg>`,
  },

  // Handwritten word deco
  {
    id: 'word-memory',
    category: 'words',
    name: 'Memory',
    width: 150,
    height: 60,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 60">
      <text x="75" y="38" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="30" fill="#5E4636">Memory</text>
      <path d="M26 47 Q75 42 124 46" fill="none" stroke="#B68B66" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'word-goodday',
    category: 'words',
    name: 'Good Day',
    width: 156,
    height: 58,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 58">
      <rect x="8" y="8" width="140" height="42" rx="21" fill="#F4E3C9" stroke="#9F7C57" stroke-width="1.6"/>
      <text x="78" y="35" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#5D442B" letter-spacing="1.2">GOOD DAY ✦</text>
    </svg>`,
  },
  {
    id: 'word-traveling',
    category: 'words',
    name: '여행의 기록',
    width: 156,
    height: 56,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 56">
      <rect x="6" y="8" width="144" height="40" rx="4" fill="#FAF5EA" stroke="#6E5A49" stroke-width="1.5"/>
      <rect x="11" y="13" width="134" height="30" rx="2" fill="none" stroke="#B59B82" stroke-width="0.9"/>
      <text x="78" y="34" text-anchor="middle" font-family="'Gowun Batang', Georgia, serif" font-size="16" font-weight="700" fill="#4B3B2E" letter-spacing="2">여행의 기록</text>
    </svg>`,
  },
  {
    id: 'word-remember',
    category: 'words',
    name: '오늘을 기억해',
    width: 162,
    height: 56,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 162 56">
      <path d="M12 34 Q81 26 150 36 L148 46 Q81 38 14 45 Z" fill="#F2D2A9" fill-opacity="0.72"/>
      <text x="81" y="37" text-anchor="middle" font-family="'Gowun Batang', serif" font-size="18" font-weight="700" fill="#4A3828" letter-spacing="1">오늘을 기억해</text>
    </svg>`,
  },
];

export function getDefaultEditState(overrides = {}) {
  return {
    aspectRatio: '3:4',
    frameStyle: 'polaroid',
    backgroundId: 'cream-paper',
    padding: 72,
    photoRadius: 4,
    photoScale: 1,
    photoOffsetX: 0,
    photoOffsetY: 0,
    filmPreset: 'original',
    adjustments: {
      exposure: 0,
      contrast: 0,
      warmth: 0,
      saturation: 0,
      grain: 0,
      vignette: false,
    },
    texts: [],
    stickers: [],
    ...overrides,
  };
}
