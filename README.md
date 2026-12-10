# 少年漫症候群 · 155TuT

少年漫症候群（155TuT）的个人博客，使用 Astro、TypeScript 和 Markdown 构建。首页是作者的个人介绍，顶栏可进入作品集、文章和影集。作品、文章和整本影集共用标签、搜索和 RSS，各自有可分享的正式地址。页脚左侧同排显示友链、RSS 和版权，点击「©年份 少年漫症候群」可阅读《本站》，了解博客的设计与制作。[可编辑的页面层级图](docs/page-map.md)

日常写作从 [content/](content/) 开始，个人资料和首页代表作品在 [site.config.ts](site.config.ts) 修改。

## 本地运行

Node.js 22.23.4 或更新版本。

```sh
npm ci
npm run dev
```

`npm run check` 执行类型检查，`npm run build` 生成 `dist/`，`npm run preview` 通过 HTTP 预览构建结果。首页输出为 `index.html`，其他页面输出为同名 HTML 文件。静态托管需将 `/archives/regex` 这样的无扩展名地址映射到 `/archives/regex.html`，让缺失路径返回 404。为兼容旧书签，将带尾斜杠的页面请求永久重定向到无尾斜杠地址，并保留查询参数。本机开发服务内置此重定向，Astro 静态预览使用无尾斜杠的正式地址。构建前可用 `SITE_URL` 指定站点源以生成 canonical，用 `BASE_PATH`（例如 `/journal/`）指定部署子目录。

## 写一篇文章

将稿件写在 `content/posts/a-sheet-of-paper/index.md`，封面和随文图片放在同一个文件夹，即可发布到 `/archives/a-sheet-of-paper`。纯文字也可以写成 `content/posts/a-sheet-of-paper.md`。同一篇稿件选择其中一种形式。标题可以随时修改；若需要改动文件名并保留书签，可在 frontmatter 里用 `slug` 指定原来的网址路径段。`draft` 为本机草稿区保留。

```markdown
---
title: 一张纸的尺寸
description: 在不同尺寸的纸上比较同一道折痕。
date: 2026-11-18
tags: [纸艺, 观察]
ruling: blank
cover:
  src: ./head.webp
  alt: 摊开后带有一道折痕的纸张
---

## 对齐纸边

这里写正文。配图使用相对于这份 Markdown 的路径。

![沿中心线对折后的纸张](./first-fold.webp)
```

`ruling` 默认 `blank`（空白纸）。在单篇内容的 frontmatter 可改为 `ruled`（横线纸）或 `grid`（方格纸）。文章名填在 `title`，同时用作列表链接和正文页的一级标题。Markdown 各级标题左侧的 `#` 可用于分享，例如 `/archives/a-sheet-of-paper#对齐纸边`。二、三级标题生成目录，滚动纸面时目录标出当前章节，地址栏保留读者打开或点击的链接。草稿可直接在 `content/posts/draft/` 阅读，或启动本机开发服务，手动输入 `/archives/draft` 预览。将定稿移至 `content/posts/` 即可发布。生产构建只为公开内容生成页面、标签、搜索结果、订阅条目和旧址跳转。

三个栏目均按日期从新到旧排列，正数 `sticky` 越大越靠前。相邻文章按实际发布时间排列。日期按北京时间显示，RSS 使用原发布时刻。用 `$…$` 写行内公式，用独立成行的 `$$` 包裹公式块，构建时生成 MathML。

上例需在稿件旁提供 `head.webp` 和 `first-fold.webp`。没有封面时省去整个 `cover` 字段。本地文章封面会生成居中裁切的列表条幅，外部图片可填写完整 HTTPS 地址。迁入本站的文章保留 `/posts/<slug>` 及 `legacyPath` 指定的日期书签；原有的 `/media/posts/<slug>/*.webp` 地址仍能读取同一张原图。

## 作品、影集与个人资料

- 在 `content/works/` 添加带标题、摘要、日期和标签的 Markdown。《本站》记录博客的设计与制作，可从首页的「本站」文字链接或页脚版权进入，地址为 `/works/fold-journal`。
- 在 `content/albums/<slug>/index.md` 添加一本影集，按观看顺序在 `photos` 中填写至少一张照片，每张含 `src`、`alt` 和可选的 `caption`。首张照片默认作封面，也可用 `cover` 另选。每册发布到 `/albums/<slug>`。本地照片放在稿件旁，使用 `./01.webp`；上传到 COS 的照片填完整 HTTPS 地址。[COS 图床配置与迁移](docs/cos-images.md)
- 在 [site.config.ts](site.config.ts) 设置中文站名 `siteName`、英文署名 `siteHandle`、自我介绍、经历和邮箱。首页的署名取自这两个名字，浏览器标题显示为「少年漫症候群 · 155TuT」。把作品标识按展示顺序填入 `profile.featuredWorks`，如 `["fold-journal"]`，首页会从作品稿件读取标题。页脚的「关于本站」由 `siteWork` 指定。经历和邮箱留空时分别显示「暂无公开经历」和「邮箱暂未公开」。环境变量 `PUBLIC_CONTACT_EMAIL` 可覆盖配置里的邮箱，友链页的「联系我」指向首页的联系方式。
- 友链名录在 `content/friends.json`。每条填写分组 `group`（`friends` 或 `reading`）、站名 `name`、主页 `url`、推荐语 `note` 与手选文章 `picks`（每篇含 `title`、`url`）。用 `feed` 指定 RSS/Atom 地址，也可以用 `latest` 手填最新文章及可选日期 `date`。`npm run sync:friends` 从对方的订阅源同步最新一篇文章，构建时也会同步。`src/data/friend-updates.json` 保存成功结果。保留此快照即可在后续构建遇到源站离线时继续展示。
- 正式部署时将 `SITE_URL` 设为站点源地址。`/feed.xml` 在每次构建时收录已发布的作品、文章和影集，并使用含部署前缀的绝对链接。

