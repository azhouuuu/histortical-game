/* ─────────────────────────────────────────────
   卡牌系统 · v0.30

   一张牌只做一件事：
     攻 —— 伤他的气力。走哪一路（武/统/智/政/魅/意）写在牌上，
           他的守备正好在这一路，你这一手就打不出全额。
     避 —— 挡他一次出手。要心力；心力见底，手里有避牌也躲不开。
     愈 —— 把自己的气力往回捞。
     奇 —— 改写规矩的那几张，一律鎏金。

   牌面上不再有六维的加减 —— 那是人物志的事。
   牌桌上只有四件事：名字、图、花几点心力、这一手值多少。
   ───────────────────────────────────────────── */

export type CardKind = 'attack' | 'dodge' | 'heal' | 'special'
export type CardRarity = 'common' | 'rare' | 'epic'
/** 伤害的六路。落在哪一路，就吃他哪一路的守备 */
export type CardDomain = '智力' | '政治' | '武力' | '统率' | '魅力' | '意志'
export type Grade = '上策' | '中策' | '下策'

/** 通用牌的适用朝代。制度性的牌只在一个朝代讲得通，不能跨代乱用。 */
export type CardDynasty = 'han' | 'tang' | 'song' | 'all'

export type PlayCard = {
  id: string
  /** 牌面名 —— 两三个字，念得出来才记得住 */
  name: string
  /** 全名：牌库里考据用，牌桌上不写 */
  fullName?: string
  kind: CardKind
  /** 走哪一路 —— 攻击牌的伤害吃他这一路的守备；避牌与愈牌也各有归属，只为配图与叙事 */
  domain: CardDomain
  rarity: CardRarity
  /** 心力消耗 */
  cost: number
  /** 攻击牌的基础伤害（还要过他那一路的守备） */
  damage?: number
  /** 回复牌回多少气力 */
  heal?: number
  /** 特殊牌改的那条规矩 */
  rule?: CardRule
  /** 史识解析 —— 与教材知识点对齐 */
  lore: string
  era: string
  dynasty?: CardDynasty
  characterId?: string
  /** 初始就在牌组里 */
  starter?: boolean
  /** 基础牌：不靠解锁，永远在牌组里 —— 牌桌上那五张 */
  basic?: boolean
  /** 副本指向的原牌 id。牌组里同一张基础牌会带两份，副本 id 各不同，
      牌面图与图鉴仍按原牌走 */
  baseId?: string
}

/** 特殊牌的五条改写 */
export type CardRule =
  /** 孤注：心力全押，每点心力都变成伤 */
  | 'allIn'
  /** 背水：气力越低，这一手越重 */
  | 'lastStand'
  /** 破阵：不可闪避，也不吃他的守备 */
  | 'pierce'
  /** 回天：把气力从见底往回捞一把 */
  | 'recover'
  /** 先声：他这一回合不能再闪避 */
  | 'lockout'

export const ruleLabel: Record<CardRule, string> = {
  allIn: '竭心',
  lastStand: '背水',
  pierce: '破阵',
  recover: '回天',
  lockout: '夺气',
}

export const ruleBrief: Record<CardRule, string> = {
  allIn: '心力全押进去，一点不留 —— 每点心力换六点伤',
  lastStand: '气力越低，这一手越重 —— 每差六点加三点',
  pierce: '不可闪避，也不吃他的守备 —— 实打实落下去',
  recover: '把气力往回捞十点 —— 快见底时的退路',
  lockout: '他这一回合剩下的闪避，全作废',
}

export const kindGlyph: Record<CardKind, string> = {
  attack: '攻',
  dodge: '避',
  heal: '愈',
  special: '奇',
}

export const kindName: Record<CardKind, string> = {
  attack: '攻击牌',
  dodge: '闪避牌',
  heal: '回复牌',
  special: '特殊牌',
}

/** 特殊牌一律金：卡面、牌库、详览都靠这一条判断 */
export const isGold = (card: PlayCard) => card.kind === 'special'

export const rarityLabel: Record<CardRarity, string> = {
  common: '常',
  rare: '珍',
  epic: '绝',
}

export const rarityTone: Record<CardRarity, string> = {
  common: 'border-ink/25',
  rare: 'border-gold',
  epic: 'border-rust',
}

