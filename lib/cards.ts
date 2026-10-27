import type { Effects } from './game-data'
import type { IntentKind } from './duel'

/* ─────────────────────────────────────────────
   卡牌系统
   需求文档 3.1.3：类型 / 稀有度 / 消耗 / 效果 / 标签 / 年代 / 人物 / 考纲
   本作用三类可打出的卡（策略 · 资源 · 关系）+ 记忆卡（不可打出，只作收录）
   ───────────────────────────────────────────── */

export type CardRarity = 'common' | 'rare' | 'epic'
export type CardType = '策略' | '资源' | '关系'
export type CardDomain = '政治' | '军事' | '经济' | '文化' | '外交'
export type Grade = '上策' | '中策' | '下策'

/** 通用牌的适用朝代。制度性的牌只在一个朝代讲得通，不能跨代乱用。 */
export type CardDynasty = 'han' | 'tang' | 'song' | 'all'

export type PlayCard = {
  id: string
  name: string
  type: CardType
  domain: CardDomain
  rarity: CardRarity
  /** 心力消耗 */
  cost: number
  /** 推进局势 */
  momentum: number
  effects?: Effects
  /** 效果说明 */
  text: string
  /** 史识解析 —— 与教材知识点对齐 */
  lore: string
  era: string
  /** 通用牌限定的朝代；缺省为通代可用 */
  dynasty?: CardDynasty
  /** 专属人物；缺省为通用牌 */
  characterId?: string
  /** 初始就在牌组里 */
  starter?: boolean
  /** 额外抽牌 */
  draw?: number

  /* ── 对局用的两件东西 ──
     牌不再是「把某一维国力推高一点」，而是「这一手怎么使」。
     power 是它能给对手的气力造成多少伤害，
     counters 是它能化解哪几类意图。
     克上了意图，这一手只伤一半 —— 顾了防守就顾不上杀。 */
  power?: number
  counters?: IntentKind[]
}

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

/* ── 通用牌 ──
   通用牌以前是「通代」混用：李世民手里能打出汉代的察举、曹魏的屯田，
   南宋岳飞也在打西汉的常平仓 —— 制度类的牌跨代就讲不通了。
   现在按朝代拆开：制度牌只归本朝，只有真正跨代的战法、朝议、用间才留作 all。 */

const hanCards: PlayCard[] = [
  {
    id: 'chaju',
    name: '察举贤良',
    type: '策略',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { weiwang: 3 },
    text: '令郡国举孝廉、茂才入朝，威望 +3。',
    lore: '汉代选官以察举为主，孝廉重德行、茂才重才学。武帝后又有太学与考试，选官渐次制度化。',
    era: '西汉',
    dynasty: 'han',
    starter: true,
  },
  {
    id: 'qingyao',
    name: '轻徭薄赋',
    type: '策略',
    domain: '经济',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { minxin: 4 },
    text: '减田租、省力役，民心 +4。',
    lore: '汉初田租「十五税一」，文帝时减为「三十税一」，并一度全免田租，是「文景之治」的家底。',
    era: '西汉',
    dynasty: 'han',
    starter: true,
  },
  {
    id: 'kaicang',
    name: '开仓赈济',
    type: '资源',
    domain: '经济',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { minxin: 3, guoku: -2 },
    text: '发常平仓粟赈饥，民心 +3、国库 −2。',
    lore: '常平仓立于西汉，宣帝时耿寿昌奏设：谷贱时买入、谷贵时卖出，用以平抑粮价、备荒赈灾。',
    era: '西汉',
    dynasty: 'han',
    starter: true,
  },
  {
    id: 'tuntian',
    name: '募民实边',
    type: '资源',
    domain: '经济',
    rarity: 'rare',
    cost: 2,
    momentum: 4,
    effects: { guoku: 4, junli: 2 },
    text: '募民徙塞下，且耕且守，国库 +4、军力 +2。',
    lore: '晁错上《守边劝农疏》，主张募民徙塞、家室相保；赵充国后来在金城屯田，以耕养战、省转输之费。',
    era: '西汉',
    dynasty: 'han',
    starter: true,
  },
]

