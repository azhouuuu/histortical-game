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

  /* ── 唐 · 李世民 ── */
  qibing: {
    id: 'qibing',
    name: '王威 · 高君雅',
    title: '太原副留守 · 隋室耳目',
    brief: '他们是炀帝派来盯着你父亲的人，此刻正在写一封寄往江都的密奏。',
    hp: 44,
    breakAt: 13,
    weak: 'zheng',
    perTurn: 2,
    intents: [
      it('进谗', 8, '密奏江都，言留守私蓄兵马、有异志'),
      it('结党', 7, '联络郡丞县令，约共闭城拒命'),
      it('压阵', 7, '按兵不动，只等江都回旨'),
      it('断粮', 7, '封晋阳仓，军中一日断炊'),
      it('冲阵', 8, '带甲入府，名为议事'),
      it('固守', 0, '闭门称病，暗中清点府库', 8),
    ],
    yieldLine: '府门开了。两个副留守的人头，挂在旗杆上。',
  },
  xuanwu: {
    id: 'xuanwu',
    name: '李建成',
    portrait: '/images/npcs/lijiancheng.jpg',
    title: '皇太子 · 武德九年',
    brief: '他在高祖面前说你坏话，也在禁军里安插自己的人。',
    hp: 45,
    breakAt: 13,
    weak: 'zheng',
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
    weak: 'tong',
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
    weak: 'zhi',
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
  difan: {
    id: 'difan',
    name: '疾',
    title: '贞观二十二年 · 风疾',
    shadow: true,
    brief: '它不与你争辩，只一天收走一点。你写字的手，比去年慢了一息。',
    hp: 44,
    breakAt: 13,
    weak: 'yi',
    perTurn: 2,
    intents: [
      it('断粮', 8, '旧伤发作，一夜不能安寝'),
      it('攻心', 8, '自问：这一生，究竟哪一件做错了'),
      it('压阵', 7, '整日不能视事，奏疏堆到案角'),
      it('进谗', 6, '朝中已有人在议：储位当早定'),
      it('冲阵', 7, '承乾旧事翻上心头，一夜无眠'),
      it('固守', 0, '静卧含风殿，听雨', 8),
    ],
    yieldLine: '你把该写的都写完了。',
  },

  /* ── 唐 · 魏征 ── */
  guitang: {
    id: 'guitang',
    name: '旧账',
    title: '山东 · 三易其主',
    shadow: true,
    brief: '替李密写过信，替建德出过策，如今又来归唐。这一页翻不过去。',
    hp: 42,
    breakAt: 12,
    weak: 'yi',
    perTurn: 2,
    intents: [
      it('进谗', 8, '有人进言：此人反复，不可亲近'),
      it('攻心', 8, '自问：我到底是择主而事，还是随波逐流'),
      it('结党', 7, '山东旧部来投，人情与嫌疑一起来'),
      it('断粮', 6, '东宫不给你实权，也不给你粮'),
      it('固守', 0, '闭门著述，不问时事', 8),
    ],
    yieldLine: '你把这一页翻过去了。',
  },
  luoyang: {
    id: 'luoyang',
    name: '宇文士及',
    portrait: '/images/npcs/yuwenshiji.jpg',
    title: '殿中监 · 承旨逢迎',
    brief: '皇帝想修洛阳宫，他在一旁连声说好。你要拦的是这件事。',
    hp: 40,
    breakAt: 11,
    weak: 'zhi',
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
    shadow: true,
    brief: '天下已治，天子开始听不进话了。你要写的是这件事。',
    hp: 42,
    breakAt: 12,
    weak: 'yi',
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
  pingxiao: {
    id: 'pingxiao',
    name: '萧铣',
    title: '梁帝 · 江陵',
    brief: '四十万兵散在江陵以南。他不信你会顺涨水下江，所以连斥候都没放远。',
    hp: 46,
    breakAt: 13,
    weak: 'tong',
    perTurn: 2,
    intents: [
      it('压阵', 8, '坚壁清野，等你粮尽自退'),
      it('断粮', 7, '扼三峡口，断你的漕运'),
      it('冲阵', 8, '水军顺流而下，直冲你的船阵'),
      it('攻心', 7, '遣使请你缓兵，说愿割地请和'),
      it('结党', 6, '征调岭南援兵，约以夹击'),
      it('固守', 0, '闭城不出，待你师老', 8),
    ],
    yieldLine: '江陵城门开了。萧铣素服出降。',
  },
  yinshan: {
    id: 'yinshan',
    name: '颉利可汗',
    portrait: '/images/npcs/xielikehan.jpg',
    title: '东突厥可汗 · 败后余部',
    brief: '他遣使请和，实则想拖到开春再走。你看穿了。',
    hp: 46,
    breakAt: 13,
    weak: 'tong',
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
    shadow: true,
    brief: '你灭了突厥，如今有人开始问：他为什么这么能打。',
    hp: 43,
    breakAt: 12,
    weak: 'zhi',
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

  /* ── 唐 · 李白 ── */
  hanlin: {
    id: 'hanlin',
    name: '高力士',
    title: '骠骑大将军 · 内侍省',
    portrait: '/images/npcs/gaolishi.jpg',
    brief: '天子身边的人。他要维护的是「谁能接近天子」这条规矩。',
    hp: 42,
    breakAt: 12,
    weak: 'mei',
    perTurn: 2,
    intents: [
      it('进谗', 8, '于贵妃前指你诗中「飞燕」为讥讽'),
      it('结党', 7, '命翰林旧人疏远你，奏事不与同列'),
      it('断粮', 7, '停你的内酒与笔札供给'),
      it('煽动', 6, '放出话来：此人狂悖，不可近'),
      it('固守', 0, '闭门不见客，静待天子问起', 7),
    ],
    yieldLine: '翰林院里，诗是写不完的。',
  },
  yongwang: {
    id: 'yongwang',
    name: '高适',
    title: '淮南节度使 · 讨逆主帅',
    portrait: '/images/npcs/gaoshi.jpg',
    brief: '你的旧友。他奉诏讨永王，而你正在永王的幕中。',
    hp: 50,
    breakAt: 15,
    weak: 'zheng',
    perTurn: 2,
    intents: [
      it('冲阵', 10, '舟师顺流而下，直取幕府'),
      it('断粮', 8, '绝江路，断你幕中粮道'),
      it('进谗', 8, '上表朝廷，坐实你附逆之罪'),
      it('结党', 7, '招降幕中诸人，许以原官'),
      it('固守', 0, '按兵江北，待你自乱', 9),
    ],
    yieldLine: '太白，这一局我赢不了你，朝廷能。',
  },
  yelang: {
    id: 'yelang',
    name: '夜郎道',
    title: '流放 · 乾元二年',
    shadow: true,
    brief: '不是谁要杀你，是这条路太长：病、穷、和一个回不去的地方。',
    hp: 40,
    breakAt: 11,
    weak: 'yi',
    perTurn: 1,
    intents: [
      it('断粮', 8, '盘缠将尽，驿吏不供'),
      it('煽动', 7, '病中夜起，疑前路无尽'),
      it('进谗', 6, '文书迟滞，赦令迟迟不到'),
      it('固守', 0, '泊舟江岸，静待水涨', 7),
    ],
    yieldLine: '千里江陵，一日可还。',
  },

  /* ── 唐 · 杜甫 ── */
  changan: {
    id: 'changan',
    name: '李林甫',
    title: '中书令 · 天宝六载',
    portrait: '/images/npcs/lilinpu.jpg',
    brief: '他把天下士子的路修成了一条死巷，然后在巷口贴「野无遗贤」。',
    hp: 46,
    breakAt: 13,
    weak: 'zhi',
    perTurn: 2,
    intents: [
      it('进谗', 9, '贺「野无遗贤」，尽黜制举之士'),
      it('结党', 7, '权贵门下皆有其人，荐书不出中书'),
      it('断粮', 7, '长安米贵，客居无以为继'),
      it('煽动', 6, '流言谓你狂悖，不堪任用'),
      it('固守', 0, '闭中书省，奏疏留中', 8),
    ],
    yieldLine: '贤路已塞，你另寻一条罢。',
  },
  chunwang: {
    id: 'chunwang',
    name: '安禄山',
    title: '范阳节度使 · 大燕皇帝',
    portrait: '/images/npcs/anlushan.jpg',
    brief: '他已占了长安。城里的读书人，他一个一个地授官。',
    hp: 52,
    breakAt: 15,
    weak: 'wu',
    perTurn: 2,
    intents: [
      it('冲阵', 10, '胡骑巡城，搜捕唐臣'),
      it('断粮', 8, '闭坊市，城中粮绝'),
      it('进谗', 9, '授你伪职，不从则囚'),
      it('煽动', 7, '散布唐室已亡，劝士人归附'),
      it('固守', 0, '据宫城不出，静待关中', 9),
    ],
    yieldLine: '诗人也算个人物。',
  },
  caotang: {
    id: 'caotang',
    name: '秋风',
    title: '茅屋 · 上元二年',
    shadow: true,
    brief: '它卷走三重茅，也卷走你替自己找的所有借口。',
    hp: 40,
    breakAt: 11,
    weak: 'yi',
    perTurn: 1,
    intents: [
      it('断粮', 8, '米瓮见底，稚子啼饥'),
      it('煽动', 7, '夜雨侵床，终夕不能寐'),
      it('冲阵', 6, '风急天高，屋瓦尽飞'),
      it('固守', 0, '雨歇云低，独坐待明', 7),
    ],
    yieldLine: '安得广厦千万间。',
  },

  /* ── 求贤：这六位不是敌人，是他们心里那句「凭什么」 ──
     招揽对局比主线轻：hp 低、回合少、每回合只亮一条。
     但它照样会伤你 —— 请人是要付代价的，只是这代价不写在账上。 */

  qinfang: {
    id: 'qinfang',
    name: '房玄龄之疑',
    title: '隰城尉 · 闭门不纳',
    portrait: '/images/npcs/fangxuanling.jpg',
    brief: '他把门闩上了。隔着一道门，他说自己是隋家的官。',
    hp: 34,
    breakAt: 10,
    weak: 'zheng',
    perTurn: 1,
    intents: [
      it('进谗', 6, '「你父亲起兵那日，我还在替隋家收渭北的税」'),
      it('攻心', 6, '「你算得清这一仗，算得清十年之后么」'),
      it('断粮', 5, '「我家里还有八十岁的母亲」'),
      it('压阵', 5, '「容我想想」——门内再无声音'),
      it('固守', 0, '闭门读书，不予答复', 6),
    ],
    yieldLine: '门开了。他说：「愿从秦王。」',
  },
  qindu: {
    id: 'qindu',
    name: '杜如晦之疑',
    title: '兵曹参军 · 推位不居',
    portrait: '/images/npcs/duruyi.jpg',
    brief: '他不肯与房玄龄并列。不是清高，是怕自己成了摆设。',
    hp: 36,
    breakAt: 10,
    weak: 'zhi',
    perTurn: 1,
    intents: [
      it('结党', 7, '「房乔已在你帐下，我这个位子是虚的」'),
      it('攻心', 7, '「你要的是一个能断事的人，还是一个听话的人」'),
      it('进谗', 6, '「我去，只怕两位谋士日后不能相容」'),
      it('压阵', 5, '沉默，把竹简翻过一页'),
      it('固守', 0, '称病不赴召', 6),
    ],
    yieldLine: '他放下竹简：「那我便断一次给你看。」',
  },
  qinyuchi: {
    id: 'qinyuchi',
    name: '尉迟敬德之疑',
    title: '降将 · 按刀不拜',
    portrait: '/images/npcs/yuchijingde.jpg',
    brief: '他站在阶下，手没离开刀柄。降是形势，服不服是另一件事。',
    hp: 40,
    breakAt: 12,
    weak: 'yi',
    perTurn: 2,
    intents: [
      it('冲阵', 8, '「我降的是形势，不是心」——他往前一步'),
      it('压阵', 7, '「你要我带兵，先说说你信我什么」'),
      it('攻心', 6, '「今日降你，明日降别人，你也会疑我」'),
      it('断粮', 6, '旧部来信，他看了一夜'),
      it('固守', 0, '按刀而立，一言不发', 7),
    ],
    yieldLine: '他把刀解下来，放在案上。',
  },
  qinwei: {
    id: 'qinwei',
    name: '魏征之疑',
    title: '旧东宫 · 待罪',
    portrait: '/images/characters/weizheng.jpg',
    brief: '满朝都在等他死。他却在等一句问话。',
    hp: 40,
    breakAt: 12,
    weak: 'zhi',
    perTurn: 2,
    intents: [
      it('进谗', 8, '「我曾劝太子早除你。你留我，是要天下人看你宽」'),
      it('攻心', 8, '「你要我改口，还是要我说话」'),
      it('结党', 7, '「东宫旧人百口，你杀得完么」'),
      it('压阵', 6, '「陛下的问题，臣还没想好怎么答」'),
      it('固守', 0, '长揖不拜，静立殿中', 8),
    ],
    yieldLine: '「愿为良臣，不为忠臣。」',
  },
  qinli: {
    id: 'qinli',
    name: '李靖之疑',
    title: '行军总管 · 求退',
    portrait: '/images/characters/lijing.jpg',
    brief: '他把兵符摆在案上，人却不肯入幕。',
    hp: 38,
    breakAt: 11,
    weak: 'tong',
    perTurn: 2,
    intents: [
      it('压阵', 8, '「用兵之人不宜久在禁中」——他把兵符推过来'),
      it('攻心', 7, '「你要我打仗，还是要我听话」'),
      it('冲阵', 7, '「北边还有事，我在这里坐着是浪费」'),
      it('断粮', 6, '「功高者不赏，我不如早退」'),
      it('固守', 0, '闭门校书，不谈兵事', 7),
    ],
    yieldLine: '「那臣便再打一仗。」',
  },
  qinzhang: {
    id: 'qinzhang',
    name: '长孙无忌之疑',
    title: '妻兄 · 避嫌',
    brief: '他要的不是官职，是一句「你信我不是因为妹妹」。',
    hp: 32,
    breakAt: 9,
    weak: 'mei',
    perTurn: 1,
    intents: [
      it('结党', 6, '「外戚当权，史书上不好看」'),
      it('进谗', 6, '「满朝都说我是靠妹妹上来的」'),
      it('攻心', 6, '「你若疑我，今日就别用我」'),
      it('煽动', 5, '「我退一步，你的朝堂就干净一分」'),
      it('固守', 0, '谢病不朝', 6),
    ],
    yieldLine: '「臣等的就是这句话。」',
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
  weak: 'tong',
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

/** 难度 → 回合上限。
 *  他的招藏起来之后，前一两回合本来就得用来试探，四回合不够把牌试穿，
 *  所以入门的给四回合、其余的给五回合。 */
export const turnsOf = (difficulty: 1 | 2 | 3) => (difficulty === 1 ? 4 : 5)

/* ── 没有画像的对手 ──
   多数对手都有一张脸。剩下几位是小人物 —— 太原副留守的两个耳目、南方的
   降帝、一个避嫌的妻兄 —— 史书里没有他们的画像，牌桌上却不能让位子空着。
   所以各给一张「替身」：一个校尉、一个枭雄、一个紫袍宰辅。
   心魔型的对手（疾、旧账、倦勤、馋、秋风、夜郎道）不给替身 ——
   它们本来就不该有脸，一张墨团比一张假脸诚实。 */
const STAND_INS: Record<string, string> = {
  qibing: '/images/npcs/standin-xiaowei.jpg',
  pingxiao: '/images/npcs/standin-xiaoxiong.jpg',
  qinzhang: '/images/npcs/standin-zaifu.jpg',
}

/** 牌桌上该给他画哪张脸。null = 用墨团与名号（心魔） */
export function portraitOf(opponent: Opponent): string | null {
  if (opponent.portrait) return opponent.portrait
  if (opponent.shadow) return null
  return STAND_INS[opponent.id] ?? '/images/npcs/standin-xiaowei.jpg'
}
