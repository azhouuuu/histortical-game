import type { CardDomain, PlayCard } from './cards'
import type { ResourceState } from './game-data'

/* ── 回合回响 ──
   问题：玩家打完三张牌，只看见「局势 12/14」这种数字，故事没有任何推进。
   于是牌沦为数值道具：赢了加数字，输了自己也不知道输在哪。

   这一层把「打牌」翻译成「叙事」：
   1. 本回合打出的牌，按领域归纳出一条朝野反应（谁在看、谁在说话、发生了什么）
   2. 局势达成与否，决定这条反应是「成」还是「败」
   3. 每次回响留下一个「印记」，印记一路带到结局判定与史评里

   牌的作用因此变成三重的：
   - 决定回响的走向（打军事牌，故事就写边事）
   - 决定印记的性质（打成 / 打不成，印记一正一负）
   - 印记累积决定结局成色
   牌没有被剧情取代，牌就是剧情的开关。 */

export type TraitId =
  | '边将用命'
  | '边事未决'
  | '师老无功'
  | '仓廪渐实'
  | '度支相抵'
  | '府库告急'
  | '权柄在握'
  | '朝议未平'
  | '朝议纷纭'
  | '士林归心'
  | '文风未起'
  | '文教不兴'
  | '四夷来朝'
  | '议而未定'
  | '失信于邻'
  | '算无遗策'
  | '谋而未决'
  | '计出无功'
  | '志不可夺'
  | '志犹未定'
  | '心灰意冷'
  | '一事无成'

type Trait = {
  id: TraitId
  /** +1 助益，0 无大功亦无大过，−1 损耗 */
  tone: 1 | 0 | -1
  /** 史册里的一句断语 */
  line: string
}

const traits: Record<TraitId, Trait> = {
  边将用命: { id: '边将用命', tone: 1, line: '边军听令，主将得人。' },
  边事未决: { id: '边事未决', tone: 0, line: '边事未决，胜负待时。' },
  师老无功: { id: '师老无功', tone: -1, line: '师出无功，粮尽而返。' },
  仓廪渐实: { id: '仓廪渐实', tone: 1, line: '仓廪渐实，民力稍纾。' },
  度支相抵: { id: '度支相抵', tone: 0, line: '度支相抵，无余亦无亏。' },
  府库告急: { id: '府库告急', tone: -1, line: '府库空虚，百事俱废。' },
  权柄在握: { id: '权柄在握', tone: 1, line: '朝堂无异议，权归一处。' },
  朝议未平: { id: '朝议未平', tone: 0, line: '朝议未平，事在迟疑。' },
  朝议纷纭: { id: '朝议纷纭', tone: -1, line: '朝议纷纭，政令难行。' },
  士林归心: { id: '士林归心', tone: 1, line: '士林归心，教化渐行。' },
  文风未起: { id: '文风未起', tone: 0, line: '文风未起，人心观望。' },
  文教不兴: { id: '文教不兴', tone: -1, line: '文教不兴，人人言利。' },
  四夷来朝: { id: '四夷来朝', tone: 1, line: '四夷来朝，边市复通。' },
  议而未定: { id: '议而未定', tone: 0, line: '议而未定，使节再往。' },
  失信于邻: { id: '失信于邻', tone: -1, line: '失信于邻，边衅将起。' },
  算无遗策: { id: '算无遗策', tone: 1, line: '筹策既定，事在掌中。' },
  谋而未决: { id: '谋而未决', tone: 0, line: '谋而未决，机在迟疑。' },
  计出无功: { id: '计出无功', tone: -1, line: '计出而无所获，反为人算。' },
  志不可夺: { id: '志不可夺', tone: 1, line: '志不可夺，虽困不移。' },
  志犹未定: { id: '志犹未定', tone: 0, line: '志犹未定，进退皆可。' },
  心灰意冷: { id: '心灰意冷', tone: -1, line: '心灰意冷，事遂中辍。' },
  一事无成: { id: '一事无成', tone: -1, line: '未出一策，坐失其时。' },
}

