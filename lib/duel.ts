import type { CardDomain, PlayCard } from './cards'
import type { FacultyState, ResourceKey } from './game-data'
import { BREAK_BOON, DUAN_CHARGES, STRIKE_BOON } from './retainer-boon'

/* ── 对局 ──
   一条人物线上的每一则事件，都是一场和某个具体历史人物的对决。

   规则只有六条：
     1. 你每回合有四点心力。出牌要花心力，心力用完就出不了牌，只能结束回合
     2. 打出的攻击牌会飞到画面正中：他手里有没有闪避，你看不出来 ——
        可能空手，也可能正等着你这一下。这一手赌的是他手里那口气
     3. 他的六路守备不一样 —— 他武备厚，你的武力牌就打不出全额；
        他的弱点那一路守备最薄，专打那里最疼
     4. 你按「结束回合」，他才出手。他这一回合要打哪几路，事先不亮 ——
        牌翻过来的那一瞬才知道。你有一次机会用闪避牌挡下，
        但闪避也要心力。心力见底，手里攥着闪避牌也躲不开
     5. 心力只在下一回合开头恢复，这一回合花光了就是花光了
     6. 他的气力压到溃败线，他就退了；你的气力归零，这一则就失手了

   手牌是留着的：每回合补四张、上限八张。打不完的牌不会消失，
   所以「这一手现在舍不得打」是个真选项 —— 牌可以攒，命不能攒。

   为什么攻与守要共用一条心力：
   能打多少，取决于你留了多少。每一次贪刀，都是在拿下一回合的命换。 */

export type IntentKind = '冲阵' | '压阵' | '断粮' | '进谗' | '结党' | '煽动' | '攻心' | '固守'

/** 八类意图各自的落点 —— 现在只作叙事用：他这一手冲着你的哪一维来 */
export const intentTarget: Record<IntentKind, ResourceKey> = {
  冲阵: 'wu',
  压阵: 'tong',
  断粮: 'yi',
  进谗: 'zheng',
  结党: 'zheng',
  煽动: 'mei',
  攻心: 'zhi',
  固守: 'yi',
}

export const intentTone: Record<IntentKind, string> = {
  冲阵: 'text-rust border-rust/50 bg-rust/10',
  压阵: 'text-rust border-rust/50 bg-rust/10',
  断粮: 'text-rust border-rust/50 bg-rust/10',
  进谗: 'text-rust border-rust/50 bg-rust/10',
  结党: 'text-rust border-rust/50 bg-rust/10',
  煽动: 'text-rust border-rust/50 bg-rust/10',
  攻心: 'text-rust border-rust/50 bg-rust/10',
  固守: 'text-ink/70 border-ink/25 bg-ink/5',
}

export type Intent = {
  kind: IntentKind
  target: ResourceKey
  /** 他在这一手上使多大力气 */
  damage: number
  /** 固守时他自己回多少气力 */
  heal?: number
  /** 预告：他会怎么做 */
  reveal: string
}

export type Opponent = {
  id: string
  name: string
  /** 他是谁 —— 爵位、官身、或一句身份 */
  title: string
  /** 此刻他要什么 */
  brief: string
  /** 立绘。心魔型对手没有画像，改用墨团与名号 */
  portrait?: string
  /** 气力上限 */
  hp: number
  /** 溃败线：气力降到这个数以下，他就退了 */
  breakAt: number
  /** 弱点：这一路他守得最薄，打这里最疼 */
  weak: ResourceKey
  /** 意图池 */
  intents: Intent[]
  /** 每回合抽几条意图出手 */
  perTurn: 1 | 2
  /** 心魔型：没有实体，只以墨团与名号出场（疾、旧账、馋这类） */
  shadow?: boolean
  /** 他退了之后说的话 */
  yieldLine: string
}

/** 一局打几回合（招式藏起来之后放宽到五回合，详见 turnsOf） */
export const DUEL_TURNS = 5
/** 每回合的心力 —— 攻与守共用这一条 */
export const ENERGY_PER_TURN = 4
/** 每回合补几张牌 */
export const DRAW_PER_TURN = 4
/** 手牌上限：打不完的留着，攒到八张就补不进来了 */
export const HAND_MAX = 8
/** 开局那一手 */
export const HAND_SIZE = 4
/** 教学局的手牌：三张 */
export const TUTORIAL_HAND = 3