## 搜索与标签

顶栏的搜索入口打开 `/search`。搜索框下方列出分组标签和各自的内容数。输入文字会筛选标签名和组名，点标签进入同页的精确匹配结果。按回车或点「全文搜索」检索公开内容的标题、摘要、标签和正文。两种结果都能复制地址分享，例如 `/search?tag=C%2B%2B` 和 `/search?q=StyleSSP`。正文末尾的标签也直达搜索页。

在 [标签分组配置](content/tag-groups.json) 调整组名、顺序和标签归属。标签仍写在内容的 Markdown 里，每个标签只需分配到一个组。新发表的标签会自动出现在「其他」，空组自动省去。关闭 JavaScript 时，读者仍可以展开各组中的标签，直接打开对应的内容。

## 调整纸纹和背景浮层

固定桌面的再生纸由三种颜色组成。在设计变量中修改 `--bg-surface`（纸底）、`--bg-strong-fiber`（深色纤维）和 `--bg-lite-fiber`（浅色纤维）即可换色。中央内容纸面单独使用 `--surface`。[设计变量](src/styles/tokens.css)

第一次打开博客时，浏览器生成两张可平铺的纸纹，把实际位图和配方版本存进 `localStorage`，键名为 `fold-journal:desk-texture`。刷新、重新打开或直接进入文章时，页面在首帧前读取这份缓存。切换主题沿用同一张纸纹。清除该缓存或更换配方版本后，下次访问会重新生成。本地存储不可写时会尝试 `sessionStorage`。

默认每块 384 × 384 px 纸纹含 850 条深色短纤维和 1,570 条浅色纤维。修改密度、种子或噪声时，在生成器内更新默认配方和缓存版本。仓库另附两张同配方的 WebP，供禁用脚本等情况使用。在装有 Node.js 和 Pillow 的环境运行以下命令即可重新导出。[浏览器生成器](src/scripts/desk-texture.cjs)

```sh
python scripts/generate-paper.py
```

竹林等带透明通道的纹样可以叠在纸纹上方。在项目根目录的 `.env.local` 填写图片地址，重启开发服务或重新构建。本地图片放在 `public/`，路径会自动补齐部署子目录。线上图片可填写完整的 HTTPS 地址。假设纹样保存为 `public/art/bamboo.webp`，配置如下。

```dotenv
PUBLIC_DESK_IMAGE_URL=art/bamboo.webp
```

