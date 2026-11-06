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

/* ── 三幕 ──
   一个人物的一生拆成三幕：起、盛、落。
   幕不是包装，是刻度——没有它，三则史事只是三关，
   有了它，玩家能看见「上一幕那个二十岁的年轻人，
   现在四十五岁了」。 */

export type Act = 1 | 2 | 3

export const actOrdinal: Record<Act, string> = {
  1: '第一幕',
  2: '第二幕',
  3: '第三幕',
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
  /** 属于第几幕。缺省按 events 顺序每则各成一幕 */
  act?: Act
  /** 人物此时的岁数 —— 全篇唯一能让人看见「长大」的数字 */
  age?: number
  /** 开场：逐段读出。描写要多于结论，玩家才有「在场」的感觉 */
  prologue?: string[]
  description: string
  choices: Choice[]
  history: {
    choice: string
    result: string
    analysis: string
  }
}

/* ── 求贤：六维的第二重用处 ──
   六维不只是护甲与成路的门槛 —— 它是「你这个人到了什么份上」。
   到了份上，一纸书信名士就来；不到，只能亲自登门，
   在他面前把话说服，或者被他说服。

   这就是招揽的两条路：遣使（看六维）与亲往（打一场）。 */

export type Retainer = {
  id: string
  name: string
  /** 他此时的身份 */
  title: string
  /** 依附于哪条人物线 */
  characterId: string
  /** 第几幕结束时来投 */
  act: Act
  seal: string
  portrait?: string
  /** 他不肯来的理由，一句话 */
  hesitate: string
  /** 门槛：这几维都要到。差一维，信就递不进去 */
  require: Partial<FacultyState>
  /** 入幕之后他做什么 */
  boon: string
  /** 下一幕开局的六维加成 */
  effect?: Effects
  /** 亲自去请时的对局对手（lib/opponents.ts 的 id） */
  opponentId: string
}

export const retainersOf = (characterId: string, act: Act): Retainer[] =>
  retainers.filter((r) => r.characterId === characterId && r.act === act)

/** 六维是否够格请他 —— 差一点都不算 */
export const meetsRequire = (
  require: Partial<FacultyState>,
  faculties: FacultyState,
): boolean =>
  (Object.entries(require) as [FacultyKey, number][]).every(
    ([key, need]) => faculties[key] >= need,
  )

/** 差在哪几维：给界面用，缺什么就明说要什么 */
export const missingFaculties = (
  require: Partial<FacultyState>,
  faculties: FacultyState,
): { key: FacultyKey; need: number; have: number; gap: number }[] =>
  (Object.entries(require) as [FacultyKey, number][])
    .filter(([key, need]) => faculties[key] < need)
    .map(([key, need]) => ({
      key,
      need,
      have: faculties[key],
      gap: need - faculties[key],
    }))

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
  /** 三幕各叫什么。第一幕用「起」，第二幕用「盛」，第三幕用「落」 */
  acts?: [string, string, string]
  /** 必须按幕次、按时间正序排列 —— 解锁依赖顺序 */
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
}

export const dynasties: Dynasty[] = [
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
  },
]

export const findDynasty = (id: string) => dynasties.find((d) => d.id === id)

export const charactersOfDynasty = (dynastyId: string) =>
  characters.filter((c) => c.dynastyId === dynastyId)

