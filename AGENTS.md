# 工作区约定（文文 / 英语阅读练习站）

本文件放在仓库根（= 站点根），同时硬链接到 `D:\_文文安琪\文文\AGENTS.md`，DSH 从工作区根读它、git 从仓库根追踪它，两边是同一个文件。

技能负责“把一篇阅读材料做成学习包”的通用流程；站点长什么样、放在哪、怎么发布，看这里。两者冲突时以本文件为准。

## 1. 仓库与目录

**仓库根就是站点根，也是 Cloudflare 的发布目录**（`sjiax/ReadingPractices`，公开仓库）。

```
Practices/                     # 仓库根 + 站点根
  index.html                   # 目录首页（脚本生成，勿手改）
  404.html
  README.md                    # 仓库说明（公开，页面不引用）
  assets/                      # 全站共享静态资源（脚本生成，勿手改）
    style.css  app.js          # 文文/安琪旧版五板块页面统一用 ../assets/…
    anqi.css  anqi.js          # 安琪 03 起「原文注释」专用版式与交互
  wenwenNN/ · anqiNN/          # 每篇一个目录，名字就是 URL（学生前缀 + 两位序号）
    index.html
    assets/  practice.json · audio/ava/{title,full,s,w,p}   # 文文/安琪旧版
             practice.json · audio/{title,full}.mp3 + s/w/p  # 安琪 03 起
  source/                      # 原始 PDF 素材（存档用；公开仓库，等于公开可下载）
  tools/                       # 生成脚本 + 模板 + 源数据（公开，但不会被页面引用）
    build-*.cjs  check-links.cjs  test-bubble.cjs  list-voices.cjs  sample-voices.cjs
    assets/    style.css、app.js（模板源，build-html 复制到站点根 assets/）
    data/      wenwenNN.cjs · anqiNN.cjs（每篇的唯一源数据，含原文/译文/生词/短语；旧版含题目）
    node_modules/              # 本地依赖，.gitignore 排除，不进仓库
  .agents/skills/reading-pack/ # 通用五板块技能（文文/安琪 01–02）
  .agents/skills/anqi-reading/ # 安琪 03 起「原文注释」专用技能
  .agents/skills/guwen-pack/   # 古诗文技能
  AGENTS.md                    # 本文件
  .gitignore
```

- 新篇目目录一律 `Practices\<student>NN`：`wenwen01…`（文文）、`anqi01…`（安琪），**两位 ASCII 序号、每个学生各自从 01 数起**（所以 `wenwen05` 和 `anqi02` 可以同时存在）。**不要套 `网页版\`**，不要中文目录名，不要空格。
- **两个人共用一套站点**：谁的文章由目录前缀和数据里的 `student`（`wenwen` / `anqi`）、`studentZh`、`gradeZh` 决定，三者必须一致。首页用三个 Tab 分开（文文 · 中职三年级 / 安琪 · 八年级 / 古诗文 · 八年级，默认文文），篇目页头 kicker 显示「学生 · 年级 · 第 NN 篇」，这个 NN 是**该学生自己的序号**（数据里的 `no`，不是全站流水号）。
- 历史目录名 `practice01…practice05` 已改为 `wenwen01–03`、`anqi01–02`；站点根的 `_redirects` 给旧地址做了 301，别删。
- `tools/` 会被静态发布成 `/tools/…`。这是**有意为之**（开源仓库，没什么可藏的）。`.agents/` 以点开头，通常不会被发布。
- `tools/node_modules`、`tools/shots`、`*.bak`、`_test_*.html` 不进仓库，也不会被发布。
- **临时文件 / 导出物**：安琪相关的（英语、古诗文都算）统一放 `D:\_文文安琪\安琪`，不要丢在 `%TEMP%`；导出文件用自解释的名字（如 `第六单元-第23课-《孟子》三章 一.mp3`）。
- **样式和交互全站只有一份**：`assets/style.css`、`assets/app.js` 是基础版式/交互；安琪 03 起另加共享的 `assets/anqi.css`、`assets/anqi.js`（只覆盖注释版页面）。各篇页面用 `../assets/…` 引用；每篇的 `assets/` 只留本篇的 `practice.json` 和音频。改基础版式/交互只改 `tools/assets/`（同步技能 `assets/`）；改注释版只改 `anqi-reading/assets/`，不要动旧页面。

## 2. 首页与单篇的结构

**目录首页**（`Practices/index.html`）只做导航：**三个 Tab**——「文文 · 中职三年级」「安琪 · 八年级」「古诗文 · 八年级」，**默认显示文文**；每个 Tab 里是一行一张卡片（序号、中文名、英文标题、统计标签、「开始学习 →」），课本篇目的卡片前面带「Unit 6 · Section B 1b」这样的单元标签，右上「排序」可切换**按单元**（默认，无单元的后置）/ **按编号**，Tab 上标本篇数，切换用内联 JS（支持 `#wenwen` / `#anqi` / `#guwen` 深链）。首页**不放**原文和题目。

