---
name: reading-pack
description: 把英文阅读材料（.doc/.docx/.pdf 练习卷、短文）做成学生能直接用的交互网页学习包：原文连续段落＋行间生词/短语注（两行、只靠下划线区分）、双击句子播放并加金底、逐句中英对照、点生词/短语弹卡片、重点短语、题目翻译＋答案依据，全部用本地 mp3 朗读（句子、单词、短语统一女声 Ava）。交付物只有 HTML 版。
whenToUse: 用户给出英语阅读短文/练习卷，要求翻译成中文、摘生词注音标、列重点短语、生成朗读音频，或要一个可交互的网页版学习材料时。
---

# 英语阅读学习包（reading-pack · 仅 HTML 版）

一次输入一篇阅读材料，输出**一个文件夹**：`index.html` + `assets/`（数据与 64 个左右的本地 mp3）。双击即用、断网可用、可直接拷到手机或 U 盘。

不做 md / docx / pdf：网页提供「打印原文」（只输出原文这一节）；整页打印仍用用户自己提供的源 PDF。

## 交付物

每篇产出一个自包含的静态目录；样式和交互**全站共用一份**，放在站点根，不跟着每篇复制：

```
<站点根>/
  assets/style.css            # 版式（build-html 从工具模板复制，勿手改）
  assets/app.js               # 交互（同上）
  practiceNN/
    index.html                # 单页应用，交互全在这里；引用 ../assets/style.css、../assets/app.js
    assets/practice.json      # 结构化元数据（标题/原文/题目/统计），目录首页据此生成
    assets/audio/<音色>/       # 只有 ava/（男声目录已删除）
      title.mp3               #   标题朗读
      full.mp3                #   整篇朗读
      s/01..NN.mp3            #   逐句音频
      w/01-xxx.mp3            #   逐词音频
      p/01-xxx.mp3            #   逐短语音频
```

**音色**：默认只做女声 **Ava 一套**，句子、单词、短语全部同一个音色。页面播放条的「音色」菜单保留，但只有「女声 Ava」一个选项。数据里仍用 `audios: [{ key, label, sent, word, phrase }]` 声明，`key` 就是 `assets/audio/` 下的子目录名；不写 `audios` 的老数据按单套处理（音频直接放 `assets/audio/` 下，菜单仍显示单套）。男声 `andrew/` 目录已删除，不再生成、不再保留。

**按用户要求可以给单篇加第二套人声**（`wenwen08` 2026-12-04 首例：保留 Ava，另生成「女声 Sonia · 英式」）：`audios` 里多写一条（`key: 'sonia'`，`label: '女声 Sonia（英式）'`，`sent`/`word`/`phrase` 写展示名），音频整组装进 `assets/audio/sonia/`。生成时 `build-tts.cjs` 的目录参数给 `<web>/assets/audio/sonia`，`build-audio-assets.cjs` 第 8 个参数给 `sonia`；`build-html` 只登记整套齐全的套，`app.js` 在有两套以上时才启用切换（默认仍排 `ava` 第一、并优先用它）。**第二套一律用新目录**，别覆盖 `ava/` 同名文件（缓存）。

共享的好处：改一次版式/交互，三篇同时生效，站点里不再有三份 `app.js` 各自漂移。代价是页面必须正好在站点根下一层（`../assets/` 才成立），与"篇目必须是一层目录"的约定一致；**拷到 U 盘/手机时要连站点根一起拷**（或整站拷），只拷单篇目录会丢样式和交互。

`practiceNN` 用两位 ASCII 序号；路径里不要有空格和中文，否则 URL 会变成一长串百分号编码。

页面结构（固定顺序）：吸顶播放条 → 一 原文（整段、纯文本、不加标注）→ 二 阅读理解题 → 三 逐句对照（短语注解挂句下）→ 四 重点生词 → 五 建议学习顺序。

**重点短语不单独成表**：每条短语用 `at` 绑到"出现在第几句"，页面把它放在那句译文下面的浅绿注解里（短语 + 释义 + 例句 + 译文 + 小 ▶，有 `note` 时再加一行「用法：…」）。句子只要用到短语就一定有注解，不受词形变化影响（`sweeping the floor` 也能挂 `sweep the floor`）。

**站点层面的约定不进技能**：目录放在哪、目录首页要展示什么、发布到哪个平台、仓库里哪些不提交——这些是项目私有的，写在**工作区的 `AGENTS.md`** 里（本项目：`Practices/` 站点根 + Cloudflare Pages）。做成品前后都先读一遍它。

