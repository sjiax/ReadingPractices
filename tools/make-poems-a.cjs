// 生成 guwen06–guwen14（唐诗五首 + 课外古诗词诵读一）的数据文件
// 用法: node make-poems-a.cjs
const fs = require('fs');
const path = require('path');

const VOICE = [{ key: 'yunjian', label: '男声 云健', voice: 'zh-CN-YunjianNeural', rate: '0%' }];

const POEMS = [
  {
    no: 6, title: '野望', author: '王绩', dynasty: '唐',
    book: '《唐诗五首》', chapter: '一', unitLabel: '第14课',
    lead: '王绩辞职归隐后所作。傍晚远望，秋色满山，牧人猎马各自归家，诗人却无人相识，只能长歌怀想古代隐士。四联八句。',
    lines: [
      { p: 1, text: '东皋薄暮望，徙倚欲何依。', zh: '傍晚时分站在东皋纵目远望，徘徊不定，不知该归依何处。' },
      { p: 1, text: '树树皆秋色，山山唯落晖。', zh: '每一棵树都染上秋天的色彩，每一座山都披着落日的余晖。' },
      { p: 1, text: '牧人驱犊返，猎马带禽归。', zh: '牧人驱赶着牛群返回，猎人骑着马带着猎物归来。' },
      { p: 1, text: '相顾无相识，长歌怀采薇。', zh: '大家相视却互不相识，我只好长声歌唱，怀念古代采薇而食的隐士。' }
    ],
    notes: [
      { at: 0, w: '东皋', pinyin: 'dōng gāo', type: 'ci', gloss: '地名', use: '诗人隐居的地方，在今山西河津', read: '东皋，地名，在今山西河津。' },
      { at: 0, w: '薄暮', pinyin: 'bó mù', type: 'ci', gloss: '傍晚', read: '薄暮，傍晚。' },
      { at: 0, w: '徙倚', pinyin: 'xǐ yǐ', type: 'ci', gloss: '徘徊', read: '徙倚，徘徊，来回地走。' },
      { at: 1, w: '落晖', pinyin: 'luò huī', type: 'ci', gloss: '落日余光', read: '落晖，落日的余晖。' },
      { at: 2, w: '犊', pinyin: 'dú', type: 'ci', gloss: '小牛', read: '犊，小牛。' },
      { at: 2, w: '禽', pinyin: 'qín', type: 'gu', gloss: '鸟兽通称', now: '鸟类', use: '“猎马带禽归”指猎物，不单指鸟', read: '禽，这里泛指鸟兽。' },
      { at: 3, w: '采薇', pinyin: 'cǎi wēi', type: 'ci', gloss: '隐居生活', use: '用伯夷、叔齐采薇而食的典故', read: '采薇，指隐居生活。' }
    ]
  },
  {
    no: 7, title: '黄鹤楼', author: '崔颢', dynasty: '唐',
    book: '《唐诗五首》', chapter: '二', unitLabel: '第14课',
    lead: '登楼吊古、望江思乡的名篇。前四句写仙人黄鹤的传说，后四句写登楼所见与日暮乡愁。',
    lines: [
      { p: 1, text: '昔人已乘黄鹤去，此地空余黄鹤楼。', zh: '传说中的仙人已乘黄鹤飞去，这里只留下一座空空的黄鹤楼。' },
      { p: 1, text: '黄鹤一去不复返，白云千载空悠悠。', zh: '黄鹤一去再也没有回来，千百年来只有白云悠悠飘荡。' },
      { p: 1, text: '晴川历历汉阳树，芳草萋萋鹦鹉洲。', zh: '晴日里汉阳的树木清晰可数，鹦鹉洲上的芳草长得十分茂盛。' },
      { p: 1, text: '日暮乡关何处是？烟波江上使人愁。', zh: '天色已晚，我的故乡在哪里呢？江上烟波浩渺，使人愁绪满怀。' }
    ],
    notes: [
      { at: 0, w: '昔人', pinyin: 'xī rén', type: 'ci', gloss: '指仙人', use: '传说仙人子安曾乘黄鹤在此停留', read: '昔人，指传说中的仙人。' },
      { at: 1, w: '悠悠', pinyin: 'yōu yōu', type: 'ci', gloss: '飘荡的样子', read: '悠悠，飘荡的样子。' },
      { at: 2, w: '历历', pinyin: 'lì lì', type: 'ci', gloss: '清晰可数', read: '历历，清楚分明、清晰可数。' },
      { at: 2, w: '萋萋', pinyin: 'qī qī', type: 'ci', gloss: '草木茂盛', read: '萋萋，草木茂盛的样子。' },
      { at: 2, w: '鹦鹉洲', pinyin: 'yīng wǔ zhōu', type: 'ci', gloss: '地名', use: '在黄鹤楼附近的长江中', read: '鹦鹉洲，长江中的洲名。' },
      { at: 3, w: '乡关', pinyin: 'xiāng guān', type: 'ci', gloss: '故乡', read: '乡关，故乡。' }
    ]
  },
  {
    no: 8, title: '使至塞上', author: '王维', dynasty: '唐',
    book: '《唐诗五首》', chapter: '三', unitLabel: '第14课',
    lead: '王维奉命出使边塞途中所作。以“征蓬”“归雁”自比，写出了边塞的雄浑壮阔，“大漠孤烟直，长河落日圆”是千古名句。',
    lines: [
      { p: 1, text: '单车欲问边，属国过居延。', zh: '我轻车简从要去慰问边关，以属国的身份途经居延。' },
      { p: 1, text: '征蓬出汉塞，归雁入胡天。', zh: '像随风飘飞的蓬草飘出汉家边塞，像北归的大雁飞入胡人的天空。' },
      { p: 1, text: '大漠孤烟直，长河落日圆。', zh: '大漠上一缕孤烟直上，黄河边一轮落日正圆。' },
      { p: 1, text: '萧关逢候骑，都护在燕然。', zh: '在萧关遇到侦察骑兵，得知都护正在燕然前线。' }
    ],
    notes: [
      { at: 0, w: '单车', pinyin: 'dān chē', type: 'ci', gloss: '一辆车', use: '形容轻车简从', read: '单车，一辆车，指轻车简从。' },
      { at: 0, w: '属国', pinyin: 'shǔ guó', type: 'ci', gloss: '使者身份', use: '“属国”是典属国的简称，这里指自己使者的身份', read: '属国，这里指使者身份。' },
      { at: 1, w: '征蓬', pinyin: 'zhēng péng', type: 'ci', gloss: '飘飞的蓬草', use: '比喻自己身不由己、漂泊在外', read: '征蓬，随风飘飞的蓬草。' },
      { at: 1, w: '胡天', pinyin: 'hú tiān', type: 'ci', gloss: '胡人地区', read: '胡天，指胡人居住地区的天空。' },
      { at: 3, w: '候骑', pinyin: 'hòu jì', type: 'ci', gloss: '侦察兵', use: '“骑”读 jì，指骑兵', read: '候骑，骑马的侦察兵。' },
      { at: 3, w: '燕然', pinyin: 'yān rán', type: 'ci', gloss: '山名', use: '代指前线', read: '燕然，山名，这里代指前线。' }
    ]
  },
  {
    no: 9, title: '渡荆门送别', author: '李白', dynasty: '唐',
    book: '《唐诗五首》', chapter: '四', unitLabel: '第14课',
    lead: '李白青年时出蜀所作。舟过荆门，山尽野阔，江流浩荡，月影云霞都写得开阔；“仍怜故乡水”把江水写得有情。',
    lines: [
      { p: 1, text: '渡远荆门外，来从楚国游。', zh: '我远渡荆门之外，来到楚地漫游。' },
      { p: 1, text: '山随平野尽，江入大荒流。', zh: '山峦随着平原的出现而消失，长江向广阔的原野奔流。' },
      { p: 1, text: '月下飞天镜，云生结海楼。', zh: '月影倒映江中，像天上飞来的明镜；云霞升起，结成海市蜃楼。' },
      { p: 1, text: '仍怜故乡水，万里送行舟。', zh: '我依然怜爱这故乡的江水，它不远万里送我的行舟。' }
    ],
    notes: [
      { at: 0, w: '来从', pinyin: 'lái cóng', type: 'ci', gloss: '来，到', read: '来从，来，到。' },
      { at: 1, w: '大荒', pinyin: 'dà huāng', type: 'ci', gloss: '广阔原野', read: '大荒，广阔的原野。' },
      { at: 2, w: '海楼', pinyin: 'hǎi lóu', type: 'ci', gloss: '海市蜃楼', read: '海楼，海市蜃楼。' },
      { at: 3, w: '怜', pinyin: 'lián', type: 'gu', gloss: '爱', now: '可怜、怜悯', use: '“仍怜”是“仍然喜爱”，不是可怜', read: '怜，喜爱。' }
    ]
  },
  {
    no: 10, title: '钱塘湖春行', author: '白居易', dynasty: '唐',
    book: '《唐诗五首》', chapter: '五', unitLabel: '第14课',
    lead: '写西湖早春的名篇。从孤山寺到白沙堤，一路写莺燕花草，处处是“早春”的生机。',
    lines: [
      { p: 1, text: '孤山寺北贾亭西，水面初平云脚低。', zh: '从孤山寺北面到贾公亭西面，湖水刚刚涨平，白云低垂近乎水面。' },
      { p: 1, text: '几处早莺争暖树，谁家新燕啄春泥。', zh: '几处早来的黄莺争着飞向向阳的树木，谁家新来的燕子啄来春泥筑巢。' },
      { p: 1, text: '乱花渐欲迷人眼，浅草才能没马蹄。', zh: '繁花渐渐让人眼花缭乱，浅浅的青草刚好能遮住马蹄。' },
      { p: 1, text: '最爱湖东行不足，绿杨阴里白沙堤。', zh: '我最爱湖东的景色，游赏不够，绿杨树阴里是白沙堤。' }
    ],
    notes: [
      { at: 0, w: '初平', pinyin: 'chū píng', type: 'ci', gloss: '刚刚涨平', read: '初平，刚刚涨平。' },
      { at: 0, w: '云脚', pinyin: 'yún jiǎo', type: 'ci', gloss: '低垂的云', read: '云脚，低垂的白云。' },
      { at: 1, w: '暖树', pinyin: 'nuǎn shù', type: 'ci', gloss: '向阳的树', read: '暖树，向阳的树木。' },
      { at: 2, w: '没', pinyin: 'mò', type: 'ci', gloss: '遮住', use: '读 mò，不读 méi', read: '没，遮住，读墨。' },
      { at: 3, w: '行不足', pinyin: 'xíng bù zú', type: 'ci', gloss: '游赏不够', read: '行不足，游赏不够。' }
    ]
  },
  {
    no: 11, title: '庭中有奇树', author: '《古诗十九首》', dynasty: '东汉',
    book: '课外古诗词诵读', chapter: '', unitLabel: '第14课后',
    lead: '《古诗十九首》之一。由庭院里的佳树花开，写到折花赠远、路远难达，最后点出“但感别经时”。四联八句。',
    lines: [
      { p: 1, text: '庭中有奇树，绿叶发华滋。', zh: '庭院里有一株佳美的树，满树绿叶衬托着繁盛的花朵。' },
      { p: 1, text: '攀条折其荣，将以遗所思。', zh: '我攀着枝条折下最好看的一串花，想把它赠给思念的人。' },
      { p: 1, text: '馨香盈怀袖，路远莫致之。', zh: '花香充满我的衣袖，可是天遥地远，无法送到。' },
      { p: 1, text: '此物何足贵？但感别经时。', zh: '这花有什么珍贵呢？只是有感于离别得太久了。' }
    ],
    notes: [
      { at: 0, w: '奇树', pinyin: 'qí shù', type: 'ci', gloss: '佳美的树', read: '奇树，佳美的树。' },
      { at: 0, w: '华滋', pinyin: 'huā zī', type: 'ci', gloss: '花开繁盛', use: '“华”同“花”', read: '华滋，花开得繁盛。' },
      { at: 1, w: '荣', pinyin: 'róng', type: 'ci', gloss: '花', read: '荣，花。' },
      { at: 1, w: '遗', pinyin: 'wèi', type: 'gu', gloss: '赠送', now: '遗失', use: '“遗所思”读 wèi，送给思念的人', read: '遗，读位，赠送。' },
      { at: 2, w: '馨香', pinyin: 'xīn xiāng', type: 'ci', gloss: '香气', read: '馨香，香气。' },
      { at: 2, w: '盈', pinyin: 'yíng', type: 'ci', gloss: '满', read: '盈，满。' },
      { at: 2, w: '致', pinyin: 'zhì', type: 'ci', gloss: '送达', read: '致，送达。' },
      { at: 3, w: '经时', pinyin: 'jīng shí', type: 'ci', gloss: '经历很久', read: '经时，经历很长时间。' }
    ]
  },
  {
    no: 12, title: '龟虽寿', author: '曹操', dynasty: '东汉末',
    book: '课外古诗词诵读', chapter: '', unitLabel: '第14课后',
    lead: '曹操《步出夏门行》的末章。以神龟、腾蛇起笔，转到“老骥伏枥，志在千里”，写出了老当益壮的豪情。',
    lines: [
      { p: 1, text: '神龟虽寿，犹有竟时。', zh: '神龟即使长寿，也还有死亡的时候。' },
      { p: 1, text: '腾蛇乘雾，终为土灰。', zh: '腾蛇即使能乘雾飞行，最终也会化为土灰。' },
      { p: 1, text: '老骥伏枥，志在千里。', zh: '年老的千里马躺在马槽旁，志向仍在驰骋千里。' },
      { p: 1, text: '烈士暮年，壮心不已。', zh: '有远大抱负的人到了晚年，奋发进取的雄心也不会停止。' },
      { p: 1, text: '盈缩之期，不但在天；', zh: '人的寿命长短，不只是由上天决定；' },
      { p: 1, text: '养怡之福，可得永年。', zh: '调养身心带来的福气，可以使人长寿。' },
      { p: 1, text: '幸甚至哉，歌以咏志。', zh: '幸运极了，用歌唱来表达自己的志向。' }
    ],
    notes: [
      { at: 0, w: '竟', pinyin: 'jìng', type: 'ci', gloss: '终结', use: '这里指死亡', read: '竟，终结，这里指死亡。' },
      { at: 1, w: '腾蛇', pinyin: 'téng shé', type: 'ci', gloss: '神蛇', use: '传说中能乘雾飞行的蛇', read: '腾蛇，传说中能乘雾飞行的蛇。' },
      { at: 2, w: '骥', pinyin: 'jì', type: 'ci', gloss: '良马', read: '骥，良马。' },
      { at: 2, w: '枥', pinyin: 'lì', type: 'ci', gloss: '马槽', read: '枥，马槽。' },
      { at: 3, w: '烈士', pinyin: 'liè shì', type: 'gu', gloss: '有抱负的人', now: '为正义牺牲的人', use: '“烈士暮年”指有壮志的人到了晚年', read: '烈士，有远大抱负的人。' },
      { at: 4, w: '盈缩', pinyin: 'yíng suō', type: 'ci', gloss: '长短', use: '这里指寿命的长短', read: '盈缩，长短，这里指寿命。' },
      { at: 5, w: '养怡', pinyin: 'yǎng yí', type: 'ci', gloss: '调养身心', read: '养怡，调养身心。' },
      { at: 5, w: '永年', pinyin: 'yǒng nián', type: 'ci', gloss: '长寿', read: '永年，长寿。' }
    ]
  },
  {
    no: 13, title: '赠从弟（其二）', author: '刘桢', dynasty: '东汉末',
    book: '课外古诗词诵读', chapter: '', unitLabel: '第14课后',
    lead: '借松柏喻人。狂风、冰霜都压不倒山上的松树，最后一句点明“松柏有本性”，是勉励堂弟的话。',
    lines: [
      { p: 1, text: '亭亭山上松，瑟瑟谷中风。', zh: '高山上挺拔耸立的松树，迎着山谷间瑟瑟的风声。' },
      { p: 1, text: '风声一何盛，松枝一何劲！', zh: '风声是多么猛烈，松枝又是多么刚劲！' },
      { p: 1, text: '冰霜正惨凄，终岁常端正。', zh: '冰霜正严酷凄冷，松树却终年端正挺立。' },
      { p: 1, text: '岂不罹凝寒？松柏有本性。', zh: '难道它没有遭受严寒吗？是松柏有耐寒的本性。' }
    ],
    notes: [
      { at: 0, w: '亭亭', pinyin: 'tíng tíng', type: 'ci', gloss: '挺拔', read: '亭亭，挺拔耸立的样子。' },
      { at: 0, w: '瑟瑟', pinyin: 'sè sè', type: 'ci', gloss: '风声', read: '瑟瑟，形容风声。' },
      { at: 1, w: '一何', pinyin: 'yī hé', type: 'ci', gloss: '多么', read: '一何，多么。' },
      { at: 1, w: '劲', pinyin: 'jìng', type: 'ci', gloss: '刚劲', use: '读 jìng，不读 jìn', read: '劲，刚劲，读静。' },
      { at: 2, w: '惨凄', pinyin: 'cǎn qī', type: 'ci', gloss: '严酷凄冷', read: '惨凄，严酷凄冷。' },
      { at: 3, w: '罹', pinyin: 'lí', type: 'ci', gloss: '遭受', read: '罹，遭受。' },
      { at: 3, w: '凝寒', pinyin: 'níng hán', type: 'ci', gloss: '严寒', read: '凝寒，严寒。' }
    ]
  },
  {
    no: 14, title: '梁甫行', author: '曹植', dynasty: '三国魏',
    book: '课外古诗词诵读', chapter: '', unitLabel: '第14课后',
    lead: '写边海百姓的苦难。八方气候不同，海边百姓寄身草野，妻子儿女如禽兽，狐兔在屋中穿行，读来沉痛。',
    lines: [
      { p: 1, text: '八方各异气，千里殊风雨。', zh: '八方的气候各不相同，千里之内的风雨也不一样。' },
      { p: 1, text: '剧哉边海民，寄身于草野。', zh: '海边的百姓生活多么艰苦，只能栖身在草野之中。' },
      { p: 1, text: '妻子象禽兽，行止依林阻。', zh: '妻子儿女像禽兽一样生活，行动都依靠险阻的山林。' },
      { p: 1, text: '柴门何萧条，狐兔翔我宇。', zh: '柴门多么冷清萧条，狐狸野兔在我的屋里自由穿行。' }
    ],
    notes: [
      { at: 0, w: '异气', pinyin: 'yì qì', type: 'ci', gloss: '气候不同', read: '异气，气候不同。' },
      { at: 1, w: '剧', pinyin: 'jù', type: 'ci', gloss: '艰苦', read: '剧，艰苦。' },
      { at: 1, w: '寄身', pinyin: 'jì shēn', type: 'ci', gloss: '栖身', read: '寄身，栖身，安身。' },
      { at: 2, w: '妻子', pinyin: 'qī zǐ', type: 'gu', gloss: '妻子儿女', now: '男子的配偶', use: '古义包括妻子和儿女', read: '妻子，妻子和儿女。' },
      { at: 2, w: '行止', pinyin: 'xíng zhǐ', type: 'ci', gloss: '行动停留', read: '行止，行动、停留。' },
      { at: 2, w: '林阻', pinyin: 'lín zǔ', type: 'ci', gloss: '险阻山林', read: '林阻，险阻的山林。' },
      { at: 3, w: '翔', pinyin: 'xiáng', type: 'ci', gloss: '自由穿行', read: '翔，这里指自由地穿行。' },
      { at: 3, w: '宇', pinyin: 'yǔ', type: 'ci', gloss: '房屋', read: '宇，房屋。' }
    ]
  }
];