卡片右侧还有一个圆形「＋」：点一下把这篇加入「循环播放」列表（按点击先后排序，序号显示在按钮上），底部出现播放条（上一首 / 播放暂停 / 下一首 / 清空），一篇播完自动接下一篇、循环播放，不显示原文，适合手机上听。**古诗文篇播整篇 mp3**：`assets/audio/yunjian/single.mp3` 是把「标题 → 每句原句 → 该句词条 → 译文」这些**小段 mp3 按顺序拼接**的完整讲解（原文是男声、词条与译文是女声，所以一篇里两个声音，见 §4 古诗文音色），卡片上的「⬇ 音频」直接下载它；英文篇播整篇朗读——旧版在 `assets/audio/ava/full.mp3`，安琪 03 起在 `assets/audio/full.mp3`。列表和当前篇序存在 `localStorage`（`rp.playlist.v1`），刷新后自动恢复。播放条上方有字幕条：古诗文篇按 `assets/practice.json` 里的 `subs`（与 `clips` 一一对应的文本）和各小段 mp3 时长、随 `single.mp3` 时间轴显示当前「标题 / 原文 / 词条 / 译文」；播放条上的「字幕」按钮可开关（存 `localStorage.rp.playlist.cc.v1`），英文篇不显示字幕。

**文文篇 / 安琪 01–02**（旧版五板块，`reading-pack`）：

1. 「← 所有篇目」+ 标题区（中文名、英文标题、统计、导读）；
2. 吸顶播放条（自动朗读 / 变速 / 音色（只有 Ava）/ 点词自动发音）；
3. **一 原文**：连续段落（段首缩进 2em），生词/短语两行小注压在词上方、只靠下划线颜色区分，不显示整句译文；双击句子播整句并加金底；
4. **二 阅读理解题**；三 逐句对照；四 重点生词；五 建议学习顺序。

**安琪 03 起**（`anqi-reading`，只保留原文注释）：

1. 页头（学生、年级、第几篇、标题、统计、导读、音色说明）；
2. 吸顶播放条（自动朗读 / 上一句 / 下一句 / 变速 / 点词自动发音）；
3. **唯一板块「原文注释」**：标题 + 一句英文一行 + 句下中文译文 + 行间金色/绿色下划线；对话篇按轮显示说话人，女声蓝、男声绿；
4. 页脚（来源、词汇标准、朗读音色与语速、构建时间）。

**从安琪第 03 篇起，不再制作阅读理解题、逐句对照、重点生词表、建议学习顺序这四个板块。** 页面只有一个 `<section id="text">`；行内注只显示一行中文，音标/构词/变形/例句在点击卡片里。

首页读各篇的 `assets/practice.json`，篇目读 `tools/data/wenwenNN.cjs`（或 `anqiNN.cjs`）。**加新篇后必须重跑 `build-catalog.cjs`**。