## 目录约定

```
<工具目录>/           # 脚本 + assets + data + node_modules（位置由 AGENTS.md 规定）
<站点根>/practiceNN/  # 每篇一个输出目录
```

本项目中：工具目录是 `<站点根>/tools/`，技能本体是 `<站点根>/.agents/skills/reading-pack/`（DSH 在项目根下会扫 `.dsh/skills/` 与 `.agents/skills/`）。

## 步骤 0 · 准备工具（每台机器一次）

```powershell
$tool = "<工具目录>"     # 本项目：<站点根>\tools
New-Item -ItemType Directory -Force -Path "$tool\assets","$tool\data" | Out-Null
Copy-Item "<技能目录>\scripts\*.cjs" $tool -Force
Copy-Item "<技能目录>\assets\*" "$tool\assets" -Force
Set-Location $tool; npm install msedge-tts --no-audit --no-fund
```

`<技能目录>` 就是本 SKILL.md 所在目录。只需要 `msedge-tts` 一个包（调 Edge 朗读接口，需联网）。**不需要** `docx`，**不要**用 python-docx（本机 `python` 是 Store 占位符）。

## 步骤 1 · 取原文

- `.doc` / `.docx`：`office_convert`（format: `txt`）取正文，需要核对版式时 `office_render` 看页面图。
- `.pdf`：`office_render` 看页面，**逐字核对**（纯文本抽取会漏标点、错大小写）。
- 顺手修原文笔误（`japan` → `Japan`），并在解析里说明。

## 步骤 2 · 写数据文件 `<工具目录>/data/passageN.cjs`

唯一真相来源，页面和音频都从它生成。字段与规则见 `references/data-schema.md`。

动手前先定死：

- **逐句切开**：每段按句号/问号切，`lines[].en` 必须能拼回 `paragraphs[]`（`build-html.cjs` 会校验，不一致直接退出）。
- **生词 35–50 个**，标准是**初中一年级**（初一没学过的都收）：`smoother`、`modern`、`choice`、`hall`、`daily`、`however`、`design` 这个级别都要进表，别只挑初中 1600 词表外的难词。基础词（`important`、`during`）学生如果吃力也收，`note` 里写清搭配与派生；基础特别薄弱的学生把 `holiday`、`worker`、`letter` 这类简单词也收，可到 50 左右，用 `core:false` 标为基础支持词。`core: true` 打 ★ 的必须会拼写（16–20 个）。
- **形容词写比较级/最高级，动词写时态变化**：`infl` 字段，一行中文标签串，例如
  `infl: '比较级 smoother；最高级 smoothest'`、
  `infl: '过去式 guided；过去分词 guided；现在分词 guiding；三单 guides'`。
  短词用 -er/-est，长词用 more/most；不可分级的形容词（`final`、`opposite`、`colored`、`daily`）不写。名词不写复数。页面在卡片和生词表里各显示一行「变形」。
- **音标美式 IPA**，词性用 `v. / n. / adj. / adv.` 短写。
- **短语 15–17 条**：必须给每条填 `at`（出现在第几句，`lines` 的 0 基下标）；带 `sb/sth/…` 的抽象短语也要填，它们同样会挂到句子上。正文里**不再给短语涂绿**，`phraseSurfaces` 目前只是个备用字段（不用仔细维护，写不写都不影响页面）。释义含糊或容易用错的短语（如 `tell sth apart`）补一个可选 `note`，写用法/易错点，页面在注解里多一行「用法：…」。
- **题目**：题干与四选项都给中文；`answer` 给字母；`evidence` 必须是原文原句；`evidenceZh` 点明题型（细节题/猜词题/主旨题）。
- `titleZh` 8–12 字；`leadZh` 一句话说清"谁、做了什么、为什么"。

## 步骤 3 · 出成品

```powershell
Set-Location "<工具目录>"
$data = ".\data\passageN.cjs"
$web  = "<站点根>\practiceNN"     # 站点根下的一层目录

# 只做女声 Ava 一套：句子、单词、短语全部同一个女声；不再生成男声
node build-tts.cjs          $data "$web\assets\audio\ava" en-US-AvaMultilingualNeural "-6%"
node build-audio-assets.cjs $data $web en-US-AvaMultilingualNeural "-6%" en-US-AvaMultilingualNeural en-US-AvaMultilingualNeural ava

node build-html.cjs         $data $web
node build-catalog.cjs      "<站点根>"      # 重新生成目录首页
node check-links.cjs        "<站点根>"      # 链接完整性
```

