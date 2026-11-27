/* ── 求贤四关 ──
   招人这件事，最不该用的是打仗那一套。

   你要请的人，有的长于谋（房玄龄），有的长于断（杜如晦），
   有的长于战（尉迟敬德、李靖），有的长于谏（魏征）。
   用同一副牌、同一套心力去问他们「凭什么跟你」，
   等于让所有人回答同一个问题 —— 那不是考，是走流程。

   于是分作四关，各考一样东西：

     三才 · 读人   —— 君制臣、臣治民、民覆君，五手之内看你怎么想事
     取筹 · 算数   —— 十根筹，取到最后一根的人说话
     三问 · 口舌   —— 三个问题，他要听的是真话，不是漂亮话
     夺槊 · 手眼   —— 他三槊，你得在槊锋过中段时按住它

   四关都是「低门槛的动作 + 明确的输赢」，不新增任何操作概念：
   点、选、按 —— 和牌桌上一样。

   ── 两档难度 ──
   六维够（遣使），他愿意见你，只出一道轻题；
   六维不够（亲往），他先看你不起，同一关要过得重些。
   同一套玩法，两种心情 —— 六维仍然有用，只是从「见不见得着」
   变成了「他让不让你一手」。 */

export type TrialId = 'sancai' | 'chou' | 'sanwen' | 'duoshuo'

export type TrialMeta = {
  id: TrialId
  /** 关名，页面上当标题用 */
  name: string
  /** 一个字，盖在小印上 */
  seal: string
  /** 考的是什么 —— 三个字，写在关名旁边 */
  tests: string
  /** 规则一句话，进关就摊在台面上，不藏 */
  rule: string
  /** 开场讲一次就够的三条细则 —— 进关先看，之后不再重复 */
  brief: string[]
  /** 轻题 / 重题各要赢多少，给界面报进度用 */
  quota: { light: string; hard: string }
}

export const trials: Record<TrialId, TrialMeta> = {
  sancai: {
    id: 'sancai',
    name: '三 才',
    seal: '才',
    tests: '读人',
    rule: '君制臣，臣治民，民覆君。同出一门则不分胜负。',
    brief: [
      '两人各持五张：君一、臣三、民一。一局一张，出完为止。',
      '你胜三局，或五局下来不分高下 —— 他把门打开。',
      '他手上只剩几张时，牌会摊在案上。看清了再出。',
    ],
    quota: { light: '他剩下三张就摊牌', hard: '他剩到最后一张才摊牌' },
  },
  chou: {
    id: 'chou',
    name: '取 筹',
    seal: '筹',
    tests: '算数',
    rule: '一案十筹，轮流取一至三根。谁取走最后一根，谁说完这句话。',
    brief: [
      '每次取一至三根，取到最后一根的人赢。',
      '他也算得清 —— 你得等他自己走神。',
    ],
    quota: { light: '一局定胜负', hard: '三局两胜' },
  },
  sanwen: {
    id: 'sanwen',
    name: '三 问',
    seal: '问',
    tests: '口舌',
    rule: '三问三答。他要听的不是漂亮话 —— 说得够不够真，决定他留不留。',
    brief: [
      '三问，每问三答，选一句回他。',
      '答得体面，他会记一笔；答得实，他才肯留。',
    ],
    quota: { light: '敬 满三', hard: '敬 满五' },
  },
  duoshuo: {
    id: 'duoshuo',
    name: '夺 槊',
    seal: '槊',
    tests: '手眼',
    rule: '他三槊。槊锋过中段时按住它 —— 中两次，他才把槊放下。',
    brief: [
      '一根游标在案上来回，那是槊锋。',
      '它走到中段时按下去，中两次，他才把槊放下。',
    ],
    quota: { light: '中一次', hard: '中两次' },
  },
}

/* 谁考什么 —— 按各人本事分的，不是随机贴的标签：
   房玄龄谋、李靖用势，都走「读人」；杜如晦断、长孙无忌定策，走「算数」；
   尉迟敬德是唯一能跟你在院子里动手的人；魏征那张嘴，只能坐下来问。 */