/** 一张牌这一手值多少 —— 牌面底栏、详览、牌库共用一句话 */
export function cardInfoText(card: PlayCard) {
  if (card.kind === 'attack') return `造成 ${card.damage ?? 0} 点伤害`
  if (card.kind === 'heal') return `回复 ${card.heal ?? 0} 点气力`
  if (card.kind === 'dodge') return card.heal ? `化解一次出手，回 ${card.heal} 点气力` : '化解他一次出手'
  /* 特殊牌：先报它落多少，再说它改了哪条规矩 */
  const parts: string[] = []
  if ((card.damage ?? 0) > 0) parts.push(`造成 ${card.damage} 点伤害`)
  if ((card.heal ?? 0) > 0) parts.push(`回复 ${card.heal} 点气力`)
  if (card.rule) parts.push(ruleBrief[card.rule])
  return parts.length ? parts.join(' · ') : '改写规矩'
}

/* ── 汉 · 制度牌 ── */
const hanCards: PlayCard[] = [
  {
    id: 'chaju',
    name: '察举',
    fullName: '察举贤良',
    kind: 'attack',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '汉代选官以察举为主，孝廉重德行、茂才重才学。武帝后又有太学与考试，选官渐次制度化。',
    era: '西汉',
    dynasty: 'han',
    starter: true,
  },
  {
    id: 'qingyao',
    name: '薄赋',
    fullName: '轻徭薄赋',
    kind: 'attack',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '汉初田租「十五税一」，文帝时减为「三十税一」，并一度全免田租，是「文景之治」的家底。',
    era: '西汉',
    dynasty: 'han',
    starter: true,
  },
  {
    id: 'kaicang',
    name: '赈饥',
    fullName: '开仓赈济',
    kind: 'heal',
    domain: '统率',
    rarity: 'common',
    cost: 1,
    heal: 5,
    lore: '常平仓立于西汉，宣帝时耿寿昌奏设：谷贱时买入、谷贵时卖出，用以平抑粮价、备荒赈灾。',
    era: '西汉',
    dynasty: 'han',
    starter: true,
  },
  {
    id: 'tuntian',
    name: '实边',
    fullName: '募民实边',
    kind: 'attack',
    domain: '统率',
    rarity: 'rare',
    cost: 2,
    damage: 16,
    lore: '晁错上《守边劝农疏》，主张募民徙塞、家室相保；赵充国后来在金城屯田，以耕养战、省转输之费。',
    era: '西汉',
    dynasty: 'han',
    starter: true,
  },
]

/* ── 唐 · 制度牌 ── */
const tangCards: PlayCard[] = [
  {
    id: 'keju',
    name: '科举',
    fullName: '科举取士',
    kind: 'attack',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '唐代科举以进士、明经两科为主，进士尤重诗赋。「天下英雄入吾彀中」正是太宗对新科进士的感叹。',
    era: '唐',
    dynasty: 'tang',
    starter: true,
  },
  {
    id: 'fubing',
    name: '府兵',
    fullName: '府兵番上',
    kind: 'dodge',
    domain: '统率',
    rarity: 'common',
    cost: 1,
    lore: '唐初行府兵制，折冲府统兵，平时务农、番上宿卫，兵器粮糗自备，故朝廷养兵之费极省。',
    era: '唐',
    dynasty: 'tang',
    starter: true,
  },
  {
    id: 'zuyongdiao',
    name: '租庸调',
    fullName: '租庸调法',
    kind: 'attack',
    domain: '统率',
    rarity: 'rare',
    cost: 2,
    damage: 14,
    lore: '唐初以均田制为底，行租庸调：租纳粟、调纳绢、庸代役。以绢代役，使农民不必弃农从役。',
    era: '唐',
    dynasty: 'tang',
    starter: true,
  },
  {
    id: 'fengshi',
    name: '封事',
    fullName: '封事上达',
    kind: 'attack',
    domain: '政治',
    rarity: 'common',
    cost: 0,
    damage: 4,
    lore: '唐制有「封事」，臣下奏疏可囊封上呈，不经中书门下。武则天又置铜匦四匦，广开言路，也开了告密之门。',
    era: '唐',
    dynasty: 'tang',
    starter: true,
  },
]

