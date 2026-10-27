import type { PlayCard } from './cards'
import type { ResourceKey, ResourceState } from './game-data'

/* ── 对局 ──
   一条人物线上的每一则事件，都是一场和某个具体历史人物的对决。
   牌不再是「把国力推高一点」，而是「怎么应对他下一步要做的这件事」。

   为什么要有对手：
   一张牌只有在「对手要干什么」的语境下才有意义。
   「他两回合后要断我粮道」→「所以我出屯田」是博弈；
   「打这张加 3 点威望」是记账。记账不产生手感，博弈才产生。

   规则只有五条：
     1. 对手每回合公开他要做什么（意图）—— 读得出来，才算得上对局
     2. 牌分战力与克属 —— 打出后撞向意图
     3. 克上了，意图作废，但这张牌只伤他一半
        没克上，牌伤他全额，但他的意图原样砸在你身上
        —— 守与攻必须互斥，否则永远存在一个不必选择的最优解
     4. 民心、国库、军力、威望是你的四层护甲。国力越厚，同一刀挡下来的越多，
        挡不住的部分才伤到气力
     5. 气力归零，这一则就失手了。某一维被磨到见底，那一维就再挡不住什么
   弱点维：他打这一维更狠（×1.5），护甲磨得也更快。 */

export type IntentKind = '冲阵' | '压阵' | '断粮' | '进谗' | '结党' | '煽动' | '攻心' | '固守'

/** 七类意图各自的落点 —— 每一维都有人打，六维才都活得起来。
    固守不打人，只回气力，target 仅占位。 */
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
  /** 造成多少国力损失 */
  damage: number
  /** 固守时恢复多少气力 */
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
  /** 弱点：他在这一维上挨打更狠，打你时也更狠（×1.5） */
  weak: ResourceKey
  /** 意图池 */
  intents: Intent[]
  /** 每回合亮几条意图 */
  perTurn: 1 | 2
  /** 他退了之后说的话 */
  yieldLine: string
}

/** 一局打几回合 */
export const DUEL_TURNS = 4
export const ENERGY_PER_TURN = 3
export const HAND_SIZE = 5
/** 教学局的手牌：三张，其中一张必能破他第一手 */
export const TUTORIAL_HAND = 3

/**
 * 意图伤害 → 国力损耗的换算。
 *
 * 意图上写的「7」是他在这一手上下多少力气；落到国力上要乘这个数 ——
 * 一手就能削掉国库二十点，护甲才有被砸穿的紧迫感。
 * 数值标定见下方说明：不挡必死、会挡能赢。
 */
export const DAMAGE_SCALE = 3

/**
 * 一条意图落在你身上的实际结果。
 *
 * 界面（意图条、战报）与结算（endTurn）都必须走这一个函数，
 * 否则牌桌上写 −16、血条上掉 −24，玩家第一眼就会觉得「对不上」。
 */
export function intentHit(intent: Intent, weak: ResourceKey) {
  const base = Math.round(intent.damage * DAMAGE_SCALE)
  const isWeak = intent.target === weak && intent.damage > 0
  const final = isWeak ? Math.round(base * 1.5) : base
  return { base, final, weak: isWeak }
}

/**
 * 护甲的软硬。
 *
 * 国力不是一堵墙，是一层甲：国库越厚，同一刀挡下来的越多；
 * 某一维被磨到见底，那一维就再也挡不住什么，每一刀都直接落在气力上。
 * 这样四维在整局里一直有事可做，而不是「满血/暴毙」两态。
 */
export const ARMOR_SOFT = 50

/** 一刀落在国力上，能挡下多少、透多少 */
export function armorSplit(final: number, armor: number) {
  const ratio = armor <= 0 ? 0 : armor / (armor + ARMOR_SOFT)
  const absorbed = Math.min(Math.max(0, armor), Math.round(final * ratio))
  return { absorbed, leak: Math.max(0, final - absorbed) }
}

/** 你这一局的气力 —— 真正的血 */
export const DEFAULT_VIGOR = 30

export type DuelPhase = 'play' | 'won' | 'lost' | 'drawn'

export type DuelState = {
  turn: number
  /** 对手剩余气力 */
  hp: number
  maxHp: number
  breakAt: number
  /** 你的气力 —— 这一局真正的血，归零即失手 */
  vigor: number
  maxVigor: number
  /** 本局已经被打穿的护甲维（国力归零）。破甲不致命，但那一维再挡不住任何东西 */
  broken: ResourceKey[]
  /** 本回合末要发动的意图 —— 早早就亮给玩家看 */
  pending: Intent[]
  /** 哪几条已经被化解，不再生效 */
  answered: number[]
  energy: number
  hand: PlayCard[]
  draw: PlayCard[]
  discard: PlayCard[]
  /** 本回合已打出的牌 */
  played: PlayCard[]
  phase: DuelPhase
  /** 教学局：手牌三张、每回合只亮一条意图 */
  tutorial?: boolean
}