const ASSIGNED: Record<string, TrialId> = {
  fangxuanling: 'sancai',
  lijing: 'sancai',
  duruyi: 'chou',
  zhangsun: 'chou',
  yuchigong: 'duoshuo',
  weizheng: 'sanwen',
}

/** 没登记的（日后新加的人物）落到最难的一关，不会静默变成空气 */
export const trialOf = (retainerId: string): TrialMeta =>
  trials[ASSIGNED[retainerId] ?? 'sanwen']

/* ── 各人的三句话 ──
   开场、赢了他怎么说、输了他怎么说。
   同一关，换个人就是另一场戏 —— 这是「多样化」真正落地的地方，
   不然四关只是四个小游戏，跟是谁无关。 */
export type TrialVoice = { open: string; won: string; lost: string }

const VOICES: Record<string, TrialVoice> = {
  fangxuanling: {
    open: '「我不问你读过什么书。」他把三张纸推到案中，「你出，我出 —— 我看你怎么想事。」',
    won: '他把纸收进袖里，站起身。「我跟你走。只说一句：我读文书的时候，不喜人催。」',
    lost: '「牌是好牌，人还没到。」他把灯拨暗一寸，窗外的人影就淡了。',
  },
  lijing: {
    open: '「天下事，说到底三样在转：势、事、人。」他用指节敲了敲案面，「我出一样，你出一样。」',
    won: '「这一局你没按常理出。」他把地图收起一半，「用兵的人最怕别人按常理看他 —— 你倒不是。」',
    lost: '「你出得太规矩。」他没抬眼，「照规矩打，只能赢照着规矩打的仗。」',
  },
  duruyi: {
    open: '「房乔爱问，我不问。」他把一把竹筹撒在案上，「十根。你取几根？」',
    won: '「你算得清。」他把筹拢成一束推到你面前，「往后要断的事，我来断。」',
    lost: '「你取筹全凭手快。」筹收回袖中，「手快的人，断不了大事。」',
  },
  zhangsun: {
    open: '「我是你妻兄，你还要试我 ——」他笑了一下，「那我也试你一试。十根筹，谁先取完谁说话。」',
    won: '「行。」他把筹一推，「满朝没人敢先开口的时候，我替你开。」',
    lost: '「你连我都算不过。」他摇头，「往后朝上那些人，你怎么算。」',
  },
  yuchigong: {
    open: '他解下槊，往地上一顿，青砖裂了一道缝。「我这一槊不认人。你按得住，我就把槊放下。」',
    won: '「接得住。」他大笑三声，把槊横在肩上，「行。我这条命，先借你三年。」',
    lost: '「慢了。」他收槊入鞘，「打仗慢半息，人就没了。」',
  },
  weizheng: {
    open: '「我不看你带来的礼。」他把手拢在袖里，「我问你三句话。答完，我就知道该不该跟你走。」',
    won: '他沉默良久，把衣冠整了一整。「好。那我往后说的话，你莫要只当是难听。」',
    lost: '「你的话都好听。」他起身送客，「好听的话，我听得太多了。」',
  },
}

export const voiceOf = (retainerId: string): TrialVoice =>
  VOICES[retainerId] ?? {
    open: '「你要请我，先过我这一关。」',
    won: '他点了点头，把门推开一半。',
    lost: '他摇了摇头，门仍旧合着。',
  }

/* ───────────── 一 · 三才 ─────────────
   君制臣，臣治民，民覆君。
   三种东西互相咬着，谁也没有绝对的大 —— 这正是「谋」要处理的局面：
   你出一张，就得想他下一张。 */

export type Sancai = 'jun' | 'chen' | 'min'

export const sancaiCards: {
  key: Sancai
  name: string
  /** 它治住谁 */
  beats: Sancai
  /** 一个动词，写进回响里 */
  verb: string
  /** 出这张牌是什么意思 */
  line: string
}[] = [
  { key: 'jun', name: '君', beats: 'chen', verb: '制', line: '以势压人' },
  { key: 'chen', name: '臣', beats: 'min', verb: '治', line: '以事相责' },
  { key: 'min', name: '民', beats: 'jun', verb: '覆', line: '以众相逼' },
]

