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
  /* 汉 */
  doutaihou: { id: 'doutaihou', name: '窦太后', title: '太皇太后', portrait: '/images/npcs/doutaihou.jpg' },
  zhufuyan: { id: 'zhufuyan', name: '主父偃', title: '中大夫', portrait: '/images/npcs/zhufuyan.jpg' },
  sanghongyang: { id: 'sanghongyang', name: '桑弘羊', title: '御史大夫', portrait: '/images/npcs/sanghongyang.jpg' },
  liguang: { id: 'liguang', name: '李广', title: '骁骑将军', portrait: '/images/npcs/liguang.jpg' },
  huoqubing: { id: 'huoqubing', name: '霍去病', title: '骠骑将军', portrait: '/images/npcs/huoqubing.jpg' },
  liling: { id: 'liling', name: '李陵', title: '骑都尉', portrait: '/images/npcs/liling.jpg' },
  renan: { id: 'renan', name: '任安', title: '益州刺史', portrait: '/images/npcs/renan.jpg' },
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
  /* 宋 */
  fanzhongyan: { id: 'fanzhongyan', name: '范仲淹', title: '参知政事', portrait: '/images/npcs/fanzhongyan.jpg' },
  hanqi: { id: 'hanqi', name: '韩琦', title: '同中书门下平章事', portrait: '/images/npcs/hanqi.jpg' },
  liding: { id: 'liding', name: '李定', title: '御史中丞', portrait: '/images/npcs/liding.jpg' },
  yangshichang: { id: 'yangshichang', name: '杨世昌', title: '绵竹道士', portrait: '/images/npcs/yangshichang.jpg' },
  suguo: { id: 'suguo', name: '苏过', title: '苏轼幼子', portrait: '/images/npcs/suguo.jpg' },
  yueyun: { id: 'yueyun', name: '岳云', title: '背嵬军统领', portrait: '/images/npcs/yueyun.jpg' },
  qinhui: { id: 'qinhui', name: '秦桧', title: '尚书左仆射', portrait: '/images/npcs/qinhui.jpg' },
}

/** who: 'narrator' 旁白 / 'self' 玩家所扮之人 / 其余为 npcs 的键 */
export type DialogueLine = {
  who: 'narrator' | 'self' | string
  text: string
}

