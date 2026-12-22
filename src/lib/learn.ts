export type LearnCat = '인사' | '감사/사과' | '식당' | '쇼핑' | '길찾기'

export type LearnPhrase = {
  id: string
  cat: LearnCat
  ja: string
  reading: string
  ko: string
  tip: string
}

export const LEARN_CATS: { id: LearnCat | 'all'; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: '인사', label: '인사' },
  { id: '감사/사과', label: '감사/사과' },
  { id: '식당', label: '식당' },
  { id: '쇼핑', label: '쇼핑' },
  { id: '길찾기', label: '길찾기' },
]

export const LEARN_PHRASES: LearnPhrase[] = [
  {
    id: 'l-konnichiwa',
    cat: '인사',
    ja: 'こんにちは',
    reading: '곤니치와',
    ko: '안녕하세요',
    tip: '낮에 쓰는 기본 인사예요. 아침엔 おはようございます, 저녁엔 こんばんは.',
  },
  {
    id: 'l-ohayo',
    cat: '인사',
    ja: 'おはようございます',
    reading: '오하요고자이마스',
    ko: '안녕하세요 (아침)',
    tip: '호텔이나 가게에서 오전에 쓰면 정중해요. 친구 사이면 おはよう로 줄여도 됩니다.',
  },
  {
    id: 'l-konbanwa',
    cat: '인사',
    ja: 'こんばんは',
    reading: '콤반와',
    ko: '안녕하세요 (저녁)',
    tip: '해가 진 뒤에 씁니다. 밤에 인사할 때 이 한마디면 충분해요.',
  },
  {
    id: 'l-hajimemashite',
    cat: '인사',
    ja: 'はじめまして',
    reading: '하지메마시테',
    ko: '처음 뵙겠습니다',
    tip: '처음 만날 때 씁니다. 이어서 よろしくお願いします를 붙이면 자연스러워요.',
  },
  {
    id: 'l-yoroshiku',
    cat: '인사',
    ja: 'よろしくお願いします',
    reading: '요로시쿠오네가이시마스',
    ko: '잘 부탁합니다',
    tip: '인사, 부탁, 계산 뒤에도 폭넓게 씁니다. 처음 인사할 때 하지메마시테와 세트로 자주 나와요.',
  },
  {
    id: 'l-arigato',
    cat: '감사/사과',
    ja: 'ありがとうございます',
    reading: '아리가토고자이마스',
    ko: '감사합니다',
    tip: '직원에게는 이 표현이 무난해요. 편한 사이면 ありがとう로 줄여도 됩니다.',
  },
  {
    id: 'l-sumimasen',
    cat: '감사/사과',
    ja: 'すみません',
    reading: '스미마센',
    ko: '죄송합니다 / 저기요',
    tip: '사과, 길을 물을 때, 직원을 부를 때 가장 많이 쓰는 만능 표현이에요.',
  },
  {
    id: 'l-gomen',
    cat: '감사/사과',
    ja: 'ごめんなさい',
    reading: '고멘나사이',
    ko: '미안합니다',
    tip: '조금 더 직접적인 사과예요. 가게에서는 すみません이 더 자연스러워요.',
  },
  {
    id: 'l-doitashi',
    cat: '감사/사과',
    ja: 'どういたしまして',
    reading: '도이타시마시테',
    ko: '천만에요',
    tip: '감사를 들었을 때 씁니다. 가벼운 자리에서는 고개만 끄덕여도 됩니다.',
  },
  {
    id: 'l-menu',
    cat: '식당',
    ja: 'メニューをください',
    reading: '메뉴오 쿠다사이',
    ko: '메뉴 주세요',
    tip: '자리에 앉은 뒤 직원이 안 오면 이 말로 부탁하세요.',
  },
  {
    id: 'l-kore',
    cat: '식당',
    ja: 'これください',
    reading: '고레 쿠다사이',
    ko: '이거 주세요',
    tip: '메뉴나 진열대를 가리키며 쓰면 됩니다. 손가락으로 집어 보여도 좋아요.',
  },
  {
    id: 'l-oishikatta',
    cat: '식당',
    ja: 'おいしかったです',
    reading: '오이시카타데스',
    ko: '맛있었어요',
    tip: '계산 전이나 나갈 때 한마디 하면 분위기가 좋아져요. 먹는 중이면 おいしいです.',
  },
  {
    id: 'l-kaikei',
    cat: '식당',
    ja: 'お会計お願いします',
    reading: '오카이케이 오네가이시마스',
    ko: '계산이요',
    tip: '손을 살짝 들며 말해도 되고, 계산대에 가서 말해도 됩니다.',
  },
  {
    id: 'l-ikura',
    cat: '쇼핑',
    ja: 'いくらですか',
    reading: '이쿠라데스카',
    ko: '얼마예요?',
    tip: '가격표가 없거나 확인하고 싶을 때, 물건을 가리키며 물으면 통해요.',
  },
  {
    id: 'l-card',
    cat: '쇼핑',
    ja: 'カードで払えますか',
    reading: '카도데 하라에마스카',
    ko: '카드로 결제되나요?',
    tip: '작은 가게는 현금만 받는 곳이 있어요. 계산 전에 한 번 물어 보세요.',
  },
  {
    id: 'l-fukuro',
    cat: '쇼핑',
    ja: '袋をお願いします',
    reading: '후쿠로오 오네가이시마스',
    ko: '봉투 주세요',
    tip: '일본은 봉투가 유료인 가게가 많아요. 필요 없으면 袋は結構です.',
  },
  {
    id: 'l-daijobu',
    cat: '쇼핑',
    ja: '大丈夫です',
    reading: '다이죠부데스',
    ko: '괜찮아요',
    tip: '사양하거나 「괜찮습니다」라고 할 때. 봉지·포인트 카드를 거절할 때도 씁니다.',
  },
  {
    id: 'l-eki',
    cat: '길찾기',
    ja: '駅はどこですか',
    reading: '에키와 도코데스카',
    ko: '역이 어디예요?',
    tip: '앞에 장소만 바꿔도 됩니다. 예: トイレはどこですか, この住所はどこですか.',
  },
  {
    id: 'l-wakarimashita',
    cat: '길찾기',
    ja: 'わかりました',
    reading: '와카리마시타',
    ko: '알겠습니다',
    tip: '안내를 알아들었을 때 씁니다. 고개만 끄덕여도 되지만, 말로 하면 더 분명해요.',
  },
  {
    id: 'l-moichido',
    cat: '길찾기',
    ja: 'もう一度お願いします',
    reading: '모이치도 오네가이시마스',
    ko: '한번만 다시 말씀해 주세요',
    tip: '말이 빠르거나 못 알아들었을 때. 미안한 표정과 같이 쓰면 좋아요.',
  },
]