## 3. 部署（Cloudflare Pages）

| 项 | 值 |
|---|---|
| 连接方式 | Git 集成（push → 自动部署，实测 75–105 秒生效） |
| 生产分支 | `main`（其他分支 → 预览部署） |
| 构建命令 | 留空（没有构建步骤） |
| 构建输出目录 | `/`（仓库根就是站点根） |
| 入口 | `index.html`（目录请求自动回落） |
| 404 | `404.html` |
| 自定义域名 | `https://wenwen.sjiax.ccwu.cc/` |

- **不需要 `*.js` 入口**：`index.html` 就是云端认的首页。JS 只在写 Workers 函数或 SPA 重写时才需要。
- 链接全部相对路径（`./wenwen01/index.html`、`../index.html`）；不要 `/wenwen01/` 这种绝对路径。
- 旧地址（`/practice01/` … `/practice05/`）靠站点根 `_redirects` 301 到新目录；再加新篇不用动它。
- 每篇页头的 `← 所有篇目` 指向 `../index.html`，所以篇目必须正好在站点根下一层。
- 缓存：HTML 与共享的 `assets/*.css|js` 都是 `max-age=0, must-revalidate`，改完刷新即生效；音频文件名固定，若发现“改了音频线上还是旧的”，在链接上加个 `?v=2` 或等缓存过期。

## 4. 新增一篇的标准动作

### 文文篇 / 安琪 01–02（五板块，reading-pack）

```powershell
Set-Location "D:\_文文安琪\文文\Practices\tools"
$data = ".\data\wenwenNN.cjs"
$web  = "..\wenwenNN"
# 以后只做女声 Ava 一套：句子、单词、短语全部用同一个女声
node build-tts.cjs          $data "$web\assets\audio\ava" en-US-AvaMultilingualNeural "-6%"
node build-audio-assets.cjs $data $web en-US-AvaMultilingualNeural "-6%" en-US-AvaMultilingualNeural en-US-AvaMultilingualNeural ava
node build-html.cjs         $data $web
node build-catalog.cjs      ".."
node check-links.cjs        ".."
```

收尾必须：`缺失 0` + 链接 `缺失 0` + 首页出现新卡片 + 篇目顶部能返回 + 冒泡回归（`node ..\.agents\skills\reading-pack\scripts\test-bubble.cjs ..\wenwenNN`）通过。

### 安琪 03 起（只做原文注释，anqi-reading）

```powershell
Set-Location "D:\_文文安琪\文文\Practices\tools"
$data = ".\data\anqiNN.cjs"
$web  = "..\anqiNN"
node build-anqi-audio.cjs $data $web        # 默认 -18%，对话自动男女双声
node build-anqi-html.cjs  $data $web        # 单板块 + 逐句译文
node check-anqi.cjs       $data $web
node build-catalog.cjs    ".."
node check-links.cjs      ".."
```

收尾必须：`check-anqi` 报 `缺失/异常 0` + 链接 `缺失 0` + 首页安琪组出现新卡片 + 篇目顶部能返回 + 390px 无横向滚动 + 打印预览只有原文注释。

- 安琪 03 起的完整流程、数据字段、自检清单见 `.agents/skills/anqi-reading/SKILL.md`；不要再用 `build-html.cjs` 生成安琪新篇。
- 数据里要写 `student` / `studentZh` / `gradeZh` / `no`；安琪新篇还要写 `mode`（`monologue` / `dialogue`）、`voices`、`rate: { sent, word, phrase }`（默认全部 `-18%`）和 `lines`（一句一行，含 `zh`）。
- 目录名前缀必须和数据里的 `student` 一致。

音频约定（2026-11 定稿）：**旧版五板块只有女声 Ava 一套**，音频放 `assets/audio/ava/`；页面播放条保留「音色」菜单，但只有「女声 Ava」一个选项。**只有整组齐（full.mp3 + 全部 s/w/p）的套才会被登记/显示**，半套会被 `build-html` 跳过并打印警告。男声 `andrew/` 目录已删除，不再保留。

