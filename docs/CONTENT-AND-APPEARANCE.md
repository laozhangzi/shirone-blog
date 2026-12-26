# Obsidian 发布、背景图与头像修改指南

本文所有路径以博客仓库根目录 `C:\Users\gyyhj\Documents\DSH\shirone-blog` 为起点。

## 一、用 Obsidian 写文章并发布到网站

网站只读取仓库里的 Markdown，不需要连接 Strapi。Obsidian 仓库可以放在任何位置；要让文章上线，只需把**准备发布的笔记和图片**放进下面两个目录并推送。

| 位置 | 用途 |
| --- | --- |
| `shirones/content/posts/` | 文章 `.md` 文件，以及正文用相对路径引用的图片附件。文件名就是网址里的 slug |
| `public/posts/<slug>/` | 可选：不经过 Markdown 正文、需要直接访问的静态附件 |

### 1. 最省事的写法：直接把文章目录作为 Obsidian 仓库

1. 打开 Obsidian →「打开其他仓库」→「打开文件夹作为仓库」，选择 `shirones/content/posts`。
2. 新建笔记，文件名用英文小写、数字和连字符，例如 `my-first-post.md`。上线后地址是 `/posts/my-first-post/`。
3. 把笔记最上面的 YAML 属性写成（可直接复制下面的模板）：

```yaml
---
title: 我的第一篇文章
published: 2026-12-24
description: 一句话摘要，会显示在文章列表里。
tags:
  - 随笔
  - 技术
category: 随笔
draft: false
---
```

- `title`、`published` 必填；日期建议写不带引号的 `YYYY-MM-DD`。
- `draft: false` 才会出现在正式网站；`draft: true` 只在本地开发时可见。
- `tags` 用 YAML 列表（每行一个 `- 标签`）最稳妥；`category` 可以自定义。
- 可选字段：`pinned: true` 置顶；`updated: 2026-12-24` 更新日期；`image: /covers/xxx.webp` 文章卡片封面（图片放在 `public/covers/xxx.webp`）。
- 新建自己的文章使用普通 `.md` 即可。**不要直接改带 `<!-- strapi:managed -->` 标记的 `article.md` / `astro-shirone-strapi.md`**：下次运行 `pnpm sync:strapi` 会把它们覆盖回 Strapi 的内容。如果以后完全改用 Obsidian，可停止运行 `sync:strapi`，再删掉这些文件里的管理标记后自行维护。

### 2. 正文格式与图片

普通 Markdown 的标题、列表、表格、引用、粗体、代码块都可以直接用。Obsidian 的 Wiki 链接和 Wiki 嵌入（`![[...]]`）不会被网站识别；请使用标准 Markdown 相对路径，把图片和笔记放在同一目录，这样 **Obsidian 预览与网站构建都能直接读取**：

```md
内部链接：[另一篇文章](/posts/astro-shirone-strapi/)
外部链接：[Astro 文档](https://docs.astro.build/)

![图片说明](photo.webp)
![带空格的截图](<屏幕截图 2026-12-24 101516.png>)
```

图片不必手动移到 `public`：网站构建时会自动优化这些相对路径图片并生成线上地址。文件名尽量用英文；含空格时用尖括号包住路径。远程图片仍可直接写 `https://...`。只有背景图、封面等不写在正文中的静态资源才需要放到 `public/...`，配置里以 `/` 开头引用。Obsidian 的 `%%注释%%` 也不会被网站识别，请改成 `<!-- 注释 -->`。

### 3. 本地预览与发布

在博客目录打开终端（PowerShell）：

```powershell
cd C:\Users\gyyhj\Documents\DSH\shirone-blog
pnpm dev          # 打开 http://localhost:4321 预览
git add shirones/content/posts public/posts
git commit -m "post: my first post"
git push origin main
```

推送后 Cloudflare Pages 会自动构建上线，通常 1–3 分钟。只有在需要预览时才启动 `pnpm dev`；不启动也不影响推送。图片文件名区分大小写，部署后若仍是旧图先按 `Ctrl+F5` 强制刷新。

如果希望不离开 Obsidian 就能编辑整个仓库：也可以把 `shirone-blog` 作为仓库打开，但需在 Obsidian 的「已排除文件」里加入 `node_modules`、`dist`、`.astro`，并把新笔记明确建在 `shirones/content/posts` 下；对当前仓库来说，直接打开 posts 文件夹更轻量。

## 二、更换网站背景图（首页大横幅）

编辑 `shirones/config/siteConfig.ts` 里的 `banner.src`：

```ts
banner: {
  src: {
    desktop: ["/banners/desktop-1.webp"],
    mobile: ["/banners/mobile-1.webp"],
  },
  position: "center",
  dim: { enable: true, opacity: 0.24 },
  // …其余保持原样
},
```

1. 准备横版桌面图（建议 16:9，至少 1920×1080）和竖版手机图（建议约 9:19.5，至少 1080×1920）。换成 `.webp` 体积更小。
2. 放到 `public/banners/`，例如 `public/banners/desktop-1.webp`、`public/banners/mobile-1.webp`。
3. 配置里写 `/banners/desktop-1.webp` 和 `/banners/mobile-1.webp`：开头 `/` 表示从 `public` 目录提供，**不要写 `/public/...`**。也可填 `https://...` 远程图片。
4. 想轮播多张图，就按顺序在 `desktop` 数组里放多个路径，并在 `mobile` 数组里放对应的竖图；`banner.carousel.interval` 是切换毫秒数（默认 6000），只有一张时自动静态显示。
5. `position` 可选 `"top"`、`"center"`、`"bottom"` 控制裁切焦点；`dim.opacity` 是图片上的暗色遮罩浓度（0–1）。
6. 保存后 `pnpm build` 或直接推送 `main`，Cloudflare Pages 自动更新。`wallpaperMode.defaultMode` 当前是 `"banner"`；若浏览器里之前手动选过纯色，在显示设置里切回横幅，或清除该站点本地存储。

