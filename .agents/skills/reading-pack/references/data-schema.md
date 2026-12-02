# 数据文件结构（data.cjs）

只有一份数据，页面和全部音频都从它生成。写成 CommonJS：`module.exports = { ... }`。

## 完整示例

```js
module.exports = {
  no: 1,                                  // 第几篇，用于标题与页脚
  titleEn: 'A Letter of Thanks on Labor Thanksgiving Day',
  titleZh: '劳动感谢日的一封感谢信',        // 8–12 字，别硬译
  level: '中职三年级 · 词汇难度按初中一年级筛选',
  source: '阅读练习1(答案ABCDD)',           // 原文件名
  audios: [                               // 只有女声 Ava 一套；男声目录已删除
    { key: 'ava', label: '女声 Ava', sent: 'Ava Multilingual', word: 'Ava Multilingual', phrase: 'Ava Multilingual' }
  ],                                      // key = assets/audio/<key>/ 子目录；唯一一套也是默认
  leadZh: '导读一句话：谁、做了什么、为什么；再补字数、段数、适用读法。',

  paragraphs: [                           // 原文，按段落，保持原标点
    'Every year on November 23, Japan celebrates ...',
    'Who is a worker? ...'
  ],

  lines: [                                // 逐句切分：页面逐行对照 + 逐句音频
    { p: 1, en: 'Every year on November 23, Japan celebrates ...', zh: '每年 11 月 23 日 ...' },
    { p: 1, en: 'The name of this holiday includes the word "labor."', zh: '这个节日的名称里包含 ...' }
  ],

  translation: [                          // 可选：整段译文，只用于作者自检
    '每年 11 月 23 日，日本都会庆祝 ...'
  ],

  forms: {                                // 生词在原文里的实际词形（高亮匹配用）
    celebrate: ['celebrates'],
    sweep: ['sweeping'],
    describe: ['described'],
    detail: ['details'],
    'primary school': ['primary schools']
  },

  vocab: [
    { w: 'recognition', ipa: '/ˌrekəɡˈnɪʃn/', pos: 'n.', zh: '认可，承认；认出', core: true,
      form: [['re-', '再'], ['cogn', '知道（同 know）'], ['-ition', '名词后缀']],
      note: '动词 recognize（认出）→ 名词 recognition',
      ex: 'The letter is a form of recognition of her work.', exZh: '这封信是对她工作的一种认可。' },
    { w: 'smooth', ipa: '/smuːð/', pos: 'adj.', zh: '平滑的，平顺的', core: true,
      form: [['smooth', '整体记忆（古英语 smōth）']],
      infl: '比较级 smoother；最高级 smoothest',          // 形容词：比较级/最高级
      note: '比较级 smoother 就出现在课文里',
      ex: 'This route is smoother.', exZh: '这条路更平顺。' },
    { w: 'guide', ipa: '/ɡaɪd/', pos: 'v.', zh: '引导，指引',
      form: [['guide', '整体记忆']],
      infl: '过去式 guided；过去分词 guided；现在分词 guiding；三单 guides',  // 动词：时态变化
      note: '也可作名词“导游、指南”',
      ex: 'The arrows guide you to the exit.', exZh: '箭头把你引向出口。' }
  ],

  phrases: [
    { p: 'show gratitude to sb', at: 2, m: 'show gratitude to', zh: '向某人表示感激',
      gloss: '向某人表示感激',             // 可选：行内注的短义；不写就用 zh（长了解释会压到旁边的注）
      note: 'gratitude 不可数；也可说 show sb gratitude',   // 可选：用法补充
      ex: 'We should show gratitude to our parents.', exZh: '我们应该感激父母。' }
  ],

  questions: [
    { q: 'When do people in Japan celebrate Labor Thanksgiving Day?',
      qZh: '日本人在什么时候庆祝劳动感谢日？',
      options: [
        { k: 'A', t: 'November 23', tZh: '11 月 23 日' },
        { k: 'B', t: 'October 23', tZh: '10 月 23 日' },
        { k: 'C', t: 'November 13', tZh: '11 月 13 日' },
        { k: 'D', t: 'December 23', tZh: '12 月 23 日' }
      ],
      answer: 'A',
      evidence: 'Every year on November 23, Japan celebrates a special holiday called Labor Thanksgiving Day.',
      evidenceZh: '细节题：文章第一句直接给出时间。' }
  ]
};
```

## 字段用途