/* ── 宋 · 制度牌 ── */
const songCards: PlayCard[] = [
  {
    id: 'tainjian',
    name: '台谏',
    fullName: '台谏风闻',
    kind: 'attack',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '宋制台谏合一，御史与谏官皆可「风闻言事」，不必有实据。士大夫借此制约相权，也常演成党争。',
    era: '北宋',
    dynasty: 'song',
    starter: true,
  },
  {
    id: 'mubing',
    name: '募兵',
    fullName: '募兵养禁军',
    kind: 'attack',
    domain: '统率',
    rarity: 'rare',
    cost: 2,
    damage: 16,
    lore: '宋以募兵代府兵，灾年招流民入伍以防民变。禁军百万而战力不振，「冗兵」遂为三冗之首。',
    era: '北宋',
    dynasty: 'song',
    starter: true,
  },
  {
    id: 'jiaozi',
    name: '交子',
    fullName: '交子通商',
    kind: 'attack',
    domain: '统率',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '交子起于北宋成都商人之私券，后由官设交子务发行，是世界最早的纸币。宋代商税与海外市舶之利，远超汉唐。',
    era: '北宋',
    dynasty: 'song',
    starter: true,
  },
  {
    id: 'shuyuan',
    name: '书院',
    fullName: '书院讲学',
    kind: 'attack',
    domain: '智力',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '宋初四大书院并起，讲学与科举并行。理学由此养成，士人「为天地立心」的自许亦自此始。',
    era: '北宋',
    dynasty: 'song',
    starter: true,
  },
]

/* ── 通代 · 战法、朝议、用间 ── */
const commonCards: PlayCard[] = [
  {
    id: 'zhengjun',
    name: '整军',
    fullName: '整军经武',
    kind: 'attack',
    domain: '统率',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '「整军经武」出自《左传》，指整顿军队、经营武备，是先秦以来治军的常法。',
    era: '通代',
    starter: true,
  },
  {
    id: 'tingyi',
    name: '廷议',
    fullName: '廷议公论',
    kind: 'attack',
    domain: '统率',
    rarity: 'common',
    cost: 0,
    damage: 4,
    lore: '廷议是秦汉以降的朝议制度，重大政令多经公卿集议，既是决策程序，也是责任分担。',
    era: '通代',
    starter: true,
  },
  {
    id: 'yongjian',
    name: '用间',
    fullName: '遣间用谍',
    kind: 'attack',
    domain: '智力',
    rarity: 'rare',
    cost: 1,
    damage: 7,
    lore: '《孙子兵法·用间》分「因间、内间、反间、死间、生间」五类，强调先知敌情者胜。',
    era: '先秦',
    starter: true,
  },
]

/* ── 基础牌 · 力大砖飞的那几张 ── */
/* ── 基础牌 ──
   这副牌只有五张，每一张只有一个职责，数值写死、不再随稀有度浮动：
     小攻 1 费 7 / 大攻 2 费 14 / 闪 1 费 / 守中带养 2 费闪回 6 / 回气 1 费 5。
   开局牌组就是这五张各两份 —— 十张，每回合摸五张，两回合走一圈。
   牌池小，玩家才记得住每张牌值多少；其余的牌靠打出来再解锁。 */
const basicCards: PlayCard[] = [
  {
    id: 'qiangong',
    name: '强攻',
    kind: 'attack',
    domain: '武力',
    rarity: 'common',
    cost: 2,
    damage: 14,
    lore: '「强攻」是兵法里最贵的一手：伤敌最重，代价是自己的阵形。',
    era: '通代',
    starter: true,
    basic: true,
  },
  {
    id: 'kuaiji',
    name: '快击',
    kind: 'attack',
    domain: '武力',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '「兵贵神速」。轻骑出击，不求一战而定，只求先在你身上开一道口子。',
    era: '通代',
    starter: true,
    basic: true,
  },
  {
    id: 'jushou',
    name: '据守',
    kind: 'dodge',
    domain: '统率',
    rarity: 'common',
    cost: 1,
    lore: '守不是不动，是把力气留给该用的地方。',
    era: '通代',
    starter: true,
    basic: true,
  },
  {
    id: 'huliang',
    name: '护粮',
    kind: 'dodge',
    domain: '统率',
    rarity: 'common',
    cost: 2,
    heal: 6,
    lore: '「兵马未动，粮草先行」。断粮是古代战争里最省力的一手，护粮也就成了最要紧的一手 —— 守得住，还养得回。',
    era: '通代',
    starter: true,
    basic: true,
  },
  {
    id: 'fumin',
    name: '抚民',
    kind: 'heal',
    domain: '魅力',
    rarity: 'common',
    cost: 1,
    heal: 5,
    lore: '《孟子》「民为贵」，历代治乱都把「安民」放在兵事之前 —— 人心一散，胜仗也守不住。',
    era: '通代',
    starter: true,
    basic: true,
  },
]

