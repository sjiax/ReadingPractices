---
name: guwen-pack
description: 把中学古诗文（文言文、古诗词）做成可直接用的朗读精读网页：一句一行「原文＋译文」、行内彩色词条注（古今异义 / 通假字 / 词类活用 / 词义，注的字体颜色同英文页「重点短语」）、点词弹卡、按「原句 → 词条解析 → 译文」逐句朗读（原文男声 云健、词条解析与译文女声 晓晓，均正常语速），整页只保留「原文解析」一个区块，可打印。
whenToUse: 用户给出古诗文/文言文/古诗词原文，要求做朗读、注释、译文、逐句讲解的网页学习材料时；或要往「中学生古诗文」这个类别里加新篇目时。
---

# 古诗文朗读学习包（guwen-pack）

一次输出 **一篇一个目录**：`index.html` + `assets/practice.json` + `assets/audio/<原文音色>/{title,full,single,s}/*.mp3` + `assets/audio/<讲解音色>/{z,c}/*.mp3`。
页面只有一个内容区块「原文解析」，其他一律不做（没有选择题、没有逐句对照、没有生词表、没有学习顺序）。

音色分两套（2026-12-13 起）：**原文（s、full、title、单句连读）用男声云健，词条解析和译文用女声晓晓**，`single.mp3` 由各小段顺序拼接（男声女声混排）。

站点层面的约定（目录名、首页 Tab、部署）不写在本技能里，见工作区的 `AGENTS.md`。

## 交付物

```
<站点根>/
  assets/style.css            # 全站共用；古文样式由 assets/guwen.css 追加进去（一次即可）
  assets/guwen.js             # 古文页交互（全站共用一份）
  guwenNN/                    # 一篇一个目录，NN 是该类别的序号
    index.html
    assets/practice.json      # 目录首页用（含 audioVersion）
    assets/audio/yunjian/     # 原文这一套（男声 云健）
      title.mp3  full.mp3  single.mp3   # single.mp3 = 整篇连续版（各小段顺序拼接，含词条和译文）
      s/01.mp3 …              # 每句原文
    assets/audio/xiaoxiao/    # 讲解这一套（女声 晓晓）
      z/01.mp3 …              # 每句译文
      c/01-1.mp3 …            # 每句的词条解析
```

## 步骤 0 · 安装（每台机器一次）

```powershell
$tool = "<工具目录>"          # 本项目：<站点根>\tools
$skill = "<技能目录>"         # 本文件所在目录
New-Item -ItemType Directory -Force -Path "$tool\data" | Out-Null
Copy-Item "$skill\scripts\*.cjs" $tool -Force
Copy-Item "$skill\assets\guwen.js" "<站点根>\assets\" -Force
Copy-Item "$skill\assets\guwen.css" "$tool\assets\" -Force
Set-Location $tool; npm install msedge-tts --no-audit --no-fund
node "$skill\scripts\install-style.cjs" "<站点根>"   # 把 guwen.css 追加到 style.css（已有则跳过）
```

## 步骤 1 · 写数据 `<工具目录>/data/guwenNN.cjs`

字段与口径见 `references/data-schema.md`，样例见 `examples/guwen-sample.cjs`。要点：

- **切句**：只按 `。？！；` 断，分号另起一行，逗号留在句内；`lines[].text` 拼起来必须等于 `paragraphs[]`（两个构建脚本都会校验）。
- **译文** `lines[].zh`：教参式直译，一句一译；`lines[].say` 只给 TTS 用（多音字换同音字），页面上永远显示 `text`。
- **词条** `notes[]`：`type` 四选一 —— `gu` 古今异义（金）/ `tong` 通假字（绿）/ `huo` 词类活用（蓝）/ `ci` 普通词义（青，诗词多半用这个）。
  - 只收“古今用法不同”的词；同一词在不同句出现，可以再解释一次。
  - 每句 0–4 条，一行超过 5 条基本排不开。
  - `gloss` 是行间注第一行，**越短越好（2–5 字）**；长了解释会压到旁边的注。
  - `now` 只给词条卡看，**不要写进 `read`**。
- **词条朗读文本 `read`**（决定音频内容）：
  - 古今异义：`池，护城河。`（只读古义，不读今义）
  - 通假字：`畔，通假字，畔通叛，背叛。`
  - 词类活用：`箕畚，名词作状语，用箕畚装。`（**音频里不念“词类活用”这几个字**，只念活用类型）