1. `build-tts` 出这一套的 `title.mp3` / `full.mp3`；
2. `build-audio-assets` 出这一套的 `s/`、`w/`、`p/` 三组小音频（已存在则跳过，失败自动重试，可反复重跑续传）；
3. `build-html` 生成 `index.html`，并把 `style.css`、`app.js` 从模板（`<工具目录>/assets/`）复制到**站点根 `assets/`**（全站共用一份），最后校验所有资源引用；**只有 `full.mp3` 和全部 `s/w/p` 都齐的音色套才会出现在下拉里**，没生成完的套会被跳过（会打印警告）；
4. `build-catalog` 扫描 `<站点根>/*/index.html`，抽取标题、中文名与统计，重写 `<站点根>/index.html`——**加新篇后一定要重跑**；如果站点是多个学生共用，它会按数据里的 `student` / `studentZh` / `gradeZh` 分组（站点约定，见工作区 AGENTS）；
5. `check-links` 逐个 html 校验相对链接，输出 `缺失 0` 才算完。

**语音参数**（2026-11 定稿：**句子、单词、短语全部用女声 Ava**；男声文件已全部删除）：

| 用途 | 音色 | 语速 | 说明 |
|---|---|---|---|
| 自动逐句 / 逐句 | `en-US-AvaMultilingualNeural`（女声） | `-6%` | 默认音色；`build-html` 会把 `ava` 排在音色列表第一位 |
| 单个单词 | `en-US-AvaMultilingualNeural` | `-8%` | 与句子/短语同一个女声 |
| 短语 | `en-US-AvaMultilingualNeural` | `-8%` | **整条连读**，不逐词断开（旧方案「逗号分隔」已废弃） |

- 短语文本在 `build-audio-assets.cjs` 的 `phraseSpeech()` 里处理：只把 `sb/sth/adj./n./…` 换成 somebody/something/adjective/noun，`+` 直接去掉不读；**整条从左到右连读**，不要插逗号（插逗号会把短语读成机器人逐词念，学生听不出语调）。
- **短语写法**：`…` 用省略号字符（会被念成停顿），不要写三个英文句点；占位符只写单个 `sb` 或 `sth`，不要写 `sb/sth`（斜杠会被念成 slash）。
- 试听对比过的结论：`-18%` 与 `0%` 对错读没有影响（是模型问题不是语速问题）；逐词拼接（每词单独合成再拼）虽清楚但太机械，不要用。
- **单篇语速覆盖**：数据里写 `rate: { sent, word, phrase }`（如全篇 `-26%`）即可，`build-tts` / `build-audio-assets` 依次取「命令行参数 → 数据里的 rate → 默认 -6% / -8%」。放慢幅度大时句子、单词、短语一起放慢，否则句间听感不统一。
- **语速对比样音**：`D:\_文文安琪\文文\_试听\make-rate-compare.cjs <data.cjs> <段落号> <输出目录> [-6% -14% ...]` 一次生成多档语速的同一段音频并附对比页，给学生/家长挑语速时用。
- **只做一套 Ava**：数据里 `audios` 只登记 `{ key: 'ava', label: '女声 Ava', sent: 'Ava Multilingual', word: 'Ava Multilingual', phrase: 'Ava Multilingual' }`；页脚和播放条都显示这一个女声。
- 头部「音色」菜单**保留**，但只有「女声 Ava」一个选项；没有男声或其他音色。`andrew/` 目录已删除。（按用户要求另加第二套的篇目见上文「加第二套人声」。）
- 生成命令（句子/单词/短语同一个 Ava）：

  ```powershell
  node build-tts.cjs          $data "$web\assets\audio\ava" en-US-AvaMultilingualNeural "-6%"
  node build-audio-assets.cjs $data $web en-US-AvaMultilingualNeural "-6%" en-US-AvaMultilingualNeural en-US-AvaMultilingualNeural ava
  ```

  生成完重跑 `build-html`：播放条上的时长按 mp3 文件大小算，会跟着变；菜单里只显示 `ava` 一个选项。

## 步骤 4 · 自检