const tangCards: PlayCard[] = [
  {
    id: 'keju',
    name: '科举取士',
    type: '策略',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { weiwang: 3, minxin: 1 },
    text: '开进士科，取天下寒俊，威望 +3、民心 +1。',
    lore: '唐代科举以进士、明经两科为主，进士尤重诗赋。「天下英雄入吾彀中」正是太宗对新科进士的感叹。',
    era: '唐',
    dynasty: 'tang',
    starter: true,
  },
  {
    id: 'fubing',
    name: '府兵番上',
    type: '策略',
    domain: '军事',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { junli: 3, guoku: 1 },
    text: '点府兵轮番宿卫，兵农合一，军力 +3、国库 +1。',
    lore: '唐初行府兵制，折冲府统兵，平时务农、番上宿卫，兵器粮糗自备，故朝廷养兵之费极省。',
    era: '唐',
    dynasty: 'tang',
    starter: true,
  },
  {
    id: 'zuyongdiao',
    name: '租庸调法',
    type: '资源',
    domain: '经济',
    rarity: 'rare',
    cost: 2,
    momentum: 3,
    effects: { guoku: 4, minxin: 2 },
    text: '定租庸调，有田则有租、有身则有庸，国库 +4、民心 +2。',
    lore: '唐初以均田制为底，行租庸调：租纳粟、调纳绢、庸代役。以绢代役，使农民不必弃农从役。',
    era: '唐',
    dynasty: 'tang',
    starter: true,
  },
  {
    id: 'fengshi',
    name: '封事上达',
    type: '关系',
    domain: '政治',
    rarity: 'common',
    cost: 0,
    momentum: 1,
    effects: { weiwang: 1, minxin: 1 },
    text: '许百官密封言事，直达御前，威望 +1、民心 +1。',
    lore: '唐制有「封事」，臣下奏疏可囊封上呈，不经中书门下。武则天又置铜匦四匦，广开言路，也开了告密之门。',
    era: '唐',
    dynasty: 'tang',
    starter: true,
  },
]

const songCards: PlayCard[] = [
  {
    id: 'tainjian',
    name: '台谏风闻',
    type: '策略',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { weiwang: 3, junli: -1 },
    text: '许台谏风闻言事，威望 +3、军力 −1。',
    lore: '宋制台谏合一，御史与谏官皆可「风闻言事」，不必有实据。士大夫借此制约相权，也常演成党争。',
    era: '北宋',
    dynasty: 'song',
    starter: true,
  },
  {
    id: 'mubing',
    name: '募兵养禁军',
    type: '资源',
    domain: '军事',
    rarity: 'rare',
    cost: 2,
    momentum: 4,
    effects: { junli: 5, guoku: -4 },
    text: '募饥民为兵，强干弱枝，军力 +5、国库 −4。',
    lore: '宋以募兵代府兵，灾年招流民入伍以防民变。禁军百万而战力不振，「冗兵」遂为三冗之首。',
    era: '北宋',
    dynasty: 'song',
    starter: true,
  },
  {
    id: 'jiaozi',
    name: '交子通商',
    type: '资源',
    domain: '经济',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { guoku: 3, minxin: 1 },
    text: '行交子、通榷场，国库 +3、民心 +1。',
    lore: '交子起于北宋成都商人之私券，后由官设交子务发行，是世界最早的纸币。宋代商税与海外市舶之利，远超汉唐。',
    era: '北宋',
    dynasty: 'song',
    starter: true,
  },
  {
    id: 'shuyuan',
    name: '书院讲学',
    type: '策略',
    domain: '文化',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { minxin: 3, weiwang: 1 },
    text: '兴书院、立学规，民心 +3、威望 +1。',
    lore: '宋初四大书院并起，讲学与科举并行。理学由此养成，士人「为天地立心」的自许亦自此始。',
    era: '北宋',
    dynasty: 'song',
    starter: true,
  },
]