/* 三档印记：达成 / 勉强 / 落空。
   中间这一档特意设成「中性」—— 局势 12/13 这种差一点的局面，
   既不该记功，也不该记过。史书对这种回合的写法是「无大功亦无大过」。 */
const traitPair: Record<CardDomain, { good: TraitId; mid: TraitId; bad: TraitId }> = {
  武力: { good: '边将用命', mid: '边事未决', bad: '师老无功' },
  统率: { good: '仓廪渐实', mid: '度支相抵', bad: '府库告急' },
  政治: { good: '权柄在握', mid: '朝议未平', bad: '朝议纷纭' },
  魅力: { good: '士林归心', mid: '文风未起', bad: '文教不兴' },
  智力: { good: '算无遗策', mid: '谋而未决', bad: '计出无功' },
  意志: { good: '志不可夺', mid: '志犹未定', bad: '心灰意冷' },
}

/** 回响的小标题 —— 这一回合的史书会把它写进哪一卷 */
const headings: Record<CardDomain, string> = {
  武力: '边 报',
  统率: '度 支',
  政治: '朝 议',
  魅力: '士 林',
  智力: '筹 策',
  意志: '心 迹',
}

/* 每一档写两种说法。
   一条人物线要跑九回合，五领域×三档只有十五种组合 ——
   每种只写一句的话，「本纪」里会连着出现两段一模一样的话。
   所以每档备两种，同一领域同一档位第二次出现时换一种写法。 */
type Body = { full: [string, string]; half: [string, string]; thin: [string, string] }