export type DuelTally = {
  /** 化解了几条意图 */
  answered: number
  /** 硬吃了几条 */
  taken: number
  /** 共掉了多少国力 */
  loss: number
  /** 打掉对手多少气力 */
  damage: number
  /** 出牌数 */
  cards: number
}

export const emptyTally = (): DuelTally => ({
  answered: 0,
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
function rollIntents(
  opponent: Opponent,
  previous: Intent[],
  turn: number,
): Intent[] {
  const pool = shuffle(opponent.intents)
  const picked: Intent[] = []
  const prevKinds = new Set(previous.map((i) => i.kind))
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

function refillDraw(state: DuelState): DuelState {
  if (state.draw.length > 0 || state.discard.length === 0) return state
  return { ...state, draw: shuffle(state.discard), discard: [] }
}

function drawTo(state: DuelState, count: number): DuelState {
  let next = refillDraw(state)
  let draw = [...next.draw]
  let discard = [...next.discard]
  const hand = [...next.hand]
  for (let i = 0; i < count; i += 1) {
    if (draw.length === 0) {
      if (discard.length === 0) break
      draw = shuffle(discard)
      discard = []
    }
    const card = draw.pop()
    if (card) hand.push(card)
  }
  return { ...next, draw, discard, hand }
}

/** 开局：洗牌、发手牌、亮第一次意图 */
export function startDuel(
  opponent: Opponent,
  deck: PlayCard[],
  vigor = DEFAULT_VIGOR,
  /** 教学局：只发三张牌、每回合只亮一条意图、气力加厚。
      第一局不该教人算账，只该让人摸到「读意图 → 出破牌 → 看结果」这个动作 */
  tutorial = false,
): DuelState {
  const pile = shuffle(deck)
  const foe = tutorial ? { ...opponent, perTurn: 1 as const } : opponent
  const pending = rollIntents(foe, [], 1)

  let hand: PlayCard[]
  if (tutorial && pending.length > 0) {
    /* 三张里必有一张能破这一手 —— 先让他做成一次，再谈代价 */
    const kind = pending[0].kind
    const hit = pile.findIndex((c) => (c.counters ?? []).includes(kind))
    const first = pile.splice(hit >= 0 ? hit : 0, 1)[0]
    hand = [first, ...pile.splice(0, TUTORIAL_HAND - 1)]
  } else {
    hand = pile.splice(0, HAND_SIZE)
  }

  const base: DuelState = {
    turn: 1,
    hp: opponent.hp,
    maxHp: opponent.hp,
    breakAt: opponent.breakAt,
    vigor,
    maxVigor: vigor,
    broken: [],
    pending,
    answered: [],
    energy: ENERGY_PER_TURN,
    hand,
    draw: pile,
    discard: [],
    played: [],
    phase: 'play',
    tutorial,
  }
  return base
}

export type PlayOutcome = {
  card: PlayCard
  /** 撞上的意图；没撞上为 null */
  countered: Intent | null
  /** 对气力造成的伤害 */
  damage: number
}

/** 这张牌此刻能不能化解某条还没被化解的意图 */
export function counterOf(state: DuelState, card: PlayCard): Intent | null {
  const tags = card.counters ?? []
  return (
    state.pending.find(
      (intent, index) =>
        !state.answered.includes(index) &&
        intent.damage > 0 &&
        tags.includes(intent.kind),
    ) ?? null
  )
}

/**
 * 出一张牌。
 * 克上了：那条意图作废，但这张牌只伤他一半 —— 顾了防守就顾不上杀。
 * 没克上：全额伤害，可他那一手会原封不动落到你的国力上。
 */
export function playCard(
  state: DuelState,
  card: PlayCard,
): { state: DuelState; outcome: PlayOutcome } | null {
  if (state.phase !== 'play') return null
  if (state.energy < card.cost) return null
  if (!state.hand.some((c) => c.id === card.id)) return null

  const hitIndex = state.pending.findIndex(
    (intent, index) =>
      !state.answered.includes(index) &&
      intent.damage > 0 &&
      (card.counters ?? []).includes(intent.kind),
  )
  const countered = hitIndex >= 0 ? state.pending[hitIndex] : null
  const base = card.power ?? 4
  const damage = countered ? Math.max(1, Math.round(base * 0.5)) : base
  const hp = Math.max(0, state.hp - damage)

  const hand = [...state.hand]
  const index = hand.findIndex((c) => c.id === card.id)
  if (index >= 0) hand.splice(index, 1)

  const next: DuelState = {
    ...state,
    hp,
    hand,
    discard: [...state.discard, card],
    played: [...state.played, card],
    energy: state.energy - card.cost,
    answered: countered ? [...state.answered, hitIndex] : state.answered,
    phase: hp <= state.breakAt ? 'won' : state.phase,
  }

  return { state: next, outcome: { card, countered, damage } }
}

/** 不出牌直接结束回合 —— 允许，但意图会全部砸下来 */
export function canEndTurn(state: DuelState): boolean {
  return state.phase === 'play'
}

export type DuelEvent =
  | {
      type: 'hit'
      intent: Intent
      target: ResourceKey
      /** 这一手落在你身上的总伤害 */
      damage: number
      /** 被护甲吃掉的部分 */
      absorbed: number
      /** 打穿护甲、落到气力上的部分 */
      leak: number
      weak: boolean
    }
  | { type: 'heal'; intent: Intent; amount: number }
  | { type: 'saved'; intent: Intent }

/**
 * 收回合：没被化解的意图依次落地，然后进入下一回合。
 *
 * 落点先砸护甲（四维），护甲吃不下才伤气力 —— 所以「保住哪一维」
 * 是有代价的选择，而不是一次性的血条。气力归零才失手。
 */
export function endTurn(
  state: DuelState,
  resources: ResourceState,
  opponent: Opponent,
  left: number,
): { state: DuelState; resources: ResourceState; events: DuelEvent[]; phase: DuelPhase } {
  /* 出手即定胜负。
     气力一旦压到溃败线，他这一手就来不及使出来了 —— 否则「固守回气」
     会把他从溃败线后面救回来，玩家明明打崩了他，却判成僵持。 */
  if (state.hp <= state.breakAt) {
    return {
      state: { ...state, phase: 'won' },
      resources,
      events: [],
      phase: 'won',
    }
  }

  const events: DuelEvent[] = []
  const nextRes: ResourceState = { ...resources }
  const broken = [...state.broken]
  let hp = state.hp
  let vigor = state.vigor

  state.pending.forEach((intent, index) => {
    if (state.answered.includes(index)) {
      events.push({ type: 'saved', intent })
      return
    }
    if (intent.heal) {
      hp = Math.min(state.maxHp, hp + intent.heal)
      events.push({ type: 'heal', intent, amount: intent.heal })
      return
    }
    const { final, weak } = intentHit(intent, opponent.weak)
    const armor = Math.max(0, nextRes[intent.target])
    const { absorbed, leak } = armorSplit(final, armor)
    nextRes[intent.target] = armor - absorbed
    vigor = Math.max(0, vigor - leak)
    /* 这一维护甲被磨穿：记下来，战报与败局页都要讲 */
    if (absorbed > 0 && nextRes[intent.target] <= 0 && !broken.includes(intent.target)) {
      broken.push(intent.target)
    }
    events.push({ type: 'hit', intent, target: intent.target, damage: final, absorbed, leak, weak })
  })

  /* 先看他退没退：这一手打出去的同时，他那一边也在挨 */
  if (hp <= state.breakAt) {
    return {
      state: { ...state, hp, vigor, broken, phase: 'won' },
      resources: nextRes,
      events,
      phase: 'won',
    }
  }

  /* 再看你有没有垮。气力见底 = 你撑不住了 */
  if (vigor <= 0) {
    return {
      state: { ...state, hp, vigor, broken, phase: 'lost' },
      resources: nextRes,
      events,
      phase: 'lost',
    }
  }

  /* 回合用尽：他没退，你也没垮 —— 这一则成了僵局 */
  if (state.turn >= left) {
    return {
      state: { ...state, hp, vigor, broken, phase: 'drawn' },
      resources: nextRes,
      events,
      phase: 'drawn',
    }
  }

  const advanced: DuelState = {
    ...state,
    turn: state.turn + 1,
    hp,
    vigor,
    broken,
    energy: ENERGY_PER_TURN,
    played: [],
    answered: [],
    discard: [...state.discard, ...state.hand],
    hand: [],
  }
  const refilled = drawTo(advanced, state.tutorial ? TUTORIAL_HAND : HAND_SIZE)
  const next: DuelState = {
    ...refilled,
    pending: rollIntents(
      state.tutorial ? { ...opponent, perTurn: 1 } : opponent,
      state.pending,
      state.turn + 1,
    ),
  }
  return { state: next, resources: nextRes, events, phase: 'play' }
}

/** 三条结局里，只有「胜」算走通 */
export const isWin = (phase: DuelPhase) => phase === 'won'

export const phaseLabel: Record<DuelPhase, string> = {
  play: '对峙',
  won: '胜',
  lost: '失手',
  drawn: '未竟',
}

export function hpRatio(state: DuelState): number {
  return state.maxHp === 0 ? 0 : state.hp / state.maxHp
}

/** 当前这条意图是不是还没被化解 —— 用来给意图条上色 */
export function isOpen(state: DuelState, index: number): boolean {
  return !state.answered.includes(index)
}