- **女声 `ava` 一套**：句子、单词、短语全部用 `en-US-AvaMultilingualNeural`；不再生成男声版本。
- 语速默认：句子 `-6%`，单词与短语 `-8%`；短语整条连读、不逐词断开。**单篇要更慢时在数据里写 `rate: { sent, word, phrase }`**（如 `wenwen06` / `wenwen07` 按用户要求全部用 `-26%`），命令行参数优先于数据、数据优先于默认。
- **2026-12 的状态**：旧版英语篇目默认只登记 `ava` 一套；头部「音色」菜单保留，但只有「女声 Ava」一个选项。所有旧男声音频已删除并用 Ava 重录。
- **旧版也可按用户要求加第二套人声（2026-12-04 起，`wenwen08` 首例）**：数据里 `audios` 写多条（如 `{ key: 'sonia', label: '女声 Sonia（英式）', sent/word/phrase: 'Sonia（英式）' }`），音频各自放 `assets/audio/<key>/{title,full}.mp3 + s/w/p`，默认仍是 `ava`（`defaultVoice` 不写就是 ava）。生成时 `build-audio-assets.cjs` 的第 8 个参数就是套目录名（`sonia`），`build-tts.cjs` 的目录参数给 `<web>/assets/audio/sonia`；`build-html` 只登记整套齐全的套，`app.js` 在有多套时才启用「音色」切换（存 `localStorage.rp.voice`），句子 `data-say`、生词/短语卡、播放条时长、页脚说明都会跟着换。新增的第二套一律换目录（`sonia/` 这种新路径），不要覆盖 `ava/` 的同名文件，省得踩缓存。
- **安琪 03 起（默认 -18%）**：句子、单词、短语默认全部 `-18%`；**按用户指定可单篇覆盖**（如 anqi03 在 2026-12 按要求改为 `-6%`）。音频平铺在 `assets/audio/{title,full}.mp3 + s/w/p`。独白篇默认全用 Ava；**情景对话默认 Ava（女声 Host）+ Andrew（男声 Dr Lu）**，同一篇内按 `lines[].voice` 分配，`full.mp3` 是标题 + 各句 mp3 的顺序拼接。**音色也可按用户指定单篇覆盖**：改数据里的 `voices.female/male`，单词/短语跟随 `female`（anqi03 在 2026-12 改为 Sonia / Ryan 英式）。不要因为旧约定“只有 Ava”而把对话读成单声。
- **重录音频后必须破缓存**：在数据里加/改 `audioVersion`（如 `audioVersion: '6pct'`），`build-anqi-html`、`build-html`（旧版）和 `build-catalog` 会自动给音频 URL 加 `?v=…`；只换 mp3 文件而 URL 不变时，Cloudflare 可能继续返回旧音频。
- **古诗文篇（2026-12-13 起）两套音色**：**原文**（`title.mp3`、`full.mp3`、`s/NN.mp3`、`single.mp3` 里的原句段）用**男声 云健** `zh-CN-YunjianNeural`；**词条解析 `c/` 和译文 `z/`** 用**女声 晓晓** `zh-CN-XiaoxiaoNeural`，均正常语速 `0%`。数据里 `audios[0]` 写原文音色，新增的 `audios[0].explain` 写讲解音色；音频分别落在 `assets/audio/yunjian/`（title/full/single/s）和 `assets/audio/xiaoxiao/`（z/c）。`single.mp3` 不再“一次合成”，而是把小段按 `title →（s → c… → z）` **顺序拼接**（同格式 MP3 帧相接），所以整篇讲解里男声原文、女声讲解交替。重录后改数据里的 `audioVersion`（现在是 `xiaoxiao1`），`build-guwen` 会给所有音频 URL 加 `?v=…` 破缓存。
- **孤立单词可能被多语种音色按外语读**（2026-12-04 用户指出 `occasion` 听成像法语）：`Ava Multilingual` 只看一个词的拼写会误判语种。数据里给该词写 `voice: 'en-US-AvaNeural'`（还是 Ava 本人，但英文专用、不会切成法语），`build-audio-assets.cjs` 会用它单独合成这个词（也可用 `say` 覆盖朗读文本）；重录后记得加/改 `audioVersion` 破缓存。整句/整段有上下文，不用处理。