1. `node --check <站点根>/assets/app.js` 通过（共享一份，不在篇目录里）。
2. `build-html` 输出 `缺失 0`，且逐句拼接校验没报错。
3. 音频数量对得上：**每一套** `s` = 句数，`w` = 生词数，`p` = 短语数，外加 `title.mp3`、`full.mp3`；每个 mp3 > 3 KB 且首字节 `0xFF`。
4. 跑一次冒泡回归：`node <技能目录>\scripts\test-bubble.cjs <篇目录>`，生成的临时页用无头浏览器打开并把标题读出来，期望
   `点句子正文 => none`、`点句子的▶ => s/xx.mp3`、`点注解文字 => 不变`、`点短语▶ => p/xx.mp3`、`点句子里的生词 => card=on`、`点单行开关 => row=hide`、`关总开关 => body=hide`、`开总开关 => row/body 都 show`；测完删掉 `_test_bubble.html`。
5. `build-catalog` 输出篇数要与目录实际篇数一致；点开首页卡片能进到对应篇目，篇目顶部 `← 所有篇目` 能回到首页（本地按 `file://` 与大屏都要试）。
5.1 **原文自检（连续段落版）**：`#text .tx-para` 是段落、`.sent` 数等于句数，`#text .zh` 为 0（没有整句译文）；`.gl/.pnh` 的注不互相压、不压到上一行文字（用脚本量 `getBoundingClientRect` 交叉）；双击 `.sent` 后 class 含 `playing`、底色为粉，触发 `ended` 后移除；划词选英文时注不会被选进去。
5.2 **打印自检**：点「打印原文」或给 `body` 加 `print-text` 后 `Page.printToPDF`，检查页数、标题、注齐全，正文/注没有底色只有下划线，页首没有注被裁掉；打印 A4 宽度比屏幕窄，换行更多的篇目要重新量注是否重叠。
5.3 **音色**：默认所有篇 `audios` 只有 `ava` 一套，头部「音色」菜单只有「女声 Ava」，没有男声；`andrew/` 目录已删除。按用户要求单篇另加第二套时（如 `wenwen08` 的 `sonia`），确认两套都齐全、默认仍是 Ava、切换后句子/单词/短语/页脚都跟着换。
5.4 **自动朗读**：点「▶ 自动朗读」先播标题 `title.mp3`，再播 `s/01.mp3`；空格暂停/继续；一句播完约 0.05s 后自动接下一句；←/→ 与「上一句/下一句」在标题和句子间切换、边界禁用；点生词/其他播放键退出；最后一句播完按钮回到「▶ 自动朗读」。
6. 无头 Chrome 截图看首屏、生词表与题目（注意事项见 `references/troubleshooting.md`）：
   ```powershell
   & "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --hide-scrollbars `
     --no-sandbox --virtual-time-budget=2500 --window-size=1280,1100 --screenshot="shot.png" "file:///<路径>/index.html"
   ```
7. 抽听 2–3 个 mp3（画面判断不了）或至少核对时长是否与词数/句数成比例。

## 视觉与交互（已定稿，改前先确认）

- **原文（连续段落 + 行间注，2026-11 定稿）**：
  - 原文是真正的段落：`<p class="tx-para">` 连续排版，段首 `text-indent:2em`，段间留白；**不是一句一行，也没有整句中文译文**。
  - 文章英文标题**居中**，标题里的生词/短语同样标注（标题的注在标题上方，`txtitle` 需要额外 padding）；说明文字 + 打印按钮 + 显示生词注放在标题**上方**。
  - 每个句子是段落里的 inline `<span class="sent" data-say="...">`；双击 span 播整句，不会改变换行。播放时整句加**金色底**（`#ffe19a`，上下 `padding:2px 0`，跨行 `box-decoration-break:clone`），播放结束自动移除。
  - **自动朗读**：播放条「▶ 自动朗读」先播标题 `title.mp3`，再按 `.sent` 顺序播 `s/NN.mp3`，每句 `ended` 后延迟约 **0.05s** 接下一句（句子音频自带约 0.5s 头尾静音，实际句间约 0.55s，接近全文朗读的 ~0.44s）；「◀ 上一句 / 下一句 ▶」和键盘 ←/→ 切换当前项（标题也算第一项，边界禁用）；空格暂停/继续，按钮文案在 `▶ 自动朗读 / ⏸ 暂停 / ▶ 继续` 间切换；点其他播放键、生词或短语会退出自动模式。
  - 生词/短语在**行间**用小注：生词两行（中文**微软雅黑** 14px 在上、单词+音标**微软雅黑** 12px 在下），短语两行（中文**楷体** 15px 在上、短语原型 12px 在下）；**注里的中文本身不加下划线**；两行之间用 `margin-top:-1px` 收紧 2px。
  - 短语里像 `least`（last but not least）这种重点词也收进 `vocab`，但不要单独顶一层注；在数据里给它 `phraseNote: true`，build 会把 `least 最少 /liːst/` 并进短语第二行（`last but not least · least 最少 /liːst/`），单词本身仍有金色下划线、可点卡片。
  - **只靠下划线颜色区分，不加底色**：生词金色点线 `#9c6a10`，短语绿色点线 `#1c6047`；悬停/打开卡片时单词的点线变实线。注的 hover 只加彩色边框（生词金、短语绿）并 `z-index` 置顶，不加投影。
  - 行高要放得下两行注：屏幕 `line-height:3.2`、打印 `3.5`；调小会让注压到上一行。注是绝对定位、`width:auto`，**必须给注设 `text-indent:0`**：否则会继承段落的 `text-indent:2em`，盒子凭空多 44px、互相遮挡。下划线用 `text-decoration`，不要用盒子 `border-bottom`（宽盒会把线拉长）。同一行相邻注横向重叠时用 `phrases[].gloss`（行内短义）或 `shift`（横向微移）处理；改完用脚本量一遍 `.gl/.pnh` 的交叉。
  - 原文可划词：段落文字可选中，`.gl/.pnh` 设 `user-select:none`；已有选中文本时点击不会弹卡。
  - 「显示生词注」收起注时，行高同时收到 1.9；「打印原文」只输出这一节（A4，居中标题（含标题注）+ 连续段落 + 行间注），**不输出说明文字、图例、按钮和勾选框**。