- **音色** `audios[0]` 是原文音色，`audios[0].explain` 是讲解音色（读词条和译文）：
  - 原文：`{ key: 'yunjian', label: '男声 云健', voice: 'zh-CN-YunjianNeural', rate: '0%' }`（正常语速，实测比 -12% 更合适）
  - 讲解：`explain: { key: 'xiaoxiao', label: '女声 晓晓', voice: 'zh-CN-XiaoxiaoNeural', rate: '0%' }`
  - 音频分别落在 `assets/audio/yunjian/`（title / full / single / s）和 `assets/audio/xiaoxiao/`（z / c）；`single.mp3` 由这些**小段顺序拼接**，所以一篇里男声女声混排。
  - 改过音色或重录后，把数据里的 `audioVersion`（如 `'xiaoxiao1'`）改一下——`build-guwen` 会给所有音频 URL 加 `?v=…`，否则 Cloudflare 可能继续返回旧音频。
  - 要换音色先用 `D:\_文文安琪\文文\_试听\make-voice-test.cjs` 出一页对比给用户听。

## 步骤 2 · 先出朗读脚本给用户审（**必做**）

```powershell
node build-guwen-script.cjs .\data\guwenNN.cjs ..\source\古诗文朗读脚本-篇名.md
```

这个脚本**不产生音频**，只输出每句要读的三段文本（原句 / 词条 / 译文）、全文连读文本和词条总表。
用户常见的修改意见：词条该收没收、词条太多、译文措辞、多音字读音。**审过再生成音频**，否则重录成本很高。

## 步骤 3 · 生成音频

```powershell
node build-guwen-audio.cjs .\data\guwenNN.cjs ..\guwenNN
```

- 每请求新实例、失败重试 10 次、已存在且 >2KB 就跳过，可反复重跑续传（**注意：想重录时必须删掉对应的 `s/`、`z/`、`c/`，否则旧文件会被跳过**；`single.mp3` 每次都会重新拼接）。
- `title.mp3` 读「篇名。朝代，作者。」（例：`得道多助，失道寡助。战国，孟子。`），`full.mp3` 在它后面接着读全文原文（都是男声）。
- `z/`（译文）和 `c/`（词条）用讲解音色（女声晓晓）。
- 生成后核对：`s/` 数量 = 句数、`z/` = 句数、`c/` = 词条数，另有 `title.mp3`、`full.mp3`、`single.mp3`；每个文件 >3KB。
- `single.mp3` 是整篇连续版：把 `title →（每句 s → 该句 c… → z）` 这些**已生成的小段 mp3 直接顺序拼接**（同格式 MP3 帧相接，不做转码）。它由目录首页的「⬇ 音频」下载、循环播放也播它；改了任何小段，重跑脚本就会重新拼。

## 步骤 4 · 生成页面

```powershell
node build-guwen.cjs .\data\guwenNN.cjs ..\guwenNN
```

输出 `index.html`、`assets/practice.json`，并把 `style.css`、`guwen.js` 刷新到站点根 `assets/`；
结尾打印 `引用 N 个 | 缺失 0`，有缺失就是音频没生成完。

`practice.json` 里除了统计信息，还写了 `clips` 数组：**标题 → 每句原句 → 该句词条 → 译文** 的完整音频顺序；并写了与 `clips` 一一对应的 `subs` 数组（`{ k: 'title'|'s'|'c'|'z', t: '字幕文本' }`）。
站点目录首页的「循环播放」直接读它，所以古诗文篇在列表里播放时会把词条和译文一起读完（只重新生成页面不用动音频）；`build-catalog.cjs` 按各小段 mp3 时长把 `subs` 换算到 `single.mp3` 时间轴，播放条上方显示当前「标题 / 原文 / 词条 / 译文」字幕，可用「字幕」按钮开关。

## 步骤 5 · 排注（重要，别省）

行间注是绝对定位的，同一行 4–6 条时很容易互相压、或者被屏幕边缘裁掉。

```powershell
node measure-guwen.cjs ..\guwenNN      # 生成 _measure.html，用无头浏览器读 title 里的 JSON
node auto-nudge.cjs 6                  # 自动量 820/1280 两个宽度，来回微调到 0 重叠
```

- `auto-nudge.cjs` 会直接改数据里的 `nudge` 并把页面重建成最终状态；跑完再抽查一遍。
- 行首的词（“天时”“入”“成礼”……）给 `align: 'left'`，行尾给 `align: 'right'`，避免出界。
- 实在排不开时：缩短 `gloss`、把该句次要的词条删掉、或把一行的注控制在 4 条以内。
- 判据：`overlaps`、`hitZh`、`hitsPrev`、`off` 四个数组都为空。

## 步骤 6 · 自检

1. `node --check <站点根>/assets/guwen.js`（共享文件，不在篇目录里）。
2. 两个构建脚本都输出 `缺失 0`；目录里 `assets/practice.json` 已更新。
3. 无头 Chrome 截图：820×1180（iPad）与 1280×1100 各一张，看注是否压字、译文是否折行正常。
4. 打印：点「打印原文」或给 body 加 `print-text`，导 PDF 检查页首注不被裁、不含按钮/图例、通常 1–2 页 A4。
5. 交互：点句子能播「原句→词条→译文」；「只读原文」只剩 s；点词弹卡并自动播该词条解析；空格暂停；点正文标题播「标题＋朝代＋作者」。可选跑 `node test-guwen.cjs ..\guwenNN`（生成 `_test_gw.html`，无头浏览器打开读 title）。
6. 首页：重跑 `build-catalog.cjs`，新篇出现在「古诗文」Tab，卡片能进、页内「← 所有篇目」能回。

