import type { CardDomain, Grade, PlayCard } from './cards'
import type { Choice, FacultyKey, ResourceKey, ResourceState } from './game-data'

/* ── 牌、六维、路：只有一套词 ──
   牌的领域直接就是六维之一，不用再翻译一次。
   落一张牌 = 把某一维推高一点（牌面写的 +N 就是这一维）；
   一条路 = 用哪两维办这件事（政治×2 + 任一旁证）；
   成路还得过门槛 —— 主维不够，这条路你根本走不起。 */

/** 卡牌领域 → 六维。现在是一对一，留这层是为了将来加牌不牵动别处 */
export const domainResource: Record<CardDomain, FacultyKey> = {
  智力: 'zhi',
  政治: 'zheng',
  武力: 'wu',
  统率: 'tong',
  魅力: 'mei',
  意志: 'yi',
}

export const cardResource = (card: PlayCard): ResourceKey => domainResource[card.domain]

export type Recipe = {
  primary: ResourceKey
  /** 旁证：不指定哪一维 —— 任何一张主维以外的牌都能作旁证。
      原先要求死某一维，抽不到就整条路作废，玩家只会觉得是运气差；
      但「主维两张」是硬条件，这条路到底要靠什么撑起来，这不能含糊。 */
  secondary: ResourceKey | 'any'
}

/** 一条路要几格：主维两张、旁证一张 */
export const RECIPE_NEED = { primary: 2, secondary: 1 } as const
export const RECIPE_TOTAL = RECIPE_NEED.primary + RECIPE_NEED.secondary

/** 成路的门槛：主维不到这个数，牌凑齐也算不成。
    四维时代定的是 58（区间 40–80 的中位偏上）；六维跨度拉到 30–98，
    门槛跟着降到 50 —— 强者处处走得起，弱项就是走不起，
    这正是「李白不懂军事」应有的样子。 */
export const PATH_FLOOR = 50

/**
 * 一条路凭的是哪两维国力。
 * 事件数据里手排了 `means` 就用它；没排的按效果反推——
 * 哪一项动得最狠，就说明这一步主要动的是那一维。
 */
export function recipeOf(choice: Choice): Recipe {
  if (choice.means && choice.means.length > 0) {
    return { primary: choice.means[0], secondary: 'any' }
  }
  const ranked = (Object.entries(choice.effects) as [ResourceKey, number][])
    .filter(([, v]) => v !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .map(([key]) => key)
  const uniq = Array.from(new Set(ranked))
  return { primary: uniq[0] ?? 'weiwang', secondary: 'any' }
}

export type PathState = {
  choice: Choice
  recipe: Recipe
  /** 已落到案上的该维牌数 */
  primaryHave: number
  secondaryHave: number
  /** 已填进这条路几格（0–3） */
  filled: number
  /** 牌凑齐了 */
  ready: boolean
  /** 成路还要的国力门槛 */
  floor: number
  /** 当前主维国力 */
  power: number
  /** 国力够不够 */
  floorMet: boolean
  /** 真的走得成：牌齐且国力够 */
  passable: boolean
}

export function pathStates(
  choices: Choice[],
  played: PlayCard[],
  res: ResourceState,
): PathState[] {
  const counts = new Map<ResourceKey, number>()
  for (const card of played) {
    const key = cardResource(card)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  return choices.map((choice) => {
    const recipe = recipeOf(choice)
    const primaryHave = counts.get(recipe.primary) ?? 0
    /* 旁证：主维以外的牌都算，一张即可 */
    const secondaryHave = played.filter((c) => cardResource(c) !== recipe.primary).length
    const filled =
      Math.min(RECIPE_NEED.primary, primaryHave) +
      Math.min(RECIPE_NEED.secondary, secondaryHave)
    const ready = filled >= RECIPE_TOTAL
    const power = res[recipe.primary]
    const floorMet = power >= PATH_FLOOR
    return {
      choice,
      recipe,
      primaryHave,
      secondaryHave,
      filled,
      ready,
      floor: PATH_FLOOR,
      power,
      floorMet,
      passable: ready && floorMet,
    }
  })
}

export type Verdict = {
  state: PathState
  grade: Grade
  /** 一手都没凑齐 —— 走的是兜底那条，不是你的选择 */
  forced: boolean
}

/**
 * 定局：谁的槽填得满、且国力扛得住，就走谁。
 * 都成不了路时取填得最多的那条，史评下策——
 * 不是「你选了别的路」，是「你没那个本钱」。
 */
export function judgePath(states: PathState[]): Verdict {
  const open = states.filter((s) => s.passable)
  if (open.length > 0) {
    /* 几条路同时成时，先看主维落了几个，再看是不是史书那一条 —— 
       同等完成度下优先给出与史相合的路，免得平局靠数组顺序决定 */
    const best = open.sort(
      (a, b) =>
        b.primaryHave - a.primaryHave ||
        Number(b.choice.isHistorical) - Number(a.choice.isHistorical),
    )[0]
    const full = best.primaryHave >= RECIPE_NEED.primary + 1
    return {
      state: best,
      /* 史笔的两层意思：路走满了是「上」，但走了史书没写的那条，
         史官不会给你上策 —— 至多中策 */
      grade: full && best.choice.isHistorical ? '上策' : '中策',
      forced: false,
    }
  }

  const sorted = [...states].sort(
    (a, b) => b.filled - a.filled || b.primaryHave - a.primaryHave,
  )
  const best = sorted[0]
  const fallback = states.find((s) => !s.choice.isHistorical) ?? best
  return { state: fallback ?? best, grade: '下策', forced: true }
}

/** 结算页那一行：以「军力×3 威望×1」的章法落在此路 */
export function describeMeans(played: PlayCard[]): string {
  const counts = new Map<ResourceKey, number>()
  for (const card of played) {
    const key = cardResource(card)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key, n]) => `${RESOURCE_LABEL[key]}×${n}`)
    .join(' ')
}

export const RESOURCE_LABEL: Record<FacultyKey, string> = {
  zhi: '智力',
  zheng: '政治',
  wu: '武力',
  tong: '统率',
  mei: '魅力',
  yi: '意志',
}