export const intros: Record<string, DialogueLine[]> = {
  /* ── 汉 · 刘彻 ── */
  jianyuan: [
    { who: 'narrator', text: '建元元年，未央宫。诏书墨迹未干，长乐宫的使者已经候在阶下。' },
    { who: 'doutaihou', text: '听说你要让列侯都回封国去？还要把关卡撤了？' },
    { who: 'self', text: '孙儿以为，天下苦旧制久矣。' },
    { who: 'doutaihou', text: '旧制养了你祖父，养了你父亲，也养了大汉四十年。要改，先问过我手里的虎符。' },
    { who: 'narrator', text: '她的人就站在殿外。今日递出去的每一道诏令，都得先算清一件事：这朝廷，谁说了算。' },
  ],
  'tui-en': [
    { who: 'narrator', text: '元朔二年，宣室殿。主父偃抱舆图入见，图上诸侯封地画得密密麻麻。' },
    { who: 'zhufuyan', text: '陛下请看：齐七十城，楚四十城。嫡长子全数承袭，其余子弟一无所得。' },
    { who: 'self', text: '朕若下诏削藩，七国之乱便是前车。' },
    { who: 'zhufuyan', text: '所以不削。令诸侯推恩，分地与子弟，人人得侯，人人谢陛下。' },
    { who: 'narrator', text: '刀裹在绸子里。可绸子怎么裹、先裹哪一家，仍要一笔一笔算。' },
  ],
  luntai: [
    { who: 'narrator', text: '征和四年，甘泉宫。案上两份奏章，一份请屯田轮台，一份是关东流民的状纸。' },
    { who: 'sanghongyang', text: '轮台以东水草丰美。募民屯田，岁得谷数百万石，西域可久驻。' },
    { who: 'self', text: '国库还剩多少？' },
    { who: 'sanghongyang', text: '够打一仗，不够打两仗。可若不屯田，前功尽弃。' },
    { who: 'narrator', text: '打了四十年，大宛、匈奴、南越，处处都还留着口子。这一回，钱和命只能先给一样。' },
  ],

  /* ── 汉 · 卫青 ── */
  longcheng: [
    { who: 'narrator', text: '元光六年，出塞。四路骑兵各万骑，你这一路，眼前是匈奴祭天的龙城。' },
    { who: 'liguang', text: '我走雁门，你出上谷。斥候说龙城只有老弱 —— 可斥候也这么说过，骗了我三回。' },
    { who: 'self', text: '卫青初出塞，愿听将军一言。' },
    { who: 'liguang', text: '只一句：别信别人报的敌情，只信你自己派出去的人。走。' },
    { who: 'narrator', text: '四路已发，公孙敖失了七千骑，公孙贺无功而返。风从北边来，接下来怎么走，全看手上的牌。' },
  ],
  mobei: [
    { who: 'narrator', text: '元狩四年，漠北。出塞千余里，你与单于本部遇上了。' },
    { who: 'huoqubing', text: '舅舅，单于把辎重放在后面。给我八千骑，我绕到他背后去。' },
    { who: 'self', text: '风沙一起，两军对面不相见。你若绕不回来 ——' },
    { who: 'huoqubing', text: '绕不回来，你就当我已经死在漠北。总好过在这儿等日头落干净。' },
    { who: 'narrator', text: '日将落，风沙大起。退则全军溃，进则胜负未知。武刚车已列好，剩下的是哪一道口子先撕。' },
  ],

  /* ── 汉 · 司马迁 ── */
  liling: [
    { who: 'narrator', text: '天汉二年，殿上。李陵五千步卒没于浚稽山，满朝皆言其罪。' },
    { who: 'liling', text: '（三日前，他出塞前来辞行）' },
    { who: 'liling', text: '子长，我此去五千步卒，无援。若我不回，你替我说句话。' },
    { who: 'self', text: '（如今他降了。殿上三十余人，都在等你开口）' },
    { who: 'narrator', text: '说一句真话，可能连自己的命一起赔进去。可若不说，那句托付就烂在心里。' },
  ],
  baorenan: [
    { who: 'narrator', text: '太始四年，长安。任安从益州来书，责你「不能推贤进士」。' },
    { who: 'renan', text: '子长，你位居中书，为何一言不发？' },
    { who: 'self', text: '我若说得出话，就不在这间屋里写字了。' },
    { who: 'renan', text: '那我便当你是认了命。' },
    { who: 'narrator', text: '回信，等于把刑后的伤口摊开给人看；不回，等于认下这句「认命」。笔在手里，重得很。' },
  ],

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

  /* ── 宋 · 赵祯 ── */
  qingli: [
    { who: 'narrator', text: '庆历三年，政事堂。西夏战事刚歇，岁币与军费压得国库见底。' },
    { who: 'fanzhongyan', text: '明黜陟、抑侥幸、精贡举、择官长 —— 十条，条条动的是官员的饭碗。' },
    { who: 'self', text: '希文，你可知动饭碗的人，最后都被饭碗砸？' },
    { who: 'fanzhongyan', text: '臣知道。可不动，砸的是天下。' },
    { who: 'narrator', text: '十道条陈已经摊在案上。能推几条、先推哪几条，全看你这一支笔。' },
  ],
  lichu: [
    { who: 'narrator', text: '嘉祐元年，福宁殿。你暴病数日不省人事，醒来时韩琦守在帘外。' },
    { who: 'hanqi', text: '陛下醒了。臣有一事，今日必得说。' },
    { who: 'self', text: '说。' },
    { who: 'hanqi', text: '三位皇子皆早夭，国本未定。陛下若再不立嗣，臣等不敢退。' },
    { who: 'narrator', text: '烛已烧到根。宫门外，百官在等一个名字。' },
  ],

  /* ── 宋 · 苏轼 ── */
  wutai: [
    { who: 'narrator', text: '元丰二年，御史台狱。窗外那棵柏树上，落满了乌鸦。' },
    { who: 'liding', text: '「根到九泉无曲处，世间惟有蛰龙知」—— 陛下是飞龙，你偏去地下寻蛰龙，是何意？' },
    { who: 'self', text: '诗是咏桧。御史要它是什么意，它就是什么意。' },
    { who: 'liding', text: '既如此，画押吧。认了，还能留一条命。' },
    { who: 'narrator', text: '一百多处「讥讽」，条条都能死人。纸上写什么，是你现在唯一还能作主的事。' },
  ],
  chibi: [
    { who: 'narrator', text: '元丰五年七月既望，黄州赤壁。江上月色极好。' },
    { who: 'yangshichang', text: '子瞻，如此月色，不饮可惜。我带了一坛酒，还有一支洞箫。' },
    { who: 'self', text: '我在此三年，俸禄断绝，靠东坡那几亩地活着。倒也不算坏。' },
    { who: 'yangshichang', text: '那就泛舟到赤壁之下。今夜不谈功名。' },
    { who: 'narrator', text: '船已解缆。这一夜怎么过、写成什么，都在你手上。' },
  ],
  duhai: [
    { who: 'narrator', text: '绍圣四年，雷州海岸。六十二岁，再贬儋州。' },
    { who: 'suguo', text: '爹，书箱我捆在船板上了。风浪大，您把绳子再系一道。' },
    { who: 'self', text: '过了海，就是天涯。你怕不怕？' },
    { who: 'suguo', text: '怕。可您六十二了都不怕，我二十三怕什么。' },
    { who: 'narrator', text: '船就要开。带什么过海、留下什么，都得在这半个时辰里定下来。' },
  ],

  /* ── 宋 · 岳飞 ── */
  yancheng: [
    { who: 'narrator', text: '绍兴十年，郾城。兀术合兵十二万南下，你手中不满两万。' },
    { who: 'yueyun', text: '爹，拐子马列在正面了。给我八百背嵬，我带刀斧手冲他两翼。' },
    { who: 'self', text: '拐子马三骑相连。砍马腿，你自己也回不来几骑。' },
    { who: 'yueyun', text: '那就别回来那么多骑。' },
    { who: 'narrator', text: '铁甲在日下连成一片。这一仗怎么打、先打哪一处，得在鼓响之前定下。' },
  ],
  fengbo: [
    { who: 'narrator', text: '绍兴十一年，大理寺狱。狱卒递来纸笔，说招了便可活。' },
    { who: 'qinhui', text: '鹏举，国家有何负于你？' },
    { who: 'self', text: '我所负者，是北方那些还在等的人。' },
    { who: 'qinhui', text: '案卷上写着三个字：莫须有。签了，还能全尸回乡。' },
    { who: 'narrator', text: '纸就在眼前。这一笔落下去，写的是自己的命，还是百年后的名声。' },
  ],
}

export function introOf(eventId: string): DialogueLine[] {
  return intros[eventId] ?? []
}

export function npcOf(id: string): Npc | undefined {
  return npcs[id]
}