## 5. 内容约定

- **原卷没有答案时**，答案由我依据原文推断，并在该篇导读里注明“原卷未给答案，本页答案为依据原文推断，仅供参考”。不要伪装成原卷答案。
- **原文保持原样**：不改人称、时态、词序。有人觉得 `the school cleaner … she` 奇怪，那是 “cleaner = 清洁剂” 的词义误判，不是人称错误（已与用户确认，不改）。
- **原文里的中文夹注要移出句子**：像 `interchange（互换） station` 这种印在英文里的括号注释会打断句子；把该词收进生词表、注释写进 `note`，句子保持纯英文。
- 每道题的答案必须能指回**原文原句**（`evidence`），解析里点明细节题 / 猜词题 / 主旨题。
- **五选五 / 七选五**（如 `wenwen08`）：**原文按答案补全**，补进去的句子在 `lines` 里写 `gap: 题号`，`build-html` 会给它加 `.fill` 类，页面用青色 `#0f5a63` 印出来（不和生词金、短语绿打架），整篇可以直接当完整课文连读、跟读——这是用户 2026-12 明确要求的，目的是读课文不是做题。逐句对照里这几句同样青色，行下译文写「（第 41 空）选中那句的中文」。题目保留作对照和自测：一个空一题、A–E（或 A–G）选项全列，选项句中文写进 `tZh`。生词可以从选项句里收，`check-data.cjs` 会把选项也算作“出现过”。原文补全后生词的出现顺序会变，改完要重排 `vocab` 并整组重生成 `w/`；`full.mp3` 和补全句的 `s/NN.mp3` 也要重录。原卷没给标题时按内容自拟，并在导读里说明。
- 生词按出现顺序排，**标准是初中一年级**（初一没学过的都收，一般 35–50 个；基础薄弱的学生把简单词也收，可到 50 左右）；每个都要有 **构词拆解 + 记忆点**；形容词写比较级/最高级、动词写时态变化（数据 `infl` 字段，页面显示成「变形」一行）；拆不开的词（ceremony、sweep）如实写“整体记忆”，不硬编词根。
- **安琪 03 起不命题**：只做原文注释。原文按句号/问号/感叹号一句一行，每句下面配中文译文；生词尽量多收（独白 45 个左右、对话 60–65 个），短语 20–30 条，全部写到“音标 + 词性 + 释义 + 构词 + 变形 + 记忆点 + 例句 + 译文”的详细程度。对话必须按人物分配男/女声，不能整篇一个声音。

## 6. 版式约定（读者是基础较弱的学生，主要用 iPad）