/* ── 专属牌：随人物与事件推进逐步收录 ── */
const characterCards: PlayCard[] = [
  {
    id: 'tiance',
    name: '天策',
    fullName: '天策开府',
    kind: 'attack',
    domain: '统率',
    rarity: 'rare',
    cost: 2,
    damage: 17,
    lore: '天策上将府设于武德四年，李世民可自行辟署僚属，形成独立于朝廷的军政班底。',
    era: '唐',
    characterId: 'taizong',
  },
  {
    id: 'najian',
    name: '纳谏',
    fullName: '纳谏如流',
    kind: 'attack',
    domain: '政治',
    rarity: 'epic',
    cost: 1,
    damage: 10,
    lore: '「以铜为镜，可以正衣冠；以古为镜，可以知兴替；以人为镜，可以明得失。」——唐太宗悼魏征语。',
    era: '唐',
    characterId: 'taizong',
  },
  {
    id: 'weishui',
    name: '渭水',
    fullName: '渭水却敌',
    kind: 'dodge',
    domain: '政治',
    rarity: 'rare',
    cost: 2,
    lore: '武德九年，突厥兵临渭水便桥，李世民亲出、疑兵示强，结盟而退，史称「渭水之盟」。',
    era: '唐',
    characterId: 'taizong',
  },
  {
    id: 'fanjian',
    name: '直谏',
    fullName: '犯颜直谏',
    kind: 'attack',
    domain: '意志',
    rarity: 'epic',
    cost: 1,
    damage: 10,
    lore: '魏征前后陈谏二百余事，多不留情面。太宗曾怒称「会须杀此田舍翁」，终以国事为重。',
    era: '唐',
    characterId: 'weizheng',
  },
  {
    id: 'shisi',
    name: '十思',
    fullName: '十思之疏',
    kind: 'attack',
    domain: '意志',
    rarity: 'rare',
    cost: 2,
    damage: 16,
    lore: '「求木之长者，必固其根本；欲流之远者，必浚其泉源。」《十思疏》是唐代政论文名篇。',
    era: '唐',
    characterId: 'weizheng',
  },
  {
    id: 'qixi',
    name: '袭阴山',
    fullName: '奇袭阴山',
    kind: 'attack',
    domain: '武力',
    rarity: 'epic',
    cost: 2,
    damage: 18,
    lore: '贞观四年，李靖率轻骑冒雪奇袭阴山，俘颉利可汗，东突厥亡，唐之北疆由此安定。',
    era: '唐',
    characterId: 'lijing',
  },
  {
    id: 'liuhua',
    name: '六花',
    fullName: '六花布阵',
    kind: 'attack',
    domain: '统率',
    rarity: 'rare',
    cost: 1,
    damage: 8,
    lore: '李靖据诸葛亮八阵法创「六花阵」，强调队形分合与骑兵协同，著有《卫公兵法》。',
    era: '唐',
    characterId: 'lijing',
  },
  {
    id: 'tuien',
    name: '推恩',
    fullName: '推恩分封',
    kind: 'attack',
    domain: '政治',
    rarity: 'epic',
    cost: 2,
    damage: 17,
    lore: '主父偃献策，元朔二年颁「推恩令」：诸侯王死后封地分给诸子，王国自析，中央不战而削藩。',
    era: '西汉',
    characterId: 'wudi',
  },
  {
    id: 'yantie',
    name: '盐铁',
    fullName: '盐铁官营',
    kind: 'attack',
    domain: '统率',
    rarity: 'rare',
    cost: 2,
    damage: 16,
    lore: '桑弘羊推行盐铁专卖、均输平准，支撑对匈奴战争；昭帝时「盐铁会议」对此激烈争论。',
    era: '西汉',
    characterId: 'wudi',
  },
  {
    id: 'baichu',
    name: '独尊',
    fullName: '罢黜百家',
    kind: 'attack',
    domain: '政治',
    rarity: 'rare',
    cost: 1,
    damage: 8,
    lore: '董仲舒对策「诸不在六艺之科、孔子之术者，皆绝其道」，儒学由此成为官方意识形态。',
    era: '西汉',
    characterId: 'wudi',
  },
  {
    id: 'cheqi',
    name: '车骑',
    fullName: '车骑突阵',
    kind: 'attack',
    domain: '武力',
    rarity: 'epic',
    cost: 2,
    damage: 19,
    lore: '元光六年，卫青出上谷至龙城，为汉匈战争以来首次深入匈奴腹地的胜利。',
    era: '西汉',
    characterId: 'weiqing',
  },
  {
    id: 'hetao',
    name: '河南',
    fullName: '河南之战',
    kind: 'attack',
    domain: '统率',
    rarity: 'rare',
    cost: 2,
    damage: 16,
    lore: '元朔二年，卫青取河南地（河套），汉设朔方郡，关中北面防线前推数百里。',
    era: '西汉',
    characterId: 'weiqing',
  },
  {
    id: 'bingbi',
    name: '直笔',
    fullName: '秉笔直书',
    kind: 'attack',
    domain: '意志',
    rarity: 'epic',
    cost: 1,
    damage: 10,
    lore: '「究天人之际，通古今之变，成一家之言。」《史记》开创纪传体通史，为二十四史之首。',
    era: '西汉',
    characterId: 'simaqian',
  },
  {
    id: 'fangyi',
    name: '访旧',
    fullName: '走访遗老',
    kind: 'attack',
    domain: '意志',
    rarity: 'common',
    cost: 0,
    damage: 5,
    lore: '司马迁二十岁南游江淮、上会稽、窥九疑，实地考察古迹，是其史料来源之一。',
    era: '西汉',
    characterId: 'simaqian',
  },
  {
    id: 'gongzhi',
    name: '共治',
    fullName: '与士共治',
    kind: 'attack',
    domain: '政治',
    rarity: 'epic',
    cost: 2,
    damage: 16,
    lore: '宋仁宗朝台谏力量极盛，士大夫「共治天下」的政治自觉在此期形成。',
    era: '北宋',
    characterId: 'renzong',
  },
  {
    id: 'qingli',
    name: '庆历',
    fullName: '庆历新政',
    kind: 'attack',
    domain: '政治',
    rarity: 'rare',
    cost: 2,
    damage: 14,
    lore: '庆历三年，范仲淹上《答手诏条陈十事》，行明黜陟、抑侥幸、精贡举，旋因反对而罢。',
    era: '北宋',
    characterId: 'renzong',
  },
  {
    id: 'kuanren',
    name: '宽仁',
    fullName: '宽仁之政',
    kind: 'heal',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    heal: 5,
    lore: '仁宗在位四十二年，史称「为人君，止于仁」，其崩时辽道宗亦为之恸哭。',
    era: '北宋',
    characterId: 'renzong',
  },
  {
    id: 'fengya',
    name: '唱和',
    fullName: '诗词唱和',
    kind: 'attack',
    domain: '魅力',
    rarity: 'common',
    cost: 1,
    damage: 8,
    lore: '苏轼为宋诗「苏黄」、宋词豪放一派的开创者，其交游圈层本身就是文化网络。',
    era: '北宋',
    characterId: 'sushi',
  },
  {
    id: 'zhishui',
    name: '筑堤',
    fullName: '筑堤治水',
    kind: 'attack',
    domain: '统率',
    rarity: 'rare',
    cost: 2,
    damage: 14,
    lore: '元祐年间苏轼知杭州，浚西湖、以葑泥筑堤，即今「苏堤」，兼顾水利与交通。',
    era: '北宋',
    characterId: 'sushi',
  },
  {
    id: 'dongpo',
    name: '东坡',
    fullName: '东坡耕读',
    kind: 'heal',
    domain: '统率',
    rarity: 'common',
    cost: 1,
    heal: 5,
    lore: '乌台诗案后苏轼贬黄州，于城东坡地躬耕，自号「东坡居士」，写下《赤壁赋》。',
    era: '北宋',
    characterId: 'sushi',
  },
  {
    id: 'lianhe',
    name: '河朔',
    fullName: '连结河朔',
    kind: 'attack',
    domain: '魅力',
    rarity: 'rare',
    cost: 1,
    damage: 7,
    lore: '岳飞主张联合河北、河东抗金义军，形成「连结河朔」之策，以民兵扰敌后方。',
    era: '南宋',
    characterId: 'yuefei',
  },
  {
    id: 'yancheng',
    name: '郾城',
    fullName: '郾城大捷',
    kind: 'attack',
    domain: '武力',
    rarity: 'epic',
    cost: 2,
    damage: 19,
    lore: '绍兴十年郾城之战，岳家军以麻扎刀、提刀入阵，破金军「拐子马」，金人叹「撼山易，撼岳家军难」。',
    era: '南宋',
    characterId: 'yuefei',
  },
  {
    id: 'yuejiajun',
    name: '军纪',
    fullName: '冻死不拆屋',
    kind: 'dodge',
    domain: '统率',
    rarity: 'common',
    cost: 1,
    lore: '「冻死不拆屋，饿死不掳掠」是岳家军的军纪，也是其获得民间支持的根本。',
    era: '南宋',
    characterId: 'yuefei',
  },
  {
    id: 'qingping',
    name: '清平',
    fullName: '清平调',
    kind: 'attack',
    domain: '魅力',
    rarity: 'epic',
    cost: 1,
    damage: 10,
    lore: '「云想衣裳花想容，春风拂槛露华浓。」天宝元年沉香亭赏牡丹，李白醉中奉命作《清平调》三首，一时传遍长安。',
    era: '唐',
    characterId: 'libai',
  },
  {
    id: 'tuoxue',
    name: '脱靴',
    fullName: '力士脱靴',
    kind: 'attack',
    domain: '魅力',
    rarity: 'epic',
    cost: 1,
    damage: 8,
    lore: '相传李白醉中令高力士为己脱靴。力士深以为耻，后借《清平调》「飞燕」之句进谗，李白遂见疏于玄宗。',
    era: '唐',
    characterId: 'libai',
  },
  {
    id: 'zhangjian',
    name: '仗剑',
    fullName: '仗剑去国',
    kind: 'attack',
    domain: '武力',
    rarity: 'rare',
    cost: 2,
    damage: 16,
    lore: '李白《与韩荆州书》自陈：「十五好剑术，遍干诸侯；三十成文章，历抵卿相。」他的自我期许从来不只是诗人。',
    era: '唐',
    characterId: 'libai',
  },
  {
    id: 'chunwangshi',
    name: '春望',
    kind: 'attack',
    domain: '魅力',
    rarity: 'epic',
    cost: 1,
    damage: 8,
    lore: '至德二载春，杜甫陷贼长安，作《春望》：「国破山河在，城春草木深。感时花溅泪，恨别鸟惊心。」',
    era: '唐',
    characterId: 'dufu',
  },
  {
    id: 'sanli',
    name: '三吏',
    fullName: '三吏三别',
    kind: 'attack',
    domain: '魅力',
    rarity: 'epic',
    cost: 2,
    damage: 17,
    lore: '《新安吏》《石壕吏》《潼关吏》与《新婚别》《垂老别》《无家别》，写的是官府征兵、百姓送死，杜甫一路看着，一路记下。',
    era: '唐',
    characterId: 'dufu',
  },
  {
    id: 'guangsha',
    name: '广厦',
    fullName: '广厦之愿',
    kind: 'heal',
    domain: '魅力',
    rarity: 'rare',
    cost: 2,
    heal: 8,
    lore: '「安得广厦千万间，大庇天下寒士俱欢颜，风雨不动安如山。」上元二年茅屋为秋风所破时所作。',
    era: '唐',
    characterId: 'dufu',
  },
]

