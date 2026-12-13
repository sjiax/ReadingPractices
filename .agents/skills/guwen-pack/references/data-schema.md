# 数据文件结构（guwenNN.cjs）

一篇一个 CommonJS 文件，写成 `module.exports = {...}`。页面、朗读脚本、音频、目录首页全部从它生成。

## 完整示例（截断）

```js
module.exports = {
  kind: 'guwen',
  no: 1,                                  // 该类别里的序号（目录首页卡片上的 01）
  title: '得道多助，失道寡助',
  author: '孟子', dynasty: '战国',
  book: '《孟子》三章', chapter: '一',      // 页头 kicker 用；chapter 可空
  unitLabel: '第23课', sectionLabel: '《孟子》三章 · 一',
  student: 'guwen', studentZh: '古诗文', gradeZh: '八年级',   // 目录首页分组（站点约定）
  source: '统编版八年级上册 第六单元 第23课',
  lead: '一句话导读：讲了什么、几段几句、朗读时注意什么。',
  audios: [{
    key: 'yunjian', label: '男声 云健', voice: 'zh-CN-YunjianNeural', rate: '0%',
    explain: { key: 'xiaoxiao', label: '女声 晓晓', voice: 'zh-CN-XiaoxiaoNeural', rate: '0%' }
  }],
  audioVersion: 'xiaoxiao1',

  paragraphs: [                            // 按课本分段，保留原标点
    '天时不如地利，地利不如人和。',
    '三里之城，七里之郭，环而攻之而不胜。夫环而攻之……'
  ],

  lines: [                                 // 切句后的逐句：页面一行、音频一条
    { p: 1, text: '天时不如地利，地利不如人和。',
      zh: '有利于作战的天气、时令，比不上有利于作战的地理形势……' },
    { p: 2, text: '夫环而攻之，必有得天时者矣，然而不胜者，是天时不如地利也。',
      say: '扶环而攻之，必有得天时者矣……',   // 可选：只给 TTS 的读音替换
      zh: '采用四面包围的方式攻城……' }
  ],

  notes: [
    { at: 1, w: '城', pinyin: 'chéng', type: 'gu',
      gloss: '内城',                        // 行间注第一行，越短越好
      now: '城市',                          // 只给词条卡看，不进朗读
      use: '与“郭”相对：城在内，郭在外',       // 词条卡“用法”
      read: '城，内城。' },                  // 朗读文本（见下）
    { at: 1, w: '环', pinyin: 'huán', type: 'huo',
      gloss: '包围', use: '名词作动词，“环而攻之”即四面包围',
      read: '环，名词作动词，包围。' },
    { at: 6, w: '畔', pinyin: 'pàn', type: 'tong',
      gloss: '通“叛”', use: '“畔”通“叛”，背叛；默写写“畔”',
      read: '畔，通假字，畔通叛，背叛。' }
  ]
};
```

## 字段表

| 字段 | 用途 | 必需 |
|---|---|---|
| `no` `title` `author` `dynasty` | 页面标题、页头、目录卡片 | 是 |
| `book` `chapter` `unitLabel` `sectionLabel` | 页头 kicker、目录卡片上的单元标签 | 否 |
| `student` `studentZh` `gradeZh` | 目录首页按组生成 Tab | 是（本站约定） |
| `source` | 页脚“原文来源” | 是 |
| `lead` | 标题下的导读（一句话） | 是 |
| `paragraphs` | 分段原文；只用于校验和目录 | 是 |
| `lines` | 逐句：`p` 段号、`text` 原文、`zh` 译文、`say` 可选 | 是 |
| `notes` | 行间注 + 词条卡 + 词条音频 | 是（可空数组） |
| `audios` | 音色声明：`key` 即原文音频目录 `assets/audio/<key>/`，`explain.key` 即讲解音频目录 | 是 |
| `audioVersion` | 重录音频后改它，页面给所有音频 URL 加 `?v=…` 破缓存 | 重录时必填 |
| `scriptNotes` | 可选：朗读脚本末尾给用户确认的条目 | 否 |

## 切句规则

- 只按 `。` `？` `！` `；` 断开，**分号另起一行**，逗号留在句内。
- 每句 `text` 按顺序拼起来，必须与 `paragraphs[]` 完全一致（去空白后逐字相等），
  `build-guwen-script.cjs` / `build-guwen.cjs` 都会校验，不一致直接退出。
- 一句太长会影响排版，30 字以上建议在分号处再断。

## 词条 notes