/**
 * 他这一回合手里攥着几张闪避 —— 开局抽，不告诉你。
 *
 * 从前这里写死一次：你打第一刀必被闪、第二刀必中，于是「怎么打」有标准答案。
 * 现在有时空手，有时连挡两下。空手的那一回合，你的重牌才有意义 ——
 * 所以要试，要赌；但空手的时候比带防的时候多，赌才有得赚。
 */
export function rollFoeDodge(): number {
  const r = Math.random()
  if (r < 0.45) return 0
  if (r < 0.87) return 1
  return 2
}

/** 六路守备：他这一路守得厚，你这一路就打不穿 */
export type Guard = Record<CardDomain, number>

export const CARD_DOMAINS: CardDomain[] = ['武力', '统率', '智力', '政治', '魅力', '意志']

/** 六维 → 伤害的六路 */
export const domainFaculty: Record<CardDomain, keyof FacultyState> = {
  智力: 'zhi',
  政治: 'zheng',
  武力: 'wu',
  统率: 'tong',
  魅力: 'mei',
  意志: 'yi',
}

const RESOURCE_DOMAIN: Record<ResourceKey, CardDomain> = {
  zhi: '智力',
  zheng: '政治',
  wu: '武力',
  tong: '统率',
  mei: '魅力',
  yi: '意志',
}

/** 意图 → 它属于哪一路。他惯用哪一路，哪一路就守得厚；他的牌也照这一路配图 */
export const intentDomain: Record<IntentKind, CardDomain> = {
  冲阵: '武力',
  压阵: '统率',
  断粮: '统率',
  进谗: '政治',
  结党: '政治',
  煽动: '魅力',
  攻心: '智力',
  固守: '意志',
}

/** 他这一局的守备，从他的招反推：惯用武力的人，武备最厚。
 *  弱点那一路反过来砍到四成 —— 「打他的软处」从此有数可算。 */
export function guardOf(opponent: Opponent): Guard {
  const count: Record<CardDomain, number> = {
    武力: 0,
    统率: 0,
    智力: 0,
    政治: 0,
    魅力: 0,
    意志: 0,
  }
  opponent.intents.forEach((intent) => {
    count[intentDomain[intent.kind]] += 1
  })
  const total = Math.max(1, opponent.intents.length)
  const soft = RESOURCE_DOMAIN[opponent.weak]
  const guard = {} as Guard
  for (const domain of CARD_DOMAINS) {
    const share = count[domain] / total
    let value = 8 + Math.round(share * 70)
    if (domain === soft) value = Math.round(value * 0.4)
    guard[domain] = Math.max(6, Math.min(45, value))
  }
  return guard
}

/** 你打他这一手，实打实能落多少 */
export function damageOf(state: DuelState, card: PlayCard): number {
  const base = card.damage ?? 0
  if (card.rule === 'allIn') return base * Math.max(1, state.energy)
  const domain = card.domain ?? '武力'
  const own = state.stats[domainFaculty[domain]] ?? 60
  /* 你的底子在这一路越厚，这一手越沉：52 → ×0.97，70 → ×1.03 */
  const ownFactor = 0.82 + own / 350
  const guard = card.rule === 'pierce' ? 0 : (state.guard[domain] ?? 0)
  return Math.max(2, Math.round(base * ownFactor * troopStrike(state.troops) * (1 - guard / 100)))
}

/** 这一手会不会被他闪开 */
export function willBeDodged(state: DuelState, card: PlayCard): boolean {
  if (card.rule === 'pierce' || card.rule === 'lockout') return false
  return state.foeDodge > 0 && (card.damage ?? 0) > 0
}

/**
 * 一条意图落在你身上的实际结果。
 * 他的力气（damage）折成你的失血；打在你的弱点上，多疼四成。
 */
export const DAMAGE_SCALE = 0.95

/* ── 兵力 ──
   野战的胜负，一半在人。统率高，带得出兵；兵多，打得动也扛得住。
   所以这一条不是第二管血（那会跟气力重复），而是双向的修正：
   你出兵多，刀就重一分，挨的也轻一分。

   只在野战类事件里给 troops —— 朝堂上的事，兵多没有用。 */