/* ── 特殊牌 · 改写规矩的那几张，一律金色 ── */
const specialCards: PlayCard[] = [
  {
    id: 'pozheng',
    name: '破阵',
    kind: 'special',
    domain: '统率',
    rarity: 'epic',
    cost: 2,
    damage: 12,
    rule: 'pierce',
    lore: '「破阵」不是打赢，是让他摆不成阵。李世民虎牢一战，先破窦建德，洛阳自下 —— 阵一散，他连躲的地方都没有了。',
    era: '唐',
    starter: true,
  },
  {
    id: 'guzhu',
    name: '孤注',
    kind: 'special',
    domain: '武力',
    rarity: 'epic',
    cost: 0,
    damage: 7,
    rule: 'allIn',
    starter: true,
    lore: '李靖雪夜袭阴山，三千骑冒雪疾进，不带辎重、不留退路。赢的是他算准了对方想不到有人会在这时候来。',
    era: '唐',
  },
  {
    id: 'beishui',
    name: '背水',
    kind: 'special',
    domain: '意志',
    rarity: 'epic',
    cost: 2,
    damage: 14,
    rule: 'lastStand',
    starter: true,
    lore: '韩信背水列阵，不是求死，是算准了「陷之死地然后生」。人被逼到没有退路时，力气是不一样的。',
    era: '西汉',
  },
  {
    id: 'huitian',
    name: '回天',
    kind: 'special',
    domain: '意志',
    rarity: 'epic',
    cost: 2,
    heal: 10,
    rule: 'recover',
    starter: true,
    lore: '「回天」出自《后汉书》「回车为之回天」，说的是把已经过去的局面扳回来一分。打了败仗还能收住阵脚的人，才打得完一整场。',
    era: '通代',
  },
]

