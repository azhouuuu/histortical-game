import type { PlayCard } from './cards'
import type { Choice, GameEvent } from './game-data'

/* ── 抉择的门槛 ──
   原来的毛病：不管这局打得多烂，三个抉择永远全部亮着，
   玩家只要认得哪句写得像正史，就能一路「与史相合」。
   牌等于白打 —— 它只影响一个结算数字，不影响你能做什么。

   这里把牌换成「能做多少事」：
   本局局势 momentum 是出牌堆出来的，它就决定了这一页里
   你有几分底气落笔。局势不够，最要紧的那一步就是想不出来，
   选项封着，写明还差多少。
   一张牌不出，全盘局势为零，只能眼睁睁看着事情按最坏的方式过去。 */

export type GateState = {
  locked: boolean
  /** 解锁这一项所需的局势 */
  need: number
  /** 本局已有局势 */
  have: number
  /** 封条上的小字 */
  note: string
}

export const goalOf = (difficulty: number) => 10 + difficulty

/**
 * 逐项判定此刻是否能落笔。三条规则：
 * - 历史选项：局势要到「掌舵线」，否则这一步你根本想不到
 * - 兜底选项（第一条非历史之路）：恒可落笔，总得留一条路走
 * - 其余选项：局势过半线才开
 * 出牌若集中在同一领域（同域 ≥2 张），说明这局有章法，门槛各松一档。
 */
export function gateAll(event: GameEvent, momentum: number, played: PlayCard[]) {
  const goal = goalOf(event.difficulty)
  /* 掌舵线：约三分之一目标局势。
     三回合里每回合结束有 pressure 在吃 momentum，所以真实投入要高于这个数。 */
  const line = Math.max(3, Math.round(goal * 0.34))

  const counts = new Map<string, number>()
  for (const card of played) counts.set(card.domain, (counts.get(card.domain) ?? 0) + 1)
  const focused = counts.size > 0 && Math.max(...counts.values()) >= 2
  const fallbackIndex = event.choices.findIndex((c) => !c.isHistorical)

  return event.choices.map((choice, index) => {
    const isFallback = index === fallbackIndex
    const need = isFallback
      ? 0
      : choice.isHistorical
        ? Math.max(2, line - (focused ? 2 : 0))
        : Math.max(1, Math.round(line * 0.6) - (focused ? 1 : 0))

    if (momentum >= need) {
      return { choice, gate: { locked: false, need, have: momentum, note: '' } as GateState }
    }
    const gap = need - momentum
    return {
      choice,
      gate: {
        locked: true,
        need,
        have: momentum,
        note: choice.isHistorical
          ? `局势不足，此议无从谈起 —— 需 ${need}，局中仅 ${momentum}，差 ${gap}`
          : `力有未逮，此路走不通 —— 需 ${need}，局中仅 ${momentum}`,
      } as GateState,
    }
  })
}
