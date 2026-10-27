export type Quality = 'low' | 'medium' | 'high'

import type { CardDomain } from './cards'

export type GameSettings = {
  quality: Quality
  frameRate: '30' | '60'
  brightness: number
  cardEffects: boolean
  masterVolume: number
  musicVolume: number
  sfxVolume: number
  voiceVolume: number
  muted: boolean
  historyHints: boolean
  autoSave: boolean
}

export const defaultSettings: GameSettings = {
  quality: 'high',
  frameRate: '60',
  brightness: 100,
  cardEffects: true,
  masterVolume: 80,
  musicVolume: 70,
  sfxVolume: 75,
  voiceVolume: 60,
  muted: false,
  historyHints: true,
  autoSave: true,
}

/* ── 人的六维 ──
   你扮演的是一个人，不是一国。所以本钱是「他的才具」，不是「国家的库存」。
   原先那套民心/国库/军力/威望是国家的四本账，套在李白、杜甫身上讲不通 ——
   一个诗人没有国库可以掉。

   六维既是他的能力，也是他的本钱：
   一件事办下来，动的是他哪一面，那一面就涨一点或损一点。
   过一幕，隔了几年，六维按年纪重新校准 —— 这就是「成长」。 */

export type FacultyKey = 'zhi' | 'zheng' | 'wu' | 'tong' | 'mei' | 'yi'

export const facultiesMeta = [
  { key: 'zhi', label: '智力', brief: '谋略、识人、判断' },
  { key: 'zheng', label: '政治', brief: '朝堂周旋、权术' },
  { key: 'wu', label: '武力', brief: '个人勇武、临阵' },
  { key: 'tong', label: '统率', brief: '治军、用人、后勤' },
  { key: 'mei', label: '魅力', brief: '声望、感召、诗名' },
  { key: 'yi', label: '意志', brief: '定力、韧性、气节' },
] as const satisfies readonly { key: FacultyKey; label: string; brief: string }[]

export type FacultyState = Record<FacultyKey, number>

/** 身份专属的「身外之物」：帝王有国库与民心，诗人有诗名。
    它们不进对局的护甲，只做抉择的门槛与结局的判词。 */
export type EstateKey = 'guoku' | 'minxin' | 'shiming'

export const estatesMeta = [
  { key: 'guoku', label: '国库', brief: '能动用的钱粮' },
  { key: 'minxin', label: '民心', brief: '百姓是否认你' },
  { key: 'shiming', label: '诗名', brief: '天下人传不传你的句子' },
] as const satisfies readonly { key: EstateKey; label: string; brief: string }[]

export type EstateState = Partial<Record<EstateKey, number>>

/** 一个数可以落在六维，也可以落在身外之物上 */
export type Effects = Partial<Record<FacultyKey | EstateKey, number>>

/* 兼容旧名：老代码里 ResourceKey / ResourceState 遍地都是，
   语义现在指「六维」，保留别名让调用点不必一起改名 */
export type ResourceKey = FacultyKey
export type ResourceState = FacultyState
export const resourcesMeta = facultiesMeta

/** 默认六维 —— 没有 start 的人物用这一套 */
export const defaultFaculties: FacultyState = {
  zhi: 62,
  zheng: 58,
  wu: 55,
  tong: 52,
  mei: 60,
  yi: 58,
}

export const initialResources: FacultyState = defaultFaculties

export const resourceLabel = (key: FacultyKey): string =>
  facultiesMeta.find((r) => r.key === key)?.label ?? key

/** 六维的显示名（短），给窄处用 */
export const facultyShort: Record<FacultyKey, string> = {
  zhi: '智',
  zheng: '政',
  wu: '武',
  tong: '统',
  mei: '魅',
  yi: '意',
}

export const facultyKeys: FacultyKey[] = ['zhi', 'zheng', 'wu', 'tong', 'mei', 'yi']

export const estateLabel = (key: EstateKey): string =>
  estatesMeta.find((r) => r.key === key)?.label ?? key

export const isEstateKey = (key: string): key is EstateKey =>
  estatesMeta.some((r) => r.key === key)

/* ── 场景：事件即背景。同一张底图靠取景 + 调色区分昼夜与情境 ── */

export type Scene = {
  image: string
  /** object-position 取景 */
  position: string
  /** 底色调色 */
  filter: string
  /** 压在画面上的渐变，负责文字可读性 */
  veil: string
  /** 抉择后的画面调色 —— 这就是「背景更换」 */
  afterFilter: string
  afterVeil: string
  flip?: boolean
}

const dawnGate: Scene = {
  image: '/images/event-xuanwu.png',
  position: 'center 42%',
  filter: 'saturate(0.95) contrast(1.02) brightness(0.92)',
  veil:
    'linear-gradient(to bottom, oklch(0.16 0.02 45 / 0.92) 0%, oklch(0.16 0.02 45 / 0.34) 26%, oklch(0.16 0.02 45 / 0.28) 46%, oklch(0.14 0.012 50 / 0.86) 72%, oklch(0.13 0.01 50 / 0.98) 100%)',
  afterFilter: 'saturate(0.34) contrast(1.14) brightness(0.62) sepia(0.18)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.2 0.06 35 / 0.94) 0%, oklch(0.2 0.06 35 / 0.55) 30%, oklch(0.18 0.02 45 / 0.9) 74%, oklch(0.13 0.01 50 / 0.98) 100%)',
}

const riverMist: Scene = {
  image: '/images/menu-bg.png',
  position: 'center 62%',
  filter: 'saturate(0.42) brightness(0.5) contrast(1.22) hue-rotate(-10deg)',
  veil:
    'linear-gradient(to bottom, oklch(0.15 0.02 240 / 0.94) 0%, oklch(0.2 0.03 220 / 0.5) 30%, oklch(0.16 0.02 230 / 0.6) 55%, oklch(0.13 0.01 50 / 0.97) 100%)',
  afterFilter: 'saturate(0.2) brightness(0.42) contrast(1.26) sepia(0.3)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.2 0.07 30 / 0.9) 0%, oklch(0.18 0.03 40 / 0.62) 34%, oklch(0.13 0.01 50 / 0.98) 100%)',
}

const palaceHall: Scene = {
  image: '/images/game-bg.png',
  position: 'center 52%',
  filter: 'saturate(1.02) brightness(0.94) contrast(1.04)',
  veil:
    'linear-gradient(to bottom, oklch(0.15 0.02 60 / 0.88) 0%, oklch(0.15 0.02 60 / 0.18) 32%, oklch(0.15 0.02 60 / 0.42) 58%, oklch(0.13 0.01 50 / 0.96) 100%)',
  afterFilter: 'saturate(0.55) brightness(0.7) contrast(1.08)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.2 0.05 70 / 0.92) 0%, oklch(0.17 0.02 55 / 0.7) 36%, oklch(0.13 0.01 50 / 0.98) 100%)',
}

const palaceFlank: Scene = {
  image: '/images/game-bg.png',
  position: 'center 32%',
  filter: 'sepia(0.24) saturate(0.82) brightness(1.02) contrast(1.02)',
  veil:
    'linear-gradient(to bottom, oklch(0.16 0.03 55 / 0.86) 0%, oklch(0.16 0.03 55 / 0.16) 30%, oklch(0.15 0.02 55 / 0.42) 58%, oklch(0.13 0.01 50 / 0.96) 100%)',
  afterFilter: 'sepia(0.42) saturate(0.42) brightness(0.62)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.22 0.07 55 / 0.9) 0%, oklch(0.17 0.03 50 / 0.68) 38%, oklch(0.13 0.01 50 / 0.98) 100%)',
  flip: true,
}

const nightRaid: Scene = {
  image: '/images/event-xuanwu.png',
  position: 'center 55%',
  filter: 'saturate(0.22) brightness(0.52) contrast(1.32) hue-rotate(190deg)',
  veil:
    'linear-gradient(to bottom, oklch(0.14 0.03 250 / 0.95) 0%, oklch(0.16 0.04 245 / 0.42) 28%, oklch(0.14 0.02 250 / 0.62) 58%, oklch(0.12 0.01 250 / 0.98) 100%)',
  afterFilter: 'saturate(0.12) brightness(0.4) contrast(1.4) sepia(0.15)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.18 0.05 245 / 0.94) 0%, oklch(0.14 0.03 250 / 0.72) 36%, oklch(0.11 0.01 250 / 0.98) 100%)',
  flip: true,
}

const scrollStudy: Scene = {
  image: '/images/game-bg.png',
  position: 'center 78%',
  filter: 'grayscale(0.4) brightness(0.62) contrast(1.12)',
  veil:
    'linear-gradient(to bottom, oklch(0.15 0.01 60 / 0.92) 0%, oklch(0.15 0.01 60 / 0.3) 30%, oklch(0.15 0.01 60 / 0.55) 60%, oklch(0.13 0.01 50 / 0.98) 100%)',
  afterFilter: 'grayscale(0.6) brightness(0.5) contrast(1.18) sepia(0.22)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.2 0.04 60 / 0.9) 0%, oklch(0.16 0.02 55 / 0.7) 38%, oklch(0.13 0.01 50 / 0.98) 100%)',
}

/* 塞外雪原：冷青调 + 高对比，用于汉匈战事 */
const steppeSnow: Scene = {
  image: '/images/event-xuanwu.png',
  position: 'center 68%',
  filter: 'saturate(0.18) brightness(0.66) contrast(1.3) hue-rotate(168deg)',
  veil:
    'linear-gradient(to bottom, oklch(0.15 0.025 210 / 0.94) 0%, oklch(0.2 0.03 205 / 0.34) 30%, oklch(0.16 0.02 210 / 0.52) 58%, oklch(0.12 0.01 220 / 0.98) 100%)',
  afterFilter: 'saturate(0.1) brightness(0.44) contrast(1.36) sepia(0.12)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.19 0.04 210 / 0.94) 0%, oklch(0.14 0.02 215 / 0.74) 36%, oklch(0.11 0.01 220 / 0.98) 100%)',
}

/* 黄沙战场：土黄沙尘调 */
const dustStorm: Scene = {
  image: '/images/game-bg.png',
  position: 'center 66%',
  filter: 'sepia(0.42) saturate(0.62) brightness(0.72) contrast(1.12)',
  veil:
    'linear-gradient(to bottom, oklch(0.17 0.04 62 / 0.93) 0%, oklch(0.24 0.05 68 / 0.3) 28%, oklch(0.19 0.03 62 / 0.5) 56%, oklch(0.13 0.01 50 / 0.98) 100%)',
  afterFilter: 'sepia(0.62) saturate(0.34) brightness(0.5) contrast(1.16)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.22 0.06 58 / 0.92) 0%, oklch(0.17 0.03 55 / 0.72) 38%, oklch(0.13 0.01 50 / 0.98) 100%)',
}

/* 狱中：极暗、去色，四周压死 */
const inkCell: Scene = {
  image: '/images/event-xuanwu.png',
  position: 'center 50%',
  filter: 'grayscale(0.85) brightness(0.34) contrast(1.4)',
  veil:
    'linear-gradient(to bottom, oklch(0.1 0.005 60 / 0.97) 0%, oklch(0.13 0.01 55 / 0.62) 30%, oklch(0.1 0.005 60 / 0.8) 62%, oklch(0.08 0.005 60 / 0.99) 100%)',
  afterFilter: 'grayscale(0.92) brightness(0.28) contrast(1.3) sepia(0.1)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.12 0.02 45 / 0.96) 0%, oklch(0.09 0.005 60 / 0.88) 40%, oklch(0.07 0.005 60 / 0.99) 100%)',
  flip: true,
}