- 纯白底、苹方中文（**例外**：原文里短语的行间注用楷体；生词注的中文和音标用**微软雅黑**）、Georgia 英文；原文 22px＋行间注 14/12px（短语中文 15 / 原型 12），逐句英文 21px、译文 19px；英文原文加粗；文章英文标题居中，标题里的生词/短语同样标注。
- **安琪 03 起覆盖**：原文不是连续段落，而是**一句一行**，每句下面跟中文译文；英文 21.5px、译文 18.5px、行高 2.55/1.7。行内注只显示一行中文（生词 12.5px 微软雅黑、短语 13px 楷体），音标/构词/变形/例句在点击卡片里；每个 `.turn` 左边一条淡色竖线（女声蓝、男声绿），每轮顶部有说话人胶囊和音色小字；每句左侧一个圆形 ▶，方便触屏。页面只有一个「原文注释」板块，右侧导航也只有「原文注释」一项。
- **原文行间注**：连续段落、段首缩进 2em、段间 28px；生词/短语两行注（中文在上，单词+音标 / 短语原型在下），**只靠下划线颜色区分**（生词金色点线 `#9c6a10`、短语绿色点线 `#1c6047`），**不加底色**；注里的中文本身**不加下划线**。行高屏幕 3.2、打印 3.5。注是绝对定位、`width:auto`，必须给注设 `text-indent:0`（否则继承段首缩进，盒子会凭空多 44px，互相遮挡）；下划线用 `text-decoration`，不要用盒子 border。同一行相邻注横向重叠时用 `phrases[].gloss` 缩短、`shift` 横移或 `lift` 抬层；hover 时只加彩色边框（生词金、短语绿）并置顶，不加投影。短语里像 `least` 这种重点词用 `vocab[].phraseNote` 把短义并进短语第二行（`last but not least · least 最少 /liːst/`），不再单独顶一层注。
- 生词**点击**弹出（不是悬停）；卡片给音标、词性、释义、构词、**变形**（形容词比较级/最高级、动词时态）、记忆点、例句；**点单词本身发音，底部不放“听发音”按钮**。
- **弹卡**：原文里生词（金色下划线）和重点短语（绿色下划线）都能点开同一张卡；两者完全重合时只解释生词（卡片里两块都有）。逐句对照里的短语仍是句下浅绿注解，不涂色、不弹卡、不单独发音。生词卡打开自动播（受点词自动发音开关控制）。
- **自动朗读**：播放条「▶ 自动朗读」先播标题 `title.mp3`，再按句顺序播 `s/NN.mp3`；每句 `ended` 后延迟约 0.05s 接下一句（句子音频自带约 0.5s 头尾静音，整体间隔接近全文朗读的 ~0.44s）；「◀ 上一句 / 下一句 ▶」或键盘 ←/→ 切换当前句并在边界禁用；空格暂停/继续；点其他播放键、生词或短语会退出自动模式。
- **播放**：原文双击句子（inline `.sent` span）播整句并加金色底 `#ffe19a`（上下 2px，跨行连续，播完自动移除），双击生词/短语播对应音频，单击生词/短语弹卡；逐句对照仍是**只有 ▶ 才播**（点句子正文/短语文字不发声）。**生词卡是打开就自动播**。两路音频都等 `canplaythrough`（下载得能连续播）再开声，避免网慢时第一次只响前半段。
- 重点短语的释义与例句挂在它所在句子下面（浅绿注解），注解里可选一行「用法：…」，写易错点（数据 `phrases[].note`）。
- **译文与注解两级开关**：右上「显示译文与注解」一键全开/全关（收起中文译文 + 短语注解，状态存 `localStorage`）；**首次打开默认全部收起**（英文视图）；每句右侧圆形「译」按钮只收/放这一行，**总开关全关时点它也能单独打开**，勾选状态跟着同步。原文没有整句译文，它的「显示生词注」只收注，并把行高压回 1.9。
- 题目答案默认折叠，展开后才把正确项标绿。
- 字号再调只做“整体加一档”，别单独放大某一块。
- **宽屏（≥1500px）整页放大 1.75 倍**：`@media (min-width: 1500px) { :root { --rp-zoom: 1.75 } body { zoom: 1.75 } }`（目录首页的样式里也有同样一条）。这是家长在 Edge 里把页面缩放到 175% 时的观感固化——阅读栏约 1645px、正文约 35px；**≤1500px 的窗口和 iPad 保持原尺寸**。改版式时别删这条；以后再加用 `getBoundingClientRect` 定位的浮层，要像 `placeCard` 那样除以 `--rp-zoom`，否则放大后会偏到一边。
- **右侧悬浮站内导航**：页面右边贴一个「≡ 目录」小胶囊，点开最上面是「← 所有篇目」（回首页），中间是「原文 / 阅读理解题 / 逐句对照 / 重点生词 / 学习顺序」（安琪 03 起只有「原文注释」一项），最下面是「↑ 返回顶部」；点条目平滑滚到对应区块并按 `section` 的 `scroll-margin-top` 让开吸顶播放条；滚动时高亮当前区块，点空白处或 `Esc` 收起，打印时隐藏。改区块标题时记得同步 `build-html.cjs` 里那张导航表（安琪版在 `build-anqi-html.cjs`）。
- 打印：网页提供「打印原文」（只输出原文这一节，A4：居中标题（含标题注）+ 连续段落 + 行间注）；**不输出说明文字、图例、按钮和勾选框**；整页打印仍用用户提供的源 PDF。安琪 03 起打印标题 + 一句一行原文 + 句下译文 + 行间注，强制显示译文/词注，隐藏说话人音色小字和播放按钮。
- **页脚最后一项「更新于 YYYY-MM-DD HH:mm」是构建时间戳**（`build-html` / `build-catalog` 用北京时间生成），用来判断线上是不是最新一版：打开页面看这个时间对不对就知道部署有没有生效。不要手改，也不要删。

