/* ── 开场剧情 ──
   问题：点进一则事件，直接就是「局势 0 / 14」和一手牌，
   玩家不知道自己在替谁办事、对面是谁、为什么非得此刻作决定。

   这一层在「择事」与「出牌」之间补一段过场：
   一张立绘、一段对白、逐句点击推进，最后一句把矛盾推到案上，
   然后再落牌。牌还是那些牌，但每一张都有了对手。

   写法上守两条：
   1. 一人一句，不超过两行 —— 立绘在左、字在中，长了读不动
   2. 最后一定落在「钱 / 兵 / 人心只能先顾一头」这类具体处境上，
      不做总结陈词，因为接下来要玩家自己判 */

export type Npc = {
  id: string
  name: string
  /** 名条下的小字：官职或身份 */
  title: string
  /** 没有立绘的配角留空 —— 过场会退成主角的立绘压暗，不硬凑一张错的脸 */
  portrait?: string
}

export const npcs: Record<string, Npc> = {
  /* 唐 */
  yuchijingde: {
    id: 'yuchijingde',
    name: '尉迟敬德',
    title: '秦王府左二副护军',
    portrait: '/images/npcs/yuchijingde.jpg',
  },
  xielikehan: { id: 'xielikehan', name: '颉利可汗', title: '东突厥可汗', portrait: '/images/npcs/xielikehan.jpg' },
  fangxuanling: { id: 'fangxuanling', name: '房玄龄', title: '中书令', portrait: '/images/npcs/fangxuanling.jpg' },
  zhangshunhou: {
    id: 'zhangshunhou',
    name: '长孙皇后',
    title: '文德皇后',
    portrait: '/images/npcs/zhangshunhou.jpg',
  },
  lishimin: { id: 'lishimin', name: '李世民', title: '大唐天子', portrait: '/images/characters/taizong.jpg' },
  liyuan: {
    id: 'liyuan',
    name: '李渊',
    title: '太原留守 · 唐国公',
    portrait: '/images/npcs/liyuan.jpg',
  },
  peiji: { id: 'peiji', name: '裴寂', title: '晋阳宫监', portrait: '/images/npcs/peiji.jpg' },
  jiancheng: {
    id: 'jiancheng',
    name: '李建成',
    title: '皇太子',
    portrait: '/images/npcs/lijiancheng.jpg',
  },
  lixiaogong: {
    id: 'lixiaogong',
    name: '李孝恭',
    title: '赵郡王 · 夔州总管',
    portrait: '/images/npcs/lixiaogong.jpg',
  },
  lizhi: { id: 'lizhi', name: '李治', title: '皇太子', portrait: '/images/npcs/lizhi.jpg' },
  sudinfang: { id: 'sudinfang', name: '苏定方', title: '前锋总管', portrait: '/images/npcs/sudinfang.jpg' },
  gaolishi: {
    id: 'gaolishi',
    name: '高力士',
    title: '骠骑大将军 · 内侍省',
    portrait: '/images/npcs/gaolishi.jpg',
  },
  gaoshi: { id: 'gaoshi', name: '高适', title: '淮南节度使', portrait: '/images/npcs/gaoshi.jpg' },
  lilinpu: { id: 'lilinpu', name: '李林甫', title: '中书令', portrait: '/images/npcs/lilinpu.jpg' },
  anlushan: { id: 'anlushan', name: '安禄山', title: '范阳节度使', portrait: '/images/npcs/anlushan.jpg' },
}

/** who: 'narrator' 旁白 / 'self' 玩家所扮之人 / 其余为 npcs 的键 */
export type DialogueLine = {
  who: 'narrator' | 'self' | string
  text: string
}