/** 真正的跨代牌：战法、朝议、用间，三代皆通 */
const commonCards: PlayCard[] = [
  {
    id: 'zhengjun',
    name: '整军经武',
    type: '策略',
    domain: '军事',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { junli: 3 },
    text: '校阅部曲、修缮甲兵，军力 +3。',
    lore: '「整军经武」出自《左传》，指整顿军队、经营武备，是先秦以来治军的常法。',
    era: '通代',
    starter: true,
  },
  {
    id: 'tingyi',
    name: '廷议公论',
    type: '策略',
    domain: '政治',
    rarity: 'common',
    cost: 0,
    momentum: 1,
    draw: 1,
    text: '召集群臣廷议，抽 1 张牌。',
    lore: '廷议是秦汉以降的朝议制度，重大政令多经公卿集议，既是决策程序，也是责任分担。',
    era: '通代',
    starter: true,
  },
  {
    id: 'yongjian',
    name: '遣间用谍',
    type: '关系',
    domain: '外交',
    rarity: 'rare',
    cost: 1,
    momentum: 3,
    effects: { guoku: -2 },
    text: '厚币结敌之近臣，国库 −2。',
    lore: '《孙子兵法·用间》分「因间、内间、反间、死间、生间」五类，强调先知敌情者胜。',
    era: '先秦',
    starter: true,
  },
]

const generalCards: PlayCard[] = [
  ...hanCards,
  ...tangCards,
  ...songCards,
  ...commonCards,
]

/* ── 专属牌：随人物与事件推进逐步收录 ── */