export const sancaiOf = (key: Sancai) => sancaiCards.find((c) => c.key === key)!

/** 能治住这一张的那一张 —— 他读你上一手时用的就是它 */
export const counterOf = (key: Sancai): Sancai =>
  sancaiCards.find((c) => c.beats === key)!.key

export const beatsIt = (a: Sancai, b: Sancai) => sancaiOf(a).beats === b

/** 他的本命手：房玄龄治事（臣），李靖用势（君） */
export const sancaiTemper = (retainerId: string): Sancai =>
  retainerId === 'lijing' ? 'jun' : 'chen'

/* ── 一副手牌 ──
   君一、臣三、民一，两人一样。
   从前是「先胜几局」，手里能无限出牌，于是「读人」只是在读一个概率；
   牌有了定数才真能读：他出掉三张臣，剩下的君和民就摆在那儿了 ——
   最后一两张，是算出来的，不是猜出来的。 */
export const sancaiHand = (): Sancai[] => ['jun', 'chen', 'chen', 'chen', 'min']

/** 手牌里各几张，给界面写「君一 · 臣三 · 民一」用 */
export const sancaiHandNote = (hand: Sancai[]) => {
  const n = (k: Sancai) => hand.filter((c) => c === k).length
  return { jun: n('jun'), chen: n('chen'), min: n('min') }
}

/** 剩到几张时他把牌摊开 —— 轻题让一步，早两张就亮 */
export const sancaiRevealAt = (light: boolean) => (light ? 3 : 1)

/** 一局的输赢：同门平，君制臣、臣治民、民覆君 */
export const sancaiVerdict = (a: Sancai, b: Sancai): 'win' | 'lose' | 'draw' =>
  a === b ? 'draw' : beatsIt(a, b) ? 'win' : 'lose'

/**
 * 判定。五局制里只有三种收场：
 *   一方先到三局 —— 胜负已定，不必再打；
 *   打满五局 —— 2:2 带一平是为「平」，按约他把门打开；
 *               2:1 加两平你赢，1:2 加两平他赢。
 * 于是「胜三局，或平局」说到底就是一句：不输即入幕。
 */
export function sancaiOutcome(mine: number, his: number, left: number): 'won' | 'lost' | 'going' {
  if (mine >= 3) return 'won'
  if (his >= 3) return 'lost'
  if (left > 0) return 'going'
  return mine >= his ? 'won' : 'lost'
}

/**
 * 他下一手出什么。
 *
 * 牌只有五张，所以他不「随手」—— 得从剩下的里挑：
 *   本命那一路偏重（他一辈子用臣想事），能治你上一手的也偏重，
 *   其余均等。轻题时他心不在焉，偏重也偏得有限。
 *
 * 你读得出来的，是他的路数；读不出来，就只能猜 —— 这是「谋」。
 */
export function sancaiFoePick(
  hand: Sancai[],
  myLast: Sancai | null,
  temper: Sancai,
  light: boolean,
): Sancai {
  if (hand.length === 1) return hand[0]
  const temperW = light ? 1.8 : 2.6
  const weights = hand.map((k) => {
    let x = 1
    if (k === temper) x *= temperW
    if (myLast && beatsIt(k, myLast)) x *= 1.7
    return x
  })
  const total = weights.reduce((a, b) => a + b, 0)
  let r = Math.random() * total
  for (let i = 0; i < hand.length; i++) {
    r -= weights[i]
    if (r <= 0) return hand[i]
  }
  return hand[hand.length - 1]
}

/* ───────────── 二 · 取筹 ─────────────
   十根筹，轮流取一至三，取到最后一根的人赢。
   解法只有一条：每轮把自己的取数补成四。
   他知道这条，所以他要看你知不知道 —— 这是「断」。 */

export const chou = {
  rods: 10,
  max: 3,
  /** 他一局的失误率：轻题时他心不在焉，重题时他算得很熟 */
  blunder: { light: 0.45, hard: 0.2 },
}