const bodies: Record<CardDomain, Body> = {
  武力: {
    full: [
      '边报入京，言新练之卒可用，烽燧之外再无警讯。军中传阅你的方略，士气为之一振，边将请增戍卒。',
      '斥候回报，敌骑退三十里。那面旧旗重新立在关城上，士卒夜里唱起了边歌，主将只递了一封不长的报捷文书。',
    ],
    half: [
      '边将依令而行，斩获不多，却也不曾失地。只是军中粮车迟迟未至，士卒颇有怨言，帐下已有逃亡。',
      '打了一仗，不分胜负。伤兵抬回来七十余人，主将请功的折子写得很长，战果却只有几行。',
    ],
    thin: [
      '诏令虽下，边镇却各行其是。校阅之日，帐下空额过半，主将只能以老弱充数，报捷的文书里藏着虚数。',
      '烽火在夜里烧了两次，都没等到援军。边民开始往南迁，路上丢弃的农具没人回头去捡。',
    ],
  },
  统率: {
    full: [
      '仓廪之吏上计，言今岁入多于出，陈粟可以出新。市井之间米价应声而落，贩夫走卒都有了笑意。',
      '转运使报，江淮漕米已到渭口。京中粮价连跌五日，连僧舍的施粥都停了 —— 因为不再需要。',
    ],
    half: [
      '度支勉强相抵，账上不见亏空，也拿不出余钱。有司奏请缓办他事，先顾眼前这三五个月。',
      '账目平了，但每一笔都是挪东补西。户部的老吏私下说，这样撑不过两个灾年。',
    ],
    thin: [
      '府库告急，度支郎官连夜核对旧账。京官俸禄已欠三月，坊间开始传一句不好听的话：朝廷没钱了。',
      '京兆府请开常平仓，仓吏回话说仓里只剩陈年霉米。市上已经有人用绢帛代替铜钱。',
    ],
  },
  政治: {
    full: [
      '诏书一下，三省六部无一人驳回。朝会上再无人敢与你争，事决于顷刻之间，只是殿上安静得有些过分。',
      '你的札子当天就批了下来。中书舍人连一个字都没改，这在往常是要议上三天的。',
    ],
    half: [
      '朝议争执数日，最终按你的意思办，但驳回的札子堆了半案。有两位老臣称病不朝，态度已经很明白。',
      '事情办下来了，代价是两处妥协。你自己也知道，那两处在三年后会找回来。',
    ],
    thin: [
      '你的令出不了中书省。几位重臣联名上疏，措辞客气，意思却是「此事不可」。政令在案上搁了下来。',
      '奏疏递上去，如石沉海。半月后你才在邸报上看见 —— 事已由别人按别的意思办了。',
    ],
  },
  魅力: {
    full: [
      '太学诸生传抄你的文告，士林以为知言。州郡纷纷请立学舍，风气为之一变，连军中也有了读书声。',
      '有人把你的话抄在壁上，一路传到邻州。地方官顺势修了学舍，请示的公文里引了你的原话。',
    ],
    half: [
      '士人议论纷纷，有称许者，也有讥为「不急之务」。文章传出去了，人心还没跟上，讲席时来时空。',
      '讲学那日来了三十七人，散时只剩九个。倒是有两个后来一直跟着你。',
    ],
    thin: [
      '学舍空置，讲席无人。有人上书直言：方今之急在兵在食，不在诗书。你的主张被归为迂阔。',
      '书成之后无人肯刻。你自费印了二十册，送出去十一册，收回一句「可备一说」。',
    ],
  },
  智力: {
    full: [
      '你布下的那几步棋，到最后一步才显出来。对手直到被围住之前，都以为自己占了上风。',
      '旁人还在争这一件事该不该办，你已经把办成之后的第二件事也写进了札子。',
    ],
    half: [
      '算计大体不差，只是漏了一处。那处小缺口，要等到明年才会被人翻出来。',
      '局布得不错，可有一个人没按你想的走。事后复盘，你在他身上花了三个晚上。',
    ],
    thin: [
      '你的判断出了偏差。对方将计就计，把你引到他想让你去的地方 —— 你到得很准时。',
      '一步错，后面每一步都在补它。别人已经走到第三件事，你还在解释第一件。',
    ],
  },
  意志: {
    full: [
      '最难的那些天，你已经走过来了。回头看，不过是几封奏疏、几个不眠的夜，当时却像是要折人。',
      '没有人再劝你放手了。不是你赢了谁，是这件事本身站住了。',
    ],
    half: [
      '撑是撑住了，只是心里明白，再来一次未必还撑得住。',
      '你也动过念头想退。夜里坐着，天亮之后还是起身去了。',
    ],
    thin: [
      '那一天你没去。很轻的一个决定，后来很多事都是从这一天空出来的。',
      '你开始觉得不值得。这个念头一起，别的事就都变得可以商量了。',
    ],
  },
}

/* 资源告急时的补句。
   只在这一回合「记过」时补一句 —— 好事不解释，坏事才要交代原因；
   而且同一句话不能在九个回合里重复九遍，所以按回合奇偶换一种说法。 */
function tailFor(res: ResourceState, turn: number, tone: 0 | 1 | -1): string {
  if (tone >= 0) return ''
  const entries = Object.entries(res) as [keyof ResourceState, number][]
  const lowest = entries.reduce((a, b) => (b[1] < a[1] ? b : a))
  if (lowest[1] >= 50) return ''
  const pairs: Record<string, [string, string]> = {
    minxin: ['只是民间已有怨声，州县的状纸一天比一天厚。', '只是逃户渐多，里正的名册已经对不上人。'],
    guoku: ['只是府库账簿上的红字，再也遮不住了。', '只是度支的折子又压了一层，谁也不敢先开口。'],
    junli: ['只是边将的告急文书，一封比一封急。', '只是点校名册时，缺额再也补不齐了。'],
    weiwang: ['只是朝野对你的信任，正在一点点流失。', '只是殿上的应答越来越短，没人愿意多话。'],
  }
  const pair = pairs[lowest[0]]
  return pair ? pair[turn % 2] : ''
}