- **纯白底**，不要米色/渐变；正文近黑，译文深灰；对比度做到 WCAG AA 以上。
- 现用配色：底 `#ffffff`、正文 `#10151b`（18:1）、译文 `#3d4a57`（9:1）、次要 `#4f5b68`（6.9:1）、主色 `#123c60`（11:1）、生词下划线 `#9c6a10`、短语下划线 `#1c6047`、播放高亮金 `#ffe19a`、逐句注解绿 `#12624a`（框 `#b7ddc9`）、变形绿 `#1f6b4e`、答案绿 `#d8efe3`。改色先算对比度：正文 ≥12:1，其余 ≥6:1。
- **中文默认苹方**（`PingFang SC` → `Hiragino Sans GB` → `Microsoft YaHei`），英文正文用 Georgia。**例外**：原文里生词注的中文和音标用**微软雅黑**，短语注用楷体（`KaiTi`）；卡片、逐句、表格仍用苹方。
- 字号：原文 22px、原文行间注 14/12px（生词中文 14 / 音标 12、短语中文 15 / 原型 12，两行 `margin-top:-1px`）、逐句英文 21px、逐句译文 19px、短语注解 17px、表格 17px；行高按区块（原文 3.2、逐句 1.58/1.72）。整体再调只做“统一加一档”，别单独放大某一块。
- **逐句对照里的英文原文加粗**（Georgia bold），与译文、短语注解形成三层视觉层次。
- 响应式三档：`≤1024px`（iPad）字号微降一档、去掉版心限制；`≤900px` 生词表从六列表格改成**卡片式**（单词+★+▶ / 音标右对齐 / 释义 + 词性小标签 / 分隔线 / 例句+译文）；`≤620px`（手机）再降一档、播放按钮缩到 30px。
- **右侧悬浮站内导航**：页面右边贴一个「≡ 目录」胶囊，点开最上面是「← 所有篇目」（回首页），中间是「原文 / 阅读理解题 / 逐句对照 / 重点生词 / 学习顺序」，最下面是「↑ 返回顶部」；点条目用 `scrollIntoView({behavior:'smooth'})` 跳转（配合 `section { scroll-margin-top }` 让开吸顶条），滚动时高亮当前区块；点空白或 `Esc` 收起，打印隐藏。区块标题变了要同步 `build-html.cjs` 里的导航表。
- **宽屏（≥1500px）整页放大 1.75 倍**：`@media (min-width: 1500px) { :root { --rp-zoom: 1.75 } body { zoom: 1.75 } }`，等于把用户「浏览器缩放 175%」的观感固化（阅读栏≈1645px、正文≈35px）；≤1500px 的窗口和 iPad 保持原尺寸。用 `getBoundingClientRect` 定位的浮层必须除以 `--rp-zoom`（`app.js` 的 `placeCard` 就是这么做的），否则放大后弹卡会偏到一边。
- 触屏细节：`touch-action: manipulation`、`-webkit-tap-highlight-color: transparent`、按钮 ≥ 34px，表格容器 `-webkit-overflow-scrolling: touch`。
- **生词卡片（点击弹出，不是悬停）**要给全：音标、词性、释义、**构词拆解**（前缀/词根/后缀逐段解释）、**变形**（形容词比较级/最高级、动词时态）、记忆提示、例句＋译文。**发音就是点卡片里的单词本身**（词上有虚线，键盘 Enter/空格也行），底部不放"听发音"按钮；底部一行提示固定为"点单词听发音 · 点空白处关闭"。生词表的释义格下方也带紧凑的构词与变形两行，方便不开弹窗也能看。再点一次、点空白或 `Esc` 关闭，卡片跟随滚动重定位。
- **弹卡**：原文里生词（金色下划线）和重点短语（绿色下划线）都能点开同一张卡；两者重合时只解释生词（卡片里仍有两块）。逐句对照里的短语仍是句下浅绿注解，不涂色、不弹卡、不单独发音。
- **播放**：原文双击句子（inline `.sent` span）播整句并加金色底，双击生词/短语播对应音频；单击生词/短语弹卡。逐句对照仍是**只有 ▶ 才播**，点句子正文/短语文字不发声。
- **等音频下载完再播**：两路音频都先设 `src`、`load()`，等 `canplaythrough` 再 `play()`（主播放器 4 秒、生词卡 3 秒兜底），避免网慢时第一次只响前半段。**生词卡是打开就自动播**（受「点词自动发音」开关控制），句子/短语是**点击播**；两路各有递增序号 token，连续点会取消上一次的等待。
- 键盘：`.w` 有 `tabindex`，Tab 到词上按 Enter/空格与点击等价；▶ 是原生 `<button>`，键盘也可触发。
- **译文与注解两级开关**：右上「显示译文与注解」是一键全开/全关（状态存 `localStorage` 的 `rp.showNotes`），收起的是**中文译文 + 短语注解**，只剩英文适合纯跟读。**首次打开（没存过）默认全部收起**，`build-html` 直接给每个 `.s` 写 `row-hide`、给「译」按钮写 `off`，避免先闪一下中文；存过 `'1'` 才全开。每句右侧的圆形「译」按钮（`.snote`）随时可以只收/放这一行——**总开关全关时点它也能单独打开**；点完把总开关的勾选状态同步成"是否所有行都开着"。原文没有整句译文，它的「显示生词注」只收注，并把行高收回 1.9。
- 题目答案默认折叠，展开后才把正确项标绿。
- 播放条：全文/生词两个按钮 + 0.8×·0.9×·1× 变速 + "点词自动发音"开关。

