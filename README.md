# ReadingPractices

两个人的英语阅读学习包（文文 · 中职三年级 / 安琪 · 八年级），外加八年级古诗文朗读。每个篇目一个独立网页，纯静态、离线可用；首页用「文文 / 安琪 / 古诗文」三个 Tab 分开，默认显示文文，也可用 `#anqi`、`#guwen` 直接打开对应栏。

在线浏览：<https://wenwen.sjiax.ccwu.cc/>

## 两种英语篇目

**文文篇 / 安琪 01–02 · 五板块**

1. **原文**——连续段落，生词/短语小注压在词上方；
2. **阅读理解题**——题干和选项都有中文，答案与依据默认折叠；
3. **逐句对照**——一行英文、一行中文，点句首 ▶ 朗读；
4. **重点生词表**——音标、词性、释义、构词拆解、变形、例句；
5. **建议学习顺序**。

**安琪 03 起 · 只保留“原文注释”**

- 一句英文一行，句下就是这一句的中文；
- 生词金色点线、短语绿色点线，点开是同一张卡片：音标、词性、释义、构词、变形、记忆点、例句；
- 情景对话按人物分男女声（女声 Host / 男声 Dr Lu），每句左侧有圆形 ▶；
- 不再制作阅读理解题、逐句对照、重点生词表、建议学习顺序。

所有篇目的页脚最后一项「更新于 …」是构建时间，用来确认线上是不是最新一版。

## 目录

```
index.html            目录首页（脚本生成，按学生分组）
404.html
_redirects            旧地址（practice01–05）301 到新目录
assets/               全站共享样式与脚本
  style.css  app.js   基础版式/交互
  anqi.css  anqi.js   安琪 03 起“原文注释”专用
wenwenNN/ · anqiNN/   每篇一个目录（学生前缀 + 两位序号，各自从 01 数起）
  index.html
  assets/practice.json
  assets/audio/…      旧版：ava/{title,full,s,w,p}
                      新版：{title,full}.mp3 + s/ + w/ + p/
source/               原始 PDF 试卷
tools/                生成脚本 + 模板 + 每篇的源数据
  build-*.cjs  build-anqi-*.cjs  build-catalog.cjs  check-links.cjs
  assets/   style.css、app.js 模板
  data/     wenwenNN.cjs · anqiNN.cjs（原文/译文/生词/短语/题目）
.agents/skills/reading-pack/   通用五板块技能
.agents/skills/anqi-reading/   安琪 03 起“原文注释”专用技能
.agents/skills/guwen-pack/     古诗文朗读技能
AGENTS.md             工作区与站点约定
```

## 新增一篇

**文文 / 安琪 01–02（五板块）**

```powershell
cd tools
npm install
# 1. 写 tools/data/wenwenNN.cjs 或 anqiNN.cjs
#    （格式见 .agents/skills/reading-pack/references/data-schema.md）
node build-tts.cjs          .\data\wenwenNN.cjs "..\wenwenNN\assets\audio\ava" en-US-AvaMultilingualNeural "-6%"
node build-audio-assets.cjs .\data\wenwenNN.cjs ..\wenwenNN en-US-AvaMultilingualNeural "-6%" en-US-AvaMultilingualNeural en-US-AvaMultilingualNeural ava
node build-html.cjs         .\data\wenwenNN.cjs ..\wenwenNN
node build-catalog.cjs      ..
node check-links.cjs        ..
```

**安琪 03 起（原文注释）**

```powershell
cd tools
# 写 tools/data/anqiNN.cjs（格式见 .agents/skills/anqi-reading/references/data-schema.md）
node build-anqi-audio.cjs .\data\anqiNN.cjs ..\anqiNN
node build-anqi-html.cjs  .\data\anqiNN.cjs ..\anqiNN
node check-anqi.cjs       .\data\anqiNN.cjs ..\anqiNN
node build-catalog.cjs    ..
node check-links.cjs      ..
```

提交后 Cloudflare Pages 自动部署（约 75–105 秒）。详细约定见 `AGENTS.md` 和对应技能。

## 实现说明

- **纯静态**：没有框架、没有构建步骤，Cloudflare Pages 直接发布仓库根目录（构建命令留空，输出目录 `/`）。
- **音频**：Edge 朗读接口（`msedge-tts`），全部是本地 mp3，断网可听。旧版五板块只用女声 Ava，句子 −6%、单词/短语 −8%；安琪 03 起默认全部 **−18%**，可按用户要求单篇覆盖（anqi03 目前为 **−6%**，对话音色为 **Sonia / Ryan 英式**）；独白默认 Ava，对话默认 Ava + Andrew，具体以数据里的 `voices` 为准，逐句 mp3 拼成整篇 `full.mp3`。
- **页面**：样式与交互尽量共用站点根 `assets/`，无 CDN、无外部字体；中文默认苹方，英文 Georgia。
- **宽屏放大**：窗口 ≥1500px 时整页等比放大 1.75 倍（`zoom`），等于把浏览器缩放 175% 的观感固化；窄窗口、平板和手机保持原尺寸。
- **数据驱动**：`tools/data/*.cjs` 是唯一源，页面、目录、音频都从它生成；构建脚本会校验短语位置、重复词形和逐句文本。
- **答案**：旧版原卷没给答案的篇目，答案由原文推断，页面导读里已注明“仅供参考”；安琪 03 起不再命题。

## 许可

仅供学习使用。原文版权归原出题方所有；`source/` 下为原始试卷，仅作存档。