/**
 * 他取几根。
 * 会算的人只有一条路：把剩下的补成四 —— 那样最后一根一定落回你手里。
 * 走神的时候随手指一把，那就是你唯一的机会。
 */
export function chouTake(left: number, blunder: number): number {
  const cap = Math.min(chou.max, left)
  const rand = () => 1 + Math.floor(Math.random() * cap)
  if (Math.random() < blunder) return rand()
  const rest = left % (chou.max + 1)
  return rest === 0 ? rand() : Math.min(rest, cap)
}

/* ───────────── 三 · 三问 ─────────────
   三问，每问三答。「敬」是肯不肯跟你，「疑」是他开始防你。
   要紧的是：真话不等于硬话。
   第三问那三个答案里，最像忠臣的那一句反而是空的 ——
   「敢说话的」听着漂亮，可你连公文都还没看过。 */

export type SanwenAnswer = {
  text: string
  jing: number
  yi: number
  /** 他听完的反应 */
  reply: string
}

export type SanwenQuestion = {
  q: string
  /** 他问完之后那句旁白 */
  aside?: string
  answers: SanwenAnswer[]
}

export const sanwen: SanwenQuestion[] = [
  {
    q: '我曾劝太子早除你。你如今要我入幕 —— 是要我改口么？',
    answers: [
      {
        text: '不改。你改了口，我反倒要疑你。',
        jing: 2,
        yi: 0,
        reply: '他看了你很久。「好。那我也把话说在前头：往后我说的话，你未必爱听。」',
      },
      {
        text: '过去的事，不必再提。',
        jing: 1,
        yi: 1,
        reply: '他笑了一下，笑得不太真。「不提，就等于没发生过么。」',
      },
      {
        text: '你既肯来，这话自然不必再说。',
        jing: 0,
        yi: 2,
        reply: '他把袖子拢起来。「我明白你的意思了。」',
      },
    ],
  },
  {
    q: '我在朝堂上驳你，当着满朝文武。你受得住么？',
    answers: [
      {
        text: '受得住 —— 只要你驳得在理。',
        jing: 2,
        yi: 0,
        reply: '他点头。「那你就得先想清楚：什么叫在理，由谁说了算。」',
      },
      {
        text: '驳之前，可否先与我说一声？',
        jing: 1,
        yi: 1,
        reply: '「可以。」他顿了顿，「不过那样一来，满朝看见的就是我们商量过的。」',
      },
      {
        text: '驳可以，别驳得太难听。',
        jing: 0,
        yi: 2,
        reply: '「难听。」他把这两个字念了一遍，「原来你怕的是这个。」',
      },
    ],
  },
  {
    q: '最后一问 —— 你要的是一个能办事的魏征，还是一个敢说话的魏征？',
    aside: '这一问，他自己也在等答案。',
    answers: [
      {
        text: '先能办事。敢说话，是往后的事。',
        jing: 2,
        yi: 0,
        reply: '他愣了一下，随后真的笑了。「这句话，比『两个都要』中用。」',
      },
      {
        text: '两个都要。',
        jing: 1,
        yi: 1,
        reply: '「天下没有那么便宜的事。」他摇头，「你这话，是对自己说的。」',
      },
      {
        text: '敢说话的。',
        jing: 0,
        yi: 2,
        reply: '「你连我的公文都还没看过。」他把茶放凉了也没喝。',
      },
    ],
  },
]

/** 敬到几分算过 —— 轻题三、重题五（满分六） */
export const sanwenNeed = (light: boolean) => (light ? 3 : 5)

/* ───────────── 四 · 夺槊 ─────────────
   一根游标在案面上来回，那是槊锋的位置。
   它走到中段那一下，你得按下去 —— 比武，不必非得有三维的身子。 */

export const duoshuo = {
  tries: 3,
  /** 每一槊的靶心与宽度（百分比），越往后越窄 */
  centers: [50, 33, 66],
  zones: [28, 21, 16],
  /** 游标速度：每秒走多少个百分点 */
  speeds: [78, 98, 120],
}

/** 中几槊算过 */
export const duoshuoNeed = (light: boolean) => (light ? 1 : 2)