| 字段 | 谁用 | 必需 |
|---|---|---|
| `no` `titleEn` `titleZh` `leadZh` `source` | 页头、页脚、朗读开头的标题 | 是 |
| `paragraphs` | 整篇朗读、段落划分 | 是 |
| `lines` | 逐句对照、逐句音频、生词高亮 | 是 |
| `vocab` / `forms` | 生词表、逐词音频、原文行内高亮 | 是 |
| `vocab[].gloss` | 可选：原文行内注的短义（不写就取 `zh` 第一个义项） | 否 |
| `vocab[].phraseNote` | 可选：该词在某个短语里时，把短义/音标并进短语第二行（如 least → `last but not least · least 最少 /liːst/`），避免两层注重叠 | 否 |
| `vocab[].form` / `vocab[].note` | 生词表里的构词拆解、弹窗里的"构词 + 记" | 是 |
| `vocab[].infl` | 弹窗与生词表里的「变形」一行（形容词比较级/最高级、动词时态） | 否（形容词、动词必写） |
| `phrases` / `at` | 原文行间短语注、短语卡、短语音频 | 是 |
| `phrases[].m` | **必写**：短语在原文里实际出现的文字（如 `turn sth into sth` → `turn`），大小写不限；找不到就不标 | 是 |
| `phrases[].gloss` | 可选：行内注的短义（长解释会压到旁边的注时用） | 否 |
| `phrases[].shift` / `phrases[].lift` | 可选：行内注横向微移 px / 单独抬一层，用于避开同行的其他注 | 否 |
| `phrases[].note` | 短语卡里的「用法：…」（只写用法/易错点，别写释义） | 否 |
| `questions` | 题目区 | 是 |
| `level` | 仅供人看，页面不显示 | 否 |
| `student` / `studentZh` / `gradeZh` | 目录首页按学生分组、篇目页头 kicker（站点约定，默认 `wenwen` / 文文 / 中职三年级） | 否 |
| `unit` / `unitLabel` / `part` / `sectionLabel` | 课本篇目的单元与板块，页头亮出「Unit 6 · Section B 1b」，列表页显示同款标签并按 `unit`+`part` 排序 | 否 |
| `audios` | 音色声明，`[{ key, label, sent, word, phrase }]`：`key` 对应 `assets/audio/<key>/`；**只登记 ava 一套**（句子/单词/短语同为 Ava），菜单只显示 Ava；`andrew/` 已删除 | 否 |
| `defaultVoice` | 保留字段；只有一套 Ava 时可省略 | 否 |
| `readGap` | 自动逐句朗读每句之后的额外延迟秒数（缺省 `0.05`；句子音频自带头尾静音，实际间隔接近全文朗读） | 否 |
| `rate` | 单篇语速覆盖 `{ sent, word, phrase }`，如全篇 `'-26%'`；不写就是句子 `-6%`、单词/短语 `-8%`。命令行参数优先于它 | 否 |
| `voices` | 旧字段（单套音色文案），`audios` 出现后不再需要；老数据仍兼容 | 否 |
| `translation` | 作者自检（原文不再显示整句译文） | 否 |

## 硬性规则

