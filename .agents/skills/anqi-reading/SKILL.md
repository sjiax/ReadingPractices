---
name: anqi-reading
description: 安琪专用英语阅读注释页：只保留“原文注释”一个板块，一句英文一行并在句下配中文，生词/短语尽量多收且解释详细；默认全篇 -18%，可按用户要求单篇覆盖，对话用一男一女两种人声。用于把人教版八年级英语阅读 PDF/短文做成安琪能直接用的静态网页。
---

# 安琪英语阅读注释页（anqi-reading）

这是从 `reading-pack` 分出来的**安琪专用**流程。不要直接套 `reading-pack` 的五板块页面；两者版式、数据和音频结构都不同。

## 成品长什么样

每篇只输出一个文件夹：

```
anqiNN/
  index.html
  assets/
    practice.json
    audio/
      title.mp3
      full.mp3
      manifest.json
      s/01.mp3 …          # 一句一个，按说话人分配男女声
      w/01-word.mp3 …     # 生词，女声 Ava
      p/01-phrase.mp3 …   # 短语，女声 Ava
```

页面结构固定为：

1. 页头（学生、年级、第几篇、标题、中文名、统计、导读、音色说明）；
2. 吸顶播放条（自动朗读、上一句/下一句、0.8×/0.9×/1×、点词自动发音）；
3. **唯一板块「原文注释」**：标题 + 一句英文一行 + 句下中文译文 + 行内金色/绿色下划线；
4. 页脚（来源、词汇标准、朗读音色与语速、构建时间）。

**不要**生成：阅读理解题、逐句对照、重点生词表、学习顺序、题目答案、题型统计。从安琪第 03 篇起，这四块永久取消。

## 硬性约束

1. **默认语速 `-18%`**：句子、单词、短语默认全部 `-18%`，在数据里写 `rate: { sent: '-18%', word: '-18%', phrase: '-18%' }`。用户指定别的语速时（如 anqi03 的 `-6%`）只改这一篇的 `rate`，重跑音频，页面/目录/页脚会自动跟着变。
2. **一句一行**：按句号/问号/感叹号切分，每句一个 `.tx-row`；译文 `.zh` 固定在该句下方。
3. **对话男女双声**：`mode: 'dialogue'` 时，默认女声 Host 用 `en-US-AvaMultilingualNeural`，男声 Dr Lu 用 `en-US-AndrewMultilingualNeural`；**用户指定音色时改 `voices.female/male` 的 `tts` 与 `label`**（如 anqi03 用 `en-GB-SoniaNeural` / `en-GB-RyanNeural`），单词/短语跟随 `female`。`mode: 'monologue'` 默认全篇女声 Ava。
4. **只做原文注释**：页面只能有一个 `<section id="text">`，没有旧板块的 id。
5. **尽量多收词**：
   - 独白 45 个生词左右；对话 60–65 个；短语 20–30 条。
   - 每个生词必须有 `ipa`、`pos`、`zh`、`form`、`note`、`ex`、`exZh`；形容词/动词写 `infl`。
   - 每个短语必须有 `at`、`m`、`zh`、`gloss`、`note`、`ex`、`exZh`。
6. **原文不改写**：保留原文的 `Dr Lu`、`China’s`、`It’s`、`you’ll` 等形式。朗读前才把 `Dr` 读成 `Doctor`、`AI` 读成 `A I`。
7. **行内注只显示一行短中文**：音标、构词、变形、例句都在点击卡片里。这是为了密集注不互相压，不要改回两行行内注。

## 与 reading-pack 的分工

- 基础样式 `assets/style.css`、基础交互 `assets/app.js` 仍由 `reading-pack` 维护，安琪页直接复用 `../assets/style.css`、`../assets/app.js`。
- 本技能只新增两个共享文件：`assets/anqi.css`、`assets/anqi.js`。
- 本技能的构建脚本会：
  - 把 `anqi.css`、`anqi.js` 复制到站点根 `assets/`；
  - 如果站点根缺少 `style.css` / `app.js`，从 `tools/assets/` 或 `reading-pack` 技能里补；
  - 不覆盖已经存在的 `style.css` / `app.js`。

## 目录

本技能位于 `<站点根>/.agents/skills/anqi-reading/`：

```
SKILL.md
references/data-schema.md
scripts/build-anqi-audio.cjs
scripts/build-anqi-html.cjs
scripts/check-anqi.cjs
assets/anqi.css
assets/anqi.js
```

按项目约定，脚本会复制一份到 `<站点根>/tools/` 再运行（`msedge-tts` 装在 `tools/node_modules`）。

## 制作步骤

### 0. 读原文

- 用 `office_render` 逐页看 PDF，**逐字核对**大小写、弯引号、`Dr Lu` 这种写法；不要只信文本抽取。
- 把源 PDF 复制到 `<站点根>/source/` 存档。
- 顺手修明显的排版错误，但不要改句型、人称、时态。

### 1. 写数据 `tools/data/anqiNN.cjs`

完整字段见 `references/data-schema.md`。要点：

- `mode`、`rate`、`voices`、`defaultVoice`、`readGap`；
- `lines` 按“句”切，`p` 按“段/轮”分组；对话每轮标 `speaker` 和 `voice`；
- `forms` 写原文真实词形；
- `vocab` 按出现顺序排，`core: true` 16–21 个；
- `phrases[].m` 必须能在对应句里原样找到，构建脚本会逐条校验；
- 短语尽量包住完整搭配，但不要为了覆盖率硬造不自然的短语。