/** 当前只做大唐 —— 择朝页就是这一朝的四期 */
export const primaryDynasty = () => dynasties[0]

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
    acts: ['晋阳', '夺嫡', '贞观'],
    events: [
      {
        id: 'qibing',
        name: '晋阳起兵',
        year: 617,
        era: '大业十三年 · 公元 617 年',
        type: '主线',
        difficulty: 2,
        scene: dawnGate,
        act: 1,
        age: 19,
        prologue: [
          '大业十三年五月，晋阳。你十九岁，跟着父亲在太原留守府里做事。',
          '刘武周的马已经过了雁门，突厥的使者三天来一次。父亲在堂上叹气，说：我们进退都是死。',
          '那天夜里，裴寂带着晋阳宫的两个宫女进了门。他把人留在你屋里，退出去之前说了一句：事情到了这一步，不能不做了。',
        ],
        description:
          '隋失其鹿，天下共逐。父亲李渊为太原留守，手握三万兵马，起兵是死，不起也是死。裴寂、刘文静已在密室候你多时，只等你先开这个口。',
        choices: [
          {
            id: 'a',
            title: '力劝父亲起兵，今日举义',
            detail: '夜入晋阳宫与裴寂定谋，逼父亲表态，以「尊隋」为旗号南下。',
            effects: { wu: 10, zheng: 8 },
            means: ['wu', 'zheng'],
            isHistorical: true,
            outcome: '李渊于晋阳举兵，尊隋室而称义兵，二十日后渡河入关中。',
            aftermath: '营门鼓响三通。你第一次披甲，肩带勒得生疼。',
          },
          {
            id: 'b',
            title: '按兵不动，先观时变',
            detail: '等刘武周与突厥先动，看清形势再决定站哪一边。',
            effects: { yi: 8, wu: -8 },
            means: ['yi', 'wu'],
            isHistorical: false,
            outcome: '你按兵不动三个月。刘武周取了汾阳宫，太原的门户被人从外面推开。',
            aftermath: '等你决定起兵，退路已经少了一条。',
          },
          {
            id: 'c',
            title: '先募兵，再言举义',
            detail: '以「备突厥」为名开仓募兵，先把人握在手里，名分留到以后。',
            effects: { tong: 10, zheng: 5 },
            means: ['tong', 'zheng'],
            isHistorical: false,
            outcome: '旬日之间募得万人，军容初立，但长安已经察觉太原的动静。',
            aftermath: '兵有了，名还没有。',
          },
        ],
        history: {
          choice: '力劝父亲起兵，今日举义',
          result:
            '大业十三年五月，李渊在晋阳起兵。七月南下，十一月入长安，立代王杨侑为帝。次年五月受禅，改元武德。',
          analysis:
            '晋阳起兵的关键不在「打」，在「名」—— 李渊起兵打的是「尊隋」旗号，一路不称帝，直到进了长安、稳住关中才受禅。十九岁的李世民在这里学到第一课：先有名义，再有兵。',
        },
      },
      {
        id: 'xuanwu',
        name: '玄武门之变',
        year: 626,
        era: '武德九年 · 公元 626 年',
        type: 'Boss',
        difficulty: 3,
        scene: dawnGate,
        act: 2,
        age: 28,
        prologue: [
          '武德九年六月初三，太白经天。太史令傅奕密奏：太白见秦分，秦王当有天下。',
          '你接到这句话时正在演武场校弓。张公谨站在场边，手里攥着半枚虎符，一句话没说。',
          '这一夜长安的更鼓敲到第三遍。玄武门的值守常何，换成了你的旧部。你出门时没带甲，甲在车里。',
        ],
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
        act: 2,
        age: 28,
        prologue: [
          '八月，渭水浅得能看见河底的石头。颉利可汗的十万骑停在北岸，营火从武功一直排到高陵。',
          '长安城里只剩不到三万兵。萧瑀在殿上问：陛下打算怎么办。你没有回答，只让人牵马。',
          '六骑出城。房玄龄在城门底下跪下来拦，你说：让开。',
        ],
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
        act: 3,
        age: 29,
        prologue: [
          '贞观元年正月，你第一次以天子的身份坐在太极殿。',
          '案上摆着两份奏疏。一份请封宗室子弟为世袭刺史；另一份是魏征的《论分封疏》，开篇写着：臣闻为人臣者，有言于君而不敢尽者，非忠也。',
          '殿外的雪没有化。你知道今天说的话，会被人一字一句记下来。',
        ],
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
      {
        id: 'difan',
        name: '帝范',
        year: 648,
        era: '贞观二十二年 · 公元 648 年',
        type: 'Boss',
        difficulty: 3,
        scene: palaceFlank,
        act: 3,
        age: 50,
        prologue: [
          '贞观二十二年，你五十岁。这一年，你写完了《帝范》十二篇。',
          '东宫的书房烧着炭，还是冷。你写字之前要先把手指在袖子里捂一会。',
          '承乾废了，李治立为太子。你把这本小册子交给他，说：修身治国，都在这里。他接过去时，你看见他的手在抖。',
        ],
        description:
          '足疾、风疾、旧伤一起发作。魏征死了，房玄龄老了，李靖走不动了。你能落笔的时间不多 —— 这一生攒下的东西，要怎么交给一个没打过仗的儿子。',
        choices: [
          {
            id: 'a',
            title: '亲撰《帝范》，尽数付与',
            detail: '十二篇自「君体」至「崇文」，把自己犯过的错也一并写进去。',
            effects: { zhi: 10, yi: 10 },
            means: ['zhi', 'yi'],
            isHistorical: true,
            outcome: '《帝范》成书，李治受之。后世帝王教科书，多以此为底本。',
            aftermath: '写到「悔过」一篇时，笔停了很久。',
          },
          {
            id: 'b',
            title: '托付长孙无忌、褚遂良辅政',
            detail: '不以文字教子，以人辅子 —— 顾命之臣比一本书可靠。',
            effects: { zheng: 8, mei: -5 },
            means: ['zheng', 'mei'],
            isHistorical: false,
            outcome: '顾命之臣既定。但二人后来在废立之事上分道，朝局因此动摇。',
            aftermath: '你握住无忌的手，说：我把儿子交给你了。',
          },
          {
            id: 'c',
            title: '讳言己过，只录功业',
            detail: '只写法度与功业，玄武门与征辽之失一字不提。',
            effects: { mei: 6, yi: -10 },
            means: ['mei', 'yi'],
            isHistorical: false,
            outcome: '书成而少了一份诚实。李治读到的是圣君，不是一个父亲。',
            aftermath: '功业写完了，那几页空白没人敢问。',
          },
        ],
        history: {
          choice: '亲撰《帝范》，尽数付与',
          result:
            '贞观二十二年，李世民撰《帝范》十二篇赐太子李治。次年五月崩于含风殿，年五十二。',
          analysis:
            '《帝范》最难得的不是法度，是后序里那段自陈：「吾居位以来，不善多矣……汝无我之功勤而承我之富贵，竭力为善，则国家仅安。」一个皇帝在教儿子的书里写「不善多矣」，这是贞观之治真正的底色。',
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
    acts: ['归唐', '持正', '老臣'],
    events: [
      {
        id: 'guitang',
        name: '归唐',
        year: 621,
        era: '武德四年 · 公元 621 年',
        type: '主线',
        difficulty: 2,
        scene: riverMist,
        act: 1,
        age: 41,
        prologue: [
          '虎牢关破的那天，窦建德的兵散了。你从俘营里走出来，身上还穿着夏国的旧官服。',
          '有人认出你：这不是魏玄成么。他替李密写过信，替建德出过策，如今又回来了。',
          '太子建成在东宫见你。他问的第一句话不是山东的形势，是：我二弟怎么样。',
        ],
        description:
          '三次易主，两度为俘。太子洗马是个清闲的位子，可东宫要的不是你的学问 —— 是你对秦王李世民的判断。',
        choices: [
          {
            id: 'a',
            title: '劝太子早除秦王',
            detail: '直言秦王功高震主，宜早为之所。',
            effects: { zheng: 10, yi: 8 },
            means: ['zheng', 'yi'],
            isHistorical: true,
            outcome:
              '太子不能用。此言终为秦王所知 —— 玄武门之后，秦王召你问：你为何离间我兄弟。',
            aftermath: '你把话说尽了，剩下的交给命。',
          },
          {
            id: 'b',
            title: '劝太子立功以自固',
            detail: '不劝杀，劝他请行出征，以军功压过秦王。',
            effects: { tong: 8, zheng: 4 },
            means: ['tong', 'zheng'],
            isHistorical: false,
            outcome: '太子未行。刘黑闼再叛，秦王出征而功更高。',
            aftermath: '东宫的灯亮到很晚，什么都没定。',
          },
          {
            id: 'c',
            title: '缄口不言，只掌经籍',
            detail: '不问东宫与秦王府之争，专修典籍。',
            effects: { zhi: 8, mei: -6 },
            means: ['zhi', 'mei'],
            isHistorical: false,
            outcome: '你在东宫三年未进一言。玄武门之后，也没有人替你说话。',
            aftermath: '书修成了，人也淡了。',
          },
        ],
        history: {
          choice: '劝太子早除秦王',
          result:
            '魏征为太子洗马时，屡劝建成早除李世民，建成不能用。玄武门之变后，李世民召魏征问罪，魏征答：「太子早从征言，必无今日之祸。」李世民器其直，改容礼之。',
          analysis:
            '魏征一生的转折不在归唐，在玄武门之后那一次问答。他本可以辩解，却选择说「太子若听我的，你赢不了」—— 把死路走成了生路。此后十七年的直谏，靠的都是这一次把命摆在桌上的信用。',
        },
      },
      {
        id: 'luoyang',
        name: '谏止洛阳宫',
        year: 630,
        era: '贞观四年 · 公元 630 年',
        type: '主线',
        difficulty: 2,
        scene: palaceFlank,
        act: 2,
        age: 50,
        prologue: [
          '贞观四年，洛阳宫城的图样已经画好了，摆在御案上，墨迹还新。',
          '征发民夫的文书发到河南道十个州。你听说已经在造车了，三千辆。',
          '陛下说这是「依故事」。你回去翻隋炀帝留下的营造旧档，翻了一夜，没找到哪一条故事要修一座宫。',
        ],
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
        act: 3,
        age: 59,
        prologue: [
          '贞观十三年，你五十九岁。牙齿掉了两颗，说话有点漏风。',
          '这几年你上的疏，有几份没有回音。宫里的土木又起来了，求马的使者去了西域，上书的言官被斥过两回。',
          '夜里你写《十渐不克终疏》，写到第六条停了很久。写完，你把笔洗干净收好，像要出一趟远门。',
        ],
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
    acts: ['南征', '北伐', '藏锋'],
    events: [
      {
        id: 'pingxiao',
        name: '平萧铣',
        year: 621,
        era: '武德四年 · 公元 621 年',
        type: '主线',
        difficulty: 2,
        scene: riverMist,
        act: 1,
        age: 50,
        prologue: [
          '夔州的江水在九月涨到了岸边。萧铣的兵散在江陵以南，号称四十万。你手里三千。',
          '诸将请你等水退再进。你把军报翻过来，在背面写：兵贵神速，今江涨，彼必不备。',
          '八百艘战船顺流而下。三峡的滩声比鼓大。',
        ],
        description:
          '你是赵郡王李孝恭的副手，实主其事。四十万对三千，江水正涨，诸将皆请待时 —— 而你上过《平萧铣十策》，这十策全押在一个「快」字上。',
        choices: [
          {
            id: 'a',
            title: '乘水涨急进江陵',
            detail: '八百艘战船顺流而下，三日抵夷陵，不待后续。',
            effects: { tong: 12, wu: 6 },
            means: ['tong', 'wu'],
            isHistorical: true,
            outcome:
              '萧铣猝不及防，江陵一战而定。你下令尽散所获战船于江中，援兵见空船顺流而下，以为江陵已破，皆降。',
            aftermath: '江面上漂着空船，一艘接一艘。',
          },
          {
            id: 'b',
            title: '待水落后稳进',
            detail: '等汛期过去，主力齐集，步步为营。',
            effects: { tong: 5, wu: -6 },
            means: ['tong', 'wu'],
            isHistorical: false,
            outcome: '军期延误两月，萧铣得以征调援兵，战事迁延至次年。',
            aftermath: '水退了，时机也退了。',
          },
          {
            id: 'c',
            title: '分兵两路，水陆并进',
            detail: '一路顺流、一路陆道，互为犄角，以防伏击。',
            effects: { zhi: 8, tong: 4 },
            means: ['zhi', 'tong'],
            isHistorical: false,
            outcome: '两路皆进，但兵力分散，江陵城下打成僵持。',
            aftermath: '两条路，谁也快不了。',
          },
        ],
        history: {
          choice: '乘水涨急进江陵',
          result:
            '武德四年九月，李靖率军顺江而下，十月抵江陵，围城两日，萧铣出降。此后又平辅公祏，江南悉定。',
          analysis:
            '这一战最见功力的是善后：他把缴获的四百余艘战船全部散入江中，让下游援兵看见空船顺流而下，以为江陵已破，不战自溃。用兵的下半场，从来是「让人自己得出你要的结论」。',
        },
      },
      {
        id: 'yinshan',
        name: '阴山夜袭',
        year: 630,
        era: '贞观四年 · 公元 630 年',
        type: 'Boss',
        difficulty: 3,
        scene: nightRaid,
        act: 2,
        age: 59,
        prologue: [
          '贞观四年正月，阴山北边下雪。',
          '斥候回来说，颉利可汗的营帐在铁山。他派来的人说愿意举国内附。你看着地图，说：他降，是等草青。',
          '苏定方带二百骑做前锋，你带三千。雪落在甲上，不响。',
        ],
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
        act: 3,
        age: 63,
        prologue: [
          '贞观八年，你六十三岁。足疾犯了，走路要扶。',
          '朝会散时，陛下亲自把你送到殿门，站在阶上看你上车。',
          '回家路上，你把《六军镜》的稿子翻出来，让儿子收好。第二天上表，请致仕。',
        ],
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
    acts: ['入朝', '从乱', '遇赦'],
    events: [
      {
        id: 'hanlin',
        name: '供奉翰林',
        year: 742,
        era: '天宝元年 · 公元 742 年',
        type: '主线',
        difficulty: 2,
        scene: palaceHall,
        act: 1,
        age: 41,
        prologue: [
          '天宝元年，一道诏书从长安送到南陵，说召你入京。',
          '你把那件白袍翻出来，袖口已经磨破了。妻子在灯下补，说：这一回，别再喝酒。',
          '入京那天，太子宾客贺知章来看你。你把《蜀道难》递过去。他读了三遍，抬头说：你莫非是天上的谪仙人。',
        ],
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
        act: 2,
        age: 56,
        prologue: [
          '至德二载正月，永王李璘从江陵起兵东下。他送来一封聘书，附银五百两。',
          '你五十六岁，隐居庐山。妻子说别去。你把聘书读到「扫清江汉」四个字，停住了。',
          '山下有兵过境的声音，响了半夜。你想了三天，还是下了山。',
        ],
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
        act: 3,
        age: 58,
        prologue: [
          '乾元二年三月，你走到白帝城，病得走不动了。',
          '长流夜郎的路还剩一半。押送的差役说，前面的路更难走，你自己想清楚。',
          '这天早上，峡里起了风。忽然有人从江上追来，举手喊：有赦。',
        ],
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
    acts: ['求仕', '流离', '草堂'],
    events: [
      {
        id: 'changan',
        name: '困守长安',
        year: 747,
        era: '天宝六载 · 公元 747 年',
        type: '主线',
        difficulty: 2,
        scene: palaceFlank,
        act: 1,
        age: 35,
        prologue: [
          '天宝六载，长安的冬天冷得厉害。你在城南租了一间漏雨的屋子。',
          '你在长安住了十年，应过一次进士，落第。后来又赴制举，李林甫上表说「野无遗贤」。',
          '这一年你三十五岁。案上的诗稿堆得很高，米缸见了底。',
        ],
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
        act: 2,
        age: 45,
        prologue: [
          '至德二载三月，你被叛军困在长安。城破半年了，春天还是来了。',
          '你在街上遇见一个旧识，两个人都愣了一下 —— 他以为你早就逃出去了。',
          '回家路上，草木长得比人高。你站在自家门口，认出那棵树，认不出门口的人。',
        ],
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
        act: 3,
        age: 49,
        prologue: [
          '上元二年八月，成都的风刮了一夜。',
          '早上你去看草堂，屋顶的茅草被卷走大半，挂在对面的树上。邻村的孩子抱走几束，你追不上。',
          '你坐在没有顶的屋子里，忽然想起长安那些漏雨的夜。',
        ],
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

]

/* ── 名臣档 ──
   每一幕收场，幕府会空出一个位子。谁能来，先看你自己到了什么份上：
   智不足以识人，他递来的第一封信就写着「另请高明」。
   六维不够，才需要亲自登门 —— 那时要打的不是他，
   是他心里那句「凭什么」。 */

export const retainers: Retainer[] = [
  /* 李世民 · 第一幕（晋阳起兵之后，秦王府初开） */
  {
    id: 'fangxuanling',
    name: '房玄龄',
    title: '隋 · 隰城尉',
    characterId: 'taizong',
    act: 1,
    seal: '房',
    portrait: '/images/npcs/fangxuanling.jpg',
    hesitate: '「我是隋家的官。你起兵那日，我还在渭北收税。」',
    require: { zhi: 78, zheng: 74 },
    boon: '每有表奏，驻马立成 —— 从此你的文书不再压案。',
    effect: { zhi: 3, zheng: 4 },
    opponentId: 'qinfang',
  },
  {
    id: 'duruyi',
    name: '杜如晦',
    title: '秦王府 · 兵曹参军',
    characterId: 'taizong',
    act: 1,
    seal: '杜',
    portrait: '/images/npcs/duruyi.jpg',
    hesitate: '「房乔已在你帐下。议事他一人足矣，我去做什么？」',
    require: { zheng: 92 },
    boon: '房谋杜断 —— 议到难处，他一言定夺。',
    effect: { zheng: 5, yi: 3 },
    opponentId: 'qindu',
  },
  {
    id: 'yuchigong',
    name: '尉迟敬德',
    title: '刘武周旧部 · 降将',
    characterId: 'taizong',
    act: 1,
    seal: '尉',
    portrait: '/images/npcs/yuchijingde.jpg',
    hesitate: '「我降的是形势，不是心。你要我带兵，先把这句话解了。」',
    require: { wu: 84, yi: 76 },
    boon: '单骑夺槊 —— 阵前他替你挡的那一下，值一条命。',
    effect: { wu: 6, tong: 2 },
    opponentId: 'qinyuchi',
  },

  /* 李世民 · 第二幕（玄武门之后，新君即位） */
  {
    id: 'weizheng',
    name: '魏征',
    title: '太子洗马 · 旧东宫',
    characterId: 'taizong',
    act: 2,
    seal: '魏',
    portrait: '/images/characters/weizheng.jpg',
    hesitate: '「我曾劝太子早除你。你现在要用我 —— 敢听我说真话么？」',
    require: { zheng: 90, yi: 86 },
    boon: '以谏为镜 —— 他每顶你一次，你的错就少一次。',
    effect: { zheng: 5, yi: 6 },
    opponentId: 'qinwei',
  },
  {
    id: 'lijing',
    name: '李靖',
    title: '行军总管 · 卫国公',
    characterId: 'taizong',
    act: 2,
    seal: '李',
    portrait: '/images/characters/lijing.jpg',
    hesitate: '「用兵之人不宜久在禁中。你要我入幕，得先说明白：是要我打仗，还是要我听话。」',
    require: { tong: 92 },
    boon: '阴山雪夜 —— 他打的仗，从不用打第二遍。',
    effect: { tong: 7, zhi: 3 },
    opponentId: 'qinli',
  },
  {
    id: 'zhangsun',
    name: '长孙无忌',
    title: '秦王府 · 妻兄',
    characterId: 'taizong',
    act: 2,
    seal: '长',
    portrait: '/images/npcs/zhangshunhou.jpg',
    hesitate: '「我是你的妻兄，你还要试我？」',
    require: { zheng: 84, mei: 78 },
    boon: '定策之功 —— 满朝无人敢先开口时，他先开口。',
    effect: { zheng: 4, mei: 4 },
    opponentId: 'qinzhang',
  },
]

/* ── 过幕校准 ──
   一个人不会因为打输一仗就永远废掉。十年过去，旧伤结痂，
   筋骨也在变：三十岁比二十岁沉得住，五十岁比三十岁少些气力。
   所以每进一幕，六维先向「他的底子」回归一段，再按年纪加减。

   这条曲线就是「成长」本身 —— 它和你在一幕里被打掉多少无关，
   只和时间有关。 */

/** 过幕时的回归系数：把本幕的亏损补回七成 */
export const ACT_RECOVER = 0.7

/** 按岁数算的成长。三十上下长筋骨与见识，四十之后长定力，短气力 */
export const ageDrift = (age: number): Partial<FacultyState> => {
  if (age < 30) return { wu: 2, tong: 2, zhi: 1, yi: 1 }
  if (age < 45) return { zhi: 2, zheng: 2, tong: 1, yi: 2 }
  if (age < 60) return { zhi: 2, zheng: 2, yi: 3, wu: -2 }
  return { zhi: 1, zheng: 1, yi: 3, wu: -4, tong: -2 }
}

/** 进下一幕时的六维：向底子回归 + 年岁加减 + 幕府助益 */
export const advanceFaculties = (
  current: FacultyState,
  base: FacultyState,
  nextAge: number,
  boons: Effects = {},
): FacultyState => {
  const drift = ageDrift(nextAge)
  const next = { ...current }
  for (const key of facultyKeys) {
    const recovered = current[key] + (base[key] - current[key]) * ACT_RECOVER
    const grown = recovered + (drift[key] ?? 0) + (boons[key] ?? 0)
    next[key] = Math.max(12, Math.min(100, Math.round(grown)))
  }
  return next
}

/* ── 进度与解锁 ── */

/** 事件按公元纪年正序渲染；解锁以「上一则已完成」为准 */
export const orderedEvents = (character: Character) =>
  character.events
    .map((event, index) => ({ event, index }))
    .sort((a, b) => a.event.year - b.event.year)

export const isEventUnlocked = (index: number, completed: number[]) =>
  index === 0 || completed.includes(index - 1)

/* ── 幕 ──
   目录页不再是一竖列「可选的关卡」，而是三卷：
   第一幕那几个年轻人与几件事，第二幕、第三幕各自成段。
   这是「一生」这个说法唯一能落地的排法。 */

export const actOf = (event: GameEvent, index: number): Act =>
  event.act ?? (((index % 3) + 1) as Act)

export type ActGroup = {
  act: Act
  title: string
  /** 幕内第一则的年份与岁数，用来做卷首的刻度 */
  span: { fromYear: number; toYear: number; fromAge?: number; toAge?: number }
  items: { event: GameEvent; index: number }[]
}

export const actsOf = (character: Character): ActGroup[] => {
  const groups = new Map<Act, { event: GameEvent; index: number }[]>()
  character.events.forEach((event, index) => {
    const act = actOf(event, index)
    const list = groups.get(act) ?? []
    list.push({ event, index })
    groups.set(act, list)
  })

  return ([1, 2, 3] as Act[])
    .filter((act) => (groups.get(act)?.length ?? 0) > 0)
    .map((act) => {
      const items = (groups.get(act) ?? []).slice().sort((a, b) => a.event.year - b.event.year)
      const ages = items.map((i) => i.event.age).filter((a): a is number => typeof a === 'number')
      return {
        act,
        title: character.acts?.[act - 1] ?? actOrdinal[act],
        span: {
          fromYear: items[0].event.year,
          toYear: items[items.length - 1].event.year,
          fromAge: ages[0],
          toAge: ages[ages.length - 1],
        },
        items,
      }
    })
}

/** 幕内共有几则 —— 过场用「第二幕 · 二之一」这种说法 */
export const actTally = (character: Character, index: number) => {
  const groups = actsOf(character)
  const act = actOf(character.events[index], index)
  const group = groups.find((g) => g.act === act)
  const at = group?.items.findIndex((i) => i.index === index) ?? 0
  return { act, title: group?.title ?? '', at: at + 1, of: group?.items.length ?? 1 }
}

/** 跨到下一幕了吗 —— 幕间要求贤 */
export const crossesAct = (character: Character, from: number, to: number) =>
  actOf(character.events[from], from) !== actOf(character.events[to], to)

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
  /** 幕府名册（retainer id）。幕僚现在会在牌桌上生效，读档不能把这一页丢掉 */
  retainers?: string[]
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
