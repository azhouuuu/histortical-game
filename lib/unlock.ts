/* ─────────────────────────────────────────────
   卡牌解锁

   牌不再白送。开局只有那五张基础牌，其余靠三件事换：
     史实  —— 抉择越贴近史书，通用牌收得越快（按答对数摊开）
     战功  —— 打完某人的一则，得他一枚标志牌（按则序给）
     背诗  —— 李白的牌不给打出来，得背出来

   这里是纯函数：给一份战绩，算出该到手哪几张、还差什么。
   ───────────────────────────────────────────── */

import { playCards, type PlayCard } from './cards'
import { characters } from './game-data'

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

/** 全朝一共有多少则 —— 每则只能答对一次，这就是史实这条路的天花板。
 *  只做大唐之后是十七则；池子按这个数摊开，最后一张也够得着。 */
export const maxLore = () => characters.reduce((n, c) => n + c.events.length, 0)

/** 通用牌（非专属、非基础），按固定顺序发 */
export const commonPool = () => playCards.filter((c) => !c.characterId && !c.basic)

/** 答对 n 次该到手几张。
 *  池子比抉择总数多（十九张牌、十七则），一对一永远差最后一格，
 *  所以按比例摊：中间偶尔一次连收两张，末张恰好落在「全朝走对」那一刻。 */
export function cardsForLore(n: number) {
  const pool = commonPool().length
  const ceiling = maxLore()
  if (pool === 0) return 0
  if (n >= ceiling) return pool
  return Math.round((n * pool) / ceiling)
}

/** 按现在的战绩，应该已经到手的牌 */
export function earnedCards(state: UnlockState): string[] {
  const earned = new Set<string>(state.collection)

  /* 史实：按答对的次数摊开收牌 */
  const quota = cardsForLore(loreTotal(state.picks))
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
  const ceiling = maxLore()
  const pool = commonPool().length
  /* 反解：答对几次才轮得到它 */
  let need = 0
  while (need < ceiling && cardsForLore(need) < idx + 1) need += 1
  const lore = loreTotal(state.picks)
  const all = pool > 0 && idx + 1 === pool ? '（全朝走对）' : ''
  return `史实抉择答对 ${need} 次${all}（已 ${lore} 次）`
}
