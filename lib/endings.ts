import type { CardDomain } from './cards'
import type { ResourceKey, ResourceState } from './game-data'
import { traitTone, type Beat, type TraitId } from './narrative'

/* ── 结局判定 ──
   原来的问题是：出牌只把每局的「局势值」顶上去，局末归零；
   抉择改的四维资源，却从来不参与任何判定。
   等于前面打得再烂，最后也只看一眼资源数字，故事没有收束。

   这里把三样东西接起来：
   1. 出牌表现 —— 每局 momentum / goal，跨事件累加
   2. 施政倾向 —— 打出的牌按领域归到五种「政风」
   3. 四维资源 —— 抉择与出牌共同推出来的国势

   三者合成一个「史评结局」，打完一条人物线才给。 */

export type PathKey = '武功' | '富国' | '权术' | '文治' | '怀柔'

export const pathKeys: PathKey[] = ['武功', '富国', '权术', '文治', '怀柔']

/** 牌面领域 → 政风。出什么牌，就把这个国家往哪个方向推 */
export const domainToPath: Record<CardDomain, PathKey> = {
  军事: '武功',
  经济: '富国',
  政治: '权术',
  文化: '文治',
  外交: '怀柔',
}

export const pathBlurb: Record<PathKey, string> = {
  武功: '以兵威立国，边患可平，府库易虚。',
  富国: '先足食货，再论其他，民力由此得养。',
  权术: '制衡在手，凡事决于一人，人心未必归附。',
  文治: '以教化与制度立秩序，见效慢而根基深。',
  怀柔: '以盟约与怀远驭四夷，省兵省费，也需底气。',
}

export type RunStats = {
  /** 已演绎的事件数 */
  events: number
  /** 累计出牌张数 */
  cardsPlayed: number
  /** 每局 momentum 之和 */
  perfSum: number
  /** 每局 goal 之和 */
  perfGoalSum: number
  /** 五路政风计数 */
  paths: Record<PathKey, number>
  /** 与史相合的抉择数 */
  historical: number
  /** 抉择总数 */
  choices: number
  /** 每回合回响留下的印记 */
  traits: Partial<Record<TraitId, number>>
  /** 本纪：所有回合的回响，按序展开 */
  chronicle: Beat[]
}

export const emptyRun = (): RunStats => ({
  events: 0,
  cardsPlayed: 0,
  perfSum: 0,
  perfGoalSum: 0,
  paths: { 武功: 0, 富国: 0, 权术: 0, 文治: 0, 怀柔: 0 },
  historical: 0,
  choices: 0,
  traits: {},
  chronicle: [],
})

/** 每局结束后把这一局的账记进去 */
export function addEventToRun(
  run: RunStats,
  input: {
    momentum: number
    goal: number
    domains: CardDomain[]
    isHistorical: boolean
    /** 这一局的回响，用来累计印记与本纪 */
    echoes?: Beat[]
  },
): RunStats {
  const paths = { ...run.paths }
  for (const domain of input.domains) paths[domainToPath[domain]] += 1

  /* 回响里的印记逐局累积。它是「打牌 → 剧情 → 结局」这条链上
     真正承重的东西：牌决定印记，印记决定结局的成色。 */
  const echoes = input.echoes ?? []
  const traits = { ...run.traits }
  for (const beat of echoes) {
    traits[beat.trait] = (traits[beat.trait] ?? 0) + 1
  }

  return {
    events: run.events + 1,
    cardsPlayed: run.cardsPlayed + input.domains.length,
    perfSum: run.perfSum + input.momentum,
    perfGoalSum: run.perfGoalSum + input.goal,
    paths,
    historical: run.historical + (input.isHistorical ? 1 : 0),
    choices: run.choices + 1,
    traits,
    chronicle: [...run.chronicle, ...echoes],
  }
}

export type EndingId = 'shengshi' | 'baye' | 'quanshu' | 'shoucheng' | 'qingfu'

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
  /** 主导政风；没有明显主导时为 null */
  mainPath: PathKey | null
  /** 施政的书面说法：主「武功」/ 诸路杂糅 / 未及施政 */
  pathLabel: string
  /** 史实契合率 */
  historicalRate: number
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