## 7. 技能位置与分工

- 技能本体：`Practices\.agents\skills\reading-pack\`（通用五板块：文文/安琪 01–02）、`Practices\.agents\skills\anqi-reading\`（安琪 03 起原文注释）、`Practices\.agents\skills\guwen-pack\`（古诗文朗读）（仓库内，随 git 备份）。
- DSH 在**项目根**下扫 `.dsh/skills/` 与 `.agents/skills/`：
  - 直接在 `Practices` 里开会话 → 项目根是 Practices → 直接命中 `.agents/skills/reading-pack`、`.agents/skills/anqi-reading`、`.agents/skills/guwen-pack`，**不需要任何链接**；
  - 在 `文文` 里开会话 → 项目根是 文文 → 走 `文文\.dsh\skills\reading-pack`、`文文\.dsh\skills\anqi-reading`、`文文\.dsh\skills\guwen-pack` 三个目录联接，指向仓库那份。
- 新机器 clone 后：`cd Practices` 直接开会话即可用。只有在 `文文` 里开会话时才需要补一次联接：
  `New-Item -ItemType Junction -Path .dsh\skills\reading-pack -Target Practices\.agents\skills\reading-pack`
  `New-Item -ItemType Junction -Path .dsh\skills\anqi-reading -Target Practices\.agents\skills\anqi-reading`
  `New-Item -ItemType Junction -Path .dsh\skills\guwen-pack -Target Practices\.agents\skills\guwen-pack`
- 改**通用流程**（取词、切句、音频参数、卡片结构、版式值）→ 改对应的技能目录，并同步 `tools/assets` 里的模板；改完核对两边哈希一致。安琪 03 起的版式/交互只改 `anqi-reading/assets/anqi.css`、`anqi.js`，构建脚本会把它们复制到站点根 `assets/`。古诗文的样式段在 `guwen-pack\assets\guwen.css`，应与 `tools/assets/style.css` 末尾那一段一致。
- 改**本站点约定**（目录、首页、部署、仓库卫生）→ 只改本文件。

## 8. 维护提醒

- 本文件是**硬链接**（仓库根 `Practices/AGENTS.md` ↔ 工作区根 `文文/AGENTS.md`），两边是同一个文件。**用文本编辑器/write 工具保存会断开硬链接**，保存后执行一次修复：

  ```powershell
  Remove-Item 'D:\_文文安琪\文文\AGENTS.md' -Force
  New-Item -ItemType HardLink -Path 'D:\_文文安琪\文文\AGENTS.md' -Target 'D:\_文文安琪\文文\Practices\AGENTS.md'
  ```

  校验：`(Get-Item 'D:\_文文安琪\文文\AGENTS.md').LinkType` 应输出 `HardLink`。
- 硬链接断开也不会丢内容，只是两份会漂移；发现两边不一样时，以仓库里这份为准，重新链接即可。