/* ── 新补的基础牌 ──
   三张攻（政 / 魅 / 意，补齐六路）、两张避、两张愈。
   基础牌不问朝代、不考典故：先让人会打，典故在牌库里等着，不挡在牌桌上。 */
const moreBasicCards: PlayCard[] = [
  {
    id: 'tanzhe',
    name: '弹劾',
    kind: 'attack',
    domain: '政治',
    rarity: 'common',
    cost: 2,
    damage: 14,
    lore: '汉制有举劾之权，御史台得纠弹百官；明代六科给事中甚至能封还诏书 —— 一张奏疏，足以让一个人从此不敢上朝。',
    era: '通代',
    starter: true,
  },
  {
    id: 'zaoshi',
    name: '造势',
    kind: 'attack',
    domain: '魅力',
    rarity: 'common',
    cost: 1,
    damage: 7,
    lore: '造势是纵横家的老手段：苏秦合纵，先游说六国君主，把「秦为虎狼」这句话种进每个人心里，兵未动而势已成。',
    era: '通代',
    starter: true,
  },
  {
    id: 'lizheng',
    name: '力争',
    kind: 'attack',
    domain: '意志',
    rarity: 'common',
    cost: 1,
    damage: 8,
    lore: '「当仁不让于师」。廷议之上据理而争，争的不是输赢，是这件事该不该这么办。',
    era: '通代',
    starter: true,
  },
  {
    id: 'bifeng',
    name: '避锋',
    kind: 'dodge',
    domain: '武力',
    rarity: 'common',
    cost: 1,
    lore: '「避其锐气，击其惰归」——《孙子兵法·军争》。正面躲开不是怯，是把这一下留到他不备的时候。',
    era: '通代',
    starter: true,
  },
  {
    id: 'jianbi',
    name: '坚壁',
    kind: 'dodge',
    domain: '统率',
    rarity: 'common',
    cost: 2,
    heal: 4,
    lore: '坚壁清野：城不可守则壁坚，野不可守则清之。让来犯的人什么都得不到，这一仗就已经赢了一半。',
    era: '通代',
    starter: true,
  },
  {
    id: 'tiaoxi',
    name: '调息',
    kind: 'heal',
    domain: '意志',
    rarity: 'common',
    cost: 1,
    heal: 5,
    lore: '行军有休卒之法：一日数战，必留一息。《司马法》讲「以力久，以气胜」—— 气是要养的。',
    era: '通代',
    starter: true,
  },
  {
    id: 'kaojun',
    name: '犒军',
    kind: 'heal',
    domain: '魅力',
    rarity: 'common',
    cost: 2,
    heal: 10,
    lore: '《左传》曹刿论战：一鼓作气。士卒肯卖命，靠的是粮与赏 —— 犒军是战前最划算的一笔钱。',
    era: '通代',
    starter: true,
  },
]