export function phrasesByCat(cat: LearnCat | 'all'): LearnPhrase[] {
  return cat === 'all' ? LEARN_PHRASES : LEARN_PHRASES.filter((p) => p.cat === cat)
}

export function phraseById(id: string): LearnPhrase | undefined {
  return LEARN_PHRASES.find((p) => p.id === id)
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  return window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.toLowerCase().startsWith('ja'))
}

/** Browser TTS. No API key. iOS Safari may need a user gesture and a ja-JP voice installed. */
export function speakJa(text: string): boolean {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false
  const synth = window.speechSynthesis
  const utter = new SpeechSynthesisUtterance(text)
  utter.lang = 'ja-JP'
  utter.rate = 0.92
  const apply = () => {
    const v = pickVoice()
    if (v) utter.voice = v
  }
  apply()
  if (!pickVoice()) {
    const once = () => {
      apply()
      synth.removeEventListener('voiceschanged', once)
    }
    synth.addEventListener('voiceschanged', once)
  }
  synth.cancel()
  synth.speak(utter)
  return true
}

export function hasJaVoice(): boolean {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false
  return !!pickVoice()
}

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export type QuizQ = { phrase: LearnPhrase; options: string[]; correct: number }

export function makeQuiz(pool: LearnPhrase[], n = 8): QuizQ[] {
  const src = shuffle(pool).slice(0, Math.min(n, pool.length))
  return src.map((phrase) => {
    const wrong = shuffle(LEARN_PHRASES.filter((p) => p.id !== phrase.id).map((p) => p.ko)).slice(0, 3)
    const options = shuffle([phrase.ko, ...wrong])
    return { phrase, options, correct: options.indexOf(phrase.ko) }
  })
}