export type Troops = { mine: number; foe: number }

/** 你的兵占全场的份额，0.5 为势均力敌 */
export const absorbOf = (troops: Troops) =>
  troops.mine / Math.max(1, troops.mine + troops.foe)

/** 带兵数由统率定 —— 五十统率约四千人，九十统率约六千人 */
export const troopsOf = (tong: number, foe: number): Troops => ({
  mine: Math.round(1200 + tong * 55),
  foe,
})

/** 你打出去的重量 */
export const troopStrike = (troops?: Troops) =>
  troops ? 0.88 + absorbOf(troops) * 0.45 : 1

/** 他打在你身上的重量 */
export const troopGuard = (troops?: Troops) =>
  troops ? 1.12 - absorbOf(troops) * 0.5 : 1

export function intentHit(intent: Intent, weak: ResourceKey, troops?: Troops) {
  const base = Math.max(2, Math.round(intent.damage * DAMAGE_SCALE))
  const isWeak = intent.target === weak && intent.damage > 0
  const final = Math.max(
    2,
    Math.round((isWeak ? Math.round(base * 1.4) : base) * troopGuard(troops)),
  )
  return { base, final, weak: isWeak }
}

/** 你这一局的气力 —— 真正的血 */
export const DEFAULT_VIGOR = 30

export type DuelPhase = 'play' | 'foe' | 'won' | 'lost' | 'drawn'

export type DuelState = {
  turn: number
  /** 对手剩余气力 */
  hp: number
  maxHp: number
  breakAt: number
  /** 你的气力 */
  vigor: number
  maxVigor: number
  /** 心力：这一回合还能使多大力气 */
  energy: number
  maxEnergy: number
  /** 你的六维 —— 决定你这一路打出多少 */
  stats: FacultyState
  /** 这一局的兵力（只在野战有）。缺省则不吃兵力修正 */
  troops?: Troops
  /** 他的六路守备 */
  guard: Guard
  /** 本回合他要出的招 —— 回合开始时才抽，抽完就藏，不摆给你看 */
  pending: Intent[]
  /** 上一回合他出的那几路：只为让这一次别抽到同一种 */
  lastKinds: IntentKind[]
  /** 哪几条已经被你闪过 */
  answered: number[]
  /** 他这一回合还能闪几次 */
  foeDodge: number
  /** 他出手走到第几条 */
  foeIndex: number
  hand: PlayCard[]
  draw: PlayCard[]
  discard: PlayCard[]
  /** 本回合已打出的牌 */
  played: PlayCard[]
  /** 幕府带来的助益（retainer id）。空数组＝独自应战 */
  boons: string[]
  /** 每局只有一次的助益用掉没有（尉迟敬德） */
  boonSpent: string[]
  /** 每回合只有一次的助益本回合用掉没有（杜如晦、李靖）—— 换回合时清空 */
  boonTurnUsed: string[]
  phase: DuelPhase
  /** 教学局：手牌三张、每回合只亮一条意图 */
  tutorial?: boolean
}

export type DuelTally = {
  /** 闪过几招 */
  dodged: number
  /** 硬吃几招 */
  taken: number
  /** 一共掉了多少气力 */
  loss: number
  /** 打掉对手多少气力 */
  damage: number
  /** 出牌数 */
  cards: number
}

export const emptyTally = (): DuelTally => ({
  dodged: 0,
  taken: 0,
  loss: 0,
  damage: 0,
  cards: 0,
})