| 字段 | 说明 |
|---|---|
| `at` | 第几句（0 基），必须是 `lines` 里真实存在的下标 |
| `w` | 原文里出现的词（必须能在该句 `text` 里找到，否则构建报错） |
| `pinyin` | 拼音（只在词条卡里显示，行间注不带拼音） |
| `type` | `gu` 古今异义（金）/ `tong` 通假字（绿）/ `huo` 词类活用（蓝）/ `ci` 普通词义（青） |
| `gloss` | 行间注第一行：2–5 字为宜，太长会压到隔壁注 |
| `now` | 今义，**只进卡片**，不要写进 `read` |
| `use` | 卡片里的“用法”一行：易错点、搭配、判断句等 |
| `read` | 朗读文本，见下表 |
| `say` | 可选：词条朗读的读音替换（不写就用 `read`），处理 TTS 读错的字 |
| `nudge` | 可选：横向微移 px（`auto-nudge.cjs` 会写） |
| `align` | 可选：`left` / `right`，行首/行尾的词贴边对齐，避免被裁 |

**朗读文本（read）三种口径**（这是用户最在意的部分）：

| 类型 | 模板 | 例子 |
|---|---|---|
| 古今异义 | `词，古义。` | `池，护城河。` |
| 通假字 | `词，通假字，A通B，含义。` | `畔，通假字，畔通叛，背叛。` |
| 词类活用 | `词，<活用类型>，含义。` | `箕畚，名词作状语，用箕畚装。` |
| 普通词义 | `词，释义。` | `徙倚，徘徊，来回地走。` |

- **绝对不要**在 `read` 里读“今义” —— 学生容易听混。
- 同一词在不同句可以再来一条（例：“恒”在“人恒过”和“国恒亡”各解释一次）。

## 多音字：`lines[].say`

TTS 会读错的多音字，用**同音字**替换，只在音频里生效，页面仍显示原文。

| 原文 | say 里换成 | 例子 |
|---|---|---|
| 夫（发语词 fú） | 扶 | 扶环而攻之 |
| 说（傅说 yuè） | 悦 | 傅悦举于版筑之间 |
| 曾（zēng / céng） | 增 / 层 | 增益其所不能 / 层不能损魁父之丘 |
| 荷（hè） | 贺 | 贺担者三夫 |
| 亡（wú） | 无 | 无以应 |
| 邪（yé） | 耶 | 可得而犯耶 |
| 女（汝 rǔ） | 汝 | 往之汝家 |
| 被（pī） | 披 | 军士吏披甲 |
| 塞（sè） | 涩 | 惩山北之涩 |
| 长（cháng） | 常 | 常息曰 |
| 骑（jì） | 计 | 将以下计送迎 |
| 革（gé） | 格 | 兵格非不坚利也（TTS 会误读成 jí） |

## 音色 audios（两套：原文 + 讲解）

```js
audios: [{
  key: 'yunjian', label: '男声 云健',
  voice: 'zh-CN-YunjianNeural', rate: '0%',        // 原文（title / full / s / single）
  explain: {
    key: 'xiaoxiao', label: '女声 晓晓',
    voice: 'zh-CN-XiaoxiaoNeural', rate: '0%'      // 词条解析 c/ 和译文 z/
  }
}],
audioVersion: 'xiaoxiao1'                          // 重录后改一下，页面给音频 URL 加 ?v=…
```

- `key` 决定原文音频目录名（`assets/audio/yunjian/`），`explain.key` 决定讲解音频目录名（`assets/audio/xiaoxiao/`）；目录里已经有的 **整套** 音频会被跳过，所以要重录得先删掉对应的子目录（`s/`、`z/`、`c/`；`single.mp3` 每次重拼）。
- `single.mp3`（整篇连续版）由各小段按 `title →（s → c… → z）` 顺序拼接，所以一篇里男声女声混排；不再用“一整个文本一次合成”。
- `pitch` 可选（云健、晓晓都不需要）；语速用 `0%`（正常），用户要更慢再给负值（原文和讲解可以给不同的 rate）。
- 想比较音色：`node D:\_文文安琪\文文\_试听\make-voice-test.cjs` 生成 `D:\_文文安琪\文文\_试听\voice-test\index.html`。

## 构建时校验（不通过直接退出）

1. `lines` 拼接 ≠ `paragraphs` → 退出码 2。
2. `notes[].at` 越界、`notes[].w` 不在该句原文里、同一句同一词重复 → 退出码 2。
3. 页面引用的音频不存在 → 打印“缺失 N”，提示还没生成完。
