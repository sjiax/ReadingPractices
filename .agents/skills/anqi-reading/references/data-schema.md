# 安琪原文注释版 · 数据文件结构

一个 `.cjs` 文件就是这一篇的唯一真相来源：页面、音频、目录卡片都从它生成。写成 CommonJS。

## 最小示例

```js
module.exports = {
  no: 5,
  titleEn: 'A Short Passage',
  titleZh: '一篇短文',
  level: '八年级 · 词汇按初一标准扩展',
  gradeZh: '八年级',
  student: 'anqi',
  studentZh: '安琪',
  source: '人教版八年级上册 Unit 8 Section B 1b',
  unit: 8,
  unitLabel: 'Unit 8',
  part: 1,
  sectionLabel: 'Section B 1b',
  mode: 'monologue',                  // 'monologue' | 'dialogue'
  rate: { sent: '-18%', word: '-18%', phrase: '-18%' },
  voices: {
    female: { key: 'ava', label: '女声 Ava', tts: 'en-US-AvaMultilingualNeural' },
    male: { key: 'andrew', label: '男声 Andrew', tts: 'en-US-AndrewMultilingualNeural' }
  },
  defaultVoice: 'female',
  readGap: 0.12,

  leadZh: '一句话导读：谁、做了什么、为什么；再补句数、生词数和读法。',

  lines: [
    { p: 1, speaker: 'Mandy', voice: 'female', en: 'I love art.', zh: '我热爱艺术。' },
    { p: 1, speaker: 'Mandy', voice: 'female', en: 'I want to be an artist.', zh: '我想成为一名艺术家。' }
  ],

  forms: {
    art: ['art'],
    artist: ['artist'],
    want: ['want']
  },

  vocab: [
    { w: 'artist', ipa: '/ˈɑːrtɪst/', pos: 'n.', zh: '艺术家；画家', core: true,
      form: [['art', '艺术'], ['-ist', '表示人']],
      note: 'art + -ist；复数 artists',
      ex: 'The artist is painting a garden.', exZh: '这位艺术家正在画一座花园。' }
  ],

  phrases: [
    { p: 'want to be', at: 1, m: 'want to be', zh: '想成为', gloss: '想成为',
      note: 'want to be + 职业/身份',
      ex: 'She wants to be a teacher.', exZh: '她想成为一名老师。' }
  ]
};
```

## 字段规则

| 字段 | 规则 |
|---|---|
| `mode` | `monologue` 独白（只有一个说话人，女声 Ava）或 `dialogue` 对话（必须同时有 `female` 和 `male`） |
| `rate` | 固定 `{ sent: '-18%', word: '-18%', phrase: '-18%' }`；单词和短语也要一起慢下来；按用户要求可单篇覆盖（anqi03 为 `-6%`） |
| `audioVersion` | 可选，重录音频后改这个值（如 `6pct`），页面与目录会自动给音频加 `?v=…` 破缓存 |
| `lines` | 一句一行；`en` 保持原文标点、大小写、弯引号；`zh` 是这一句的译文 |
| `lines[].p` | 分组：独白按自然段；对话按“轮”（同一个人的连续几句算一轮），从 1 开始 |
| `lines[].speaker` | 显示名，如 `Host`、`Dr Lu`、`Mandy`；对话必须有 |
| `lines[].voice` | `female` 或 `male`，必须存在于 `voices` |
| `voices.female/male` | `tts` 是 Edge 音色 id；默认 Ava + Andrew，可按用户指定单篇覆盖（anqi03 用 Sonia / Ryan 英式）；单词/短语跟随 female |
| `forms` | 只写原文里真实出现的词形；同一词形不能同时属于两个词条 |
| `vocab[].w` | 词条原形；`forms` 里的实际词形用于原文匹配 |
| `vocab[].core` | 16–21 个核心词，卡片和页面会打 ★ |
| `vocab[].form` | 构词拆解 `[[片段, 含义], …]`；拆不开就写整体记忆，别硬编 |
| `vocab[].infl` | 形容词比较级/最高级；动词过去式/过去分词/现在分词/三单 |
| `vocab[].note` | 搭配、易错点、同族词；15–30 字，可用 `→` |
| `vocab[].ex/exZh` | 6–12 词短例句 + 自然中文；尽量复用原文搭配 |
| `phrases[].p` | 短语原形/模板，如 `prepare for the future` |
| `phrases[].at` | 出现在第几句（`lines` 0 基下标），必须真实存在 |
| `phrases[].m` | 这一句里实际出现的文字，必须能在 `en` 里原样找到（大小写不敏感） |
| `phrases[].gloss` | 行内单行短义，建议 3–7 字，避免两行注；不写就用 `zh` |
| `phrases[].shift` / `lift` | 可选：行内注横向微移 px / 单独抬高一层，用于避开相邻注；构建后用 `measure-notes` 量 |
| `phrases[].note` | 用法/易错点；不要写释义 |
| `phrases[].ex/exZh` | 例句 + 译文 |

## 内容约定

1. **只做原文注释**：没有选择题、逐句对照、生词表、学习顺序。页面只有一个 `<section id="text">`。
2. **一句一行**：按句号、问号、感叹号切分；每句一个 `.tx-row`，译文固定在该句下方。
3. **生词多收**：独白 45 个左右，对话 60–65 个；短语 20–30 条。标准是初一没学过的都收，基础薄弱的学生连常见词也收。
4. **详细解释**：每个词必须有音标、词性、中文、构词、记忆点、例句；形容词/动词必须有变形。
5. **行内注只显示一行中文**：音标、构词、例句都在点击卡片里。`anqi.css` 会隐藏 `.gi` 和 `.pe`，这是为了密集注不互相压。
6. **短语优先覆盖生词**：短语包住的生词不再单独顶注，但仍保留下划线和可点击；卡片里两块都会显示。
7. **对话音色**：女声 Host + 男声 Dr Lu；不要把整篇都用同一个声音。
8. **原文不改写**：保留 `Dr Lu`（不补句点）、`China’s`、`It’s` 等原文形式；朗读时才把 `Dr` 读成 `Doctor`。

## 输出文件

```
anqiNN/
  index.html
  assets/
    practice.json
    audio/
      title.mp3  full.mp3  manifest.json
      s/01.mp3 …          # 每句，按 line.voice 分配男女声
      w/01-word.mp3 …     # 生词，女声 Ava
      p/01-phrase.mp3 …   # 短语，女声 Ava
```

`full.mp3` 是 `title.mp3` + 全部 `s/NN.mp3` 的无损拼接（同格式 24kHz/48kbps MP3，播放器可连续播）。