/* ── 第五张特殊牌 ── */
const extraSpecialCards: PlayCard[] = [
  {
    id: 'xiansheng',
    name: '先声',
    fullName: '先声夺人',
    kind: 'special',
    domain: '意志',
    rarity: 'epic',
    cost: 1,
    damage: 4,
    rule: 'lockout',
    lore: '「先声夺人」出自《左传》：兵未接而声势先至。在真正打起来之前让对方知道自己没有退路，比多砍一刀有用。',
    era: '先秦',
    starter: true,
  },
]

export const playCards: PlayCard[] = [
  ...hanCards,
  ...tangCards,
  ...songCards,
  ...commonCards,
  ...basicCards,
  ...moreBasicCards,
  ...characterCards,
  ...specialCards,
  ...extraSpecialCards,
]

export const cardById = (id: string) => playCards.find((c) => c.id === id)

/** 五张基础牌 —— 牌组的骨架，不参与解锁 */
export const BASIC_CARD_IDS = ['qiangong', 'kuaiji', 'jushou', 'huliang', 'fumin'] as const

/** 初始牌组：五张基础牌各两份。十张，每回合摸五张，两回合走一圈。 */
export const basicDeck = (): PlayCard[] =>
  BASIC_CARD_IDS.flatMap((id) => {
    const card = cardById(id)
    if (!card) return []
    return [0, 1].map((copy) => ({ ...card, id: `${id}~${copy}`, baseId: id }))
  })

