// 生成 guwen15–guwen23（诗词五首 + 课外古诗词诵读二）的数据文件
// 用法: node make-poems-b.cjs
const fs = require('fs');
const path = require('path');

const VOICE = [{ key: 'yunjian', label: '男声 云健', voice: 'zh-CN-YunjianNeural', rate: '0%' }];

const POEMS = [
  {
    no: 15, title: '饮酒（其五）', author: '陶渊明', dynasty: '东晋',
    book: '《诗词五首》', chapter: '一', unitLabel: '第26课',
    lead: '陶渊明归隐后的名作。“结庐在人境，而无车马喧”写心远自偏，“采菊东篱下，悠然见南山”是千古名句，末句“欲辨已忘言”点出真意难言。',
    lines: [
      { p: 1, text: '结庐在人境，而无车马喧。', zh: '我把房屋建在人来人往的地方，却听不到车马的喧闹。' },
      { p: 1, text: '问君何能尔？心远地自偏。', zh: '问我为什么能这样？只要心志高远，住地自然就显得僻静。' },
      { p: 1, text: '采菊东篱下，悠然见南山。', zh: '在东篱下采摘菊花，闲适地抬头望见南山。' },
      { p: 1, text: '山气日夕佳，飞鸟相与还。', zh: '山间的景致傍晚时最好，飞鸟结伴飞回林中。' },
      { p: 1, text: '此中有真意，欲辨已忘言。', zh: '这里面有真正的意趣，想要分辨清楚，却已忘了怎样用言语表达。' }
    ],
    notes: [
      { at: 0, w: '结庐', pinyin: 'jié lú', type: 'ci', gloss: '建造房屋', read: '结庐，建造房屋。' },
      { at: 0, w: '人境', pinyin: 'rén jìng', type: 'ci', gloss: '人聚居处', read: '人境，人聚居的地方。' },
      { at: 1, w: '尔', pinyin: 'ěr', type: 'ci', gloss: '这样', read: '尔，这样。' },
      { at: 1, w: '偏', pinyin: 'piān', type: 'ci', gloss: '僻静', read: '偏，僻静。' },
      { at: 2, w: '悠然', pinyin: 'yōu rán', type: 'ci', gloss: '闲适自得', read: '悠然，闲适自得的样子。' },
      { at: 3, w: '山气', pinyin: 'shān qì', type: 'ci', gloss: '山间景色', read: '山气，山间的景色。' },
      { at: 3, w: '日夕', pinyin: 'rì xī', type: 'ci', gloss: '傍晚', read: '日夕，傍晚。' },
      { at: 3, w: '相与', pinyin: 'xiāng yǔ', type: 'ci', gloss: '结伴', read: '相与，结伴。' },
      { at: 4, w: '真意', pinyin: 'zhēn yì', type: 'ci', gloss: '真正意趣', read: '真意，真正的意趣。' },
      { at: 4, w: '辨', pinyin: 'biàn', type: 'ci', gloss: '分辨', use: '课本作“辨”，不写“辩”', read: '辨，分辨。' }
    ]
  },
  {
    no: 16, title: '春望', author: '杜甫', dynasty: '唐',
    book: '《诗词五首》', chapter: '二', unitLabel: '第26课',
    lead: '安史之乱中杜甫困居长安所作。国破、城春、花溅泪、鸟惊心，家书抵万金，白头搔更短，句句沉痛。',
    lines: [
      { p: 1, text: '国破山河在，城春草木深。', zh: '国都破碎，山河依旧，春天的长安城荒草丛生。' },
      { p: 1, text: '感时花溅泪，恨别鸟惊心。', zh: '感伤时局，看见花开也落泪；怅恨离别，听到鸟鸣也心惊。' },
      { p: 1, text: '烽火连三月，家书抵万金。', zh: '战火连续不断，已经三个月，一封家书抵得上万两黄金。' },
      { p: 1, text: '白头搔更短，浑欲不胜簪。', say: '白头搔更短，浑欲不生簪。', zh: '白发越搔越短，简直插不住簪子了。' }
    ],
    notes: [
      { at: 0, w: '国破', pinyin: 'guó pò', type: 'ci', gloss: '国都沦陷', use: '“国”指国都长安', read: '国破，国都沦陷。' },
      { at: 2, w: '烽火', pinyin: 'fēng huǒ', type: 'ci', gloss: '战火', read: '烽火，战火。' },
      { at: 2, w: '抵', pinyin: 'dǐ', type: 'ci', gloss: '值', read: '抵，值。' },
      { at: 3, w: '搔', pinyin: 'sāo', type: 'ci', gloss: '抓挠', read: '搔，抓挠。' },
      { at: 3, w: '浑', pinyin: 'hún', type: 'ci', gloss: '简直', read: '浑，简直。' },
      { at: 3, w: '胜', pinyin: 'shēng', type: 'ci', gloss: '承受', use: '“不胜簪”读 shēng，禁受不住', read: '胜，读生，承受。' },
      { at: 3, w: '簪', pinyin: 'zān', type: 'ci', gloss: '簪子', read: '簪，簪子。' }
    ]
  },
  {
    no: 17, title: '雁门太守行', author: '李贺', dynasty: '唐',
    book: '《诗词五首》', chapter: '三', unitLabel: '第26课',
    lead: '写边塞战争的名篇。黑云、甲光、角声、燕脂，色彩浓烈；末句“提携玉龙为君死”写将士报国之心。',
    lines: [
      { p: 1, text: '黑云压城城欲摧，甲光向日金鳞开。', zh: '黑云压城，城墙仿佛要被摧毁；铠甲映着日光，像金鳞张开。' },
      { p: 1, text: '角声满天秋色里，塞上燕脂凝夜紫。', say: '角声满天秋色里，塞上胭脂凝夜紫。', zh: '号角声响彻秋日的天空，塞上将士的鲜血凝成夜间的紫色。' },
      { p: 1, text: '半卷红旗临易水，霜重鼓寒声不起。', zh: '半卷着红旗，军队逼近易水；霜重天寒，战鼓声都沉潜不扬。' },
      { p: 1, text: '报君黄金台上意，提携玉龙为君死。', zh: '为报答君王在黄金台上的知遇之恩，我提起宝剑愿为君王战死。' }
    ],
    notes: [
      { at: 0, w: '摧', pinyin: 'cuī', type: 'ci', gloss: '摧毁', read: '摧，摧毁。' },
      { at: 0, w: '甲光', pinyin: 'jiǎ guāng', type: 'ci', gloss: '铠甲光芒', read: '甲光，铠甲的光芒。' },
      { at: 1, w: '燕脂', pinyin: 'yān zhī', type: 'ci', gloss: '即胭脂', use: '这里指暮色中塞上的血色', read: '燕脂，就是胭脂，这里指血色。' },
      { at: 2, w: '临', pinyin: 'lín', type: 'ci', gloss: '逼近', read: '临，逼近。' },
      { at: 2, w: '易水', pinyin: 'yì shuǐ', type: 'ci', gloss: '河名', use: '荆轲刺秦王在此诀别，代指战场', read: '易水，河名，用荆轲诀别的典故。' },
      { at: 3, w: '黄金台', pinyin: 'huáng jīn tái', type: 'ci', gloss: '招贤台', use: '燕昭王筑台招贤的典故', read: '黄金台，燕昭王招贤的台。' },
      { at: 3, w: '玉龙', pinyin: 'yù lóng', type: 'ci', gloss: '宝剑', read: '玉龙，指宝剑。' }
    ]
  },
  {
    no: 18, title: '赤壁', author: '杜牧', dynasty: '唐',
    book: '《诗词五首》', chapter: '四', unitLabel: '第26课',
    lead: '咏史诗。由一支折戟引出前朝旧事，后两句以“东风”与“二乔”翻出新意，感慨周瑜的成功也有偶然。',
    lines: [
      { p: 1, text: '折戟沉沙铁未销，自将磨洗认前朝。', zh: '折断的铁戟沉埋在沙里还没有锈蚀，我自己拿来磨洗，认出是前朝的遗物。' },
      { p: 1, text: '东风不与周郎便，铜雀春深锁二乔。', zh: '如果东风不给周瑜方便，铜雀台深处恐怕就要锁住二乔了。' }
    ],
    notes: [
      { at: 0, w: '戟', pinyin: 'jǐ', type: 'ci', gloss: '兵器', read: '戟，古代的一种兵器。' },
      { at: 0, w: '销', pinyin: 'xiāo', type: 'ci', gloss: '锈蚀', read: '销，锈蚀。' },
      { at: 0, w: '将', pinyin: 'jiāng', type: 'ci', gloss: '拿来', read: '将，拿来。' },
      { at: 1, w: '周郎', pinyin: 'zhōu láng', type: 'ci', gloss: '周瑜', read: '周郎，指周瑜。' },
      { at: 1, w: '铜雀', pinyin: 'tóng què', type: 'ci', gloss: '铜雀台', use: '曹操所建的台', read: '铜雀，铜雀台，曹操所建。' },
      { at: 1, w: '二乔', pinyin: 'èr qiáo', type: 'ci', gloss: '大乔小乔', use: '孙策、周瑜的妻子', read: '二乔，大乔和小乔。' }
    ]
  },
  {
    no: 19, title: '渔家傲（天接云涛连晓雾）', author: '李清照', dynasty: '宋',
    book: '《诗词五首》', chapter: '五', unitLabel: '第26课',
    lead: '李清照少见的豪放词。梦魂回到天帝居所，天帝问归处，她答“路长嗟日暮”，最后愿乘长风到三山。',
    lines: [
      { p: 1, text: '天接云涛连晓雾，星河欲转千帆舞。', zh: '水天相接，云涛连着晨雾，星河转动，像千帆在飞舞。' },
      { p: 1, text: '仿佛梦魂归帝所，闻天语，殷勤问我归何处。', zh: '仿佛梦魂回到天帝的居所，听到天帝说话，殷勤地问我要回哪里。' },
      { p: 2, text: '我报路长嗟日暮，学诗谩有惊人句。', say: '我报路长嗟日暮，学诗慢有惊人句。', zh: '我回答说路途漫长，可叹天色已晚；学诗空有惊人的句子。' },
      { p: 2, text: '九万里风鹏正举。风休住，蓬舟吹取三山去！', zh: '九万里长风，大鹏正高飞。风不要停，把我的小船吹到三座仙山去！' }
    ],
    notes: [
      { at: 0, w: '星河', pinyin: 'xīng hé', type: 'ci', gloss: '银河', read: '星河，银河。' },
      { at: 1, w: '帝所', pinyin: 'dì suǒ', type: 'ci', gloss: '天帝居所', read: '帝所，天帝居住的地方。' },
      { at: 1, w: '殷勤', pinyin: 'yīn qín', type: 'ci', gloss: '情意恳切', read: '殷勤，情意恳切。' },
      { at: 2, w: '报', pinyin: 'bào', type: 'ci', gloss: '回答', read: '报，回答。' },
      { at: 2, w: '嗟', pinyin: 'jiē', type: 'ci', gloss: '叹息', read: '嗟，叹息。' },
      { at: 2, w: '谩', pinyin: 'màn', type: 'ci', gloss: '空、徒然', read: '谩，空，徒然。' },
      { at: 3, w: '鹏正举', pinyin: 'péng zhèng jǔ', type: 'ci', gloss: '大鹏高飞', use: '用《庄子·逍遥游》大鹏的典故', read: '鹏正举，大鹏正高飞。' },
      { at: 3, w: '蓬舟', pinyin: 'péng zhōu', type: 'ci', gloss: '轻快小船', read: '蓬舟，像蓬草一样轻快的小船。' },
      { at: 3, w: '三山', pinyin: 'sān shān', type: 'ci', gloss: '海上仙山', read: '三山，传说中海上的三座仙山。' }
    ]
  },
  {
    no: 20, title: '浣溪沙（一曲新词酒一杯）', author: '晏殊', dynasty: '宋',
    book: '课外古诗词诵读', chapter: '', unitLabel: '第26课后',
    lead: '伤春怀旧的小令。“无可奈何花落去，似曾相识燕归来”对仗工整，是千古名句。',
    lines: [
      { p: 1, text: '一曲新词酒一杯，去年天气旧亭台。', zh: '听一支新曲，饮一杯美酒，天气和去年一样，亭台也依旧。' },
      { p: 1, text: '夕阳西下几时回？', zh: '夕阳西下，什么时候才能回来呢？' },
      { p: 2, text: '无可奈何花落去，似曾相识燕归来。', zh: '花落去无法挽回，燕子归来却似曾相识。' },
      { p: 2, text: '小园香径独徘徊。', zh: '在小园的花香小径上独自徘徊。' }
    ],
    notes: [
      { at: 0, w: '去年天气', pinyin: 'qù nián tiān qì', type: 'ci', gloss: '去年的天气', use: '与去年相同的时节天气', read: '去年天气，去年的时节天气。' },
      { at: 2, w: '无可奈何', pinyin: 'wú kě nài hé', type: 'ci', gloss: '无法挽回', read: '无可奈何，无法挽回。' },
      { at: 2, w: '似曾相识', pinyin: 'sì céng xiāng shí', type: 'ci', gloss: '好像见过', read: '似曾相识，好像曾经见过。' },
      { at: 3, w: '香径', pinyin: 'xiāng jìng', type: 'ci', gloss: '花香小路', read: '香径，花草芬芳的小路。' },
      { at: 3, w: '徘徊', pinyin: 'pái huái', type: 'ci', gloss: '来回地走', read: '徘徊，来回地走。' }
    ]
  },
  {
    no: 21, title: '采桑子（轻舟短棹西湖好）', author: '欧阳修', dynasty: '宋',
    book: '课外古诗词诵读', chapter: '', unitLabel: '第26课后',
    lead: '写西湖春景。轻舟短棹，绿水逶迤，笙歌处处；下片写水面如琉璃，涟漪惊起沙禽。',
    lines: [
      { p: 1, text: '轻舟短棹西湖好，绿水逶迤。', zh: '划着轻舟短桨游西湖真好，碧绿的湖水曲折绵延。' },
      { p: 1, text: '芳草长堤，隐隐笙歌处处随。', zh: '长堤上芳草萋萋，隐隐的笙歌声处处相随。' },
      { p: 2, text: '无风水面琉璃滑，不觉船移。', zh: '无风时水面像琉璃一样光滑，不觉得船在移动。' },
      { p: 2, text: '微动涟漪，惊起沙禽掠岸飞。', zh: '微微泛起涟漪，惊起沙滩上的水鸟掠过湖岸飞去。' }
    ],
    notes: [
      { at: 0, w: '短棹', pinyin: 'duǎn zhào', type: 'ci', gloss: '短桨', read: '短棹，短桨。' },
      { at: 0, w: '逶迤', pinyin: 'wēi yí', type: 'ci', gloss: '曲折绵延', read: '逶迤，曲折绵延。' },
      { at: 1, w: '笙歌', pinyin: 'shēng gē', type: 'ci', gloss: '奏乐唱歌', read: '笙歌，奏乐唱歌。' },
      { at: 2, w: '琉璃', pinyin: 'liú lí', type: 'ci', gloss: '光洁的釉', use: '形容水面光滑', read: '琉璃，一种光洁的釉料，这里形容水面。' },
      { at: 3, w: '涟漪', pinyin: 'lián yī', type: 'ci', gloss: '细小的波纹', read: '涟漪，细小的波纹。' },
      { at: 3, w: '沙禽', pinyin: 'shā qín', type: 'ci', gloss: '沙洲水鸟', read: '沙禽，沙洲上的水鸟。' }
    ]
  },
  {
    no: 22, title: '相见欢（金陵城上西楼）', author: '朱敦儒', dynasty: '宋',
    book: '课外古诗词诵读', chapter: '', unitLabel: '第26课后',
    lead: '登金陵西楼所作。上片写清秋江景，下片写中原战乱、簪缨流散，末句请悲风把泪吹过扬州，沉痛之至。',
    lines: [
      { p: 1, text: '金陵城上西楼，倚清秋。', zh: '在金陵城上的西楼，倚着栏杆面对清冷的秋色。' },
      { p: 1, text: '万里夕阳垂地大江流。', zh: '万里夕阳低垂到地面，大江奔流。' },
      { p: 2, text: '中原乱，簪缨散，几时收？', zh: '中原战乱，士大夫流散，什么时候才能收复失地？' },
      { p: 2, text: '试倩悲风吹泪过扬州。', say: '试欠悲风吹泪过扬州。', zh: '请悲风把我的眼泪吹过扬州。' }
    ],
    notes: [
      { at: 0, w: '倚', pinyin: 'yǐ', type: 'ci', gloss: '倚靠', read: '倚，倚靠。' },
      { at: 2, w: '簪缨', pinyin: 'zān yīng', type: 'ci', gloss: '代指官员', use: '簪和缨是古代官员的冠饰', read: '簪缨，古代官员的冠饰，代指官员。' },
      { at: 2, w: '收', pinyin: 'shōu', type: 'ci', gloss: '收复', read: '收，收复。' },
      { at: 3, w: '倩', pinyin: 'qiàn', type: 'ci', gloss: '请、央求', read: '倩，请，央求。' },
      { at: 3, w: '扬州', pinyin: 'yáng zhōu', type: 'ci', gloss: '地名', use: '当时是抗金前线', read: '扬州，地名，当时是抗金前线。' }
    ]
  },
  {
    no: 23, title: '如梦令（常记溪亭日暮）', author: '李清照', dynasty: '宋',
    book: '课外古诗词诵读', chapter: '', unitLabel: '第26课后',
    lead: '李清照早年小令。溪亭日暮、沉醉忘归、误入藕花深处，争渡惊起鸥鹭，画面轻快活泼。',
    lines: [
      { p: 1, text: '常记溪亭日暮，沉醉不知归路。', zh: '常常记起溪亭的傍晚，喝醉了不知道回家的路。' },
      { p: 1, text: '兴尽晚回舟，误入藕花深处。', zh: '尽兴之后很晚才划船回去，误入荷花丛深处。' },
      { p: 1, text: '争渡，争渡，惊起一滩鸥鹭。', zh: '抢着划呀，抢着划呀，惊起满滩的鸥鹭。' }
    ],
    notes: [
      { at: 0, w: '溪亭', pinyin: 'xī tíng', type: 'ci', gloss: '溪边亭子', read: '溪亭，溪边的亭子。' },
      { at: 0, w: '沉醉', pinyin: 'chén zuì', type: 'ci', gloss: '喝醉', read: '沉醉，沉醉不醒，指喝醉了。' },
      { at: 1, w: '兴尽', pinyin: 'xìng jìn', type: 'ci', gloss: '尽兴', read: '兴尽，兴味尽了，尽兴。' },
      { at: 1, w: '藕花', pinyin: 'ǒu huā', type: 'ci', gloss: '荷花', read: '藕花，荷花。' },
      { at: 2, w: '争渡', pinyin: 'zhēng dù', type: 'ci', gloss: '抢着划船', read: '争渡，抢着划船。' },
      { at: 2, w: '鸥鹭', pinyin: 'ōu lù', type: 'ci', gloss: '水鸟', read: '鸥鹭，鸥鸟和鹭鸶。' }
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