/* 夜江：深青水面，用于赤壁 */
const riverNight: Scene = {
  image: '/images/menu-bg.png',
  position: 'center 72%',
  filter: 'saturate(0.3) brightness(0.4) contrast(1.3) hue-rotate(196deg)',
  veil:
    'linear-gradient(to bottom, oklch(0.13 0.02 235 / 0.96) 0%, oklch(0.17 0.03 230 / 0.36) 28%, oklch(0.14 0.02 235 / 0.58) 58%, oklch(0.1 0.01 240 / 0.98) 100%)',
  afterFilter: 'saturate(0.16) brightness(0.36) contrast(1.24) sepia(0.2)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.18 0.05 40 / 0.92) 0%, oklch(0.13 0.02 235 / 0.8) 36%, oklch(0.1 0.01 240 / 0.98) 100%)',
}

/* 渡海：灰蓝天水 */
const seaCross: Scene = {
  image: '/images/menu-bg.png',
  position: 'center 28%',
  filter: 'saturate(0.34) brightness(0.58) contrast(1.16) hue-rotate(184deg)',
  veil:
    'linear-gradient(to bottom, oklch(0.16 0.03 220 / 0.9) 0%, oklch(0.22 0.04 215 / 0.4) 30%, oklch(0.16 0.02 220 / 0.66) 60%, oklch(0.12 0.01 220 / 0.98) 100%)',
  afterFilter: 'saturate(0.2) brightness(0.46) contrast(1.2) sepia(0.16)',
  afterVeil:
    'linear-gradient(to bottom, oklch(0.2 0.05 50 / 0.9) 0%, oklch(0.14 0.02 220 / 0.76) 38%, oklch(0.11 0.01 220 / 0.98) 100%)',
}

/* ── 事件与抉择 ── */

export type Choice = {
  id: string
  title: string
  detail: string
  effects: Effects
  isHistorical: boolean
  outcome: string
  /** 抉择后的画面注解，用于结算卡上的小字 */
  aftermath: string
  /** 走通这条路凭的是哪两维国力：主维在前、旁证在后。
      缺省时由 effects 推导，见 lib/paths.ts */
  means?: ResourceKey[]
}

export type GameEvent = {
  id: string
  name: string
  /** 公元纪年，用于时间轴排序；公元前为负数 */
  year: number
  era: string
  type: '主线' | '精英' | 'Boss' | '抉择'
  difficulty: 1 | 2 | 3
  scene: Scene
  description: string
  choices: Choice[]
  history: {
    choice: string
    result: string
    analysis: string
  }
}

export type CharacterClass = '帝王' | '文臣' | '武将' | '文人' | '诗人'

export const characterClasses: CharacterClass[] = ['帝王', '文臣', '武将', '文人', '诗人']

/**
 * 各类人物的气力 —— 这一局的血。
 *
 * 帝王与武将扛得住几下，文臣文人的本钱在别处。四维是护甲，
 * 气力是命；数值标定见 lib/duel.ts 的 DAMAGE_SCALE / ARMOR_SOFT。
 * 诗人比文人更脆一分：他们的战场不在朝堂，输赢也不全由刀兵定。
 */
export const classVigor: Record<CharacterClass, number> = {
  帝王: 32,
  武将: 34,
  文臣: 28,
  文人: 26,
  诗人: 26,
}

/* ── 唐分四期 ──
   一个朝代做深，就不能只摆三个人。初唐的刀兵、盛唐的诗酒、
   中唐的藩镇、晚唐的残照，是四段气质完全不同的局。
   分期写在人物身上，择朝页按四条长卷铺开。 */
export type TangPeriod = '初唐' | '盛唐' | '中唐' | '晚唐'

export const tangPeriods: TangPeriod[] = ['初唐', '盛唐', '中唐', '晚唐']

export type PeriodInfo = {
  name: TangPeriod
  years: string
  /** 一句话气质 */
  tagline: string
  /** 这一期在讲什么 —— 择朝页长卷上的一句说明 */
  brief: string
}

export const tangPeriodInfo: Record<TangPeriod, PeriodInfo> = {
  初唐: {
    name: '初唐',
    years: '618 — 712',
    tagline: '刀锋未冷，制度方立。',
    brief: '玄武门的血还没干，渭水对岸的马蹄已到。开国者要在刀与笔之间，把「唐」这个字立住。',
  },
  盛唐: {
    name: '盛唐',
    years: '712 — 762',
    tagline: '九天阊阖开宫殿。',
    brief: '万国衣冠拜冕旒，也是诗人最敢说大话的年月。盛世的光越亮，它的裂缝就越不容易被看见。',
  },
  中唐: {
    name: '中唐',
    years: '762 — 835',
    tagline: '疮痍未复，藩镇渐骄。',
    brief: '安史之后，朝廷还在，天下已不是原来那个天下。征税、削藩、养兵，每一项都在向百姓要东西。',
  },
  晚唐: {
    name: '晚唐',
    years: '835 — 907',
    tagline: '夕阳无限好，只是近黄昏。',
    brief: '甘露之变后，宦官执刀，党争未歇。有人在等一场雨，有人已经开始写挽歌。',
  },
}

export type Character = {
  id: string
  dynastyId: string
  name: string
  className: CharacterClass
  /** 唐分四期。择朝页按这一条排长卷，择人页按期分组 */
  period?: TangPeriod
  title: string
  era: string
  /** 生卒年 */
  lifespan: string
  /** 无立绘时用姓氏印章代替 */
  seal: string
  portrait?: string
  tagline: string
  difficulty: '入门' | '进阶' | '挑战'
  /** 这个人的起手六维。它是「你的底子」：
      它决定开局哪条路走得通（主维不到 58 的路是封着的），
      也是结局页「较开局」那根基准线 */
  start?: ResourceState
  /** 身外之物：帝王有国库与民心，诗人有诗名。
      不进对局的护甲，只做抉择的门槛与结局的判词 ——
      一个诗人没有国库可以掉，但天子有。 */
  estate?: EstateState
  /** 必须按时间正序排列 —— 解锁依赖顺序 */
  events: GameEvent[]
}

/* ── 朝代 ── */

export type Dynasty = {
  id: string
  /** 单字，用于大字水印与印章 */
  name: string
  fullName: string
  years: string
  /** 一句话气质，写在卡片上 */
  tagline: string
  description: string
  /** 朝代主色，卡片描边与高光用 */
  accent: string
  /** 卡片底色径向渐变 */
  glow: string
  /** 择朝横幅的背景水墨 */
  image: string
  /** 横幅裁切时的取景位置 */
  focus: string
  /** 画的主体在左侧时镜向，把亭台让到压墨少的一侧 */
  flip?: boolean
  available: boolean
  /** 当前主攻的朝代。择朝页只把这一个铺开，其余收进「后续卷」 */
  primary?: boolean
}

export const dynasties: Dynasty[] = [
  {
    id: 'qin',
    name: '秦',
    fullName: '大秦',
    years: '前 221 — 前 207',
    tagline: '六王毕，四海一。',
    description: '郡县、度量、文字一统，十五年而亡。',
    accent: 'oklch(0.56 0.03 60)',
    glow: 'radial-gradient(ellipse at 50% 30%, oklch(0.3 0.02 60 / 0.9) 0%, oklch(0.16 0.008 60 / 0.98) 75%)',
    image: '/images/dynasty-qin.jpg',
    focus: '50% 58%',
    flip: true,
    available: false,
  },
  {
    id: 'han',
    name: '汉',
    fullName: '大汉',
    years: '前 202 — 220',
    tagline: '犯我强汉者，虽远必诛。',
    description: '黄老之后独尊儒术，从和亲到封狼居胥，四百年间定型了中国。',
    accent: 'oklch(0.66 0.14 45)',
    glow: 'radial-gradient(ellipse at 50% 28%, oklch(0.34 0.06 45 / 0.95) 0%, oklch(0.15 0.012 45 / 0.98) 78%)',
    image: '/images/dynasty-han.jpg',
    focus: '50% 66%',
    available: false,
  },
  {
    id: 'tang',
    name: '唐',
    fullName: '大唐',
    years: '618 — 907',
    tagline: '九天阊阖开宫殿，万国衣冠拜冕旒。',
    description: '初唐的刀兵、盛唐的诗酒、中唐的藩镇、晚唐的残照 —— 一个朝代，四副面孔。',
    accent: 'oklch(0.76 0.1 82)',
    glow: 'radial-gradient(ellipse at 50% 28%, oklch(0.36 0.05 70 / 0.95) 0%, oklch(0.16 0.012 60 / 0.98) 78%)',
    image: '/images/dynasty-tang.jpg',
    focus: '50% 56%',
    flip: true,
    available: true,
    primary: true,
  },
  {
    id: 'song',
    name: '宋',
    fullName: '大宋',
    years: '960 — 1279',
    tagline: '与士大夫共治天下。',
    description: '文治登峰，武功跛足。党争、变法与偏安，构成这个王朝的底色。',
    accent: 'oklch(0.66 0.07 195)',
    glow: 'radial-gradient(ellipse at 50% 28%, oklch(0.3 0.04 205 / 0.95) 0%, oklch(0.15 0.012 220 / 0.98) 78%)',
    image: '/images/dynasty-song.jpg',
    focus: '50% 58%',
    flip: true,
    available: false,
  },
  {
    id: 'ming',
    name: '明',
    fullName: '大明',
    years: '1368 — 1644',
    tagline: '天子守国门，君王死社稷。',
    description: '洪武之严、永乐之远、万历之怠，剧本正在撰写。',
    accent: 'oklch(0.58 0.09 25)',
    glow: 'radial-gradient(ellipse at 50% 28%, oklch(0.26 0.04 25 / 0.95) 0%, oklch(0.14 0.01 25 / 0.98) 78%)',
    image: '/images/dynasty-ming.jpg',
    focus: '50% 60%',
    available: false,
  },
]

export const findDynasty = (id: string) => dynasties.find((d) => d.id === id)

export const charactersOfDynasty = (dynastyId: string) =>
  characters.filter((c) => c.dynastyId === dynastyId)

/** 当前主攻的朝代 —— 择朝页只铺开这一个 */
export const primaryDynasty = () => dynasties.find((d) => d.primary) ?? dynasties[0]

/** 还没铺开的朝代，收进「后续卷」 */
export const laterDynasties = () => dynasties.filter((d) => d.id !== primaryDynasty().id)

export const charactersOfPeriod = (dynastyId: string, period: TangPeriod) =>
  characters.filter((c) => c.dynastyId === dynastyId && c.period === period)

/** 某一期的人物总数与已完成事件数，用于长卷上的进度 */
export const periodProgress = (
  dynastyId: string,
  period: TangPeriod,
  completed: Record<string, number[]>,
) => {
  const roster = charactersOfPeriod(dynastyId, period)
  const total = roster.reduce((n, c) => n + c.events.length, 0)
  const done = roster.reduce((n, c) => n + (completed[c.id]?.length ?? 0), 0)
  return { people: roster.length, total, done }
}