function shuffle<T>(list: T[]): T[] {
  const next = [...list]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

/**
 * 亮意图：从池里抽 perTurn 条，尽量不和上一回合重复同一种。
 * 固守不进连抽——连续固守会让对局空转。
 */
function rollIntents(opponent: Opponent, previousKinds: IntentKind[], turn: number): Intent[] {
  const pool = shuffle(opponent.intents)
  const picked: Intent[] = []
  const prevKinds = new Set(previousKinds)
  for (const intent of pool) {
    if (picked.length >= opponent.perTurn) break
    if (intent.kind === '固守' && turn === 1) continue
    if (prevKinds.has(intent.kind) && pool.length > opponent.perTurn) continue
    picked.push(intent)
  }
  /* 池子太窄时兜底，宁可重复也不能空着 */
  if (picked.length === 0) picked.push(pool[0])
  return picked.map((i) => ({ ...i }))
}

/**
 * 摸牌：把上一回合没打完的留着，再补 count 张，直到手上限。
 *
 * 手牌不再整手换掉。打不完的牌留在手里，「这张现在不舍得打」从此是个
 * 真选项 —— 攒着的那张重牌，可以等到他露了破绽再落。
 *
 * 唯一的兜底：补完之后手里一张避牌也没有时，从牌堆里换一张进来。
 * 这不是放水，是不让「四张全摸到攻牌」变成输掉一局的唯一原因。
 */
function drawCards(state: DuelState, count: number): DuelState {
  let draw = [...state.draw]
  let discard = [...state.discard]
  const hand = [...state.hand]
  /* 房谋：他替你理文案，每回合多补一张 —— 补的是「选择」，不是伤害 */
  const want = count + (state.boons.includes('fangxuanling') ? 1 : 0)
  const take = (): PlayCard | null => {
    if (draw.length === 0) {
      if (discard.length === 0) return null
      draw = shuffle(discard)
      discard = []
    }
    return draw.pop() ?? null
  }
  const room = Math.max(0, HAND_MAX - hand.length)
  const target = Math.min(want, room)
  for (let i = 0; i < target; i += 1) {
    const card = take()
    if (!card) break
    hand.push(card)
  }
  if (!hand.some((c) => c.kind === 'dodge')) {
    const at = draw.findIndex((c) => c.kind === 'dodge')
    if (at >= 0 && hand.length > 0) {
      const swap = draw.splice(at, 1)[0]
      hand[hand.length - 1] = swap
    }
  }
  return { ...state, draw, discard, hand }
}

/** 开局：洗牌、发手牌、亮第一次意图 */
export function startDuel(
  opponent: Opponent,
  deck: PlayCard[],
  opts: {
    vigor?: number
    stats?: FacultyState
    /** 教学局：只发三张牌、每回合只亮一条意图、气力加厚 */
    tutorial?: boolean
    /** 这一局给几回合 */
    turns?: number
    /** 幕府里跟着来的人（retainer id）。空着就是独自应战 */
    boons?: string[]
    /** 野战才有的兵力 */
    troops?: Troops
    /** 阵前单挑的结果：正数压他气力，负数削你气力 */
    edge?: number
  } = {},
): DuelState {
  const {
    vigor = DEFAULT_VIGOR,
    stats,
    tutorial = false,
    turns = DUEL_TURNS,
    boons = [],
    troops,
    edge = 0,
  } = opts
  /* 单挑赢的那一手，换的是开局的气力差 —— 不作数生死，只换先手 */
  const startVigor = Math.max(8, vigor + Math.min(0, edge))
  const edgeHp = Math.max(0, edge)
  const pile = shuffle(deck)
  const baseFaculties: FacultyState =
    stats ?? ({ zhi: 60, zheng: 60, wu: 60, tong: 60, mei: 60, yi: 60 } as FacultyState)

  const full = opponent.hp
  /* 教学局：把他的气力压到「再打两下就退」的位置 ——
     第一局的目的是让人做完那三个动作，不是卡在「差 5 点」上 */
  const maxHp = (tutorial ? Math.min(full, opponent.breakAt + 8) : full) - edgeHp
  const base: DuelState = {
    turn: 1,
    hp: maxHp,
    maxHp,
    /* 教学局的溃败线抬四分：第一局不该让人卡在「差一点」上 */
    breakAt: (tutorial ? opponent.breakAt + 4 : opponent.breakAt) + (boons.includes('weizheng') ? BREAK_BOON : 0),
    vigor: startVigor,
    maxVigor: vigor,
    energy: ENERGY_PER_TURN,
    maxEnergy: ENERGY_PER_TURN,
    stats: baseFaculties,
    troops,
    guard: guardOf(opponent),
    /* 开局不亮他这一回合要干什么 —— 牌翻过来才知道，这才是博弈 */
    pending: [],
    lastKinds: [],
    answered: [],
    foeDodge: rollFoeDodge(),
    foeIndex: 0,
    hand: [],
    draw: pile,
    discard: [],
    played: [],
    boons,
    boonSpent: [],
    boonTurnUsed: [],
    phase: 'play',
    tutorial,
  }
  /* 长孙无忌 · 定策：入席之前桌上已经多摆了两张 */
  const dealt = drawCards(base, (tutorial ? TUTORIAL_HAND : HAND_SIZE) + (boons.includes('zhangsun') ? 1 : 0))
  return { ...dealt, hand: dealt.hand }
}

export type PlayOutcome = {
  card: PlayCard
  kind: 'attack' | 'heal' | 'special'
  /** 花掉几点心力 */
  spent: number
  /** 落到他身上的伤 */
  damage: number
  /** 被他闪开了 */
  dodged: boolean
  /** 回气多少 */
  healed: number
  /** 先声：他剩下的闪避作废 */
  locked: boolean
}

export type PlayRefusal = 'phase' | 'energy' | 'reaction' | 'exhausted'

/**
 * 这一张现在要花几点心力。
 * 杜如晦在幕府时，每回合第一张少花一心 —— 牌桌上显示的心力数、
 * 「够不够」的判断、真正扣掉的心力，三处必须走同一个函数，
 * 否则会出现「牌亮着，点下去却说心力不足」。
 */
export function costOf(state: DuelState, card: PlayCard): number {
  if (card.rule === 'allIn') return state.energy
  const left = DUAN_CHARGES - state.boonSpent.filter((s) => s === 'duruyi').length
  const cheap =
    state.boons.includes('duruyi') && left > 0 && !state.boonTurnUsed.includes('duruyi')
  return Math.max(0, card.cost - (cheap ? 1 : 0))
}

/** 这张牌现在能不能打 —— 牌桌上的禁用态与提示都看这一个判断 */
export function canPlay(state: DuelState, card: PlayCard): PlayRefusal | null {
  if (state.phase !== 'play') return 'phase'
  if (card.kind === 'dodge') return 'reaction'
  const spend = costOf(state, card)
  if (card.rule === 'allIn' && state.energy <= 0) return 'exhausted'
  if (state.energy < spend) return 'energy'
  if (!state.hand.some((c) => c.id === card.id)) return 'phase'
  return null
}

/** 出一张牌。
 *  攻击：他闪得开就白打，闪不开就掉气力。
 *  回复：把气力往回捞。
 *  特殊：按 rule 改写这一手。 */
export function playCard(
  state: DuelState,
  card: PlayCard,
): { state: DuelState; outcome: PlayOutcome } | null {
  if (canPlay(state, card)) return null

  const spend = costOf(state, card)
  /* 每回合一次的助益，用掉就记账 —— 换回合时这张纸一起撕掉；
     杜断另有一本总账（每局只有两次），记在 boonSpent 里 */
  const boonTurnUsed = [...state.boonTurnUsed]
  let boonSpent = [...state.boonSpent]
  if (
    state.boons.includes('duruyi') &&
    !boonTurnUsed.includes('duruyi') &&
    boonSpent.filter((x) => x === 'duruyi').length < DUAN_CHARGES
  ) {
    boonTurnUsed.push('duruyi')
    boonSpent.push('duruyi')
  }

  const healed =
    card.kind === 'heal' || card.rule === 'recover'
      ? Math.min(card.heal ?? 0, state.maxVigor - state.vigor)
      : 0

  let damage = 0
  let dodged = false
  let foeDodge = state.foeDodge
  let locked = false

  if (card.kind === 'attack' || card.kind === 'special') {
    if (willBeDodged(state, card)) {
      dodged = true
      foeDodge -= 1
    } else {
      damage = damageOf(state, card)
      if (card.rule === 'lastStand') {
        const low = Math.max(0, state.maxVigor - state.vigor)
        damage += Math.floor(low / 6) * 3
      }
      /* 李靖 · 雪夜：每局只有一次 —— 挑的是时机，不是力气 */
      if (damage > 0 && state.boons.includes('lijing') && !boonSpent.includes('lijing')) {
        damage += STRIKE_BOON
        boonSpent.push('lijing')
      }
    }
    /* 先声：他剩下的闪避一并作废 —— 这一手之后，那张重牌才落得下去 */
    if (card.rule === 'lockout') {
      locked = state.foeDodge > 0
      foeDodge = 0
    }
  }

  const hp = Math.max(0, state.hp - damage)
  const vigor = Math.min(state.maxVigor, state.vigor + healed)
  const hand = state.hand.filter((c) => c.id !== card.id)

  const next: DuelState = {
    ...state,
    hp,
    vigor,
    hand,
    foeDodge: Math.max(0, foeDodge),
    discard: [...state.discard, card],
    played: [...state.played, card],
    energy: state.energy - spend,
    boonTurnUsed,
    boonSpent,
    phase: hp <= state.breakAt ? 'won' : state.phase,
  }

  return {
    state: next,
    outcome: {
      card,
      kind: card.kind === 'attack' ? 'attack' : card.kind === 'heal' ? 'heal' : 'special',
      spent: spend,
      damage,
      dodged,
      healed,
      locked,
    },
  }
}

/** 心力见底 —— 这一回合再出不了牌了。
 *  避牌不算：它本来就是留给他的，不是这一回合的出手。 */
export function isSpent(state: DuelState): boolean {
  if (state.phase !== 'play') return false
  if (state.energy <= 0) return true
  return !state.hand.some((card) => card.kind !== 'dodge' && canPlay(state, card) === null)
}

export function canEndTurn(state: DuelState): boolean {
  return state.phase === 'play'
}

/* ── 他出手 ── */

export type FoeStep = {
  index: number
  intent: Intent
  /** 落到你身上的伤 */
  damage: number
  /** 他自己回多少 */
  heal: number
  weak: boolean
}

/** 他这一手正在打来 —— 还没结算 */
export function currentFoeStep(state: DuelState, opponent: Opponent): FoeStep | null {
  if (state.phase !== 'foe') return null
  const intent = state.pending[state.foeIndex]
  if (!intent) return null
  if (intent.heal) {
    return { index: state.foeIndex, intent, damage: 0, heal: intent.heal, weak: false }
  }
  const { final, weak } = intentHit(intent, opponent.weak, state.troops)
  return { index: state.foeIndex, intent, damage: final, heal: 0, weak }
}

export type FoeEvent =
  | { type: 'dodged'; intent: Intent; index: number }
  | { type: 'hit'; intent: Intent; index: number; damage: number; weak: boolean }
  | { type: 'heal'; intent: Intent; index: number; amount: number }

/**
 * 结束你的回合，轮到他。
 *
 * 他这一回合要打哪几路，**此刻才从自己的招里抽出来** —— 牌桌上不再有「动向」。
 * 你能依仗的只有对局外的判断：他惯用哪一路、他守得最薄的那一路在哪。
 * 至于他手里有没有闪避，同样不告诉 —— 你打过去，牌翻开才知道。
 */
export function beginFoeTurn(state: DuelState, opponent: Opponent): DuelState {
  if (state.phase !== 'play') return state
  const pending = rollIntents(
    state.tutorial ? { ...opponent, perTurn: 1 } : opponent,
    state.lastKinds,
    state.turn,
  )
  return {
    ...state,
    phase: 'foe',
    foeIndex: 0,
    pending,
    lastKinds: pending.map((i) => i.kind),
    answered: [],
  }
}

/**
 * 结算他这一手。
 * dodge 传一张闪避牌＝你躲开了；传 null＝硬吃。
 * 心力不够，闪避牌根本打不出来 —— 这就是「蓝条空了躲不开」。
 */
export function resolveFoeStep(
  state: DuelState,
  opponent: Opponent,
  left: number,
  dodge: PlayCard | null = null,
): { state: DuelState; event: FoeEvent | null; advanced: boolean } {
  const step = currentFoeStep(state, opponent)
  if (!step) return { state, event: null, advanced: false }

  let next: DuelState = { ...state }
  let event: FoeEvent

  const usable = dodge && dodge.kind === 'dodge' && state.energy >= dodge.cost && state.hand.some((c) => c.id === dodge.id)

  if (usable && step.damage > 0) {
    const healed = Math.min(dodge.heal ?? 0, state.maxVigor - state.vigor)
    next = {
      ...next,
      energy: state.energy - dodge.cost,
      vigor: Math.min(state.maxVigor, state.vigor + healed),
      hand: state.hand.filter((c) => c.id !== dodge.id),
      discard: [...state.discard, dodge],
      answered: [...state.answered, step.index],
    }
    event = { type: 'dodged', intent: step.intent, index: step.index }
  } else if (step.heal > 0) {
    next = { ...next, hp: Math.min(state.maxHp, state.hp + step.heal) }
    event = { type: 'heal', intent: step.intent, index: step.index, amount: step.heal }
  } else {
    /* 尉迟敬德 · 夺槊：每局第一次硬吃，伤害减半 —— 减的是失误的代价，
       不是赢的概率，所以只给一次、只给第一下 */
    let taken = step.damage
    let boonSpent = [...state.boonSpent]
    if (taken > 0 && state.boons.includes('yuchigong') && !boonSpent.includes('yuchigong')) {
      taken = Math.max(1, Math.round(taken / 2))
      boonSpent = [...boonSpent, 'yuchigong']
    }
    next = { ...next, vigor: Math.max(0, state.vigor - taken), boonSpent }
    event = {
      type: 'hit',
      intent: step.intent,
      index: step.index,
      damage: taken,
      weak: step.weak,
    }
  }

  const foeIndex = state.foeIndex + 1
  if (foeIndex < state.pending.length) {
    return { state: { ...next, foeIndex }, event, advanced: false }
  }

  /* 他打完了：先看他退没退，再看你垮没垮，再看回合用尽 */
  if (next.hp <= next.breakAt) {
    return { state: { ...next, foeIndex, phase: 'won' }, event, advanced: true }
  }
  if (next.vigor <= 0) {
    return { state: { ...next, foeIndex, phase: 'lost' }, event, advanced: true }
  }
  if (state.turn >= left) {
    return { state: { ...next, foeIndex, phase: 'drawn' }, event, advanced: true }
  }

  /* 下一回合：心力回满，手牌留着，再补四张 */
  const fresh: DuelState = {
    ...next,
    turn: state.turn + 1,
    phase: 'play',
    energy: state.maxEnergy,
    foeIndex: 0,
    /* 他攒着的闪避不跨回合 —— 下一回合又是新的一口气，抽几张不告诉你 */
    foeDodge: rollFoeDodge(),
    answered: [],
    played: [],
    pending: [],
    /* 每回合只有一次的幕府助益，跟着回合一起翻篇 */
    boonTurnUsed: [],
  }
  return { state: drawCards(fresh, DRAW_PER_TURN), event, advanced: true }
}

/** 三条结局里，只有「胜」算走通 */
export const isWin = (phase: DuelPhase) => phase === 'won'

/**
 * 轮到对手、却抽不出招（意图池空、索引越界、手牌重发失败）时的兜底收尾。
 *
 * 这种时候 state.phase 已经是 'foe'，而牌桌上的「结束回合」偏偏按
 * `phase === 'play'` 才启用 —— 没人收尾的话，这一屏就彻底点不动了：
 * 没有对手的牌打过来，也没有能按的按钮。所以宁可空过这一回合。
 */
export function closeEmptyFoeTurn(state: DuelState, left: number): DuelState {
  if (state.phase !== 'foe') return state
  if (state.hp <= state.breakAt) return { ...state, phase: 'won' }
  if (state.vigor <= 0) return { ...state, phase: 'lost' }
  if (state.turn >= left) return { ...state, phase: 'drawn' }

  const fresh: DuelState = {
    ...state,
    turn: state.turn + 1,
    phase: 'play',
    energy: state.maxEnergy,
    foeIndex: 0,
    foeDodge: rollFoeDodge(),
    answered: [],
    played: [],
    pending: [],
    /* 每回合只有一次的幕府助益，跟着回合一起翻篇 */
    boonTurnUsed: [],
  }
  return drawCards(fresh, DRAW_PER_TURN)
}

export const phaseLabel: Record<DuelPhase, string> = {
  play: '对峙',
  foe: '他出手',
  won: '胜',
  lost: '失手',
  drawn: '未竟',
}

export function hpRatio(state: DuelState): number {
  return state.maxHp === 0 ? 0 : state.hp / state.maxHp
}

/** 当前这条意图是不是还没被闪过 */
export function isOpen(state: DuelState, index: number): boolean {
  return !state.answered.includes(index)
}
