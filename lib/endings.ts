import type { CardDomain } from './cards'
import type { ResourceKey, ResourceState } from './game-data'
import { RESOURCE_LABEL, domainResource } from './paths'
import { traitTone, type Beat, type TraitId } from './narrative'

/* ── 结局判定 ──
   玩家要能回答一个问题：我打的牌，凭什么变成这个结局？
   答案必须是一条看得见的三步链，不能有任何隐藏词表：

     1. 落牌 —— 每张牌只推一维国力（军力/威望/国库/民心）
     2. 国力 —— HUD 与结算页上实时看得见，起点是每个人物自己的「底子」
     3. 形状 —— 三则打完，四维长成一个形状；哪个高、哪个垮，决定你是谁

   所以判定只读两样东西：终局四维的形状，和你与史相合的比例。
   政风那套「武功/富国/权术/文治/怀柔」已经整个删掉 —— 多一套词，
   玩家就要多翻译一次，因果就断在那里。 */

export type RunStats = {
  /** 已演绎的事件数 */
  events: number
  /** 累计出牌张数 */
  cardsPlayed: number
  /** 打了几场对局 */
  duels: number
  /** 打赢了几场 */
  wins: number
  /** 没打赢的那几则 */
  misses: string[]
  /** 累计硬吃意图、折掉多少国力 */
  loss: number
  /** 累计化解了几条意图 */
  answered: number
  /** 各维国力靠牌推出多少次 —— 「你靠什么打」 */
  means: Record<ResourceKey, number>
  /** 每回合回响留下的印记 */
  traits: Partial<Record<TraitId, number>>
  /** 本纪：所有回合的回响，按序展开 */
  chronicle: Beat[]
}

export const emptyRun = (): RunStats => ({
  events: 0,
  cardsPlayed: 0,
  duels: 0,
  wins: 0,
  misses: [],
  loss: 0,
  answered: 0,
  means: { zhi: 0, zheng: 0, wu: 0, tong: 0, mei: 0, yi: 0 },
  traits: {},
  chronicle: [],
})

/** 每场对局之后把这一局的账记进去 */
export function addEventToRun(
  run: RunStats,
  input: {
    eventId: string
    won: boolean
    /** 这一场硬吃意图折掉的国力总量 */
    loss: number
    /** 这一场化解了几条意图 */
    answered: number
    /** 打出的牌各属什么域 */
    domains: CardDomain[]
    /** 这一局的回响，用来累计印记与本纪 */
    echoes?: Beat[]
  },
): RunStats {
  const means = { ...run.means }
  for (const domain of input.domains) means[domainResource[domain]] += 1

  /* 回响里的印记逐场累积。它是「打牌 → 剧情 → 结局」这条链上
     真正承重的东西：出牌决定印记，印记决定结局的成色。 */
  const echoes = input.echoes ?? []
  const traits = { ...run.traits }
  for (const beat of echoes) {
    traits[beat.trait] = (traits[beat.trait] ?? 0) + 1
  }

  return {
    events: run.events + 1,
    cardsPlayed: run.cardsPlayed + input.domains.length,
    duels: run.duels + 1,
    wins: run.wins + (input.won ? 1 : 0),
    misses: input.won ? run.misses : [...run.misses, input.eventId],
    loss: run.loss + input.loss,
    answered: run.answered + input.answered,
    means,
    traits,
    chronicle: [...run.chronicle, ...echoes],
  }
}

export type EndingId = 'shengshi' | 'baye' | 'quanshu' | 'shoucheng' | 'qingfu'

/** 主导才具 → 结局原型。六维就是六张脸，一个人最靠哪一面，结局就往哪边落 */
const resourceEnding: Record<ResourceKey, EndingId> = {
  zhi: 'shengshi',
  zheng: 'quanshu',
  wu: 'baye',
  tong: 'shoucheng',
  mei: 'qingfu',
  yi: 'qingfu',
}