/** 走剧情就能拿到的老一套 —— 现在只留基础牌，其余一律要解锁 */
export const starterCardIds = [...BASIC_CARD_IDS]

export const cardsOfCharacter = (characterId: string) =>
  playCards.filter((c) => !c.characterId || c.characterId === characterId)

/** 牌组 = 基础牌两份 + 已解锁的牌。解锁的牌最多带八张，牌堆不至于被稀释。
 *  专属牌只归本人物；通用牌按朝代放行。 */
export function deckFor(characterId: string, collection: string[], dynastyId = 'han') {
  const owned = new Set(collection)
  const extra = playCards.filter((c) => {
    if (c.basic) return false
    if (!owned.has(c.id)) return false
    if (c.characterId) return c.characterId === characterId
    const limit = c.dynasty ?? 'all'
    return limit === 'all' || limit === dynastyId
  })
  return [...basicDeck(), ...extra.slice(0, 8)]
}

export function shuffle<T>(list: T[]): T[] {
  const next = [...list]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

/* ── 记忆卡 ── */

export type MemoryCard = {
  id: string
  eventId: string
  eventName: string
  era: string
  year: number
  characterId: string
  characterName: string
  dynastyName: string
  choiceTitle: string
  isHistorical: boolean
  historyChoice: string
  historyResult: string
  analysis: string
  grade: Grade
  /** 掌握度 0-100 */
  mastery: number
  createdAt: string
  nextReview: string
}

export const gradeTone: Record<Grade, string> = {
  上策: 'text-gold border-gold/60',
  中策: 'text-ink/70 border-ink/25',
  下策: 'text-rust border-rust/50',
}

export const gradeBonusText: Record<Grade, string> = {
  上策: '收益 +50%，损耗 −40%',
  中策: '按原值结算',
  下策: '收益 −20%，损耗 +30%',
}

/** 卡牌打出的最终结算倍率 */
export function gradeFactor(grade: Grade) {
  if (grade === '上策') return { gain: 1.5, loss: 0.6 }
  if (grade === '下策') return { gain: 0.8, loss: 1.3 }
  return { gain: 1, loss: 1 }
}

/** 牌的定位（给牌库分组用） */
export const kindOrder: CardKind[] = ['attack', 'dodge', 'heal', 'special']