export const intros: Record<string, DialogueLine[]> = {

  /* ── 唐 · 李世民 ── */
  qibing: [
    { who: 'narrator', text: '大业十三年五月，太原留守府后堂。灯点到三更，案上摊着一份江都来的诏书，墨还是新的。' },
    { who: 'liyuan', text: '起兵是反。不起兵，刘武周打过来，也是死。你说哪一条路能活。' },
    { who: 'peiji', text: '世民已与刘文静议过了。晋阳宫的粮，够三万人吃半年。' },
    { who: 'self', text: '父亲若肯举义，儿愿为先锋。关中空虚，一月可至长安。' },
    { who: 'liyuan', text: '……要做就做干净。别叫人抓住把柄。' },
    { who: 'narrator', text: '府外还有两个副留守，是炀帝派来盯着你们的。今夜之后，他们就要写一封信去江都。' },
  ],
  xuanwu: [
    { who: 'narrator', text: '武德九年六月，秦王府。天未亮，甲士已披挂。' },
    { who: 'yuchijingde', text: '大王，太子与齐王今日就要动手。再等，先落地的是我们的人头。' },
    { who: 'self', text: '兄弟相残，史笔如刀。' },
    { who: 'yuchijingde', text: '史笔写的是活人。死人没有史笔。' },
    { who: 'narrator', text: '玄武门下只容一队人过。谁先到，谁写这段史。' },
  ],
  weishui: [
    { who: 'narrator', text: '武德九年，渭水便桥。突厥十余万骑压境，长安城内兵力空虚。' },
    { who: 'xielikehan', text: '天可汗的位子还没坐热吧？我带十万骑来贺。' },
    { who: 'self', text: '可汗远来，长安的酒还够。' },
    { who: 'xielikehan', text: '我不要酒。我要你身后这座城，和你一句答不答应。' },
    { who: 'narrator', text: '隔水相望，马刀在雾里泛白。今日要让对方看见的，是兵，还是胆？' },
  ],
  zhenguan: [
    { who: 'narrator', text: '贞观元年，太极殿。新朝初立，第一件大事就吵了半月。' },
    { who: 'fangxuanling', text: '陛下，周以封建享国八百年，秦以郡县二世而亡。宗室不屏藩，天下有变，谁为陛下守？' },
    { who: 'self', text: '周之亡，也亡在诸侯。卿要的是藩屏，还是又一个七国？' },
    { who: 'fangxuanling', text: '臣要的是，陛下百年之后，这天下还姓李。' },
    { who: 'narrator', text: '烛火映着一张张犹疑的脸。分封还是郡县，定的是往后三百年的骨。' },
  ],

  difan: [
    { who: 'narrator', text: '贞观二十二年，含风殿。炭烧得很旺，手指还是不听使唤。案上摊着一本刚装订好的册子，墨没干透。' },
    { who: 'self', text: '治儿，你过来。这十二篇，是我这几十年攒下的。' },
    { who: 'lizhi', text: '父皇……儿臣怕读不懂。' },
    { who: 'self', text: '读不懂就再读。我不在了，没人给你讲第二遍。' },
    { who: 'narrator', text: '窗外下着雨。你忽然想起渭水那一天，也是这样的天气 —— 那天你只有六骑。' },
  ],

  /* ── 唐 · 魏征 ── */
  guitang: [
    { who: 'narrator', text: '武德四年，东宫书房。案上摞着山东送来的户籍，一页都没翻过。' },
    { who: 'jiancheng', text: '你在建德那里，替他想过怎么打我二弟么。' },
    { who: 'self', text: '想过。也写过。' },
    { who: 'jiancheng', text: '好。那我问你一句 —— 我这个太子，做得下去么。' },
    { who: 'narrator', text: '这句话问出来，东宫与秦王府之间就没有余地了。而你要在这两者之间，选一个说真话的对象。' },
  ],
  luoyang: [
    { who: 'narrator', text: '贞观四年，立政殿。诏书已下，十万民夫将赴洛阳。' },
    { who: 'zhangshunhou', text: '陛下今日朝会脸色不好。是魏卿又顶撞了？' },
    { who: 'self', text: '臣为宫外那三册名册而来 —— 上面写满了工匠的名字。' },
    { who: 'zhangshunhou', text: '我去说。有些话我说一句，比你在殿上说十句都管用。' },
    { who: 'narrator', text: '名册还在一册一册往上添。要不要让皇后出面是一件事，这件事成不成是另一件。' },
  ],
  shijian: [
    { who: 'narrator', text: '贞观十三年，弘文馆。天下太平十余年，你数出十条迹象。' },
    { who: 'lishimin', text: '魏征，朕近来真有不听谏之处？' },
    { who: 'self', text: '有。贞观之初，陛下恐人不言；如今悦人之从，不悦人之谏。' },
    { who: 'lishimin', text: '卿写这疏的时候，想过后果么？' },
    { who: 'self', text: '想过。臣还是写了。' },
  ],

  /* ── 唐 · 李靖 ── */
  pingxiao: [
    { who: 'narrator', text: '夔州，九月。江水涨了三丈，滩声整夜不停。八百艘战船排在江边，桅杆比岸上的树还密。' },
    { who: 'lixiaogong', text: '诸将都请等水退了再进。你呢。' },
    { who: 'self', text: '等水退了，萧铣的援兵也到了。今日顺流，三日可抵夷陵。' },
    { who: 'lixiaogong', text: '三千人打四十万。败了，江南就没有第二支兵了。' },
    { who: 'self', text: '所以不能败。' },
  ],
  yinshan: [
    { who: 'narrator', text: '贞观四年，阴山。雪夜，颉利遣使请降，牙帐无备。' },
    { who: 'sudinfang', text: '大总管，斥候回报，颉利帐前连鹿角都没立。给我二百骑，我摸进去。' },
    { who: 'self', text: '他是来请降的。杀了降人，朝廷怎么向天下交代？' },
    { who: 'sudinfang', text: '他请降是缓兵。今夜不取，明年还得再打一回。' },
    { who: 'narrator', text: '雪落无声。进，是奇功；不进，是万全。这道口令，得由你下。' },
  ],
  gongcheng: [
    { who: 'narrator', text: '贞观八年，李府。灭国之功，位极人臣。' },
    { who: 'lishimin', text: '药师，御史台有人说你权太重、门客众。朕不信，可朕不能不听。' },
    { who: 'self', text: '臣请退。' },
    { who: 'lishimin', text: '朕还没说要办你。' },
    { who: 'narrator', text: '等陛下真要办的时候，就晚了。撑得越久，退得越难看。' },
  ],

  /* ── 唐 · 李白 ── */
  hanlin: [
    { who: 'narrator', text: '天宝元年秋，兴庆宫沉香亭。牡丹盛开，乐师捧着金花笺候命。' },
    { who: 'gaolishi', text: '学士，陛下等着新词。酒醒三分，够不够写三首？' },
    { who: 'self', text: '酒不必醒。把靴子脱了，我坐着写。' },
    { who: 'gaolishi', text: '……学士脚下这块地，可不是你踩惯的。' },
    { who: 'narrator', text: '笺已铺开，殿里几十双眼睛看着。诗要写，靴要脱，一笔下去，往后十年就定了。' },
  ],
  yongwang: [
    { who: 'narrator', text: '至德二载，浔阳江上。永王舟师连樯百里，北岸的讨逆军旗号是高适。' },
    { who: 'gaoshi', text: '太白，你我在梁宋饮酒那年，谁说过要同游天下？' },
    { who: 'self', text: '高三十五，你也说过不仕。' },
    { who: 'gaoshi', text: '我仕了，你也仕了 —— 只是你仕错了人。' },
    { who: 'narrator', text: '江北鼓声一夜三通。渡过去见他，还是退回庐山，只有这一晚。' },
  ],
  yelang: [
    { who: 'narrator', text: '乾元二年，白帝城下。溯江一年，船中只剩半瓮酒、一箱诗稿。' },
    { who: 'self', text: '夜郎还有多远？' },
    { who: 'narrator', text: '无人答。峡里的风把帆吹得鼓起来，前面的水声越来越响。' },
    { who: 'self', text: '我这一生，写过的山都在身后了。' },
    { who: 'narrator', text: '赦书还没到。继续上行，还是就在这里停一夜 —— 得你自己定。' },
  ],

  /* ── 唐 · 杜甫 ── */
  changan: [
    { who: 'narrator', text: '天宝六载，中书省外。制举放榜，榜上无一人。' },
    { who: 'lilinpu', text: '野无遗贤，是圣朝的喜事。杜子美何故还在京中？' },
    { who: 'self', text: '宰相贺得早。天下士子，都还在门外。' },
    { who: 'lilinpu', text: '门外风大。回去添件衣裳。' },
    { who: 'narrator', text: '家中来信说幼子病了。投匦献赋的匣子就在宫门外，走过去要半个时辰。' },
  ],
  chunwang: [
    { who: 'narrator', text: '至德二载三月，长安。城头换了大燕的旗，坊市里贴着授官的榜。' },
    { who: 'anlushan', text: '听说你诗写得好。给我写一首，官就有了。' },
    { who: 'self', text: '我的诗，写的是这座城原来的样子。' },
    { who: 'anlushan', text: '城已经是我的了。诗，也可以是。' },
    { who: 'narrator', text: '城外就是凤翔行在，中间隔着胡骑的巡哨。今夜出城，还是明日受官。' },
  ],
  caotang: [
    { who: 'narrator', text: '上元二年秋，成都草堂。风卷走三重茅，雨脚如麻，屋漏无干处。' },
    { who: 'self', text: '南村的孩子抱走了茅草，我喊不住。' },
    { who: 'narrator', text: '案上还有半张纸，够写一首诗；米瓮里有半升米，够吃两日。' },
    { who: 'self', text: '娇儿恶卧踏里裂。这屋子，明日还得修。' },
    { who: 'narrator', text: '修屋要钱，写诗不换钱。天亮之前，得先决定哪一个。' },
  ],

}