export const findCharacter = (id: string) => characters.find((c) => c.id === id)

/* ── 人物与事件 ── */

export const characters: Character[] = [
  /* ══════════ 汉 ══════════ */
  {
    id: 'wudi',
    dynastyId: 'han',
    name: '刘彻',
    className: '帝王',
    title: '汉孝武皇帝',
    era: '建元 — 后元',
    lifespan: '前 156 — 前 87',
    seal: '刘',
    portrait: '/images/characters/wudi.jpg',
    tagline: '以一代人之力，把汉家推到极盛，也推到极疲。',
    difficulty: '挑战',
    start: { zhi: 72, zheng: 88, wu: 62, tong: 78, mei: 80, yi: 85 },
    estate: { guoku: 66, minxin: 58 },
    events: [
      {
        id: 'jianyuan',
        name: '建元新政',
        year: -140,
        era: '建元元年 · 前 140 年',
        type: '主线',
        difficulty: 2,
        scene: palaceFlank,
        description:
          '你十六岁即位，欲以儒术更张旧政：列侯就国、废除关卡、举贤良方正。可窦太后仍握虎符，她信奉的是黄老无为。诏书刚刚发出，长乐宫的使者就到了殿外。',
        choices: [
          {
            id: 'a',
            title: '暂罢新政，隐忍待时',
            detail: '撤回诏令，保赵绾、王臧性命，静待祖母百年之后。',
            effects: { zheng: -8, yi: 4 },
            isHistorical: true,
            outcome: '新政尽废，赵绾、王臧下狱自尽。你学会了在未掌实权前，不轻易亮出主张。',
            aftermath: '诏书化灰，长乐宫的灯还亮着。',
          },
          {
            id: 'b',
            title: '力挺赵绾，与太后争锋',
            detail: '以天子之名驳回长乐宫干预，正面对抗窦氏。',
            effects: { zheng: 10, mei: -6, tong: -8 },
            isHistorical: false,
            outcome: '朝局骤紧，太后党羽反扑，你被架空近一年，新政人物尽数去职。',
            aftermath: '少年天子的第一课，是被自己的宫殿关在门外。',
          },
          {
            id: 'c',
            title: '转向军务，先握兵权',
            detail: '搁置文治之争，从期门、羽林中培植自己的军官。',
            effects: { wu: 8, zheng: -4 },
            isHistorical: false,
            outcome: '你暗中掌握了一支亲军，但文官集团认为天子好战，士林观望。',
            aftermath: '未央宫的夜里，多了甲胄摩擦的声音。',
          },
        ],
        history: {
          choice: '暂罢新政，隐忍待时',
          result:
            '建元二年，窦太后迫使武帝废除新政，赵绾、王臧下狱自杀。武帝隐忍六年，直至建元六年太后崩，才重新起用儒生。',
          analysis:
            '这不是妥协，而是成本计算：十六岁的皇帝没有兵权与人事权，硬碰只会提前出局。此后他改用「设制度、养亲信」的慢办法，把权力一点点搬回自己手里。',
        },
      },
      {
        id: 'tui-en',
        name: '推恩令',
        year: -127,
        era: '元朔二年 · 前 127 年',
        type: '精英',
        difficulty: 2,
        scene: palaceHall,
        description:
          '主父偃入见：诸侯王之地动辄数十城，子弟却只能由嫡长子承袭。「愿陛下令诸侯得推恩分子弟，以地侯之。」削藩的刀，可以包在恩赏的绸子里。',
        choices: [
          {
            id: 'a',
            title: '行推恩令，分诸侯之地',
            detail: '令诸侯王分封子弟为侯，国分为数，不复能与中央抗衡。',
            effects: { zheng: 12, mei: 6 },
            isHistorical: true,
            outcome: '诸侯欣然受诏，国土却在不流血中碎成数十块。此后汉廷再无七国之忧。',
            aftermath: '藩王的子孙都得了侯印，也都失去了封国。',
          },
          {
            id: 'b',
            title: '直接削藩，效景帝旧法',
            detail: '下诏削夺支郡，以强令收权。',
            effects: { tong: -10, zheng: -6 },
            isHistorical: false,
            outcome: '诸侯震恐，数国合谋举兵，朝廷调兵三月方平，元气为之一损。',
            aftermath: '战报与削藩诏一同堆在案头。',
          },
          {
            id: 'c',
            title: '厚赐诸侯，以恩结之',
            detail: '不加分割，反增封邑与赏金，换取表面顺从。',
            effects: { tong: -14, zheng: 4 },
            isHistorical: false,
            outcome: '诸侯感念天恩，然其国愈富，尾大不掉之势已成。',
            aftermath: '恩赏的车队绵延十里，朝廷的地图却没变。',
          },
        ],
        history: {
          choice: '行推恩令，分诸侯之地',
          result:
            '元朔二年，武帝采主父偃之议行推恩令。诸侯王死后，封地由诸子分领，大国不过十余城。此后诸侯「惟得衣食租税」，再无军政之权。',
          analysis:
            '推恩令的高明在于「让受益者替你执行政策」——庶子们为了分到土地，会主动催促父亲上表。权力集中没有付出战争成本，这是制度设计的胜利。',
        },
      },
      {
        id: 'luntai',
        name: '轮台之诏',
        year: -89,
        era: '征和四年 · 前 89 年',
        type: 'Boss',
        difficulty: 3,
        scene: steppeSnow,
        description:
          '巫蛊之祸后，太子刘据身死，李广利降匈奴，关东流民百万。桑弘羊请增轮台屯田、再征西域。案上摊着两份奏章：一份要钱，一份要命。',
        choices: [
          {
            id: 'a',
            title: '下轮台诏，与民休息',
            detail: '罢屯田、禁苛暴、止擅赋，明言「当今务在禁苛暴，止擅赋，力本农」。',
            effects: { mei: 18, zheng: -8, tong: -6 },
            isHistorical: true,
            outcome: '诏书传至郡国，流民渐归田亩。两年后你崩于五柞宫，留下一个还能延续的帝国。',
            aftermath: '这是你第一次在诏书里承认自己错了。',
          },
          {
            id: 'b',
            title: '再征匈奴，雪前耻',
            detail: '增兵轮台，三路出塞，以战功压服朝议。',
            effects: { wu: -18, tong: -16, mei: -10 },
            isHistorical: false,
            outcome: '三路大军两路失利，关中丁壮再征，郡国盗贼蜂起。',
            aftermath: '战报比雪片更密，粮仓比脸更空。',
          },
          {
            id: 'c',
            title: '讳而不言，粉饰太平',
            detail: '不罪己也不加赋，命郡国奏报「岁稔民安」。',
            effects: { mei: -12, zheng: -10 },
            isHistorical: false,
            outcome: '朝堂上歌舞升平，关东的饥民开始成群结队地向西走。',
            aftermath: '奏章里的丰年，与路上的白骨。',
          },
        ],
        history: {
          choice: '下轮台诏，与民休息',
          result:
            '征和四年，武帝下《轮台诏》，深陈既往之悔，罢轮台屯田，封丞相田千秋为富民侯，与民休息。昭帝、宣帝继之，遂有「昭宣中兴」。',
          analysis:
            '一个执政五十年的皇帝公开否定自己，比开疆拓土更难。轮台诏没有挽回太子之死，却让帝国避免了秦式的瞬间崩塌——这是「止损」的政治价值。',
        },
      },
    ],
  },
  {
    id: 'weiqing',
    dynastyId: 'han',
    name: '卫青',
    className: '武将',
    title: '大将军 · 长平侯',
    era: '元光 — 元封',
    lifespan: '? — 前 106',
    seal: '卫',
    portrait: '/images/characters/weiqing.jpg',
    tagline: '骑奴出身，七战七捷，从不居功。',
    difficulty: '进阶',
    start: { zhi: 66, zheng: 45, wu: 82, tong: 95, mei: 58, yi: 78 },
    events: [
      {
        id: 'longcheng',
        name: '龙城之战',
        year: -129,
        era: '元光六年 · 前 129 年',
        type: '主线',
        difficulty: 2,
        scene: steppeSnow,
        description:
          '四万骑兵分四路出塞。公孙敖失军七千，李广被俘后夺马逃归，公孙贺无功而返。你这一路，面前是匈奴祭天的龙城。',
        choices: [
          {
            id: 'a',
            title: '直捣龙城，焚其祭天之所',
            detail: '不救友军、不避锋矢，直取匈奴圣城。',
            effects: { wu: -6, tong: 16 },
            isHistorical: true,
            outcome: '斩首七百，焚其祭天之所而还。四路之中唯你建功，汉军自此敢于出塞。',
            aftermath: '火光烧了整夜，草原的门第一次被推开。',
          },
          {
            id: 'b',
            title: '稳守边塞，不轻出塞',
            detail: '保存实力，等友军消息再定进退。',
            effects: { tong: -2, zheng: -8 },
            isHistorical: false,
            outcome: '你全身而退，四路皆无功，朝议认为汉军仍非匈奴敌手。',
            aftermath: '边塞的烽火照了一夜，什么也没发生。',
          },
          {
            id: 'c',
            title: '合兵一路，与李广同进',
            detail: '改道接应李广，放弃奇袭之机。',
            effects: { mei: -4, wu: -8 },
            isHistorical: false,
            outcome: '你救回了李广的残部，却错失战机，两路皆空手而归。',
            aftermath: '李广活着回来了，功劳簿上却空着。',
          },
        ],
        history: {
          choice: '直捣龙城，焚其祭天之所',
          result:
            '元光六年，卫青率万骑出上谷，直捣龙城，斩首虏七百，是汉匈战争以来汉军的首次主动出击得手。卫青由此封关内侯。',
          analysis:
            '七百首级在战果上微不足道，意义在于证明「匈奴可击」。此前汉军习惯防守，这一战改写了整个朝廷对战争的预期。',
        },
      },
      {
        id: 'mobei',
        name: '漠北决战',
        year: -119,
        era: '元狩四年 · 前 119 年',
        type: 'Boss',
        difficulty: 3,
        scene: dustStorm,
        description:
          '出塞千余里，你与单于本部遭遇。敌军以万骑冲阵，日将落，风沙大起，两军对面不相见。此刻若退，全军必溃；若进，胜负未知。',
        choices: [
          {
            id: 'a',
            title: '以武刚车结环阵，待风起击之',
            detail: '车阵自环为营，纵五千骑当敌，趁风沙掩护两翼包抄。',
            effects: { wu: -14, tong: 20 },
            isHistorical: true,
            outcome: '风沙中你纵兵左右翼夹击，单于见势不敌，乘六骡车突围远遁。',
            aftermath: '风停了，沙上只剩一道车辙通向北方。',
          },
          {
            id: 'b',
            title: '全军突击，抢在大风前',
            detail: '不等部署，趁士气正盛一战破敌。',
            effects: { wu: -20, tong: 6 },
            isHistorical: false,
            outcome: '混战中汉军阵型散乱，虽杀伤相当，却让单于率主力脱身。',
            aftermath: '血本无归的一场胜仗。',
          },
          {
            id: 'c',
            title: '退守受降城，保全部众',
            detail: '不与单于主力死战，退保坚城。',
            effects: { wu: -4, tong: -12 },
            isHistorical: false,
            outcome: '你保住了人马，也放走了单于。此后十年，北边烽火未息。',
            aftermath: '城墙上的人都在看北方，没有人说话。',
          },
        ],
        history: {
          choice: '以武刚车结环阵，待风起击之',
          result:
            '元狩四年，卫青出定襄千余里，以武刚车结环阵，纵五千骑当匈奴，趁日暮大风纵两翼包抄，单于仅率数百骑遁走。霍去病同期封狼居胥。',
          analysis:
            '这一战的关键是把「不利条件」变成掩护：风沙让匈奴看不清汉军的两翼，也让汉军的机动得以隐蔽。名将从不用天气当借口，只当变量。',
        },
      },
    ],
  },
  {
    id: 'simaqian',
    dynastyId: 'han',
    name: '司马迁',
    className: '文人',
    title: '太史令 · 中书令',
    era: '元封 — 太始',
    lifespan: '前 145 — 前 86',
    seal: '司',
    portrait: '/images/characters/simaqian.jpg',
    tagline: '忍辱三十年，只为把话说完整。',
    difficulty: '进阶',
    start: { zhi: 92, zheng: 40, wu: 30, tong: 35, mei: 70, yi: 95 },
    events: [
      {
        id: 'liling',
        name: '李陵之祸',
        year: -99,
        era: '天汉二年 · 前 99 年',
        type: '精英',
        difficulty: 3,
        scene: palaceHall,
        description:
          '李陵五千步卒深入浚稽山，力尽而降。满朝皆言其罪，唯你看出他只是无援。陛下问你看法，殿上三十余人的目光都落在你身上。',
        choices: [
          {
            id: 'a',
            title: '直言李陵之忠，为其辩白',
            detail: '陈其以少击众之功，言其降非本心，必欲得当以报汉。',
            effects: { zheng: 14, yi: 4 },
            isHistorical: true,
            outcome: '陛下大怒，以「沮贰师、诬罔」下你于狱。家贫不足以自赎，终受腐刑。',
            aftermath: '殿上的砖很凉，你记住了每一块的位置。',
          },
          {
            id: 'b',
            title: '缄口不言，随众附和',
            detail: '顺着朝议定罪，保住太史令之职。',
            effects: { zheng: -10, tong: 4 },
            isHistorical: false,
            outcome: '你保住了官位，也保住了《史记》的编纂，却从此在每一页上看见自己的沉默。',
            aftermath: '笔尖悬在竹简上，久久未落。',
          },
          {
            id: 'c',
            title: '上书请以家财赎其罪',
            detail: '不辩是非，只求以金赎人。',
            effects: { tong: -12, zheng: 2 },
            isHistorical: false,
            outcome: '赎金不收，陛下仍以「为降将游说」论罪，你依旧下狱。',
            aftermath: '钱没有送出去，罪名却已经写好。',
          },
        ],
        history: {
          choice: '直言李陵之忠，为其辩白',
          result:
            '司马迁为李陵辩护，触怒武帝，被定为「诬罔」之罪。按律可纳钱赎免，家贫不能自赎，遂受腐刑。出狱后任中书令，发愤完成《史记》。',
          analysis:
            '他并非不知风险，而是认为「史官若在此刻沉默，此后所写的一切都不算数」。这一句话的代价是身体，回报是一部敢写汉高祖无赖、敢写今上求仙的史书。',
        },
      },
      {
        id: 'baorenan',
        name: '报任安书',
        year: -93,
        era: '太始四年 · 前 93 年',
        type: '抉择',
        difficulty: 2,
        scene: scrollStudy,
        description:
          '任安来信，责你「不能推贤进士」。他不知你受刑后每见宫中镜子都要低头。回信，等于把伤口摊开给人看；不回，等于承认自己已经认命。',
        choices: [
          {
            id: 'a',
            title: '忍辱著书，成一家之言',
            detail: '回书明志：「人固有一死，或重于泰山，或轻于鸿毛。」',
            effects: { yi: 18, mei: 6 },
            isHistorical: true,
            outcome: '《史记》一百三十篇成，藏之名山，副在京师，俟后世圣人君子。',
            aftermath: '灯下最后一卷竹简，写的是别人的列传。',
          },
          {
            id: 'b',
            title: '归隐山林，不再涉朝',
            detail: '辞去中书令，隐居茂陵，不问世事。',
            effects: { zheng: -6, yi: 2 },
            isHistorical: false,
            outcome: '书稿未竟，散佚过半。后世只知其名，不见其文。',
            aftermath: '山中的日子很长，竹简上的字越来越少。',
          },
          {
            id: 'c',
            title: '依附权贵，求取富贵',
            detail: '借中书令之便交结外戚，换取荫庇。',
            effects: { tong: 10, yi: -16 },
            isHistorical: false,
            outcome: '你得了富贵，也被列入了后来的《佞幸传》。',
            aftermath: '府门车马喧腾，书房积了灰。',
          },
        ],
        history: {
          choice: '忍辱著书，成一家之言',
          result:
            '司马迁在《报任安书》中自陈受刑之辱与著书之志，称「究天人之际，通古今之变，成一家之言」。《史记》成书后藏于名山，至宣帝时由其外孙杨恽公之于世。',
          analysis:
            '这封信是中国最早的「作者自述」。他把私人屈辱写成了公共理由：不是我怕死，是这本书还没写完。从此，史书有了作者的第一人称。',
        },
      },
    ],
  },

  /* ══════════ 唐 ══════════ */
  {
    id: 'taizong',
    dynastyId: 'tang',
    name: '李世民',
    className: '帝王',
    period: '初唐',
    title: '秦王 · 天策上将',
    era: '隋末 · 唐初',
    lifespan: '598 — 649',
    seal: '李',
    portrait: '/images/characters/taizong.jpg',
    tagline: '刀锋与史笔之间，走出一条贞观之路。',
    difficulty: '入门',
    start: { zhi: 80, zheng: 86, wu: 88, tong: 95, mei: 82, yi: 80 },
    estate: { guoku: 62, minxin: 68 },
    events: [
      {
        id: 'xuanwu',
        name: '玄武门之变',
        year: 626,
        era: '武德九年 · 公元 626 年',
        type: 'Boss',
        difficulty: 3,
        scene: dawnGate,
        description:
          '太子建成与齐王元吉忌惮秦王功高，欲除之而后快。府中谋士力劝先发制人，长孙无忌、尉迟敬德皆在帐下待命。抉择之时已至。',
        choices: [
          {
            id: 'a',
            title: '伏兵玄武门，先发制人',
            detail: '调遣尉迟敬德、长孙无忌率府兵于玄武门设伏。',
            effects: { wu: -15, zheng: 20 },
            means: ['wu', 'zheng'],
            isHistorical: true,
            outcome: '你于玄武门伏兵，太子与齐王伏诛，三日后被立为太子。',
            aftermath: '宫门血迹未干，晨钟照旧敲响。',
          },
          {
            id: 'b',
            title: '上书高祖，请求公断',
            detail: '将太子密谋据实奏报，寄望父皇主持公道。',
            effects: { yi: 5, zheng: -12 },
            means: ['zheng', 'yi'],
            isHistorical: false,
            outcome: '高祖犹豫不决，太子一党借机发难，秦王府元气大伤。',
            aftermath: '奏疏留中不发，府中人心离散。',
          },
          {
            id: 'c',
            title: '请镇洛阳，避其锋芒',
            detail: '离开长安，坐镇东都，以待时变。',
            effects: { tong: -8, zheng: -10 },
            means: ['zheng', 'tong'],
            isHistorical: false,
            outcome: '你远离权力中枢，太子逐步瓦解秦王府势力，局势日渐被动。',
            aftermath: '东都的宫墙很高，长安的消息越来越迟。',
          },
        ],
        history: {
          choice: '伏兵玄武门，先发制人',
          result:
            '公元 626 年七月初二，李世民于玄武门射杀太子李建成，尉迟敬德斩齐王李元吉。高祖随即立李世民为太子，两月后禅位，是为唐太宗。',
          analysis:
            '彼时秦王府与东宫矛盾已不可调和，太子掌握京城禁军且得高祖偏信。李世民若不先发制人，极可能被各个击破。此为不可改变的「历史锚点」。',
        },
      },
      {
        id: 'weishui',
        name: '渭水之盟',
        year: 626,
        era: '武德九年 · 公元 626 年',
        type: '精英',
        difficulty: 3,
        scene: riverMist,
        description:
          '颉利可汗率十余万骑直抵渭水便桥，长安城内兵力空虚。你甫登大宝，朝野震动。隔水相望，对方的马刀在雾里泛着白光。',
        choices: [
          {
            id: 'a',
            title: '单骑临渭，斥退颉利',
            detail: '只带六骑出玄武门，隔水责其背盟，同时许以金帛。',
            effects: { zheng: 18, tong: -20 },
            means: ['zheng', 'tong'],
            isHistorical: true,
            outcome: '颉利见你仪容整肃、军容有序，疑有伏兵，遂斩白马盟于便桥而退。',
            aftermath: '白马血入渭水，长安躲过一场浩劫。',
          },
          {
            id: 'b',
            title: '闭城固守，待其自退',
            detail: '坚壁清野，不与野战，等草原补给耗尽。',
            effects: { wu: -8, mei: -6 },
            means: ['wu', 'tong'],
            isHistorical: false,
            outcome: '突厥游骑四出劫掠，京畿农事尽废，百姓怨声载道。',
            aftermath: '城门紧闭，城外的麦田被踏成泥。',
          },
          {
            id: 'c',
            title: '倾军决战于渭水',
            detail: '尽发关中府兵，与突厥决战于河岸。',
            effects: { wu: -22, zheng: 8, tong: -15 },
            means: ['wu', 'zheng'],
            isHistorical: false,
            outcome: '血战竟日，虽斩获颇多，但新募之兵折损过半，元气大伤。',
            aftermath: '河水赤了三日，胜也是惨胜。',
          },
        ],
        history: {
          choice: '单骑临渭，斥退颉利',
          result:
            '李世民仅带六骑至渭水南岸，隔水责颉利背约。突厥见唐军旌旗不乱、疑有伏兵，遂请和。双方斩白马盟于便桥，突厥引兵北归。',
          analysis:
            '此时唐朝刚经历内乱，关中兵力不足，硬拼必败。李世民以帝王之身行险，是靠「信息不对称」换来的和平。此后三年，他练兵积谷，终在阴山雪耻。',
        },
      },
      {
        id: 'zhenguan',
        name: '贞观朝会',
        year: 627,
        era: '贞观元年 · 公元 627 年',
        type: '主线',
        difficulty: 2,
        scene: palaceHall,
        description:
          '新朝初立，朝堂上争论不休：是循周制分封宗室以屏藩王室，还是废分封、行郡县，把权力收归中枢？群臣各执一词，烛火映着一张张犹疑的脸。',
        choices: [
          {
            id: 'a',
            title: '纳魏征之谏，废分封',
            detail: '罢宗室刺史之权，专任贤能，以科举与考课取士。',
            effects: { mei: 12, zheng: 6 },
            means: ['mei', 'zheng'],
            isHistorical: true,
            outcome: '分封之议遂罢。此后二十余年，寒门士子渐入朝堂，贞观之治由此奠基。',
            aftermath: '烛影摇红，一份诏书改写了百年门第。',
          },
          {
            id: 'b',
            title: '行分封，屏藩王室',
            detail: '封宗室子弟为世袭刺史，各镇一方。',
            effects: { zheng: -10, tong: 6 },
            means: ['zheng', 'tong'],
            isHistorical: false,
            outcome: '诸王拥兵自重，数年后接连谋逆，朝廷疲于平叛。',
            aftermath: '藩镇的马蹄声，比朝钟更响。',
          },
          {
            id: 'c',
            title: '交群臣廷议，暂缓决断',
            detail: '不急于表态，命三省反复廷议。',
            effects: { mei: -3, tong: -5 },
            means: ['zheng', 'tong'],
            isHistorical: false,
            outcome: '议而不决逾半年，政务积压，地方观望，朝野渐生懈怠。',
            aftermath: '争论还在继续，案上的文书越堆越高。',
          },
        ],
        history: {
          choice: '纳魏征之谏，废分封',
          result:
            '贞观初年，李世民采纳魏征、马周等人意见，停止宗室世袭刺史之制，完善三省六部与科举，中央集权得以巩固。',
          analysis:
            '分封在唐初看似能「屏藩王室」，实则复制了汉初七国之乱的隐患。李世民选择郡县，等于用制度换稳定 —— 这也是贞观能持续二十三年的底层原因。',
        },
      },
    ],
  },
  {
    id: 'weizheng',
    dynastyId: 'tang',
    name: '魏征',
    className: '文臣',
    period: '初唐',
    title: '谏议大夫 · 郑国公',
    era: '贞观年间',
    lifespan: '580 — 643',
    seal: '魏',
    portrait: '/images/characters/weizheng.jpg',
    tagline: '以一人之口，为天下人说话。',
    difficulty: '进阶',
    start: { zhi: 84, zheng: 76, wu: 35, tong: 40, mei: 68, yi: 96 },
    events: [
      {
        id: 'luoyang',
        name: '谏止洛阳宫',
        year: 630,
        era: '贞观四年 · 公元 630 年',
        type: '主线',
        difficulty: 2,
        scene: palaceFlank,
        description:
          '陛下欲重修洛阳宫以备巡幸，诏书已下，民夫十万将征。你站在殿阶下，看见工匠的名字已经写满了三册竹简。',
        choices: [
          {
            id: 'a',
            title: '犯颜直谏，止修宫室',
            detail: '当廷陈说隋亡之鉴，请罢土木之役。',
            effects: { yi: 15, zheng: -8 },
            isHistorical: true,
            outcome: '陛下默然良久，终罢此役。民间传颂，朝中侧目。',
            aftermath: '诏书被收回，十万民夫回家赶上了春耕。',
          },
          {
            id: 'b',
            title: '委婉进言，请减规模',
            detail: '不全盘否定，只请裁减三成工役。',
            effects: { tong: 6, zheng: 6 },
            isHistorical: false,
            outcome: '工程缩减，民力稍纾，但征发仍在继续。',
            aftermath: '宫墙还是修起来了，只是矮了三尺。',
          },
          {
            id: 'c',
            title: '顺从圣意，督造完工',
            detail: '不再多言，奉命督办。',
            effects: { tong: -18, yi: -12 },
            isHistorical: false,
            outcome: '宫殿如期落成，民间却已有卖儿贴妇者。',
            aftermath: '新宫落成那日，无人喝彩。',
          },
        ],
        history: {
          choice: '犯颜直谏，止修宫室',
          result:
            '魏征以隋炀帝大兴土木致亡为鉴，当面谏止修洛阳宫。李世民纳谏停工，并称「以铜为镜，可以正衣冠」。',
          analysis:
            '贞观初年国力未复，一次大型工程足以动摇农本。魏征的谏，不只是省钱，而是在替皇帝守住「不与民争利」的边界。',
        },
      },
      {
        id: 'shijian',
        name: '十渐不克终疏',
        year: 639,
        era: '贞观十三年 · 公元 639 年',
        type: 'Boss',
        difficulty: 3,
        scene: scrollStudy,
        description:
          '天下已太平十余年。你察觉陛下渐好奢靡、渐远谏臣、渐轻民生 —— 十条迹象，条条犯忌。写，可能触怒天颜；不写，则负平生之志。',
        choices: [
          {
            id: 'a',
            title: '上《十渐不克终疏》',
            detail: '条陈十事，直言陛下不如贞观初年。',
            effects: { zheng: 10, yi: 8 },
            isHistorical: true,
            outcome: '奏疏上，陛下命人书于屏风，朝夕相对，终未加罪。',
            aftermath: '屏风上的字迹，被烛光晒得发黄。',
          },
          {
            id: 'b',
            title: '私下进谏，不形于奏',
            detail: '择无人时面陈，免伤天子体面。',
            effects: { zheng: 3 },
            isHistorical: false,
            outcome: '陛下颔首称是，然无诏令可循，积弊依旧。',
            aftermath: '话说了，却没能写下来。',
          },
          {
            id: 'c',
            title: '缄默不言，保全自身',
            detail: '以老病为由，闭门谢客。',
            effects: { zheng: -12, yi: -6 },
            isHistorical: false,
            outcome: '直言之路渐塞，朝中谄谀之风日盛。',
            aftermath: '门外车马渐稀，只剩风声。',
          },
        ],
        history: {
          choice: '上《十渐不克终疏》',
          result:
            '魏征上疏直陈太宗十条「渐不克终」之失。太宗览奏警醒，将其书写于屏风，并赐黄金十斤、马二匹，此疏成为后世谏臣范本。',
          analysis:
            '这份奏疏的价值在于「盛世里的自我怀疑」。它证明贞观之治不是靠一位明君，而是靠一套允许反对的制度与气氛。',
        },
      },
    ],
  },
  {
    id: 'lijing',
    dynastyId: 'tang',
    name: '李靖',
    className: '武将',
    period: '初唐',
    title: '兵部尚书 · 卫国公',
    era: '贞观年间',
    lifespan: '571 — 649',
    seal: '靖',
    portrait: '/images/characters/lijing.jpg',
    tagline: '三千骑入雪原，一战定北疆。',
    difficulty: '挑战',
    start: { zhi: 90, zheng: 58, wu: 78, tong: 98, mei: 62, yi: 82 },
    events: [
      {
        id: 'yinshan',
        name: '阴山夜袭',
        year: 630,
        era: '贞观四年 · 公元 630 年',
        type: 'Boss',
        difficulty: 3,
        scene: nightRaid,
        description:
          '颉利可汗败退阴山，遣使请降以缓兵。雪夜，斥候来报：其牙帐无备。此刻进兵，是奇功；按兵不动，是万全。',
        choices: [
          {
            id: 'a',
            title: '雪夜奇袭，破颉利牙帐',
            detail: '率三千精骑，冒雪奔袭二百里，直捣牙帐。',
            effects: { wu: -12, tong: 22 },
            isHistorical: true,
            outcome: '唐军踏雪而至，突厥溃散，颉利单骑逃遁，终为唐军所擒。',
            aftermath: '雪原上的火把连成一条线，再没熄灭。',
          },
          {
            id: 'b',
            title: '稳守待援，等大军会合',
            detail: '不冒险，待并州道大军齐集再进。',
            effects: { wu: -4, tong: -8 },
            isHistorical: false,
            outcome: '颉利趁隙远遁，北疆再乱数年，边防耗费倍增。',
            aftermath: '雪停了，敌帐也空了。',
          },
          {
            id: 'c',
            title: '遣使招降，许以生路',
            detail: '不动兵戈，以爵位土地换取归附。',
            effects: { tong: -10, zheng: 4 },
            isHistorical: false,
            outcome: '部分部众归降，然颉利本部仍据阴山，隐患未除。',
            aftermath: '盟约写在纸上，风一吹就响。',
          },
        ],
        history: {
          choice: '雪夜奇袭，破颉利牙帐',
          result:
            '贞观四年正月，李靖率三千骑冒雪夜袭阴山，大破突厥牙帐。颉利可汗西逃，后被唐军俘获，东突厥灭亡。',
          analysis:
            '此战的关键不是兵力，而是「在对方认为不可能的时间动手」。颉利以为雪天不会有战事，李靖偏偏踩着他的判断盲区出兵。',
        },
      },
      {
        id: 'gongcheng',
        name: '功成身退',
        year: 634,
        era: '贞观八年 · 公元 634 年',
        type: '抉择',
        difficulty: 2,
        scene: palaceHall,
        description:
          '灭国之功，位极人臣。御史台已有人上表，称你「权太重、门客众」。陛下待你依旧亲厚，但朝堂上的眼神变了。',
        choices: [
          {
            id: 'a',
            title: '闭门谢客，不预朝政',
            detail: '交还部分兵权，杜门不出，只论兵书。',
            effects: { zheng: 6, tong: -6 },
            isHistorical: true,
            outcome: '你闭门著书，得终天年。后世论唐初名将，必称卫公。',
            aftermath: '门前的石阶，多年无人踏过。',
          },
          {
            id: 'b',
            title: '交出兵权，仍参机要',
            detail: '辞去统兵之职，留朝中参议军国。',
            effects: { zheng: 10, tong: -12 },
            isHistorical: false,
            outcome: '陛下允准，你仍得信任，然边将渐无统一节制。',
            aftermath: '兵符交出去了，舆图还留在案头。',
          },
          {
            id: 'c',
            title: '继续掌兵，扩建府兵',
            detail: '以边防未靖为由，握兵自重。',
            effects: { tong: 14, zheng: -14 },
            isHistorical: false,
            outcome: '你仍统大军，但猜忌日深，朝中弹劾之表不绝。',
            aftermath: '军帐外的风，越来越冷了。',
          },
        ],
        history: {
          choice: '闭门谢客，不预朝政',
          result:
            '李靖灭突厥后屡遭弹劾，遂阖门自守、谢绝宾客，只与亲故论兵。太宗知其忠，终不加罪，图形凌烟阁。',
          analysis:
            '唐初功臣多不得善终，李靖以「主动退场」换安全。这不是怯懦，而是对权力结构的清醒判断 —— 功高震主时，退比进难。',
        },
      },
    ],
  },
  {
    id: 'libai',
    dynastyId: 'tang',
    name: '李白',
    className: '诗人',
    period: '盛唐',
    title: '翰林供奉 · 青莲居士',
    era: '开元 — 宝应',
    lifespan: '701 — 762',
    seal: '白',
    portrait: '/images/characters/libai.jpg',
    tagline: '天子呼来不上船，自称臣是酒中仙。',
    difficulty: '进阶',
    start: { zhi: 86, zheng: 35, wu: 58, tong: 30, mei: 98, yi: 72 },
    estate: { shiming: 88 },
    events: [
      {
        id: 'hanlin',
        name: '供奉翰林',
        year: 742,
        era: '天宝元年 · 公元 742 年',
        type: '主线',
        difficulty: 2,
        scene: palaceHall,
        description:
          '你奉诏入京，天子降辇步迎，亲手调羹。沉香亭畔牡丹正开，乐师捧着金花笺等你落笔；殿角站着高力士，他的靴子擦得能照见人影。这一首诗，写的是花，也是往后十年的路。',
        choices: [
          {
            id: 'a',
            title: '醉中挥笔，命力士脱靴',
            detail: '趁着酒意写下《清平调》三首，把脚伸到权宦面前。',
            effects: { mei: 18, yi: 8 },
            means: ['mei', 'yi'],
            isHistorical: true,
            outcome: '三首诗落纸，天子击节，贵妃捧砚。长安一夜传遍「谪仙人」，高力士的靴子也脱了 —— 仇，就此结下。',
            aftermath: '墨迹未干，殿外已有人在记这笔账。',
          },
          {
            id: 'b',
            title: '谨守礼数，先结朝贵',
            detail: '诗照写，人不得罪；散了席去拜会宰相与诸王。',
            effects: { zheng: 6, tong: 5 },
            means: ['zheng', 'tong'],
            isHistorical: false,
            outcome: '你在翰林院站稳了脚，诏书一道接一道；只是笔下那些句子，越来越像替别人写的。',
            aftermath: '俸禄不薄，酒却不如从前好喝。',
          },
          {
            id: 'c',
            title: '上书辞官，还山放歌',
            detail: '这身翰林袍不合身，请放我还江湖。',
            effects: { yi: 12, zheng: -10 },
            means: ['yi', 'mei'],
            isHistorical: false,
            outcome: '你挂冠而去，士林传为高致；天子那边，只留一句「此人固穷相」。',
            aftermath: '出长安那日，城门口有人在等你喝酒。',
          },
        ],
        history: {
          choice: '醉中挥笔，命力士脱靴',
          result:
            '天宝元年，李白经玉真公主与贺知章荐举入京，玄宗命供奉翰林。相传他曾醉中令高力士脱靴，高力士深以为耻，后在杨贵妃面前指其《清平调》「借问汉宫谁得似，可怜飞燕倚新妆」为讥讽，李白遂见疏，天宝三载赐金放还。',
          analysis:
            '翰林供奉是文学侍从，不是宰相。李白真正的困境不在才华，而在身份 —— 他要的是「申管晏之谈，谋帝王之术」，朝廷给的却是写歌词的位置。得罪高力士只是导火索，结构性错位才是原因。',
        },
      },
      {
        id: 'yongwang',
        name: '永王东巡',
        year: 757,
        era: '至德二载 · 公元 757 年',
        type: 'Boss',
        difficulty: 3,
        scene: nightRaid,
        description:
          '安史乱起，两京陷落。永王李璘以勤王之名起兵江陵，三次遣使请你入幕。江上战船连绵百里，幕中人人说这是再造唐室的功业；而北边，肃宗已命高适为淮南节度使，讨伐的诏书正在路上。高适是你的旧友。',
        choices: [
          {
            id: 'a',
            title: '入永王幕府，作《东巡歌》',
            detail: '「但用东山谢安石，为君谈笑静胡沙」—— 你以为这是报国的机会。',
            effects: { wu: 10, zheng: -18 },
            means: ['wu', 'zheng'],
            isHistorical: true,
            outcome: '永王兵败身死，你系于浔阳狱，按律当斩；郭子仪以官爵赎你，改为流放夜郎。',
            aftermath: '狱中的月光，比江上的更冷。',
          },
          {
            id: 'b',
            title: '拒聘不出，避居庐山',
            detail: '乱世里最稳的活法，是不站队。',
            effects: { zheng: 8, mei: 5 },
            means: ['zheng', 'mei'],
            isHistorical: false,
            outcome: '永王数次来请，你只在屏风后推说病重。乱平之后，无人追究，山中的酒照旧温热。',
            aftermath: '屏风外的马蹄声远去，你听见自己松了口气。',
          },
          {
            id: 'c',
            title: '上书肃宗，自陈心迹',
            detail: '把话摊在明面上：我只想杀贼，不想附逆。',
            effects: { zheng: 10, tong: -6 },
            means: ['zheng', 'tong'],
            isHistorical: false,
            outcome: '奏疏递上去，朝廷半信半疑，命你暂居幕外候旨。你既没立功，也没获罪。',
            aftermath: '驿站的灯下，你把那十一首诗又读了一遍。',
          },
        ],
        history: {
          choice: '入永王幕府，作《东巡歌》',
          result:
            '至德元载十二月，永王李璘引舟师东下，李白入其幕，作《永王东巡歌》十一首。次年永王为高适、李成式所败，死于大庾岭。李白坐罪下浔阳狱，赖郭子仪、宋若思营救，免死长流夜郎。',
          analysis:
            '《东巡歌》里「南风一扫胡尘静，西入长安到日边」写得光明正大，问题在于他把「勤王」当成了所有人的共识 —— 而在肃宗眼里，永王的舟师就是另一支叛军。政治判断的失误，比诗才更决定命运。',
        },
      },
      {
        id: 'yelang',
        name: '夜郎遇赦',
        year: 759,
        era: '乾元二年 · 公元 759 年',
        type: '精英',
        difficulty: 2,
        scene: riverMist,
        description:
          '流放夜郎，溯江而上已一年有余。船到白帝城下，驿使送来一纸赦书：关中大旱，改元大赦，死罪从流、流以下悉放。同船的人跪下来哭。江面忽然宽了，前面是三峡，后面是长安。',
        choices: [
          {
            id: 'a',
            title: '即日放舟东下',
            detail: '「朝辞白帝彩云间，千里江陵一日还。」',
            effects: { yi: 16, mei: 10 },
            means: ['yi', 'mei'],
            isHistorical: true,
            outcome: '轻舟顺流，一日千里。这首诗后来传遍天下 —— 人们记住的不是你受过的冤，是你出峡那天的痛快。',
            aftermath: '两岸猿声不住，船头已经能看见江陵的灯火。',
          },
          {
            id: 'b',
            title: '折返长安，请雪冤名',
            detail: '赦是赦了，可「附逆」两个字还写在纸上。',
            effects: { zheng: -6, tong: -10 },
            means: ['zheng', 'tong'],
            isHistorical: false,
            outcome: '你回京奔走三年，无人肯为你翻这桩旧案。盘缠耗尽，只带回一身风霜。',
            aftermath: '长安的城门还是那样高，只是再没人替你开。',
          },
          {
            id: 'c',
            title: '隐于当涂，不复出仕',
            detail: '把剑挂上墙，就此寄居族叔李阳冰处。',
            effects: { yi: 6, zheng: -5 },
            means: ['yi', 'zheng'],
            isHistorical: false,
            outcome: '当涂的山水养人，酒还是照喝。三年后你病逝于此，留下手稿千卷，无人整理。',
            aftermath: '窗外青山如旧，案上诗稿积了薄灰。',
          },
        ],
        history: {
          choice: '即日放舟东下',
          result:
            '乾元二年春，朝廷以关中大旱大赦天下。李白行至白帝城遇赦，即放舟东下，作《早发白帝城》。此后往来于江夏、寻阳、宣城之间，依族叔李阳冰于当涂，宝应元年病逝，年六十二。',
          analysis:
            '《早发白帝城》常被读成写景名篇，其实通篇是「脱罪」的轻快：彩云、猿声、万重山，都是压在身后的东西。李白的晚年并不体面，但这一首把绝境写成了顺流 —— 这是他最了不起的地方。',
        },
      },
    ],
  },
  {
    id: 'dufu',
    dynastyId: 'tang',
    name: '杜甫',
    className: '诗人',
    period: '盛唐',
    title: '左拾遗 · 少陵野老',
    era: '开元 — 大历',
    lifespan: '712 — 770',
    seal: '甫',
    portrait: '/images/characters/dufu.jpg',
    tagline: '安得广厦千万间，大庇天下寒士俱欢颜。',
    difficulty: '挑战',
    start: { zhi: 88, zheng: 45, wu: 30, tong: 32, mei: 76, yi: 92 },
    estate: { shiming: 68 },
    events: [
      {
        id: 'changan',
        name: '困守长安',
        year: 747,
        era: '天宝六载 · 公元 747 年',
        type: '主线',
        difficulty: 2,
        scene: palaceFlank,
        description:
          '你三十五六岁，客居长安已近十年。今年制举，天子诏「有一艺者皆得诣京师」，你与天下士子同赴考场。放榜那日，宰相李林甫上表贺「野无遗贤」—— 一个也没录取。家中来信说，幼子已经饿病了。',
        choices: [
          {
            id: 'a',
            title: '再献《三大礼赋》',
            detail: '投匦献赋，让天子亲自看见你的字。',
            effects: { mei: 12, tong: -8 },
            means: ['mei', 'tong'],
            isHistorical: true,
            outcome: '玄宗奇之，命待制集贤院，命宰相试文章 —— 然后就没有下文了。你又等了四年，才得到一个看管兵甲器杖的从九品小官。',
            aftermath: '集贤院的门开着，只是没人叫你进去。',
          },
          {
            id: 'b',
            title: '投诗权贵，求其一荐',
            detail: '「朝扣富儿门，暮随肥马尘。」',
            effects: { mei: 6, yi: -8 },
            means: ['mei', 'yi'],
            isHistorical: false,
            outcome: '诗送到了，酒也喝了，荐书始终没下来。你学会了在宴席上笑，回家对着墙壁发呆。',
            aftermath: '靴底的泥，比诗稿更厚。',
          },
          {
            id: 'c',
            title: '携家离京，另寻生路',
            detail: '长安米贵，不如去洛阳、去秦州。',
            effects: { yi: 14, tong: -10 },
            means: ['yi', 'tong'],
            isHistorical: false,
            outcome: '你带着家小离开关中，在奉先寄居亲戚。日子清苦，却第一次睡了个整觉。',
            aftermath: '驴背上的孩子问：长安还回去么。',
          },
        ],
        history: {
          choice: '再献《三大礼赋》',
          result:
            '天宝六载制举，李林甫以「野无遗贤」贺，无一人中第。天宝十载，杜甫献《朝献太清宫》《朝享太庙》《有事于南郊》三赋，玄宗奇之，命待制集贤院。天宝十四载，始授河西尉，不拜，改右卫率府兵曹参军。',
          analysis:
            '「野无遗贤」四个字，是唐代科举最著名的一次集体落榜。杜甫的应对不是抗争，而是继续投递 —— 这既是执着，也是当时寒门士子仅有的通道。他的伟大不来自仕途，而来自这十年里看见的东西。',
        },
      },
      {
        id: 'chunwang',
        name: '春望',
        year: 757,
        era: '至德二载 · 公元 757 年',
        type: 'Boss',
        difficulty: 3,
        scene: dawnGate,
        description:
          '长安陷落已半年。你被叛军俘获，因官小未被囚禁，困在城中。三月，草木深得能没过人；你站在曲江边，听见远处胡笳，家里捎不来一封信。凤翔那边，肃宗的新朝廷正在收拢人心 —— 逃出去，是投奔；留下来，是活着。',
        choices: [
          {
            id: 'a',
            title: '冒险出逃，奔凤翔行在',
            detail: '换一身破衣，从金光门隙出城，昼伏夜行。',
            effects: { yi: 18, wu: -10 },
            means: ['yi', 'wu'],
            isHistorical: true,
            outcome: '你抵达凤翔，麻鞋见天子，衣袖露两肘。肃宗授你左拾遗 —— 一个能说话的位置。',
            aftermath: '官袍是新的，脚上的伤还没好。',
          },
          {
            id: 'b',
            title: '受伪职，苟全性命',
            detail: '叛军正在授官，签个名就能活下去。',
            effects: { wu: 6, yi: -22 },
            means: ['wu', 'yi'],
            isHistorical: false,
            outcome: '官职有了，粮也够吃。乱平之后，你被列入「受伪官」的名册，终身不得重用。',
            aftermath: '名册上的墨很浓，擦不掉。',
          },
          {
            id: 'c',
            title: '隐匿民间，教书度日',
            detail: '不出城，也不受官，在城南教几个孩子识字。',
            effects: { yi: 12, zheng: -4 },
            means: ['yi', 'zheng'],
            isHistorical: false,
            outcome: '你在乱世里保住了一条命和一群学生。诗写得更沉了，只是没人替你传抄。',
            aftermath: '孩子们念的，还是开元年的课文。',
          },
        ],
        history: {
          choice: '冒险出逃，奔凤翔行在',
          result:
            '至德元载，杜甫自羌村赴灵武途中为叛军所俘，押至长安。因官职卑微未受囚禁。至德二载四月，他自金光门逃出，奔赴凤翔行在，肃宗授左拾遗。同年因疏救房琯，几遭刑戮。',
          analysis:
            '《春望》写于陷贼期间：「国破山河在，城春草木深。」他没有把自己写成忠臣样板，先写的是「感时花溅泪」的个人惊痛。正因为不喊口号，这首诗才替一整个时代作了证。',
        },
      },
      {
        id: 'caotang',
        name: '草堂秋风',
        year: 761,
        era: '上元二年 · 公元 761 年',
        type: '精英',
        difficulty: 2,
        scene: scrollStudy,
        description:
          '成都浣花溪畔的草堂，是靠严武与亲友接济才盖起来的。八月秋风怒号，卷走屋顶三重茅；南村的孩子抱着茅草跑进竹林，你追不动，回来对着漏雨的屋子坐到天亮。案上还有半张纸，够写一首诗。',
        choices: [
          {
            id: 'a',
            title: '作《茅屋为秋风所破歌》',
            detail: '不写自己可怜，写「安得广厦千万间」。',
            effects: { mei: 18, yi: 8 },
            means: ['mei', 'yi'],
            isHistorical: true,
            outcome: '这首诗流传千年。人们记住的不是那间破屋，是你在漏雨时想到的「天下寒士」。',
            aftermath: '屋漏未补，纸上的墨先干了。',
          },
          {
            id: 'b',
            title: '上书严武，请给田宅',
            detail: '故交是剑南节度使，一开口就能解决。',
            effects: { tong: -8, mei: 8 },
            means: ['mei', 'tong'],
            isHistorical: false,
            outcome: '严武拨了钱与地，草堂扩成五间。你住得安稳，可笔下的句子也慢慢软了。',
            aftermath: '新瓦压住屋顶，风声小了。',
          },
          {
            id: 'c',
            title: '弃成都东下夔州',
            detail: '不欠人情，另寻一处能活的地方。',
            effects: { tong: 8, yi: -6 },
            means: ['tong', 'yi'],
            isHistorical: false,
            outcome: '你变卖了草堂，买船东下。夔州的日子更清苦，却没人需要你道谢。',
            aftermath: '船过瞿塘，回头看，成都只剩一线青。',
          },
        ],
        history: {
          choice: '作《茅屋为秋风所破歌》',
          result:
            '上元元年春，杜甫于成都浣花溪畔营建草堂，赖严武等人资助。上元二年秋，茅屋为风雨所破，作《茅屋为秋风所破歌》。永泰元年严武卒，杜甫失去依托，携家东下夔州，大历五年病卒于湘江舟中。',
          analysis:
            '「安得广厦千万间，大庇天下寒士俱欢颜」不是修辞，是一个真正漏过雨的人写的话。杜甫的了不起在于：他从不把自己受的苦，写成比别人更值得同情的东西。',
        },
      },
    ],
  },

  /* ══════════ 宋 ══════════ */
  {
    id: 'renzong',
    dynastyId: 'song',
    name: '赵祯',
    className: '帝王',
    title: '宋仁宗',
    era: '天圣 — 嘉祐',
    lifespan: '1010 — 1063',
    seal: '赵',
    portrait: '/images/characters/renzong.jpg',
    tagline: '四十二年不打仗的皇帝，朝堂上却从不安宁。',
    difficulty: '入门',
    start: { zhi: 70, zheng: 78, wu: 40, tong: 52, mei: 84, yi: 66 },
    estate: { guoku: 55, minxin: 74 },
    events: [
      {
        id: 'qingli',
        name: '庆历新政',
        year: 1043,
        era: '庆历三年 · 公元 1043 年',
        type: '主线',
        difficulty: 2,
        scene: palaceHall,
        description:
          '西夏战事刚歇，岁币与军费压得国库见底。范仲淹上《答手诏条陈十事》：明黜陟、抑侥幸、精贡举、择官长。条条都动的是官员的饭碗。',
        choices: [
          {
            id: 'a',
            title: '准范仲淹十事，推行新政',
            detail: '以范仲淹、富弼主事，考核官吏，裁汰冗员。',
            effects: { mei: 10, zheng: 8, tong: -8 },
            isHistorical: true,
            outcome: '新政推行一年余，官员怨声四起，你最终在压力下罢去范仲淹。',
            aftermath: '改革的诏书还在，人已经不在朝中了。',
          },
          {
            id: 'b',
            title: '只行其半，缓和反对',
            detail: '先办贡举与农桑，暂缓吏治考核。',
            effects: { mei: 2, tong: 2 },
            isHistorical: false,
            outcome: '最要紧的吏治半途而废，几年后冗官如故，财政更窘。',
            aftermath: '折中的诏书，谁都没有得罪，也谁都没有满意。',
          },
          {
            id: 'c',
            title: '罢黜范仲淹，安抚旧党',
            detail: '以「朋党」为由外放改革派，维持朝局安稳。',
            effects: { mei: -12, zheng: -6 },
            isHistorical: false,
            outcome: '朝堂恢复平静，也再无人提改革。三十年后，王安石面对的仍是同一堆烂账。',
            aftermath: '台谏的奏章又堆满了，全是弹劾别人的。',
          },
        ],
        history: {
          choice: '准范仲淹十事，推行新政',
          result:
            '庆历三年，仁宗以范仲淹为参知政事推行新政。因触犯官僚集团利益，次年被指为「朋党」，范仲淹、富弼相继外放，新政仅一年余即废。',
          analysis:
            '仁宗朝的宽仁既是优点也是软肋：他愿意听反对意见，也容易被反对意见说服。没有皇权强行兜底的改革，在那个结构里注定短命。',
        },
      },
      {
        id: 'lichu',
        name: '立储之夜',
        year: 1056,
        era: '嘉祐元年 · 公元 1056 年',
        type: '精英',
        difficulty: 2,
        scene: palaceFlank,
        description:
          '你暴病数日不省人事，醒来时韩琦、文彦博已守在帘外。三位皇子皆早夭，国本未定。他们说：陛下若再不立嗣，臣等不敢退。',
        choices: [
          {
            id: 'a',
            title: '立赵曙为皇子，以定国本',
            detail: '召宗室子入宫，授皇子之名，付中书议定。',
            effects: { zheng: 12, mei: 8 },
            isHistorical: true,
            outcome: '赵曙入居宫中，朝野安定。你崩后，他即位为英宗。',
            aftermath: '一道立储诏，替这个王朝省下了一场内战。',
          },
          {
            id: 'b',
            title: '托言天命，暂不立嗣',
            detail: '称病体将愈，储位之事容后再议。',
            effects: { zheng: -14, mei: -8 },
            isHistorical: false,
            outcome: '群臣连章固请，宫中传言四起，禁军将领开始私下走动。',
            aftermath: '宫门夜里换了一批守卫，没人说得清是谁的命令。',
          },
          {
            id: 'c',
            title: '择幼子入宫，徐观其才',
            detail: '只养于宫中，不予名分，待其长成再定。',
            effects: { mei: 2, zheng: -4 },
            isHistorical: false,
            outcome: '名分未定，宫中宗室各结党羽，朝臣分投其门。',
            aftermath: '孩子在宫里读书，宫外的赌局已经开了。',
          },
        ],
        history: {
          choice: '立赵曙为皇子，以定国本',
          result:
            '嘉祐元年仁宗病重，韩琦等力请立嗣。仁宗允立濮安懿王之子赵曙为皇子。嘉祐八年仁宗崩，赵曙即位，是为宋英宗。',
          analysis:
            '仁宗无子而拖了二十余年，是北宋最危险的一处裂缝。立储不只是家事，它决定了禁军听谁的、文官押注谁 —— 名分早定，成本最低。',
        },
      },
    ],
  },
  {
    id: 'sushi',
    dynastyId: 'song',
    name: '苏轼',
    className: '文人',
    title: '翰林学士',
    era: '嘉祐 — 建中靖国',
    lifespan: '1037 — 1101',
    seal: '苏',
    portrait: '/images/characters/sushi.jpg',
    tagline: '一生被贬八州，把每一处都写成了故乡。',
    difficulty: '进阶',
    start: { zhi: 94, zheng: 60, wu: 35, tong: 45, mei: 90, yi: 84 },
    estate: { shiming: 86 },
    events: [
      {
        id: 'wutai',
        name: '乌台诗案',
        year: 1079,
        era: '元丰二年 · 公元 1079 年',
        type: 'Boss',
        difficulty: 3,
        scene: inkCell,
        description:
          '御史台从你的诗集里挑出一百多处「讥讽朝政」。你被押入御史台狱，狱卒昼夜轮值。窗外那棵柏树上，落满了乌鸦。',
        choices: [
          {
            id: 'a',
            title: '上表自辩，终以贬谪了事',
            detail: '承认言辞失当，不攀咬他人，静待朝廷处置。',
            effects: { zheng: 10, mei: 6 },
            isHistorical: true,
            outcome: '狱中一百三十日，最终贬为黄州团练副使。出狱那日，你写了「平生文字为吾累」。',
            aftermath: '乌鸦飞走了，诗还留着。',
          },
          {
            id: 'b',
            title: '攀咬他人，求自保',
            detail: '供出与之唱和的友人，换取减罪。',
            effects: { zheng: -18, yi: -6 },
            isHistorical: false,
            outcome: '你脱了死罪，却连累三十余人被贬。此后无人再敢与你通信。',
            aftermath: '出狱那天，没有一个朋友来接。',
          },
          {
            id: 'c',
            title: '绝食抗争，以死明志',
            detail: '不食不言，逼朝廷给一个说法。',
            effects: { mei: -6, yi: 4, wu: -4 },
            isHistorical: false,
            outcome: '狱中病重，几近不救。朝廷草草结案，你被贬得更远。',
            aftermath: '人抬出来的时候，瘦得只剩一身衣服。',
          },
        ],
        history: {
          choice: '上表自辩，终以贬谪了事',
          result:
            '元丰二年，苏轼因诗文被弹劾入御史台狱，史称「乌台诗案」。经王安石、太后等多方营救，免死贬为黄州团练副使，本州安置。',
          analysis:
            '这场案子审的不是诗，是「谁有资格解释文字」。苏轼的脱身靠的是政治平衡，而非法律 —— 这也解释了为何他此后一生都在被贬的路上。',
        },
      },
      {
        id: 'chibi',
        name: '赤壁夜游',
        year: 1082,
        era: '元丰五年 · 公元 1082 年',
        type: '抉择',
        difficulty: 2,
        scene: riverNight,
        description:
          '你在黄州已三年，俸禄断绝，靠开垦东坡自给。七月既望，几位客人携酒来访，说江上月色极好。船就泊在赤壁之下。',
        choices: [
          {
            id: 'a',
            title: '泛舟赤壁，作前后《赤壁赋》',
            detail: '与客饮酒扣舷，就着江风写下所见所思。',
            effects: { mei: 14, yi: 8 },
            isHistorical: true,
            outcome: '「寄蜉蝣于天地，渺沧海之一粟。」两篇赋出，黄州从此不只产鱼。',
            aftermath: '东方既白，船上的人还没散。',
          },
          {
            id: 'b',
            title: '闭门谢客，专治经学',
            detail: '不赴游约，日夜注《易》《论语》。',
            effects: { zheng: 2, mei: -2 },
            isHistorical: false,
            outcome: '你完成了《东坡易传》的大部分，却错过了那个有月的晚上。',
            aftermath: '书成了，江上的风还在。',
          },
          {
            id: 'c',
            title: '上书求还朝，急于自明',
            detail: '借机陈情，请朝廷召还。',
            effects: { zheng: -8, tong: -4 },
            isHistorical: false,
            outcome: '奏章无人理会，反被御史抓住话柄，处境更窘。',
            aftermath: '信寄出去了，回音没有来。',
          },
        ],
        history: {
          choice: '泛舟赤壁，作前后《赤壁赋》',
          result:
            '元丰五年秋、冬，苏轼两游黄州赤壁，作《赤壁赋》与《念奴娇·赤壁怀古》。此战并非三国赤壁古战场，他借错认之地写出了千古名篇。',
          analysis:
            '黄州是苏轼人生的低谷，却是中国文学的峰顶。他没有等处境变好才写作 —— 这是「逆境产出」最典型的样本：把无法改变的处境，变成可以表达的材料。',
        },
      },
      {
        id: 'duhai',
        name: '儋州渡海',
        year: 1097,
        era: '绍圣四年 · 公元 1097 年',
        type: '主线',
        difficulty: 2,
        scene: seaCross,
        description:
          '六十二岁，再贬儋州。渡海那日风浪很大，你把书箱捆在船板上。同行的人说，此去大概回不来了。',
        choices: [
          {
            id: 'a',
            title: '携书渡海，教化黎民',
            detail: '在儋州办学讲经，与当地人同耕同食。',
            effects: { mei: 16, yi: 10 },
            isHistorical: true,
            outcome: '三年间，儋州出了第一位举人。你写下「九死南荒吾不恨，兹游奇绝冠平生」。',
            aftermath: '海那边的学堂，比朝堂更热闹。',
          },
          {
            id: 'b',
            title: '托病留惠州',
            detail: '上书称病，请求宽限行期。',
            effects: { zheng: -6, mei: -4 },
            isHistorical: false,
            outcome: '朝廷不准，你仍被押解过海，且多加了一条「托病规避」的罪名。',
            aftermath: '船还是开了，只是晚了一个月。',
          },
          {
            id: 'c',
            title: '上书乞骸骨，求归故乡',
            detail: '以年老求致仕，愿归眉山。',
            effects: { yi: -4, mei: 2 },
            isHistorical: false,
            outcome: '奏章石沉大海，你在儋州闭门不出，三年未与当地人多言。',
            aftermath: '门外的椰子树长高了，没人再来听课。',
          },
        ],
        history: {
          choice: '携书渡海，教化黎民',
          result:
            '绍圣四年，苏轼贬儋州。他在当地办学讲学，与黎族百姓交往，作《书海南风土》。元符三年遇赦北归，次年卒于常州。',
          analysis:
            '被贬到帝国最南端，他做的仍是「把文明带过去」。这不是豁达的性格标签，而是一种选择：既然权力剥夺了位置，就自己造一个位置。',
        },
      },
    ],
  },
  {
    id: 'yuefei',
    dynastyId: 'song',
    name: '岳飞',
    className: '武将',
    title: '枢密副使',
    era: '绍兴年间',
    lifespan: '1103 — 1142',
    seal: '岳',
    portrait: '/images/characters/yuefei.jpg',
    tagline: '撼山易，撼岳家军难。',
    difficulty: '挑战',
    start: { zhi: 78, zheng: 30, wu: 92, tong: 96, mei: 80, yi: 90 },
    events: [
      {
        id: 'yancheng',
        name: '郾城大捷',
        year: 1140,
        era: '绍兴十年 · 公元 1140 年',
        type: 'Boss',
        difficulty: 3,
        scene: dustStorm,
        description:
          '兀术合兵十二万南下，主力直扑郾城。你手中只有背嵬军与游奕军，步骑不满两万。对方的重甲骑兵「拐子马」已经列阵，铁甲在日下连成一片。',
        choices: [
          {
            id: 'a',
            title: '以麻札刀破拐子马，正面决战',
            detail: '令步卒持麻札刀入阵，专砍马足，不仰视。',
            effects: { wu: -12, tong: 20 },
            isHistorical: true,
            outcome: '拐子马一倒便不能起，金军大溃。你追至朱仙镇，距汴京仅四十五里。',
            aftermath: '「撼山易，撼岳家军难。」这句话是敌人说的。',
          },
          {
            id: 'b',
            title: '退守颍昌，待援合击',
            detail: '不与之野战，退守坚城等张俊、韩世忠会师。',
            effects: { wu: -6, tong: -10 },
            isHistorical: false,
            outcome: '援军迟迟不至，颍昌被围月余，反攻之势遂失。',
            aftermath: '城头的旗换了几次，北边的路始终没走完。',
          },
          {
            id: 'c',
            title: '据城固守，避其锋',
            detail: '闭门不出，等金军粮尽自退。',
            effects: { wu: -2, tong: -8, mei: -4 },
            isHistorical: false,
            outcome: '金军四出抄掠，郾城周边村落尽成焦土。',
            aftermath: '城是守住了，城外什么也没剩下。',
          },
        ],
        history: {
          choice: '以麻札刀破拐子马，正面决战',
          result:
            '绍兴十年，岳飞于郾城大破金兀术主力，以麻札刀专砍马足破「拐子马」，继败于颍昌，进军朱仙镇。正待渡河，朝廷连下十二道金字牌召其班师。',
          analysis:
            '郾城之胜证明南宋有能力野战破金军主力，问题不在军队而在决策层。十二道金牌不是军事失败，是政治选择 —— 这也是岳飞悲剧的真正起点。',
        },
      },
      {
        id: 'fengbo',
        name: '风波亭',
        year: 1141,
        era: '绍兴十一年 · 公元 1141 年',
        type: '抉择',
        difficulty: 3,
        scene: inkCell,
        description:
          '你被解除兵权，下大理寺狱。万俟卨问：「国家有何负于你？」案卷上写着「莫须有」三字。狱卒递来纸笔，说招了便可活。',
        choices: [
          {
            id: 'a',
            title: '引颈受戮，不诬同僚',
            detail: '裂衣示背「尽忠报国」，不肯牵连张宪、岳云以外的任何人。',
            effects: { yi: 24, mei: 12, wu: -18 },
            isHistorical: true,
            outcome: '绍兴十一年腊月廿九，你与岳云、张宪同死于风波亭，年三十九。',
            aftermath: '那天临安下着雨，狱吏隗顺背出了你的尸身。',
          },
          {
            id: 'b',
            title: '上表辩冤，乞与张俊对质',
            detail: '要求当廷对质，以军功与诏书自证。',
            effects: { zheng: 6, wu: -8 },
            isHistorical: false,
            outcome: '表章被压下，无人敢接。你在狱中多关了半年，终以「指斥乘舆」定罪。',
            aftermath: '纸上的字很好，没有人读。',
          },
          {
            id: 'c',
            title: '应允诬告张宪，换取活命',
            detail: '在供状上画押，承认部将谋逆。',
            effects: { yi: -24, mei: -12 },
            isHistorical: false,
            outcome: '你活着出了狱，岳家军散了，你的名字从此与「背刺」连在一起。',
            aftermath: '活着，比死更难解释。',
          },
        ],
        history: {
          choice: '引颈受戮，不诬同僚',
          result:
            '绍兴十一年十二月，岳飞以「莫须有」之罪被赐死于大理寺风波亭，岳云、张宪斩于市。二十年后孝宗即位，为其平反，谥武穆。',
          analysis:
            '宋高宗真正忌惮的不是「迎回二圣」，而是「一支不听调度的常胜军」。岳飞的死是皇权与军权结构性冲突的结果，秦桧只是执行者 —— 这也是它比单纯的忠奸故事更沉重的地方。',
        },
      },
    ],
  },
]