const characterCards: PlayCard[] = [
  /* 李世民 */
  {
    id: 'tiance',
    name: '天策开府',
    type: '策略',
    domain: '军事',
    rarity: 'rare',
    cost: 2,
    momentum: 4,
    effects: { junli: 3 },
    text: '开天策府，自置官属，军力 +3。',
    lore: '天策上将府设于武德四年，李世民可自行辟署僚属，形成独立于朝廷的军政班底。',
    era: '唐',
    characterId: 'taizong',
  },
  {
    id: 'najian',
    name: '纳谏如流',
    type: '策略',
    domain: '政治',
    rarity: 'epic',
    cost: 1,
    momentum: 3,
    effects: { minxin: 3, weiwang: 2 },
    text: '屈己从谏，民心 +3、威望 +2。',
    lore: '「以铜为镜，可以正衣冠；以古为镜，可以知兴替；以人为镜，可以明得失。」——唐太宗悼魏征语。',
    era: '唐',
    characterId: 'taizong',
  },
  {
    id: 'weishui',
    name: '渭水却敌',
    type: '关系',
    domain: '外交',
    rarity: 'rare',
    cost: 2,
    momentum: 3,
    effects: { weiwang: 4, guoku: -3 },
    text: '轻骑临渭水，与颉利隔水而语，威望 +4、国库 −3。',
    lore: '武德九年，突厥兵临渭水便桥，李世民亲出、疑兵示强，结盟而退，史称「渭水之盟」。',
    era: '唐',
    characterId: 'taizong',
  },
  {
    id: 'fanjian',
    name: '犯颜直谏',
    type: '策略',
    domain: '政治',
    rarity: 'epic',
    cost: 1,
    momentum: 3,
    effects: { weiwang: 2, minxin: 2 },
    text: '面折廷争，威望 +2、民心 +2。',
    lore: '魏征前后陈谏二百余事，多不留情面。太宗曾怒称「会须杀此田舍翁」，终以国事为重。',
    era: '唐',
    characterId: 'weizheng',
  },
  {
    id: 'shisi',
    name: '十思之疏',
    type: '策略',
    domain: '政治',
    rarity: 'rare',
    cost: 2,
    momentum: 4,
    effects: { minxin: 4 },
    text: '上《谏太宗十思疏》，民心 +4。',
    lore: '「求木之长者，必固其根本；欲流之远者，必浚其泉源。」《十思疏》是唐代政论文名篇。',
    era: '唐',
    characterId: 'weizheng',
  },
  {
    id: 'qixi',
    name: '奇袭阴山',
    type: '策略',
    domain: '军事',
    rarity: 'epic',
    cost: 2,
    momentum: 5,
    effects: { junli: 2 },
    text: '夜袭阴山，破颉利牙帐，军力 +2。',
    lore: '贞观四年，李靖率轻骑冒雪奇袭阴山，俘颉利可汗，东突厥亡，唐之北疆由此安定。',
    era: '唐',
    characterId: 'lijing',
  },
  {
    id: 'liuhua',
    name: '六花布阵',
    type: '策略',
    domain: '军事',
    rarity: 'rare',
    cost: 1,
    momentum: 3,
    effects: { junli: 3 },
    text: '以六花阵练兵，军力 +3。',
    lore: '李靖据诸葛亮八阵法创「六花阵」，强调队形分合与骑兵协同，著有《卫公兵法》。',
    era: '唐',
    characterId: 'lijing',
  },

  /* 刘彻 */
  {
    id: 'tuien',
    name: '推恩分封',
    type: '策略',
    domain: '政治',
    rarity: 'epic',
    cost: 2,
    momentum: 5,
    effects: { weiwang: 4, minxin: 2 },
    text: '令诸侯分地于子弟，威望 +4、民心 +2。',
    lore: '主父偃献策，元朔二年颁「推恩令」：诸侯王死后封地分给诸子，王国自析，中央不战而削藩。',
    era: '西汉',
    characterId: 'wudi',
  },
  {
    id: 'yantie',
    name: '盐铁官营',
    type: '资源',
    domain: '经济',
    rarity: 'rare',
    cost: 2,
    momentum: 3,
    effects: { guoku: 6, minxin: -3 },
    text: '收盐铁之利归官，国库 +6、民心 −3。',
    lore: '桑弘羊推行盐铁专卖、均输平准，支撑对匈奴战争；昭帝时「盐铁会议」对此激烈争论。',
    era: '西汉',
    characterId: 'wudi',
  },
  {
    id: 'baichu',
    name: '罢黜百家',
    type: '策略',
    domain: '文化',
    rarity: 'rare',
    cost: 1,
    momentum: 3,
    effects: { weiwang: 2, minxin: -2 },
    text: '独尊儒术，立五经博士，威望 +2、民心 −2。',
    lore: '董仲舒对策「诸不在六艺之科、孔子之术者，皆绝其道」，儒学由此成为官方意识形态。',
    era: '西汉',
    characterId: 'wudi',
  },
  {
    id: 'cheqi',
    name: '车骑突阵',
    type: '策略',
    domain: '军事',
    rarity: 'epic',
    cost: 2,
    momentum: 5,
    effects: { junli: 3 },
    text: '率车骑直捣龙城，军力 +3。',
    lore: '元光六年，卫青出上谷至龙城，为汉匈战争以来首次深入匈奴腹地的胜利。',
    era: '西汉',
    characterId: 'weiqing',
  },
  {
    id: 'hetao',
    name: '河南之战',
    type: '策略',
    domain: '军事',
    rarity: 'rare',
    cost: 2,
    momentum: 4,
    effects: { junli: 3, guoku: -2 },
    text: '迂回取河南地，军力 +3、国库 −2。',
    lore: '元朔二年，卫青取河南地（河套），汉设朔方郡，关中北面防线前推数百里。',
    era: '西汉',
    characterId: 'weiqing',
  },
  {
    id: 'bingbi',
    name: '秉笔直书',
    type: '策略',
    domain: '文化',
    rarity: 'epic',
    cost: 1,
    momentum: 3,
    effects: { weiwang: 2 },
    text: '据事直书，不虚美、不隐恶，威望 +2。',
    lore: '「究天人之际，通古今之变，成一家之言。」《史记》开创纪传体通史，为二十四史之首。',
    era: '西汉',
    characterId: 'simaqian',
  },
  {
    id: 'fangyi',
    name: '走访遗老',
    type: '关系',
    domain: '文化',
    rarity: 'common',
    cost: 0,
    momentum: 2,
    draw: 1,
    text: '遍访故老、网罗旧闻，抽 1 张牌。',
    lore: '司马迁二十岁南游江淮、上会稽、窥九疑，实地考察古迹，是其史料来源之一。',
    era: '西汉',
    characterId: 'simaqian',
  },

  /* 赵祯 */
  {
    id: 'gongzhi',
    name: '与士共治',
    type: '策略',
    domain: '政治',
    rarity: 'epic',
    cost: 2,
    momentum: 4,
    effects: { weiwang: 3, minxin: 2 },
    text: '优礼台谏、广开言路，威望 +3、民心 +2。',
    lore: '宋仁宗朝台谏力量极盛，士大夫「共治天下」的政治自觉在此期形成。',
    era: '北宋',
    characterId: 'renzong',
  },
  {
    id: 'qingli',
    name: '庆历新政',
    type: '策略',
    domain: '政治',
    rarity: 'rare',
    cost: 2,
    momentum: 3,
    effects: { guoku: 3, weiwang: -2 },
    text: '范仲淹十事疏，国库 +3、威望 −2。',
    lore: '庆历三年，范仲淹上《答手诏条陈十事》，行明黜陟、抑侥幸、精贡举，旋因反对而罢。',
    era: '北宋',
    characterId: 'renzong',
  },
  {
    id: 'kuanren',
    name: '宽仁之政',
    type: '策略',
    domain: '政治',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { minxin: 3 },
    text: '省刑罚、薄税敛，民心 +3。',
    lore: '仁宗在位四十二年，史称「为人君，止于仁」，其崩时辽道宗亦为之恸哭。',
    era: '北宋',
    characterId: 'renzong',
  },
  {
    id: 'fengya',
    name: '诗词唱和',
    type: '策略',
    domain: '文化',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { weiwang: 2 },
    text: '与门人唱和，一时纸贵，威望 +2。',
    lore: '苏轼为宋诗「苏黄」、宋词豪放一派的开创者，其交游圈层本身就是文化网络。',
    era: '北宋',
    characterId: 'sushi',
  },
  {
    id: 'zhishui',
    name: '筑堤治水',
    type: '策略',
    domain: '经济',
    rarity: 'rare',
    cost: 2,
    momentum: 4,
    effects: { minxin: 4 },
    text: '筑苏堤、浚西湖，民心 +4。',
    lore: '元祐年间苏轼知杭州，浚西湖、以葑泥筑堤，即今「苏堤」，兼顾水利与交通。',
    era: '北宋',
    characterId: 'sushi',
  },
  {
    id: 'dongpo',
    name: '东坡耕读',
    type: '资源',
    domain: '经济',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { guoku: 2, minxin: 2 },
    text: '躬耕东坡，自号居士，国库 +2、民心 +2。',
    lore: '乌台诗案后苏轼贬黄州，于城东坡地躬耕，自号「东坡居士」，写下《赤壁赋》。',
    era: '北宋',
    characterId: 'sushi',
  },
  {
    id: 'lianhe',
    name: '连结河朔',
    type: '关系',
    domain: '军事',
    rarity: 'rare',
    cost: 1,
    momentum: 3,
    effects: { junli: 2 },
    text: '联络河北义军，前后夹击，军力 +2。',
    lore: '岳飞主张联合河北、河东抗金义军，形成「连结河朔」之策，以民兵扰敌后方。',
    era: '南宋',
    characterId: 'yuefei',
  },
  {
    id: 'yancheng',
    name: '郾城大捷',
    type: '策略',
    domain: '军事',
    rarity: 'epic',
    cost: 2,
    momentum: 5,
    effects: { junli: 4 },
    text: '以步制骑，大破拐子马，军力 +4。',
    lore: '绍兴十年郾城之战，岳家军以麻扎刀、提刀入阵，破金军「拐子马」，金人叹「撼山易，撼岳家军难」。',
    era: '南宋',
    characterId: 'yuefei',
  },
  {
    id: 'yuejiajun',
    name: '冻死不拆屋',
    type: '策略',
    domain: '军事',
    rarity: 'common',
    cost: 1,
    momentum: 2,
    effects: { junli: 2, minxin: 2 },
    text: '严明军纪，秋毫无犯，军力 +2、民心 +2。',
    lore: '「冻死不拆屋，饿死不掳掠」是岳家军的军纪，也是其获得民间支持的根本。',
    era: '南宋',
    characterId: 'yuefei',
  },

  /* 李白 */
  {
    id: 'qingping',
    name: '清平调',
    type: '策略',
    domain: '文化',
    rarity: 'epic',
    cost: 1,
    momentum: 4,
    effects: { minxin: 3, weiwang: 2 },
    text: '名花倾国，一挥而就，民心 +3、威望 +2。',
    lore: '「云想衣裳花想容，春风拂槛露华浓。」天宝元年沉香亭赏牡丹，李白醉中奉命作《清平调》三首，一时传遍长安。',
    era: '唐',
    characterId: 'libai',
  },
  {
    id: 'tuoxue',
    name: '力士脱靴',
    type: '关系',
    domain: '政治',
    rarity: 'epic',
    cost: 1,
    momentum: 3,
    effects: { weiwang: 4, minxin: -2 },
    text: '以狂折贵，士林称快，威望 +4、民心 −2。',
    lore: '相传李白醉中令高力士为己脱靴。力士深以为耻，后借《清平调》「飞燕」之句进谗，李白遂见疏于玄宗。',
    era: '唐',
    characterId: 'libai',
  },
  {
    id: 'zhangjian',
    name: '仗剑去国',
    type: '策略',
    domain: '军事',
    rarity: 'rare',
    cost: 2,
    momentum: 5,
    effects: { junli: 2, weiwang: 2 },
    text: '「十五好剑术，遍干诸侯」，军力 +2、威望 +2。',
    lore: '李白《与韩荆州书》自陈：「十五好剑术，遍干诸侯；三十成文章，历抵卿相。」他的自我期许从来不只是诗人。',
    era: '唐',
    characterId: 'libai',
  },
  /* 杜甫 */
  {
    id: 'chunwangshi',
    name: '春望',
    type: '策略',
    domain: '文化',
    rarity: 'epic',
    cost: 1,
    momentum: 4,
    effects: { minxin: 4, weiwang: 1 },
    text: '「国破山河在」，记一代人的痛，民心 +4。',
    lore: '至德二载春，杜甫陷贼长安，作《春望》：「国破山河在，城春草木深。感时花溅泪，恨别鸟惊心。」',
    era: '唐',
    characterId: 'dufu',
  },
  {
    id: 'sanli',
    name: '三吏三别',
    type: '策略',
    domain: '文化',
    rarity: 'epic',
    cost: 2,
    momentum: 6,
    effects: { minxin: 5, guoku: -2 },
    text: '写尽征戍之苦，民心 +5、国库 −2。',
    lore: '《新安吏》《石壕吏》《潼关吏》与《新婚别》《垂老别》《无家别》，写的是官府征兵、百姓送死，杜甫一路看着，一路记下。',
    era: '唐',
    characterId: 'dufu',
  },
  {
    id: 'guangsha',
    name: '广厦之愿',
    type: '资源',
    domain: '经济',
    rarity: 'rare',
    cost: 2,
    momentum: 4,
    effects: { minxin: 3, guoku: -1 },
    text: '「大庇天下寒士」，民心 +3、国库 −1。',
    lore: '「安得广厦千万间，大庇天下寒士俱欢颜，风雨不动安如山。」上元二年茅屋为秋风所破时所作。',
    era: '唐',
    characterId: 'dufu',
  },
]