/**
 * 会开口的幕僚 —— 对白里的 npc id 与 retainer id 不是同一套：
 * 尉迟敬德在对白里叫 yuchijingde，在名臣档里叫 yuchigong。
 * 只登记这几个人：其余 npc 不是「招不招得来」的问题，是史料里的人。
 */
const SPEAKER_RETAINER: Record<string, string> = {
  yuchijingde: 'yuchigong',
  fangxuanling: 'fangxuanling',
}

/**
 * 这一则的开场对白。
 *
 * 幕府里没有的人，不该在戏里开口 —— 原来无论招不招，尉迟敬德都会在
 * 玄武门前劝你动手，房玄龄都会在贞观朝会上替分封说话，
 * 于是「求贤」那一页就成了纯装饰。现在按名册过滤：
 * 人不在，他的台词整段拿掉，原位补一句旁白，让玩家听见那个空位。
 */
export function introOf(eventId: string, roster: string[] = []): DialogueLine[] {
  const lines = intros[eventId] ?? []
  if (!lines.some((l) => SPEAKER_RETAINER[l.who])) return lines

  const kept: DialogueLine[] = []
  const absent: string[] = []
  let gap = -1
  for (const line of lines) {
    const need = SPEAKER_RETAINER[line.who]
    if (need && !roster.includes(need)) {
      if (gap < 0) gap = kept.length
      const name = npcs[line.who]?.name ?? ''
      if (name && !absent.includes(name)) absent.push(name)
      continue
    }
    kept.push(line)
  }
  if (absent.length === 0) return kept

  /* 补一句旁白，落在原本该他开口的那个位置 —— 空位要看得见，
     不要让人以为这一则本来就没有这个角色 */
  const filler: DialogueLine = {
    who: 'narrator',
    text: `帐下没有${absent.join('、')}。这一句，没有人对你说。`,
  }
  const at = gap < 0 ? kept.length : gap
  return [...kept.slice(0, at), filler, ...kept.slice(at)]
}

export function npcOf(id: string): Npc | undefined {
  return npcs[id]
}