1. **`lines` 必须能拼回 `paragraphs`**：同一 `p` 的 `en` 用空格连接、压缩空白后，要与该段原文完全一致。`build-html.cjs` 会校验，不一致会打印两段文本并以退出码 2 结束。
2. **`forms` 只放原文里真实出现的词形**：`celebrates`、`swept`、`details`、`schools`。写错不会报错，但也不会高亮。
3. **短语在原文里按 `m` 标色/加注**：`phrases[].m` 必须能在 `at` 指向的句子里原样找到（大小写不限）；带 `sb/sth/…` 的模板短语写实际出现的词（如 `turn sth into sth` → `turn`），不要写模板本身。短语内部的生词不再单独加行内注，由短语注覆盖；短语与生词完全重合时只解释生词（卡片里两块都有）。
4. **`at` 必须指向真实存在的句子**（`0 ≤ at < lines.length`）。可以多对一：一句话里有两条短语就写两个相同 `at`，页面会把它们摞在同一块注解里；没有短语的句子不显示注解块。
5. **重叠处理**：短语范围可以包住生词（生词仍高亮、可点）；短语和生词范围完全重合时合并成一张卡，行内只解释生词；部分交叠的以短语为准。同一行相邻的注如果横向重叠，用 `gloss` 缩短、`shift` 横移或 `lift` 抬层处理，改完用脚本量 `.gl/.pnh` 的 rect 交叉。
6. **`vocab[].core`**：`true` 会在表格里打 ★。35–45 个生词里一般 16–20 个带 ★。
6.1 **顺序按出现先后排**：新词插到对应句附近，别一律追加到末尾。插入会使后续序号整体后移，`assets/audio/w/` 里的文件名是按序号拼的，所以**必须整组重新生成**（先删 `w/` 再跑 `build-audio-assets.cjs`），否则音频和单词对不上。改完生词数记得重跑 `build-catalog.cjs`（首页卡片上的"43 个生词"来自这里）。
7. **`evidence`** 必须是原文原句（可一句，也可用 ` / ` 连两三句），不要改写。
8. **`questions[].options` 顺序**就是 A/B/C/D，`answer` 用字母。
9. **每个生词都要有 `form` 和 `note`**：
   - `form` 是 `[[片段, 含义], …]`，按"前缀 → 词根 → 后缀"从左到右写，弹窗渲染成 `re- 再 + cogn 知道 + -ition 名词后缀`，生词表里也有一行紧凑版。
   - 拆不开的词（如 `ceremony`、`sweep`）写 `form: [['原词', '拉丁语……，整体记忆']]`，别硬编词根。
   - `note` 写同族词、搭配、不规则变化，一句 15–30 字，用 `→` 表示派生方向。
   - **`infl`（变形）**：形容词写 `比较级 X；最高级 Y`（短词 `-er/-est`，长词 `more/most`），动词写 `过去式 X；过去分词 Y；现在分词 Z；三单 W`。不可分级的形容词（`final`、`opposite`、`daily`、`colored`）和名词不用写。中文标签用 `；` 分隔，页面直接显示在卡片和表格里。
   - 常见词缀注释统一口径：`-tion/-ition/-ion` 名词后缀、`-ment` 名词后缀（表行为或结果）、`-ate/-ify` 动词后缀、`-ive/-able/-ary/-ous` 形容词后缀、`-ly` 副词后缀、`re-` 再/回、`ex-/ef-` 向外、`de-` 向下/分开、`pro-` 向前、`pre-` 在前、`spect` 看、`duct` 引导、`scrib` 写、`port` 拿/运。

## 原文行间注（2026-11 定稿）

- 原文由 `lines` 渲染成连续段落：`<p class="tx-para">`，每句一个 inline `<span class="sent" data-say>`；段首 `text-indent:2em`，段落之间留白。**不再一句一行、不再渲染整句译文**（`translation` 只给作者核对）。
- 文章英文标题居中，并用同一套 `vocab` / `phrases` 自动匹配标题里的生词/短语加注（标题注在标题上方）；说明文字与按钮在标题上方，打印时全部隐藏。
- 生词注：两行，中文（PingFang）在上、单词+音标在下；短语注：两行，中文（楷体）在上、短语原型在下。只靠下划线颜色区分（生词金色 `#9c6a10`、短语绿色 `#1c6047`），**不加底色**。
- 行高：屏幕 3.2、打印 3.5；两行注约 32px，行高再小会压到上一行文字。
- 同一行相邻注可能横向重叠：先加 `gloss` 缩短，再 `shift` 横移，最后 `lift` 抬层；改完用脚本量 `.gl/.pnh` 的 rect 交叉。
- 双击 `.sent` 播整句并加金色底（`#ffe19a`，上下 2px padding），结束后自动移除；原文可划词，`.gl/.pnh` 设 `user-select:none`，划词时不会误弹卡。
- 「显示生词注」收起注，同时把行高压回 1.9；「打印原文」只输出这一节（A4：标题 + 连续段落 + 行间注），**不含说明文字/按钮**。
- 自动朗读：播放条「▶ 自动朗读」先播标题 `title.mp3`，再按 `.sent` 顺序播 `s/NN.mp3`，`ended` 后按 `readGap`（默认 0.05s）接下一句；←/→ 或「上一句/下一句」切换，空格暂停/继续；点其他播放/生词/短语退出自动模式。

## 生词怎么选（初中一年级水平）

- 标准是**初一**：初一没学过的都要收，一般 **35–45 个**。`smoother`、`modern`、`choice`、`hall`、`daily`、`however`、`design` 这个级别都算生词。
- 收：抽象词、派生词、复合词（`hard-working`、`hand-drawn`）、常见但学生没掌握的副词（`carefully`、`safely`）。
- 不收：`holiday` `worker` `doctor` `teacher` `picture` 这种最基础的词；`important`、`during` 这类如果学生吃力，收进来并在 `note` 里写清搭配。
- `pos` 用缩写：`v.` `n.` `adj.` `adv.` `v. / n.`。
- `ex` 造一句 6–12 词的短句，尽量复用原文搭配；`exZh` 给自然中文。
- 音标用**美式**，带重音符号；词尾 `r` 不要省。