留空时显示再生纸。浮层默认以 35% 不透明度铺满桌面，可用 `--bg-overlay-opacity`、`--bg-overlay-size`、`--bg-overlay-repeat` 控制浓淡、尺寸和平铺。完整的图层和缓存约定见 [项目 VI](docs/vi-design.md#再生纸纹与透明纹样)。

## 阅读与换页

- 点击顶栏的滑杆图标可打开阅读设置，调整深色模式、减少动态效果和并行取文与收纸。三项选择保存在浏览器中。首次访问时，配色跟随系统，折纸为完整速度，并行默认关闭。
- 首页、作品集、文章、影集各有一个折纸入口。当前栏目显示线稿，其余入口在线稿上覆盖实心图。跨栏目时，纸面折回原入口并与线稿重合，新内容从目标图标的位置展开。
- 同栏目内直接换内容。搜索、友链与 404 共用无选中项的顶栏，进出这些页面均直接切换。前进、后退遵循相同的栏目判断。
- 跨栏目时默认先取文，再收纸。并行模式同时取文与收纸，两项完成后交换正文。单程 1160 毫秒，完整收展约 2.32 秒。
- 中央纸面占视口宽度的 60%，整张纸面均可滚动。原生滚动条与纸面等高，从不透明顶栏下沿延伸到视口底边。四边等宽的留白属于内容容器，上下留白随正文滚动。短页版权靠底，长文滚到末尾可见。窄屏保留纸面比例并改用单栏。
- 折纸模型在第一次需要动效时下载。各页面共用一个动效层，长文只取当前可视纸面，最多缓存两张大纸纹。首轮使用 Canvas 2D，空闲时可以准备 WebGL2，并按模型、尺寸、纸纹和收展方向比较绘制表现。开启减少动态效果或画布不可用时，直接显示目标页。
- Astro ClientRouter 管理导航和页面元数据。博客按浏览器历史条目保存纸面的阅读位置，支持前进、后退和刷新。目录锚点、在新标签页打开和禁用 JavaScript 阅读使用普通链接。

顶栏依次使用千纸鹤、四角王冠、报纸船和川崎玫瑰。每栏的 `model` 对应同名素材目录，内含实心图 `solid.png` 和可见折边线稿 `outline.svg`。四个停靠画框均为 39 × 32 px。王冠和玫瑰在框内居中缩至各自原尺寸的 73%。王冠从俯视方向逆时针转 10°，让前后冠尖错开。跨栏目时用当前模型收纸，用目标模型展纸。修改模型后运行 `npm run bake:folds`，从姿态母版生成运行时动画，再从同一终帧导出四栏静态图。[模型目录与预烘焙步骤](models/README.md) · [栏目配置](src/navigation/sections.ts) · [通用可见边提取](scripts/fold-outline.mjs) · [停靠规则与实录](docs/vi-design.md#导航线稿与停靠)

需要复查换页时，可在生产预览运行期间执行 `node scripts/check-navigation.cjs`。此开发工具使用可选的 `playwright` 包和本机 Chrome，设置 `ORIGAMI_BROWSER=edge` 可改用本机 Edge，`ORIGAMI_URL` 可指向其他预览地址。回归覆盖标签页图标地址与 ICO 文件、背景缓存、导航线稿与实心图交接、跨栏目收展、同栏目直达、标题链接、目录随滚动高亮和历史滚动恢复，以及桌面和窄屏下的纸边与版权位置。

## 设计规范与组件库

[项目 VI](docs/vi-design.md) 收录浅色与深色样张、配色、字体与字重、纸面尺寸、折叠规则和组件用法。页面从 [Astro 组件库](src/components/ui/index.ts) 导入界面，样式共用 [设计变量](src/styles/tokens.css)。版权区的闽 ICP 和公安备案号目前为占位，正式信息在 [PaperFooter](src/components/ui/PaperFooter.astro) 中维护。界面改动遵循根目录的 [AGENTS.md](AGENTS.md)。

## 实现位置

| 路径 | 用途 |
| --- | --- |
| `content/`、`site.config.ts` | 作者维护的稿件与附件、标签、友链、个人资料和代表作品 |
| `src/content.config.ts`、`src/publishing/` | 集合字段校验、公开内容查询、栏目条目和搜索索引 |
| `src/pages/`、`src/layouts/Site.astro` | 四个主栏目、辅助页面、RSS 与 404 |
| `docs/page-map.md`、`src/navigation/sections.ts` | 可编辑的页面层级、一级栏目与图标配置 |
| `src/components/ui/`、`src/styles/tokens.css` | 博客组件库与 VI 设计变量 |
| `scripts/` | 在项目根目录运行的开发脚本，包括折纸烘焙、字体与纸纹生成、友链同步及回归测试 |
| `src/scripts/desk-texture.cjs` | 再生纸配方、首屏生成和浏览器存储 |
| `src/assets/paper/`、`scripts/generate-paper.py` | 同配方导出的静态后备遮罩及导出工具 |
| `src/scripts/navigation.ts` | 路由生命周期、导航取消、偏好和键盘焦点 |
| `src/fold/` | 读入 `generated/` 的姿态帧，控制收展时序与 Canvas 2D、WebGL2 绘制 |
| `public/art/folds/`、`public/art/illustrations/` | 各模型的导航实心图和线稿，以及主题自带的插图 |
| `public/favicon.ico` | 标签页使用的千纸鹤。更新首页折纸后随烘焙导出，包含 16、32、48 px 三档 |
| `models/`、`scripts/bake-folds.mjs` | 四款模型各自的折痕与姿态母版，以及统一的离线烘焙入口 |

## 原型实验

原型的河景、图版和图标绘制在 `prototype/illustrations.js`。从项目根目录启动静态服务器，打开 `/prototype/`，就可以在「折纸手记」和「散步笔记」之间切换。`prototype/docs/` 收录了纸鹤的折叠过程图、两轮渲染实测数据，以及当时接入博客框架的实验记录。[双页原型](prototype/index.html) · [模型与多图标扩展](prototype/docs/实现与多图标扩展.md) · [渲染回退与博客集成](prototype/docs/渲染回退与博客集成.md) · [折痕来源与许可](THIRD-PARTY-NOTICES.txt)

两张对照板都可直接在本地打开。正文、顶栏、目录和其他界面文字共用一套字体。汉字与半角数字用汇文明朝体 GBK，西文字母用 IM FELL English。字体板可以在同一行比较数字与英文大写的高度。代码用 Inconsolata 配 Noto Serif SC Regular，公式用 Latin Modern Math，可在同一篇 Markdown 样文中切换备选字体。页面另收录八枚 Phosphor Regular 功能图标。折纸板默认以 39 px 显示实心图与可见折边，也可切到 22 px 比较。[正文与技术字体试排](prototype/selection/index.html) · [栏目折纸对照板](prototype/selection/folds.html)