/* ── 进度与解锁 ── */

/** 事件按公元纪年正序渲染；解锁以「上一则已完成」为准 */
export const orderedEvents = (character: Character) =>
  character.events
    .map((event, index) => ({ event, index }))
    .sort((a, b) => a.event.year - b.event.year)

export const isEventUnlocked = (index: number, completed: number[]) =>
  index === 0 || completed.includes(index - 1)

export const completedCount = (character: Character, completed: number[]) =>
  character.events.filter((_, i) => completed.includes(i)).length

/** 下一则待演绎的事件（已解锁且未完成） */
export const nextEventIndex = (character: Character, completed: number[]) => {
  const found = orderedEvents(character).find(({ index }) => !completed.includes(index))
  return found ? found.index : null
}

export const nextLockedBy = (character: Character, index: number) =>
  index > 0 ? character.events[index - 1] : null

/* ── 存档 ── */

export type SaveSnapshot = {
  characterId: string
  eventIndex: number
  resources: ResourceState
  completed: number[]
  picks: boolean[]
}

export type SaveSlot = {
  id: number
  chapter: string
  event: string
  era: string
  playtime: string
  savedAt: string
  accuracy: number
  snapshot?: SaveSnapshot
} | null

export const initialSaves: SaveSlot[] = [
  {
    id: 0,
    chapter: '大唐 · 李世民',
    event: '玄武门之变',
    era: '武德九年（626年）',
    playtime: '1 时 24 分',
    savedAt: '2026-10-15 21:08',
    accuracy: 86,
    snapshot: {
      characterId: 'taizong',
      eventIndex: 0,
      resources: { zhi: 78, zheng: 84, wu: 86, tong: 93, mei: 80, yi: 78 },
      completed: [],
      picks: [],
    },
  },
  {
    id: 1,
    chapter: '大唐 · 李世民',
    event: '渭水之盟',
    era: '武德九年（626年）',
    playtime: '0 时 52 分',
    savedAt: '2026-10-12 19:40',
    accuracy: 92,
    snapshot: {
      characterId: 'taizong',
      eventIndex: 1,
      resources: { zhi: 81, zheng: 88, wu: 72, tong: 78, mei: 83, yi: 79 },
      completed: [0],
      picks: [true, true, false, true, true],
    },
  },
  null,
  null,
]
