import { intentTarget, type Intent, type IntentKind, type Opponent } from './duel'

/* ── 对手 ──
   每一则事件都对着一个具体的人。不是「局面艰险」，是「李世民的兄长
   正在高祖面前说你坏话」—— 对手越具体，玩家越知道该出什么牌。

   有两种对手：
   一种是真人（李建成、颉利可汗、秦桧），他有明确的利益和手段；
   一种是自己（轮台之诏的雄心、赤壁夜游的迁谪、立储之夜的无嗣），
   他的意图是把你拖回去。后者读起来更像史书里那一段独白。

   数值按难度分三档，但每条意图的落点都对得上四维：
   冲阵打军力、断粮打国库、进谗与结党打威望、煽动打民心。
   玩家读意图，其实是在读「他下一步要捅我哪里」。 */

function it(kind: IntentKind, damage: number, reveal: string, heal?: number): Intent {
  const intent: Intent = { kind, target: intentTarget[kind], damage, reveal }
  if (heal) intent.heal = heal
  return intent
}

export const opponents: Record<string, Opponent> = {
  /* ── 汉 · 刘彻 ── */
  jianyuan: {
    id: 'jianyuan',
    name: '窦太后',
    portrait: '/images/npcs/doutaihou.jpg',
    title: '太皇太后 · 黄老之宗',
    brief: '她掌着虎符与相权，要你把新政全收回去。',
    hp: 40,
    breakAt: 11,
    weak: 'weiwang',
    perTurn: 1,
    intents: [
      it('进谗', 6, '召赵绾、王臧下狱，当面诘问儒术'),
      it('结党', 6, '命丞相奏事东宫，尽罢新政'),
      it('煽动', 6, '许黄老之徒上书，言新法扰民'),
      it('断粮', 6, '断少府用度，新政无钱可支'),
      it('固守', 0, '称病不朝，静观其变', 6),
    ],
    yieldLine: '祖宗之法，终究动不得么。',
  },
  'tui-en': {
    id: 'tui-en',
    name: '淮南王刘安',
    portrait: '/images/npcs/liuan.jpg',
    title: '宗室诸王之首',
    brief: '推恩令要把他的国拆成几块，他正联络诸王。',
    hp: 42,
    breakAt: 12,
    weak: 'weiwang',
    perTurn: 2,
    intents: [
      it('结党', 7, '遣使联络诸王，共约不奉诏'),
      it('冲阵', 7, '私募死士，陈兵淮南'),
      it('进谗', 7, '上书言推恩实为削藩，动摇宗室'),
      it('煽动', 6, '散布流言，谓天子欲尽诛刘氏'),
      it('固守', 0, '闭境自守，观望诸王动向', 8),
    ],
    yieldLine: '一纸诏书，竟胜十万兵。',
  },
  luntai: {
    id: 'luntai',
    name: '朕欲',
    title: '心之妄 · 征和四年',
    brief: '四十年的功业不肯收手。轮台之诏，是你要按住它。',
    hp: 50,
    breakAt: 14,
    weak: 'guoku',
    perTurn: 2,
    intents: [
      it('冲阵', 8, '复起贰师之师，再征匈奴'),
      it('断粮', 8, '加算赋、增口钱，以充军费'),
      it('进谗', 7, '言轮台之悔为怯懦，损天子威'),
      it('煽动', 7, '四方盗贼蜂起，郡国不能制'),
      it('固守', 0, '默然不语，独坐温室殿', 7),
    ],
    yieldLine: '四十余年，朕究竟求的是什么。',
  },

  /* ── 汉 · 卫青 ── */
  longcheng: {
    id: 'longcheng',
    name: '军臣单于',
    portrait: '/images/npcs/junchen.jpg',
    title: '匈奴单于 · 龙城王庭',
    brief: '四路汉军三路无功，只有你这一支摸到了他的王庭。',
    hp: 40,
    breakAt: 11,
    weak: 'junli',
    perTurn: 2,
    intents: [
      it('冲阵', 8, '纵铁骑冲阵，直取中军'),
      it('断粮', 7, '焚我辎重，断我粮道'),
      it('煽动', 6, '诱降边郡，散我军心'),
      it('冲阵', 9, '亲率精骑，夜袭营垒'),
      it('固守', 0, '退保龙城，坚守不出', 7),
    ],
    yieldLine: '汉军竟能至此。',
  },
  mobei: {
    id: 'mobei',
    name: '伊稚斜单于',
    portrait: '/images/npcs/yizhixie.jpg',
    title: '匈奴单于 · 漠北王庭',
    brief: '他把王庭迁到瀚海以北，赌你不敢深入。',
    hp: 52,
    breakAt: 15,
    weak: 'junli',
    perTurn: 2,
    intents: [
      it('冲阵', 10, '倾国之众，正面决战'),
      it('断粮', 8, '远徙辎重，以逸待劳'),
      it('煽动', 7, '遣使诱我偏师，离间诸将'),
      it('冲阵', 9, '以轻骑扰我两翼'),
      it('固守', 0, '北遁瀚海，避我锋芒', 9),
    ],
    yieldLine: '大漠之上，再无王庭。',
  },

  /* ── 汉 · 司马迁 ── */
  liling: {
    id: 'liling',
    name: '汉武帝',
    portrait: '/images/characters/wudi.jpg',
    title: '天子 · 天汉二年',
    brief: '李陵降敌，满朝都在骂他。你只说了一句实话。',
    hp: 43,
    breakAt: 12,
    weak: 'weiwang',
    perTurn: 2,
    intents: [
      it('进谗', 8, '震怒，谓太史令为叛将游说'),
      it('结党', 7, '下廷尉狱，令群臣议罪'),
      it('煽动', 7, '株连李氏一门，籍没其家'),
      it('断粮', 7, '减太史令俸禄，绝其医药'),
      it('固守', 0, '留中不发，静待其变', 7),
    ],
    yieldLine: '朕意已决。你退下罢。',
  },
  baorenan: {
    id: 'baorenan',
    name: '死节',
    title: '心之耻 · 太始四年',
    brief: '受腐刑而活，是为完成那部书。今夜它来问你值不值。',
    hp: 42,
    breakAt: 12,
    weak: 'minxin',
    perTurn: 2,
    intents: [
      it('进谗', 7, '士可杀不可辱 —— 何面目立于世'),
      it('煽动', 7, '同僚皆笑，妻子已去'),
      it('断粮', 7, '家贫，财赂不足以自赎'),
      it('进谗', 8, '你活着，究竟为了什么'),
      it('固守', 0, '掷笔长叹，欲就此绝笔', 8),
    ],
    yieldLine: '……书未成，不可死。',
  },

  /* ── 唐 · 李世民 ── */
  xuanwu: {
    id: 'xuanwu',
    name: '李建成',
    portrait: '/images/npcs/lijiancheng.jpg',
    title: '皇太子 · 武德九年',
    brief: '他在高祖面前说你坏话，也在禁军里安插自己的人。',
    hp: 45,
    breakAt: 13,
    weak: 'weiwang',
    perTurn: 2,
    intents: [
      it('进谗', 8, '于高祖前进言，谓秦王有异志'),
      it('结党', 7, '厚赂禁军诸将，约以共图'),
      it('冲阵', 8, '伏甲于玄武门，待其入朝'),
      it('煽动', 7, '散播流言，动摇秦王府人心'),
      it('固守', 0, '托病不朝，暗中布置', 8),
    ],
    yieldLine: '你我兄弟，何必至此。',
  },
  weishui: {
    id: 'weishui',
    name: '颉利可汗',
    portrait: '/images/npcs/xielikehan.jpg',
    title: '东突厥可汗',
    brief: '二十万骑到了渭水便桥，长安城里只有数万兵。',
    hp: 50,
    breakAt: 14,
    weak: 'junli',
    perTurn: 2,
    intents: [
      it('冲阵', 11, '二十万骑直抵渭水便桥'),
      it('断粮', 8, '纵兵劫掠京畿，断我漕运'),
      it('进谗', 7, '遣使恫吓，谓不盟则屠城'),
      it('煽动', 6, '招诱边将，许以高官'),
      it('固守', 0, '按兵不动，待我自乱', 8),
    ],
    yieldLine: '唐天子，果有胆气。',
  },
  zhenguan: {
    id: 'zhenguan',
    name: '封德彝',
    portrait: '/images/npcs/fengdeyi.jpg',
    title: '尚书右仆射 · 旧臣之首',
    brief: '新朝初立，旧臣不肯让位，朝会上处处掣肘。',
    hp: 42,
    breakAt: 12,
    weak: 'minxin',
    perTurn: 2,
    intents: [
      it('进谗', 7, '当廷驳议，谓新法扰民'),
      it('结党', 7, '联结旧臣，共持异议'),
      it('煽动', 7, '使言官交章，动摇朝议'),
      it('断粮', 6, '请减常平之储，以充国用'),
      it('固守', 0, '俯首不言，退朝后自陈', 7),
    ],
    yieldLine: '臣……无话可说。',
  },

  /* ── 唐 · 魏征 ── */
  luoyang: {
    id: 'luoyang',
    name: '宇文士及',
    portrait: '/images/npcs/yuwenshiji.jpg',
    title: '殿中监 · 承旨逢迎',
    brief: '皇帝想修洛阳宫，他在一旁连声说好。你要拦的是这件事。',
    hp: 40,
    breakAt: 11,
    weak: 'minxin',
    perTurn: 2,
    intents: [
      it('进谗', 7, '于上前进言，谓魏征轻慢君上'),
      it('断粮', 7, '催督工役，限期完工'),
      it('煽动', 6, '征发民夫，怨声载道'),
      it('结党', 7, '联结将作监，共请如期'),
      it('固守', 0, '唯唯而退，不与争辩', 7),
    ],
    yieldLine: '罢了，此宫不修了。',
  },
  shijian: {
    id: 'shijian',
    name: '倦勤',
    title: '心之怠 · 贞观十三年',
    brief: '天下已治，天子开始听不进话了。你要写的是这件事。',
    hp: 42,
    breakAt: 12,
    weak: 'minxin',
    perTurn: 2,
    intents: [
      it('进谗', 7, '近年纳谏渐少，声色渐多'),
      it('断粮', 7, '营缮渐广，用度渐奢'),
      it('煽动', 6, '百姓渐有怨言'),
      it('进谗', 7, '朕岂不知，只是累了'),
      it('固守', 0, '默然良久，终不答', 8),
    ],
    yieldLine: '非卿，朕不及此。',
  },

  /* ── 唐 · 李靖 ── */
  yinshan: {
    id: 'yinshan',
    name: '颉利可汗',
    portrait: '/images/npcs/xielikehan.jpg',
    title: '东突厥可汗 · 败后余部',
    brief: '他遣使请和，实则想拖到开春再走。你看穿了。',
    hp: 46,
    breakAt: 13,
    weak: 'junli',
    perTurn: 2,
    intents: [
      it('冲阵', 10, '集残部于阴山，欲再举'),
      it('进谗', 8, '遣使请和，以缓我师'),
      it('断粮', 7, '纵骑掠我粮道'),
      it('煽动', 6, '诱我前锋，离间诸部'),
      it('固守', 0, '北走碛口，欲遁大漠', 9),
    ],
    yieldLine: '阴山一夜，突厥休矣。',
  },
  gongcheng: {
    id: 'gongcheng',
    name: '谗',
    title: '台谏之疑 · 贞观十七年',
    brief: '你灭了突厥，如今有人开始问：他为什么这么能打。',
    hp: 43,
    breakAt: 12,
    weak: 'weiwang',
    perTurn: 2,
    intents: [
      it('进谗', 8, '劾李靖军无纲纪，纵兵掠取'),
      it('结党', 7, '联结朝臣，共请彻查'),
      it('煽动', 7, '流言谓卫公拥兵自重'),
      it('进谗', 8, '请夺其兵权，以安社稷'),
      it('固守', 0, '密奏留中，待其自辩', 7),
    ],
    yieldLine: '闭门谢客，可矣。',
  },

  /* ── 宋 · 赵祯 ── */
  qingli: {
    id: 'qingli',
    name: '吕夷简',
    portrait: '/images/npcs/lvyijian.jpg',
    title: '同中书门下平章事',
    brief: '范仲淹要裁他的恩荫，他正在串连台谏。',
    hp: 45,
    breakAt: 13,
    weak: 'weiwang',
    perTurn: 2,
    intents: [
      it('进谗', 8, '谓范仲淹结党营私'),
      it('结党', 8, '联结台谏，共攻新政'),
      it('煽动', 7, '使言官论奏，谓新政扰民'),
      it('断粮', 7, '请罢诸路转运使，断新政财源'),
      it('固守', 0, '称疾家居，静待上意', 8),
    ],
    yieldLine: '新政……终究是急了。',
  },
  lichu: {
    id: 'lichu',
    name: '无嗣',
    title: '心之忧 · 嘉祐元年',
    brief: '在位三十余年，膝下无子。群臣今夜要你给个交代。',
    hp: 42,
    breakAt: 12,
    weak: 'minxin',
    perTurn: 2,
    intents: [
      it('进谗', 7, '宰相请立宗室子，朕何以对祖宗'),
      it('结党', 7, '群臣交章，逼朕定策'),
      it('煽动', 7, '宫中夜有流言，谓社稷无主'),
      it('断粮', 6, '国用已竭，储位之争又起'),
      it('固守', 0, '默然，终夜不寐', 7),
    ],
    yieldLine: '朕……允了。',
  },

  /* ── 宋 · 苏轼 ── */
  wutai: {
    id: 'wutai',
    name: '李定',
    portrait: '/images/npcs/liding.jpg',
    title: '御史中丞 · 与舒亶同劾',
    brief: '他从你的诗里挑出几句，说是讥讽朝政。',
    hp: 49,
    breakAt: 14,
    weak: 'weiwang',
    perTurn: 2,
    intents: [
      it('进谗', 9, '摘诗中语，谓讥讽朝政'),
      it('结党', 8, '联结台谏，交章论劾'),
      it('煽动', 7, '株连师友，尽取其诗文'),
      it('断粮', 6, '下狱穷治，绝其饮食'),
      it('固守', 0, '案牍留中，待其自毙', 7),
    ],
    yieldLine: '诗……也算罪么。',
  },
  chibi: {
    id: 'chibi',
    name: '迁谪',
    title: '心之郁 · 元丰五年',
    brief: '黄州第三年。江上有风月，也有不肯散去的东西。',
    hp: 38,
    breakAt: 10,
    weak: 'minxin',
    perTurn: 1,
    intents: [
      it('进谗', 7, '何罪至此，一贬再贬'),
      it('煽动', 7, '故人皆避，门可罗雀'),
      it('断粮', 6, '俸禄几绝，家计日窘'),
      it('固守', 0, '独坐舟中，任其自去', 8),
    ],
    yieldLine: '……江上之清风，山间之明月。',
  },
  duhai: {
    id: 'duhai',
    name: '章惇',
    portrait: '/images/npcs/zhangdun.jpg',
    title: '宰相 · 绍圣四年',
    brief: '他把你贬到儋耳，还叮嘱州县不许给官舍住。',
    hp: 44,
    breakAt: 13,
    weak: 'minxin',
    perTurn: 2,
    intents: [
      it('进谗', 8, '再贬儋耳，令其不得北归'),
      it('断粮', 7, '绝其供给，官舍不许居'),
      it('结党', 7, '令州县严加看管，亲友不得通问'),
      it('煽动', 6, '流言谓其怨望，将谋不轨'),
      it('固守', 0, '静待其死于瘴疠', 8),
    ],
    yieldLine: '此老不死，天也。',
  },

  /* ── 宋 · 岳飞 ── */
  yancheng: {
    id: 'yancheng',
    name: '金兀术',
    portrait: '/images/npcs/jinwuzhu.jpg',
    title: '金国都元帅',
    brief: '他的铁浮图还没败过。今日在郾城，与你正面撞上。',
    hp: 52,
    breakAt: 15,
    weak: 'junli',
    perTurn: 2,
    intents: [
      it('冲阵', 11, '以铁浮图正面冲阵'),
      it('冲阵', 10, '拐子马两翼包抄'),
      it('断粮', 8, '断我粮道，绝我归路'),
      it('煽动', 7, '诱降诸将，许以厚禄'),
      it('固守', 0, '退保开封，坚壁不出', 9),
    ],
    yieldLine: '撼山易，撼岳家军难。',
  },
  fengbo: {
    id: 'fengbo',
    name: '秦桧',
    portrait: '/images/npcs/qinhui.jpg',
    title: '宰相 · 绍兴十一年',
    brief: '十二道金牌已经在路上。他在朝堂等你自投。',
    hp: 50,
    breakAt: 14,
    weak: 'weiwang',
    perTurn: 2,
    intents: [
      it('进谗', 10, '于上前进言，谓拥兵自重'),
      it('结党', 9, '联结张俊，共诬其谋反'),
      it('煽动', 8, '令万俟卨锻炼成狱'),
      it('断粮', 7, '绝其军粮，逼其班师'),
      it('固守', 0, '密而不发，待其自至', 8),
    ],
    yieldLine: '莫须有。',
  },
}

export const opponentOf = (eventId: string): Opponent | undefined => opponents[eventId]

/** 还没配对手的事件用这个顶着，玩法不至于中断 */
export const fallbackOpponent: Opponent = {
  id: 'unnamed',
  name: '时势',
  title: '未具名之敌',
  brief: '这一页还没有写定对手，但局面照样压过来。',
  hp: 40,
  breakAt: 11,
  weak: 'junli',
  perTurn: 2,
  intents: [
    it('冲阵', 8, '局势突然收紧，正面压来'),
    it('断粮', 7, '后方供应中断，粮道不通'),
    it('进谗', 7, '有人在背后递了话'),
    it('煽动', 7, '人心浮动，流言四起'),
    it('固守', 0, '对面按兵不动，静待你出错', 7),
  ],
  yieldLine: '这一阵，你赢了。',
}

/** 难度 → 回合上限。难的对局给足四回合，入门的压到三回合 */
export const turnsOf = (difficulty: 1 | 2 | 3) => (difficulty === 1 ? 3 : 4)