export type EndingVerdict = {
  id: EndingId
  /** 人物专属的结局名 */
  title: string
  /** 原型类别 */
  kind: string
  /** 一句史评 */
  line: string
  /** 结语 */
  note: string
  rank: '上' | '中' | '下'
  /** 出牌表现，0 起，1 为刚好达标 */
  perf: number
  /** 终局最高的那一维：这个国家的形状 */
  top: ResourceKey
  /** 终局最低的那一维 */
  low: ResourceKey
  /** 最高与最低之差，越大越偏科 */
  spread: number
  /** 较开局的四维平均涨幅 */
  rise: number
  /** 胜率：赢了几场 */
  winRate: number
  /** 判定依据的白话解释 */
  reasons: string[]
}

/** 每个人物五个结局的名字 —— 同一套判定，落到不同人身上说法不同 */
const endingTitles: Record<string, Record<EndingId, string>> = {
  wudi: {
    shengshi: '汉家极盛',
    baye: '封狼居胥',
    quanshu: '内外朝之主',
    shoucheng: '文景之续',
    qingfu: '轮台罪己',
  },
  weiqing: {
    shengshi: '大将军门下',
    baye: '漠南无王庭',
    quanshu: '椒房之亲',
    shoucheng: '谨守臣节',
    qingfu: '功高不见容',
  },
  simaqian: {
    shengshi: '藏之名山',
    baye: '究天人之际',
    quanshu: '中书令',
    shoucheng: '太史令',
    qingfu: '李陵之祸',
  },
  taizong: {
    shengshi: '贞观之治',
    baye: '天可汗',
    quanshu: '玄武门之主',
    shoucheng: '守文之主',
    qingfu: '武德余烬',
  },
  weizheng: {
    shengshi: '贞观谏臣',
    baye: '以谏佐武',
    quanshu: '人镜',
    shoucheng: '良臣之终',
    qingfu: '墓碑之仆',
  },
  lijing: {
    shengshi: '兵法传世',
    baye: '阴山夜袭',
    quanshu: '闭门自守',
    shoucheng: '卫国公',
    qingfu: '功疑',
  },
  renzong: {
    shengshi: '嘉祐之治',
    baye: '庆历边事',
    quanshu: '垂拱而治',
    shoucheng: '仁宗盛治',
    qingfu: '三冗之弊',
  },
  sushi: {
    shengshi: '东坡居士',
    baye: '边帅之才',
    quanshu: '元祐党人',
    shoucheng: '杭州遗爱',
    qingfu: '乌台诗案',
  },
  yuefei: {
    shengshi: '还我河山',
    baye: '直捣黄龙',
    quanshu: '十二道金牌',
    shoucheng: '中兴四将',
    qingfu: '风波亭',
  },
}

const fallbackTitles: Record<EndingId, string> = {
  shengshi: '海内乂安',
  baye: '威震四邻',
  quanshu: '权柄独操',
  shoucheng: '守文之主',
  qingfu: '国是多艰',
}

const kindOf: Record<EndingId, { kind: string; rank: '上' | '中' | '下'; line: string; note: string }> = {
  shengshi: {
    kind: '盛世',
    rank: '上',
    line: '仓廪实而知礼节，四夷来朝而不以兵威相胁。',
    note: '史家落笔时肯加「之治」二字 —— 这是帝制时代能给出的最高褒奖，也是极少数人才拿到的评价。',
  },
  baye: {
    kind: '霸业',
    rank: '上',
    line: '边尘不起，四夷宾服，而国用日耗。',
    note: '武功能换来一代人的安宁，却常常换不来第二代的余力。轮台罪己诏，就是写给这种结局的。',
  },
  quanshu: {
    kind: '权术',
    rank: '中',
    line: '朝堂尽在掌中，事皆决于一人。',
    note: '权力越稳固，越说明它系于一人之身。这样的秩序，往往在君主身后迅速瓦解。',
  },
  shoucheng: {
    kind: '守成',
    rank: '中',
    line: '既未失政，也无大功，天下在平稳中走完一段岁月。',
    note: '守成之主常被史书一句带过。但让一个国家不出事，本身已是最难的事。',
  },
  qingfu: {
    kind: '倾覆',
    rank: '下',
    line: '棋走得太急，国势在最不该崩的时候崩了。',
    note: '历史不给第二次机会。多数王朝的转折，都发生在一次看似可控的失误之后。',
  },
}