### 2. 生成音频

```powershell
Set-Location "D:\_文文安琪\文文\Practices\tools"
node build-anqi-audio.cjs .\data\anqiNN.cjs ..\anqiNN
```

- 逐句：按 `line.voice` 自动切换男女声；
- 逐词/短语：女声 Ava；
- 生成 `title.mp3`、`s/`、`w/`、`p/`，最后把 `title.mp3` + 全部句子拼成 `full.mp3`；
- 已存在且文字/音色/语速未变的文件会跳过；改了文字会自动重录；
- 失败会重试 8 次，最后退出码 1；重跑同一条命令即可续传；
- 想强制重录：`node build-anqi-audio.cjs ... --force`。
- **重录音频后给数据加/改 `audioVersion`**（如 `6pct`），构建出的页面和目录会给音频加 `?v=…`，避免 Cloudflare 继续返回旧音频。

首次生成 80–130 个 mp3 可能要十几分钟；不要因为没输出就重复开第二个进程。

### 3. 生成页面

```powershell
node build-anqi-html.cjs .\data\anqiNN.cjs ..\anqiNN
```

- 校验 `at`、`m`、`voice` 和重复词形；
- 生成 `index.html`；
- 生成 `assets/practice.json`（目录首页用）；
- 复制 `anqi.css` / `anqi.js` 到站点根 `assets/`；
- 输出 `缺失 0` 才算通过。

### 4. 自检

```powershell
node check-anqi.cjs .\data\anqiNN.cjs ..\anqiNN
node ..\.agents\skills\anqi-reading\scripts\check-anqi.cjs .\data\anqiNN.cjs ..\anqiNN
node build-catalog.cjs ..
node check-links.cjs ..
```

`check-anqi` 会检查：

- `title.mp3`、`full.mp3`、每句 `s/`、每个 `w/`、`p/` 是否存在、>3KB、首字节 `FF`；
- `index.html` 只有 1 个 `<section>`，没有 `quiz/read/words/how`；
- `.tx-row.sent` 数量 = `lines` 数量；
- 有 `anqiZh` / `anqiNotes` 开关；
- `practice.json` 的 `layout` 是 `notes-only`，`questions` 是 0。

再看浏览器：

```powershell
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --hide-scrollbars `
  --no-sandbox --virtual-time-budget=3000 --window-size=1280,1100 `
  --screenshot="shots\anqiNN-top.png" "file:///D:/_文文安琪/文文/Practices/anqiNN/index.html"
```

- 首屏：页头、音色说明、播放条、标题；
- 对话篇：Host/Dr Lu 标签清楚，句子按轮分组；
- 行内注不互相压、不压上一行（可用 `tools/measure-notes.cjs`，它查 `#text .gl/.pnh`）；
- 点生词/短语：卡片有音标、词性、释义、构词、变形、记忆点、例句，并自动发音；
- 点句子 ▶：该行高亮；自动朗读按标题→逐句走，男女声切换正确；
- 「显示译文」「显示词注」两个开关默认开，关掉后版式收紧；
- 打印预览：只出原文注释，含标题、说话人、译文、行间注，不出现按钮/播放条；
- 手机 390px：无横向滚动，注不压字。

### 5. 目录与发布

```powershell
node build-catalog.cjs ..
node check-links.cjs ..
git add -A
git commit -m "新增安琪第 NN 篇：..."
git push
```

等 Cloudflare 自动部署（约 75–105 秒），打开线上页脚看「更新于」是否是本次构建时间。

## 版式与交互（已定稿，别随意改）

- 纯白底；英文 Georgia 21.5px，译文 18.5px，行高 2.55 / 1.7。
- 每个 `.turn` 左边一条淡色竖线：女声蓝、男声绿；每轮顶部一个说话人胶囊 + 音色小字。
- 每句左侧一个圆形 ▶，触屏可直接点；双击句子仍可播放整句（`app.js` 提供）。
- 生词金色点线 `#9c6a10`，短语绿色点线 `#1c6047`；只有下划线，没有底色。
- 行内注只显示一行中文（12.5px 微软雅黑）；短语注只显示一行中文（13px 楷体）。
- 点生词/短语开同一张卡片，卡片打开自动发音；点空白或 Esc 关闭。
- 播放条保留 0.8×/0.9×/1× 播放速率；TTS 默认 -18%，单篇按数据里的 `rate` 为准。
- 宽屏 ≥1500px 沿用全站 1.75 倍 `zoom`；卡片定位由 `app.js` 的 `placeCard` 处理。
- 打印只输出 `#text`，强制显示译文和词注，隐藏播放条、按钮、音色标签。
- 页脚最后一项「更新于」是构建时间戳，不许手改。

## 常见坑

1. **不要用 PowerShell 的 `Get-Content` / `Set-Content` 改中文数据**：用编辑工具写 UTF-8。
2. `phrases[].m` 写的是“原文实际文字”，不是短语原形；`at` 是 0 基句号，不是段号。
3. 同一词形不要同时属于两个 `vocab` 词条；构建会直接报错。
4. 短语会把内部生词的独立行内注盖掉（只留下一张短语注），这是设计；卡片里仍能点开生词。
5. `full.mp3` 是拼接文件，不重新合成；改了任何一句后重跑音频脚本会自动重拼。
6. 对话篇如果少男声/女声，构建会报错；不要用同一个声音读完全篇。
7. 页面只允许一个板块。不要复制 `reading-pack` 的题目、逐句对照、生词表、学习顺序。