/* ── 对局的战力与克属 ──
   牌的定位由两件事决定，缺一不可：
     · power：这一手能伤他多少气力
     · counters：能化解哪几类意图（冲阵/断粮/进谗/结党/煽动/固守）

   单克制的牌伤得狠，双克制的牌伤得轻 —— 灵活是要付代价的。
   否则「哪张都克」的牌会变成唯一正解，其余牌全成废纸。

   克制关系的依据是牌意，不是数值：
     军事牌正面硬撼冲阵、经济牌管后勤所以克断粮、
     政治牌克进谗与结党、文化牌安人心所以克煽动。
     只有用间与奇袭能破固守 —— 敌人缩进壳里，正兵是砸不开的。 */
const duelStats: Record<string, { power: number; counters: IntentKind[] }> = {
  /* 汉 */
  chaju: { power: 6, counters: ['进谗'] },
  qingyao: { power: 6, counters: ['断粮'] },
  kaicang: { power: 6, counters: ['煽动'] },
  tuntian: { power: 10, counters: ['断粮'] },
  /* 唐 */
  keju: { power: 6, counters: ['结党'] },
  fubing: { power: 6, counters: ['冲阵'] },
  zuyongdiao: { power: 10, counters: ['断粮'] },
  fengshi: { power: 3, counters: ['进谗'] },
  /* 宋 */
  taijian: { power: 4, counters: ['进谗', '结党'] },
  mubing: { power: 10, counters: ['冲阵'] },
  jiaozi: { power: 6, counters: ['断粮'] },
  shuyuan: { power: 6, counters: ['煽动'] },
  /* 通代 */
  zhengjun: { power: 6, counters: ['冲阵'] },
  tingyi: { power: 2, counters: ['进谗', '结党'] },
  yongjian: { power: 4, counters: ['结党', '固守'] },
  /* 李世民 */
  tiance: { power: 11, counters: ['冲阵'] },
  najian: { power: 7, counters: ['进谗'] },
  weishui: { power: 8, counters: ['冲阵', '进谗'] },
  /* 魏征 */
  fanjian: { power: 7, counters: ['进谗'] },
  shisi: { power: 8, counters: ['进谗', '煽动'] },
  /* 李靖 */
  qixi: { power: 8, counters: ['冲阵', '固守'] },
  liuhua: { power: 6, counters: ['冲阵'] },
  /* 刘彻 */
  tuien: { power: 11, counters: ['结党'] },
  yantie: { power: 10, counters: ['断粮'] },
  baichu: { power: 4, counters: ['煽动', '进谗'] },
  /* 卫青 */
  cheqi: { power: 11, counters: ['冲阵'] },
  hetao: { power: 10, counters: ['冲阵'] },
  /* 司马迁 */
  bingbi: { power: 7, counters: ['进谗'] },
  fangyi: { power: 3, counters: ['煽动'] },
  /* 赵祯 */
  gongzhi: { power: 7, counters: ['结党', '进谗'] },
  qingli: { power: 10, counters: ['结党'] },
  kuanren: { power: 6, counters: ['煽动'] },
  /* 苏轼 */
  fengya: { power: 6, counters: ['煽动'] },
  zhishui: { power: 8, counters: ['断粮', '煽动'] },
  dongpo: { power: 6, counters: ['断粮'] },
  /* 岳飞 */
  lianhe: { power: 6, counters: ['结党'] },
  yancheng: { power: 12, counters: ['冲阵'] },
  yuejiajun: { power: 4, counters: ['煽动', '冲阵'] },
  /* 李白 —— 以名动人，伤不算重，但克得住谗与党 */
  qingping: { power: 7, counters: ['煽动'] },
  tuoxue: { power: 6, counters: ['进谗', '结党'] },
  zhangjian: { power: 9, counters: ['冲阵'] },
  /* 杜甫 —— 写民间疾苦，克煽动与断粮，伤轻 */
  chunwangshi: { power: 5, counters: ['煽动'] },
  sanli: { power: 6, counters: ['煽动', '断粮'] },
  guangsha: { power: 4, counters: ['断粮'] },
}