## 坑（先看一眼，能省十分钟）

完整清单见 `references/troubleshooting.md`，最常踩的三个：

- PowerShell 的 `Get-Content` / `Set-Content` 会把中文 UTF-8 弄成乱码——改文件只用 `edit` / `write` 工具。
- `msedge-tts` 复用一条连接连续合成，会在第 4、5 个请求处断流：每个音频新建实例、失败重试、已存在跳过。
- 无头 Chrome 截图：滚动后可能全白、JS 设的样式可能截不到——用 `--dump-dom` 验证 DOM 状态，别拿截图当唯一证据。**Chrome 158 实测 `--headless=new` 的 `--dump-dom` 和 `--screenshot` 都不出内容**：改用 `--headless`（旧无头）截图，或把结果画到页面上再截；无头窗口有约 500px 的最小宽度，量 390px 版式要用 iframe 套宽。
- **多语种音色读孤立单词会误判语种**（Ava Multilingual 把 `occasion` 读成法语，2026-12 用户指出）：数据里给该词写 `voice: 'en-US-AvaNeural'`（同一个人 Ava，但英文专用），`build-audio-assets.cjs` 按词取 `v.voice`、文本取 `v.say || v.w`；重录后加 `audioVersion` 破缓存。整句有上下文，不用管。
- 网慢时首次播放只响前半段：`<audio preload="none">` 下直接 `play()` 会在缓冲没好时开声；等 `canplaythrough`（见"视觉与交互"）再播即可。