## 关键约定（改前先确认）

- **一句一行**：原文在上、译文紧跟在同一行（同一个 `.gw-body` span 内），排不下自动折行；译文楷体 17px、灰 `#4a5560`；原文用活力蓝 `#1667d2`（正文里的标题同色）。
- **正在朗读的那句**：原文和译文一起加金色底 `#ffe19a`（`.gw-line.playing .gw-body`，`box-decoration-break: clone`，跨行连续）；标题朗读时标题块加浅金底。
- **原文粗体**：宋体 + `font-weight:800` + 0.35px 描边（Windows 宋体没有真粗体，靠这两条出效果），颜色用活力蓝 `#1667d2`；打印时统一黑色。
- **行间注**：字体颜色同英文页「重点短语」——楷体、`#0a7a4d`；第二行只显示词（不带拼音，拼音在卡片里）。
- **四类下划线**：金 `#9c6a10` 古今异义 / 绿 `#1c6047` 通假字 / 蓝 `#1f4f8f` 词类活用 / 青 `#0d7a8c` 词义。
- **播放**：自动朗读从「标题 + 朝代 + 作者」（`title.mp3`）开始，再按 原句 → 该句词条逐个 → 译文 往下走；点正文里那个标题只播标题，点句子只播这一句；「只读原文」跳过词条和译文。
- **字号**：原文 22px（/21/20 响应式）、译文 17px（/16/15.5）、注 14.5/11.5。
- **打印**：应用 `body.print-text`，只留原文 + 注 + 译文，隐藏播放条、图例、卡片、按钮。

## 定稿参数一览（2026-12 确认）

| 项 | 值 |
|---|---|
| **主色** | **活力蓝 `#1667d2`**（浅底 `#e9f2ff`）。原来的深海军蓝 `#123c60` 已弃用 |
| 主色用在哪 | 自动朗读按钮、播放条、h2 的「一」方块、右侧「≡ 目录」胶囊、返回链接、正文里的标题、**原文** |
| 原文 | 宋体 + 800 + 0.35px 描边，`#1667d2`；22 / 21 / 20px 响应式；打印纯黑 |
| 译文 | 楷体 17 / 16 / 15.5px，`#4a5560`，与原文同在 `.gw-body` |
| 行间注 | 楷体 14.5 / 11.5px；注文字 `#0a7a4d`、`#137a50`；第二行只放词，拼音只在卡片里 |
| 注色四类 | 金 `#9c6a10` 古今异义 · 绿 `#1c6047` 通假字 · 蓝 `#1f4f8f` 词类活用 · 青 `#0d7a8c` 词义；**图例按该篇实际出现的类型生成** |
| 行高 | 原文 2.35；折行译文 1.37（比 1.55 少 3px）；行框 `.gw-line` 1.15 |
| 朗读高亮 | `.gw-line.playing .gw-body` 金底 `#ffe19a`，原文和译文同一块，跨行连续 |
| 标题 | 屏幕上也显示正文里的居中标题（`.txtitle`），朗读时标题块加浅金底 `#fff8e0` |
| 音频 | **原文**：男声 云健 `zh-CN-YunjianNeural`、语速 `0%`（`assets/audio/yunjian/`）<br>**词条与译文**：女声 晓晓 `zh-CN-XiaoxiaoNeural`、语速 `0%`（`assets/audio/xiaoxiao/`）；`title.mp3` 读「篇名。朝代，作者。」 |
| 整篇连续版 | `single.mp3` = `title →（s → c… → z）` 小段顺序拼接，男声女声混排；页内自动朗读与目录循环播放同序 |
| 朗读顺序 | 标题 → 每句（原句 → 该句词条逐个 → 译文）→ 下一句；目录循环播放同理 |
| 词条朗读 | **不念“词类活用”四个字**，只念活用类型；通假读「X，通假字，X通Y…」；古今异义只读古义 |
| 多音字 | 用 `lines[].say` / `notes[].say` 换同音字，表见 `references/data-schema.md`（夫/说/曾/荷/亡/邪/女/被/塞/长/骑/革…） |
| 目录循环播放 | `practice.json` 的 `clips` 给出整篇顺序、`subs` 给出对应字幕文本；播放条上方显示当前字幕（可开关）；目录页橙色系（编号橙红 `#e2522c`） |
| 诗词 | 与文言文同一套：诗按联、词按句切行；普通释义用 `ci`（青），不用 `gu` |