for (const p of POEMS) {
  const paragraphs = [];
  p.lines.forEach((l) => {
    const i = (l.p || 1) - 1;
    paragraphs[i] = (paragraphs[i] || '') + l.text;
  });
  const d = {
    kind: 'guwen',
    no: p.no,
    title: p.title,
    author: p.author,
    dynasty: p.dynasty,
    book: p.book,
    chapter: p.chapter,
    unitLabel: p.unitLabel,
    sectionLabel: '',
    student: 'guwen', studentZh: '古诗文', gradeZh: '八年级',
    source: '统编版八年级上册 × 古诗文（' + p.unitLabel + '）',
    audios: VOICE,
    lead: p.lead,
    paragraphs,
    lines: p.lines,
    notes: p.notes
  };
  const file = path.join(__dirname, 'data', 'guwen' + String(p.no).padStart(2, '0') + '.cjs');
  fs.writeFileSync(file, '// 古诗文朗读 · 第 ' + String(p.no).padStart(2, '0') + ' 篇 · ' + p.title + '\n// 音色：男声 云健（正常语速）；古今异义只读古义，通假/活用/词义带类型。\nmodule.exports = ' + JSON.stringify(d, null, 2) + ';\n', 'utf8');
  console.log('OK', file, p.lines.length, '句', p.notes.length, '注');
}