/** 判定：资源结构 + 出牌表现 + 政风 */
export function judgeEnding(
  characterId: string,
  run: RunStats,
  res: ResourceState,
): EndingVerdict {
  const rawPerf = run.perfGoalSum > 0 ? run.perfSum / run.perfGoalSum : 1

  /* 印记给表现加减成：多一个助益印记 +2%，多一个损耗印记 −2%。
     这样「打得险胜」和「赢得干净」会拉开差距，而不是只看数字。 */
  let goodMarks = 0
  let badMarks = 0
  for (const [id, count] of Object.entries(run.traits) as [TraitId, number][]) {
    const tone = traitTone(id)
    if (tone > 0) goodMarks += count
    else if (tone < 0) badMarks += count
  }
  const perf = Math.max(0, Math.min(1.25, rawPerf + (goodMarks - badMarks) * 0.02))

  const lowest = Math.min(...Object.values(res))
  const avg = (res.minxin + res.guoku + res.junli + res.weiwang) / 4
  const historicalRate = run.choices ? run.historical / run.choices : 0

  const topPath = (Object.entries(run.paths) as [PathKey, number][]).reduce(
    (best, cur) => (cur[1] > best[1] ? cur : best),
    ['文治', 0] as [PathKey, number],
  )
  const hasPath = topPath[1] > 0
  const mainPath = hasPath ? topPath[0] : '文治'
  /* 只有一路明显领先（占到全部出牌的三分之一以上）才算「主导路线」。
     否则视为诸路杂糅，改由四维资源判定 —— 不这样，
     因为威望最容易堆高，所有人都会收敛到「权术」结局。 */
  const topShare = run.cardsPlayed ? topPath[1] / run.cardsPlayed : 0
  const dominant = hasPath && topShare >= 0.35

  const reasons: string[] = []
  let id: EndingId

  /* 判定顺序很关键：
     先看有没有崩（资源和出牌表现），再按「主政风」分岔 ——
     主打军事牌走霸业，主打政治牌走权术，主打经济/文化牌走盛世。
     这样玩家出什么牌，结局就长什么样，而不是最后只看一眼资源数字。 */
  if (lowest < 18 || avg < 32) {
    id = 'qingfu'
    reasons.push(`四维中有资源跌到 ${lowest}，国势已无可支撑`)
  } else if (perf < 0.6) {
    id = 'qingfu'
    reasons.push(`出牌表现 ${Math.round(perf * 100)}%，每局局势都未达成，事皆失机`)
  } else if (dominant && mainPath === '武功' && res.junli >= 70) {
    id = 'baye'
    reasons.push(`主推「武功」牌 ${run.paths['武功']} 张，军力打到 ${res.junli}`)
  } else if (dominant && mainPath === '权术' && res.weiwang >= 65) {
    id = 'quanshu'
    reasons.push(`主推「权术」牌 ${run.paths['权术']} 张，威望堆到 ${res.weiwang}`)
  } else if (dominant && mainPath === '富国' && res.guoku >= 62) {
    id = 'shengshi'
    reasons.push(`主推「富国」牌 ${run.paths['富国']} 张，国库积到 ${res.guoku}`)
  } else if (dominant && mainPath === '文治' && res.minxin >= 62) {
    id = 'shengshi'
    reasons.push(`主推「文治」牌 ${run.paths['文治']} 张，民心养到 ${res.minxin}`)
  } else if (dominant && mainPath === '怀柔' && res.weiwang >= 62 && res.junli < 74) {
    id = 'shoucheng'
    reasons.push(`主推「怀柔」牌 ${run.paths['怀柔']} 张，以盟约代兵戈`)
  } else if (perf >= 0.88 && res.minxin >= 66 && res.guoku >= 58) {
    id = 'shengshi'
    reasons.push(`出牌表现 ${Math.round(perf * 100)}%，民心 ${res.minxin}、国库 ${res.guoku} 皆有余裕`)
  } else if (res.junli >= 78 && res.weiwang >= 62) {
    id = 'baye'
    reasons.push(`军力 ${res.junli}、威望 ${res.weiwang}，以兵威立国`)
  } else if (res.weiwang >= 70 && res.minxin < 62) {
    id = 'quanshu'
    reasons.push(`威望 ${res.weiwang} 而民心仅 ${res.minxin}，权柄独重`)
  } else {
    id = 'shoucheng'
    reasons.push('四维均未越界，亦无一路做到极处')
  }
  reasons.push(
    !hasPath
      ? '全盘未出一牌，谈不上施政'
      : dominant
        ? `全盘出牌 ${run.cardsPlayed} 张，「${mainPath}」占 ${Math.round(topShare * 100)}%，已成主路`
        : `全盘出牌 ${run.cardsPlayed} 张，诸路杂糅，无一路过半`,
  )
  if (goodMarks || badMarks) {
    reasons.push(
      `回响留下助益印记 ${goodMarks} 个、损耗印记 ${badMarks} 个` +
        (Math.abs(goodMarks - badMarks) >= 2 ? '，成败早有征兆' : ''),
    )
  }
  reasons.push(`与史相合 ${run.historical}/${run.choices} 则`)

  const meta = kindOf[id]
  return {
    id,
    title: endingTitles[characterId]?.[id] ?? fallbackTitles[id],
    kind: meta.kind,
    line: meta.line,
    note: meta.note,
    rank: meta.rank,
    perf,
    mainPath: dominant ? mainPath : null,
    pathLabel: !hasPath ? '未及施政' : dominant ? `主「${mainPath}」` : '诸路杂糅',
    historicalRate,
    reasons,
  }
}

/** 资源里最高的那一路，用于结局页的高亮 */
export const dominantResource = (res: ResourceState): ResourceKey =>
  (Object.entries(res) as [ResourceKey, number][]).reduce((best, cur) => (cur[1] > best[1] ? cur : best))[0]