/**
 * 判定：只看「打赢了几场」与「终局四维的形状」。
 * 起点（start）也参与 —— 同一个终局数值，从低处爬上来的评价更高。
 */
export function judgeEnding(
  characterId: string,
  run: RunStats,
  res: ResourceState,
  start: ResourceState,
): EndingVerdict {
  const winRate = run.duels > 0 ? run.wins / run.duels : 0

  /* 印记给胜率加减成：多一个助益印记 +2%，多一个损耗印记 −2%。
     这样「险胜」和「赢得干净」会拉开差距，而不是只看场次。 */
  let goodMarks = 0
  let badMarks = 0
  for (const [id, count] of Object.entries(run.traits) as [TraitId, number][]) {
    const tone = traitTone(id)
    if (tone > 0) goodMarks += count
    else if (tone < 0) badMarks += count
  }
  const perf = Math.max(0, Math.min(1.25, winRate + (goodMarks - badMarks) * 0.02))

  const entries = Object.entries(res) as [ResourceKey, number][]
  const sorted = [...entries].sort((a, b) => b[1] - a[1])
  const top = sorted[0][0]
  const low = sorted[sorted.length - 1][0]
  const topValue = sorted[0][1]
  const lowValue = sorted[sorted.length - 1][1]
  const spread = topValue - lowValue
  const avg = entries.reduce((sum, [, v]) => sum + v, 0) / entries.length
  const startAvg =
    (Object.values(start) as number[]).reduce((sum, v) => sum + v, 0) / 4
  const rise = Math.round(avg - startAvg)

  const reasons: string[] = []
  let id: EndingId

  /* 判定顺序：
     先看国势有没有崩；再看你赢了几场；
     最后看四维长成什么形状 —— 它决定你成为哪一种人。
     赢下来的场次决定你配不配最高那一档。 */
  if (lowValue < 15 || avg < 28) {
    id = 'qingfu'
    reasons.push(`${RESOURCE_LABEL[low]}只剩 ${lowValue}，国势已无可支撑`)
  } else if (run.misses.length >= 2) {
    /* 三则里两则没打赢，说明你在真正要紧的关口上没顶住 */
    id = 'qingfu'
    reasons.push(`三则里有 ${run.misses.length} 则没顶住，只能任事态自己走`)
  } else if (winRate < 0.67) {
    id = 'shoucheng'
    reasons.push(`只赢了 ${run.wins}/${run.duels} 场，守成而已`)
  } else if (spread < 8) {
    id = 'shoucheng'
    reasons.push(`四维最高 ${topValue}、最低 ${lowValue}，相差不足 8 —— 没有一路走到底`)
  } else {
    const base = resourceEnding[top]
    if (run.misses.length > 0) {
      id = base === 'shengshi' ? 'shoucheng' : base === 'baye' ? 'quanshu' : base
      reasons.push(`主导国力是${RESOURCE_LABEL[top]}（${topValue}），本可走「${kindOf[base].kind}」`)
      reasons.push(`但有一则没打赢 —— 史笔降一档`)
    } else {
      id = base
      reasons.push(`主导国力是${RESOURCE_LABEL[top]}（${topValue}），${run.wins} 场全胜`)
    }
  }

  if (rise > 0) reasons.push(`较开局，四维平均推高 ${rise} 点`)
  else if (rise < 0) reasons.push(`较开局，四维平均跌落 ${-rise} 点`)

  if (goodMarks || badMarks) {
    reasons.push(
      `回响留下助益印记 ${goodMarks} 个、损耗印记 ${badMarks} 个` +
        (Math.abs(goodMarks - badMarks) >= 2 ? '，成败早有征兆' : ''),
    )
  }

  const meta = kindOf[id]
  return {
    id,
    title: endingTitles[characterId]?.[id] ?? fallbackTitles[id],
    kind: meta.kind,
    line: meta.line,
    note: meta.note,
    rank: meta.rank,
    perf,
    top,
    low,
    spread,
    rise,
    winRate,
    reasons,
  }
}

/** 资源里最高的那一路，用于结局页的高亮 */
export const dominantResource = (res: ResourceState): ResourceKey =>
  (Object.entries(res) as [ResourceKey, number][]).reduce((best, cur) => (cur[1] > best[1] ? cur : best))[0]