export type Beat = {
  /** 第几回合（1 起） */
  turn: number
  /** 所属事件名，结局页的「本纪」按它分节 */
  eventName?: string
  heading: string
  /** 回响正文 */
  text: string
  /** 本回合的主导领域 */
  domain: CardDomain
  /** 这一回合的印记 */
  trait: TraitId
  tone: 1 | 0 | -1
  traitLine: string
  /** 本回合所用之牌，让人看见「这些话是从哪几张牌来的」 */
  cards: string[]
  /** 局势档位 */
  tier: 'full' | 'half' | 'thin'
  /** 主导领域是否占到两张以上（成势） */
  strong: boolean
}

/** 把一回合的出牌编译成一段回响 */
export function composeEcho(input: {
  turn: number
  played: PlayCard[]
  momentum: number
  goal: number
  resources: ResourceState
  /** 这一局之前已经出过的回响，用来避免连着两页写同一句话 */
  previous?: Beat[]
}): Beat {
  const { turn, played, momentum, goal, resources, previous = [] } = input

  /* 一策未出：这一回合不该假装有领域倾向，单给一页空卷 */
  if (played.length === 0) {
    const idle = traits['一事无成']
    const text =
      '你自始至终没有落笔。案上文书堆着，边报、度支、朝议各自成篇，却没有一句是你的意思。' +
      tailFor(resources, turn, -1)
    return {
      turn,
      heading: '空 卷',
      text,
      domain: '政治',
      trait: idle.id,
      tone: idle.tone,
      traitLine: idle.line,
      cards: [],
      tier: 'thin',
      strong: false,
    }
  }

  const counts = played.reduce<Partial<Record<CardDomain, number>>>((acc, card) => {
    acc[card.domain] = (acc[card.domain] ?? 0) + 1
    return acc
  }, {})
  const ranked = (Object.entries(counts) as [CardDomain, number][]).sort((a, b) => b[1] - a[1])
  const domain: CardDomain = ranked[0]?.[0] ?? '政治'
  const strong = (ranked[0]?.[1] ?? 0) >= 2

  const ratio = goal > 0 ? momentum / goal : 1
  let tier: Beat['tier'] = ratio >= 1 ? 'full' : ratio >= 0.55 ? 'half' : 'thin'
  /* 集力一处的回报：同领域打到两张以上、且局势只差一线（≥85%），
     这一回合就算办成。给「专注」一个明确的收益，
     否则玩家永远只会摊开来打，牌与牌之间没有取舍。 */
  if (tier === 'half' && strong && ratio >= 0.85) tier = 'full'

  const traitId =
    tier === 'full'
      ? traitPair[domain].good
      : tier === 'half'
        ? traitPair[domain].mid
        : traitPair[domain].bad
  const trait = traits[traitId]

  const variants = bodies[domain][tier]
  const seenSame = previous.filter((b) => b.domain === domain && b.tier === tier).length
  const body = variants[seenSame % variants.length]
  const tail = tailFor(resources, turn, trait.tone)
  const text = tail ? `${body}${tail}` : body

  return {
    turn,
    heading: headings[domain],
    text,
    domain,
    trait: trait.id,
    tone: trait.tone,
    traitLine: trait.line,
    cards: played.map((c) => c.name),
    tier,
    strong,
  }
}

export const traitTone = (id: TraitId): 1 | 0 | -1 => traits[id]?.tone ?? 0
export const traitLine = (id: TraitId): string => traits[id]?.line ?? ''

/** 印记的整体倾向：助益多还是损耗多 */
export function traitBalance(traits: Partial<Record<TraitId, number>>): number {
  let score = 0
  for (const [id, count] of Object.entries(traits) as [TraitId, number][]) {
    score += (traits[id] ? 1 : 0) * count * (traitTone(id) as number)
  }
  return score
}