export const playCards: PlayCard[] = [...generalCards, ...characterCards].map((card) => {
  const stats = duelStats[card.id]
  return {
    ...card,
    power: stats?.power ?? Math.max(3, card.cost * 4),
    counters: stats?.counters ?? [],
  }
})

export const cardById = (id: string) => playCards.find((c) => c.id === id)

/** 通用牌 + 每个人物的标志牌，构成初始牌组 */
export const starterCardIds = Array.from(
  new Set([
    ...playCards.filter((c) => c.starter).map((c) => c.id),
    'tiance',
    'fanjian',
    'qixi',
    'tuien',
    'cheqi',
    'bingbi',
    'gongzhi',
    'fengya',
    'lianhe',
  ]),
)

export const cardsOfCharacter = (characterId: string) =>
  playCards.filter((c) => !c.characterId || c.characterId === characterId)

/** 该人物牌组：本朝通用牌 + 已收录的专属牌 */
export function deckFor(characterId: string, collection: string[], dynastyId = 'han') {
  const owned = new Set(collection)
  return playCards.filter((c) => {
    if (c.characterId) return c.characterId === characterId && owned.has(c.id)
    const limit = c.dynasty ?? 'all'
    return limit === 'all' || limit === dynastyId
  })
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

export const cardTypeTone: Record<CardType, string> = {
  策略: 'bg-primary/10 text-primary border-primary/30',
  资源: 'bg-gold/15 text-ink border-gold/60',
  关系: 'bg-ink/10 text-ink/70 border-ink/20',
}

/** 卡牌打出的最终结算倍率 */
export function gradeFactor(grade: Grade) {
  if (grade === '上策') return { gain: 1.5, loss: 0.6 }
  if (grade === '下策') return { gain: 0.8, loss: 1.3 }
  return { gain: 1, loss: 1 }
}
