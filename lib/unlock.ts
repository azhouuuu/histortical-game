/* ─────────────────────────────────────────────
   卡牌解锁

   牌不再白送。开局只有那五张基础牌，其余靠三件事换：
     史实  —— 抉择越贴近史书，通用牌收得越快（每答对三次给一张）
     战功  —— 打完某人的一则，得他一枚标志牌（按则序给）
     背诗  —— 李白的牌不给打出来，得背出来

   这里是纯函数：给一份战绩，算出该到手哪几张、还差什么。
   ───────────────────────────────────────────── */

import { playCards, type PlayCard } from './cards'

export type UnlockState = {
  /** 已收录的牌 */
  collection: string[]
  /** 每个人物的抉择记录：true = 与史书同策 */
  picks: Record<string, boolean[]>
  /** 每个人物完成到第几则 */
  completed: Record<string, number[]>
  /** 已背下来的诗（李白专属牌的钥匙） */
  verses: string[]
}

/** 李白的牌走背诗这条路 —— 别的路子给不了 */
export const VERSE_CARDS = ['qingping', 'tuoxie', 'zhangjian'] as const

/** 史实抉择一共答对几次 */
export function loreTotal(picks: Record<string, boolean[]>) {
  return Object.values(picks).reduce((n, list) => n + list.filter(Boolean).length, 0)
}

/** 每答对几次史实，收一张通用牌。
 *  一条人物线三则、十一人 —— 全都走对也才三十三次，
 *  所以这里只能是一次一张：门槛定高了，牌库就永远差最后一格。 */
export const LORE_PER_CARD = 1

/** 通用牌（非专属、非基础），按固定顺序发 */
export const commonPool = () => playCards.filter((c) => !c.characterId && !c.basic)

/** 按现在的战绩，应该已经到手的牌 */
export function earnedCards(state: UnlockState): string[] {
  const earned = new Set<string>(state.collection)

  /* 史实：每答对三次，收一张通用牌 */
  const quota = Math.floor(loreTotal(state.picks) / LORE_PER_CARD)
  commonPool()
    .slice(0, quota)
    .forEach((c) => earned.add(c.id))

  /* 战功：打完某人第 N 则，得他第 N 枚牌 */
  for (const [charId, done] of Object.entries(state.completed)) {
    const own = playCards.filter((c) => c.characterId === charId)
    own.slice(0, done.length).forEach((c) => {
      if ((VERSE_CARDS as readonly string[]).includes(c.id)) return
      earned.add(c.id)
    })
  }

  /* 背诗 */
  state.verses.forEach((id) => earned.add(id))

  return [...earned]
}

/** 这张牌还差什么 —— 图鉴里那行小字 */
export function unlockHint(card: PlayCard, state: UnlockState, nameOf?: (id: string) => string): string {
  if (card.basic) return '基础牌 · 开局即有'
  if ((VERSE_CARDS as readonly string[]).includes(card.id)) {
    return '背诗解锁 · 点开这张牌，接上下一句'
  }
  if (card.characterId) {
    const own = playCards.filter((c) => c.characterId === card.characterId)
    const idx = own.findIndex((c) => c.id === card.id)
    const done = (state.completed[card.characterId] ?? []).length
    const who = nameOf?.(card.characterId) ?? '此人'
    return `打完${who}第 ${idx + 1} 则（已 ${done} 则）`
  }
  const idx = commonPool().findIndex((c) => c.id === card.id)
  const need = (idx + 1) * LORE_PER_CARD
  const lore = loreTotal(state.picks)
  return `史实抉择答对 ${need} 次（已 ${lore} 次）`
}