> 当前配置里的 `assets/images/banner/...` 指向主题包自带的默认壁纸，位于 `node_modules`，不要直接改那里（更新依赖会被覆盖）。用上面的 `/banners/...` 公共路径即可覆盖，主题的 AVIF/WebP 优化只对主题包内资产生效，自己放 `public` 的原图建议提前压缩。

## 三、更换博主头像

编辑 `shirones/config/profileConfig.ts`：

```ts
export const profileConfig: ProfileConfig = withUserConfig("profile", {
  avatar: "/images/avatar.jpg", // 原为 assets/images/demo-avatar.webp（主题包默认头像）
  name: "老张子",
  bio: "do some thing, and do it well",
  links: [ /* 保持原样 */ ],
});
```

把准备好的头像放到 `public/images/avatar.jpg`（当前为 640×640 的 JPG，方形建议至少 512×512；也可用 WebP/PNG 并同步改扩展名），配置写 `/images/avatar.jpg`。头像会用于侧栏资料卡、关于/页脚等引用它的地方。`name`、`bio` 也在同一文件改。

浏览器标签页小图标是另一项：`shirones/config/siteConfig.ts` 的 `favicon: [{ src: "/logo/icon.webp" }]`，替换 `public/logo/icon.webp` 或在 `public/favicon/` 放新文件并更新该路径。

改完配置、图片后运行 `pnpm dev` 检查，再执行 `git add` / `git commit` / `git push origin main` 即可上线。

## 四、更换侧栏音乐播放器歌单

播放器已经启用为**本地模式**：不调用第三方歌单 API，未点击播放时也不会下载 MP3。

- 开关：`shirones/config/musicConfig.ts` 中 `enable: true`、`provider: "local"`；侧栏位置由 `shirones/config/sidebarConfig.ts` 的 `{ type: "music", enable: true, slot: "top" }` 控制。
- 歌单：编辑 `shirones/config/data/music.ts`，每首歌一条：

```ts
{
  id: "my-song",                 // 唯一英文 ID
  title: "歌曲名",
  artist: "歌手",
  cover: "/assets/music/cover/my-song.webp",
  source: "/assets/music/url/my-song.mp3",
  duration: 240,                  // 秒，可省略
},
```

- 文件：封面放 `public/assets/music/cover/`，音频放 `public/assets/music/url/`；上面的 `/assets/...` 就是对应 public 下的路径。支持浏览器可播放的 MP3 等格式，建议封面压成 240×240 左右的 WebP，音频不要过大。
- 当前附带的是 `shirones` 模板自带的 4 首演示曲；它们只适合个人非商业演示，替换成自己的或已获授权的音频后再公开传播或商用。
- `defaultVolume` 为初始音量 0–1；`defaultMode` 可填 `sequence`（顺序）、`repeat-one`（单曲循环）或 `shuffle`（随机），用户播放中切页不会重载或中断。

## 五、全局自定义字体（自托管）

`shirones/config/fontConfig.ts` 当前为 `mode: "custom"`，字体全部从仓库加载，不访问字体 CDN：

| 角色 | 字体 | 用途 |
| --- | --- | --- |
| `body` | Outfit 400 / 500 / 700 | 西文、数字和界面拉丁字符 |
| `cjk` | Yozai Medium（悠哉字体） | 中文、日文和其余 CJK 字符 |
| `mono` | JetBrains Mono 可变正体 / 斜体 | 代码块、行内代码和命令 |

- 实际字体文件在 `src/assets/fonts/`；不要改 `node_modules`。换字体时把 `.woff2`（或作为 CJK 源文件的 `.ttf`）放进这个目录，再到 `fontConfig.fontFamilies` 更新 `family`、`source: "local"` 与每个 `variants[].file`、`weight`、`style`。
- 保持 `source: "local"`。不要改回 `fontsource` 源或外部 CSS 链接，否则开发/构建可能访问 jsDelivr。
- `subsetting.enable: true` 会在每次构建扫描文章、配置和本地歌单文字，只打包用到的字形：当前 Yozai 从约 14.52 MB 裁到约 391 KB，全套 6 个文件约 486 KB。新文章出现新汉字会在下次构建自动纳入子集，无需手工维护字表。
- 修改后运行 `pnpm build`，日志会列出每个字体的裁剪结果；若超出预算或字体名/文件路径无效会构建失败。

## 六、屏幕顶部 Material 3 导航加载条

- 组件：`src/components/organisms/RouteProgress.svelte`，使用主题的 `ProgressIndicator` 双线原子，颜色跟随站点 `--primary`。
- 位置：通栏固定在视口最顶部（`top: 0`、左右贴边、高 4px），与玻璃顶栏的高度、圆角和滚动状态无关；节点挂在 `body`，层级在顶栏之上，不会被胶囊边界裁切。
- 行为：只跟随 Swup 的真实导航生命周期。收到 `swup:visit:start` 时显示，收到页面就绪、导航结束/中止/失败或请求错误/超时时隐藏。没有最短展示时间、补丁计时器或人为延时；导航本身极快时指示也很短，慢网时则持续显示到导航结束，不阻挡点击、不延迟路由。
- 样式：`shirones/config/siteConfig.ts` 的 `progressIndicator.style` 可选 `"dual"`（默认双线）或 `"single"`（单线）。
- 无障碍：装饰条 `aria-hidden`；系统开启“减少动态效果”时改为静态主题色细线，不再播放扫描动画。
- 调整进度条样式时只需修改 `RouteProgress.svelte` 自身的 CSS，不需要再跟随顶栏的布局或尺寸。
