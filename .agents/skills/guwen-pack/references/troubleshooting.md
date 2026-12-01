# 踩过的坑（guwen-pack）

## 音频

**msedge-tts 连续合成会断流。**
每个文件新建一个 `MsEdgeTTS` 实例，失败重试 10 次、失败的文件先删掉，已存在且 >2KB 跳过。
`build-guwen-audio.cjs` 已经这么做，重跑就是续传。

**改了 `read` 但音频没变。**
脚本“文件已存在就跳过”，所以改完词条朗读文本或换音色后，必须删掉 `assets/audio/<key>/c/`（换音色则删整个 `audio/`）再跑。

**多音字读错。**
TTS 不会根据语境选读音：傅说（yuè）会读 shuō、亡以应（wú）会读 wáng、被甲（pī）会读 bèi。
用 `lines[].say` 换同音字（见 data-schema 的表），页面照旧显示原文。
注意「革」在“兵革（甲胄）”里读 **gé**（只有“病革”读 jí），Edge 会念成 jí，要写成“兵格”强制。
词条音频同理：`notes[].say` 覆盖 `read`。
判据：抽听含这些字的句子各一遍。

**生成的 mp3 太小 / 空文件。**
`< 2000` 字节视为失败，脚本会重试；连续失败多半是网络，隔一会儿重跑即可。

## 排版：行间注

**注互相压 / 压到译文 / 出界。**
行间注是绝对定位、`width:auto`，同一行 4 条以上就容易互相压。处理顺序：

1. `node measure-guwen.cjs ..\guwenNN` → 无头浏览器打开 `_measure.html`，读 `document.title` 里的
   `{overlaps, hitZh, hitsPrev, off}`，四个都为空才算过。
2. `node auto-nudge.cjs 6` → 自动量 820 / 1280 两个宽度，按重叠量把左右两条注推开，直接改数据的 `nudge`。
3. 还压就缩 `gloss`（4 字以内）、删掉该句次要词条、或把一行注控制在 4 条以内。
4. 行首/行尾的词加 `align: 'left' / 'right'`，否则窄屏会被裁掉（`off` 不为空就是这种情况）。

**注压到上一行文字。**
`.gw-sent` 的行高（2.35）就是给注留的高度；调小行高一定压字。
注的字号是 14.5/11.5（楷体），改大也要同步加大行高。

**`--nudge` 不生效。**
`.gl` 的 `left` 用的是 `calc(50% + var(--nudge, 0px))`；`align:left/right` 的注会改成
`left:0` / `right:0` 并去掉 `translateX(-50%)`，此时 nudge 的作用方向变了，重新量一遍。

## 版式

**原文不够粗。**
宋体（SimSun）在 Windows 上没有真粗体，只写 `font-weight:700` 变化很小。
现在是 `font-weight:800` + `text-shadow: 0 0 .35px currentColor`，别删这条。

**译文和原文挤在一起分不清。**
译文是紧跟句尾的内联 span：楷体、17px、`#4a5560`、左边距 `.55em`。
行高分开设：带原文的行 2.35（给注留位），只有译文折行的行由 `.gw-line` 的 1.35 控制，看起来才不散。

**打印太长 / 第二页只有一行。**
打印走 `body.print-text`，原文 12pt、译文 9pt、注 8/7pt、行距 2.4。
一节 9 句以内通常 1 页 A4；20 句以上会 2 页，属正常。

**宽屏（≥1500px）整页放大 1.75。**
弹卡是 `position: fixed` 的底部面板，不受 zoom 影响；如果用 `getBoundingClientRect` 定位气泡，记得除以 `--rp-zoom`。

## 页面与目录

**页头 kicker 重复。**
kicker = `古诗文 · 八年级 · 第23课 · 《孟子》三章 一`，由 `unitLabel` + `book` + `chapter` 拼出来；
`book` 已经含课名时不要再把课名写进 `unitLabel`。

**目录卡片上的作者/出处重复。**
`build-guwen.cjs` 生成 `practice.json` 时：作者本身带书名号（如 `《列子》`）就不再加 `book`，否则会显示成「《列子》 · 《列子·汤问》」。

**首页没有新卡片。**
加完一篇要重跑 `build-catalog.cjs "<站点根>"`；卡片按数据里的 `student` 分组，`student: 'guwen'` 会自动进「古诗文」Tab。

**`_test` / `_measure` 文件被发布。**
`measure-guwen.cjs`、`auto-nudge.cjs` 会生成 `_measure.html` / `_auto.html`，跑完要删（脚本本身会删 `_auto.html`，
`_measure.html` 需要手动删或加进 `.gitignore`）。

## 流程

**先出脚本再录音。**
`build-guwen-script.cjs` 只写一个 md，不生成音频。用户对“词条该收哪些、译文措辞、多音字读音”的意见
几乎每次都会有，先审再录能省掉整轮重录。

**词条宁少勿多。**
一句 5 条以上注基本排不开，学生也看不过来。宁可把次要的词放进 `use` 或译文里。

**译文按教参直译，不要意译成现代口语。**
课本答案、默写、翻译题都按教参口径；要口语化先问用户。
