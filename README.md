# 老张子的博客

基于 **Astro 7 + Shirone** 的个人博客，使用 **Strapi** 管理文章，并通过 **Git 工作流** 部署到 **Cloudflare Pages**。

- 主题：[LyraVoid/Shirone](https://github.com/LyraVoid/Shirone)（npm 包 `shirones`）
- 内容管理：Strapi 5（本地 SQLite，已配置 Article 内容模型和同步脚本）
- 部署：GitHub → Cloudflare Pages（静态构建，输出 `dist/`）

> 预期线上地址：<https://laozhangzi-blog.pages.dev/>。如果 Cloudflare Pages 分配了其他子域名，请同步修改 `shirones/config/siteConfig.ts` 里的 `site` 和 `wrangler.toml` 里的 `name`。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `shirones/config/` | 博客站点、个人资料、导航、字体等配置 |
| `shirones/content/posts/` | 文章 Markdown（包含 Strapi 同步生成的快照） |
| `src/components/organisms/TopAppBar.astro` | 覆盖主题顶栏：`glassy-liquid` 液态玻璃与顶部渐进模糊 |
| `src/components/organisms/RouteProgress.svelte` | 覆盖主题导航进度条：贴在屏幕顶部的通栏 Material 3 双线加载指示 |
| `src/assets/fonts/` | 自托管字体：Yozai Medium、Outfit 与 JetBrains Mono |
| `public/assets/music/` | 自托管侧栏音乐播放器的 MP3 与封面 |
| `src/components/Live2dCompanion.astro` | 看板娘封装：延迟加载、提示气泡、玻璃控制按钮与休息/唤醒 |
| `public/live2d/shizuku/` | 自托管的 Shizuku Live2D 模型与动作、语音资源 |
| `public/live2d/vendor/` | 自托管的 oh-my-live2d 0.19.3 独立浏览器版与许可证 |
| `scripts/sync-strapi.mjs` | 从 Strapi 拉取已发布文章并写成 Markdown 的同步脚本 |
| `strapi/` | Strapi 5 后端：Article 内容模型、初始内容与本地 SQLite 配置 |
| `public/` | 静态资源（站点图标与文章封面） |
| `wrangler.toml` | Cloudflare Pages 项目名与构建输出目录 |
| `.github/workflows/ci.yml` | 每次推送自动验证生产构建 |

## 本地运行博客

要求：Node.js ≥ 26.13.0、pnpm 12（仓库锁定 `pnpm@12.25.1`）。

```bash
pnpm install
pnpm dev        # http://localhost:4321
pnpm build      # 生产构建，输出 dist/
pnpm check      # Astro 类型与内容检查
pnpm preview    # 预览 dist/
```

博客是纯静态输出，`pnpm build` **不会**访问 Strapi；线上构建只依赖 Git 仓库里已经提交的 Markdown。这样可以避免 CMS 暂时离线导致部署失败。

## 用 Obsidian 写作与更换外观

可以直接用 Obsidian 编写 `shirones/content/posts/` 下的 Markdown，并推送触发部署；完整的 frontmatter 模板、图片规范、Obsidian 注意事项，以及首页背景图、博主头像的更换步骤见 [`docs/CONTENT-AND-APPEARANCE.md`](docs/CONTENT-AND-APPEARANCE.md)。

## 导航加载条、音乐播放器与字体

- **导航加载条**：`src/components/organisms/RouteProgress.svelte` 复用主题的 Material 3 `ProgressIndicator`，只跟随 Swup 的真实导航事件显示与隐藏；主题色双线扫描固定在屏幕最顶部并横跨全宽，不随玻璃顶栏的高度、圆角或滚动状态裁切。没有最短展示时间或人为延时，不阻断导航；`prefers-reduced-motion` 下改为静态细线。
- **音乐播放器**：`shirones/config/sidebarConfig.ts` 的 `music` 挂件和 `shirones/config/musicConfig.ts` 的 `enable: true`、`provider: "local"` 已开启。四首默认曲目与封面位于 `public/assets/music/`，歌单在 `shirones/config/data/music.ts`，全部从本站加载；播放状态跨页面保持，未播放前不会下载音频流。
- **全局字体**：`shirones/config/fontConfig.ts` 使用 `mode: "custom"`，全部为 `source: "local"`：Outfit 负责西文界面与数字，Yozai Medium 负责中文，JetBrains Mono 负责代码。字体源文件位于 `src/assets/fonts/`，构建时自动子集化，不访问 Google Fonts、jsDelivr 等字体 CDN。

替换歌单、字体或调整指示条的方法见 [`docs/CONTENT-AND-APPEARANCE.md`](docs/CONTENT-AND-APPEARANCE.md)。

## Strapi：本地启动

`strapi/` 的依赖由 **npm** 管理（`strapi/package-lock.json`）；**不要**在 `strapi/` 里执行 `pnpm install`。安装依赖后，常见脚本在 `strapi/` 目录运行（`npm run …` 与 `pnpm …` 都可用）：

```powershell
# 1) 安装本博客前端依赖（在博客根目录）
pnpm install
pnpm dev                # 博客：http://localhost:4321
pnpm build              # 博客生产构建

# 2) Strapi CMS（进入子目录）
cd strapi
npm install             # 仅安装/升级 CMS 依赖时使用
npm run build           # 也可用 pnpm build
npm run develop -- --no-open   # 也可用 pnpm develop；开发模式可编辑内容类型
npm run start           # 生产模式：仅管理内容，不能编辑内容类型

# 3) 从 Strapi 同步文章（根目录或 strapi 目录均可）
cd ..
pnpm sync:strapi        # 根目录命令；strapi 目录也提供同名便捷脚本
```

- 后台地址：<http://127.0.0.1:1337/admin>
- 管理员账号：首次初始化时的临时凭据已作废并清除；管理员已在后台改为自己的账号与密码，请使用修改后的凭据登录。
- `strapi/tsconfig.json` 用于隔离上级 Astro 项目的 TypeScript 配置；缺少它时 `npm run develop` 会误读父级 tsconfig 而编译失败。`strapi/types/generated/` 为自动生成文件，已忽略。
- `strapi/.env` 中的密钥由 Strapi 首次创建时生成，同样不会进入 Git。新克隆仓库需要复制 `strapi/.env.example` 为 `strapi/.env` 并填写随机密钥。
- 首次启动空数据库时，`strapi/src/index.js` 会自动创建一篇已发布的示例文章「来自 Strapi 的第一篇文章」。设置 `STRAPI_SEED_SAMPLE=false` 可关闭。

### Article 字段

| 字段 | 类型 | 对应 Markdown |
| --- | --- | --- |
| title | 文本（必填） | `title` |
| slug | UID（必填，小写字母/数字/连字符） | 文件名 `<slug>.md` |
| description | 长文本（必填） | `description` |
| content | 长文本（必填，填写 Markdown 正文） | 正文 |
| category | 文本 | `category` |
| tags | JSON 数组 | `tags` |
| cover | 文本（站内路径或图片 URL） | `image` |
| pinned | 布尔 | `pinned` |

Strapi 的发布日期和更新时间分别写入 `published`、`updated`。

## Git 内容工作流

```text
Strapi 后台撰写并 Publish
        ↓
pnpm sync:strapi（生成/更新 Markdown 与同步清单）
        ↓
git diff → git commit → git push（GitHub main）
        ↓
Cloudflare Pages 检测提交 → pnpm build → 发布 dist/
```

1. 在 Strapi 后台新建或编辑 **Article**，点击 **Publish**。
2. 在博客根目录运行 `pnpm sync:strapi`（加 `-- --dry-run` 只预览不写文件）。
3. 检查 `git diff`：同步只写入带 `<!-- strapi:managed -->` 标记的文件；手工写的 Markdown 不会被覆盖。
4. `git add -A && git commit -m "content: publish ..." && git push`。
5. Cloudflare Pages 自动完成构建并上线。

同步脚本的细节：

- 只同步已发布文章；草稿、取消发布或删除的文章不会出现在博客中，已同步但后来取消发布的文章会从仓库中清理。
- 不会触碰没有 Strapi 标记的手工文章（例如 `hello-world.md`）。
- `scripts/strapi-sync-manifest.json` 记录上次同步的文件列表，用来清理过期内容，请一并提交。
- 同一篇文章重复同步且无变化时不会改写文件，方便保持干净的 Git 差异。

### 同步脚本环境变量

博客根目录 `.env`（已忽略，示例见 `.env.example`）：

```dotenv
STRAPI_URL=http://127.0.0.1:1337
STRAPI_API_TOKEN=在_Strapi_后台创建的只读_API_Token
```

当前本机已创建只读 Token「shirone-blog-sync」并写入 `.env`。Token 只显示一次；如果遗失，在 Strapi 后台 **Settings → API Tokens** 重新创建并更新 `.env` 即可。

### 关于 Strapi 的托管

Cloudflare Pages 只能托管静态站点，不能运行 Strapi 服务。本仓库的 Strapi 目前是**本机 CMS**：用它编辑并同步到 Git，线上博客不依赖它。如果希望随时随地在线编辑，可以把 `strapi/` 部署到支持 Node.js 22–26 的服务器或 Strapi Cloud（生产环境请改用 PostgreSQL、对象存储并配置真实域名与 HTTPS），然后在写作机器上把 `STRAPI_URL` 指向该地址再执行同步。

## 部署到 Cloudflare Pages

仓库：<https://github.com/laozhangzi/shirone-blog>（分支 `main`）

Cloudflare Dashboard → **Workers & Pages → Create application → Pages → Connect to Git**：

| 设置 | 值 |
| --- | --- |
| 项目名 | `laozhangzi-blog` |
| 构建命令 | `pnpm build` |
| 构建输出目录 | `dist` |
| 根目录 | `/` |
| 环境变量 | `NODE_VERSION=26.13.0`、`PNPM_VERSION=12.25.1` |

仓库里的 `.node-version` 与 `wrangler.toml` 也声明了 Node 版本、项目名和输出目录。之后每次推送到 `main` 都会自动触发部署；Pull Request 会得到预览地址。也可以用 Wrangler 手动发布同一份构建产物：

> **当前部署状态**：`laozhangzi-blog` 已连接 GitHub 仓库 `laozhangzi/shirone-blog` 的 `main` 分支，并已由 GitHub 提交自动构建、部署成功。

```bash
pnpm build
npx wrangler pages deploy dist --project-name laozhangzi-blog
```

### 部署前检查

- Cloudflare Pages 构建环境不需要 Strapi 或任何密钥：文章已同步进仓库，字体使用系统字体，不依赖第三方字体 CDN。
- 若绑定自定义域名，把 `shirones/config/siteConfig.ts` 的 `site` 改为最终域名后重新提交。
- 当前只保留了两张 Scenic 风格的封面图与站点图标；其余 Shirone 演示媒体已移除。主题与模板资源的归属见 `CREDITS.md`。

## 设计取舍

- **全局自托管字体**：`fontConfig` 使用 Outfit、Yozai Medium 与 JetBrains Mono，全部从 `src/assets/fonts/` 本地加载并自动子集化，不访问 jsDelivr 等字体 CDN。
- **内容模块**：导航精简为主页、归档、关于、GitHub；侧栏音乐播放器已启用，番剧、相册、友链等演示模块保持关闭，站点只展示真实的个人内容。
- **内容快照进 Git**：Strapi 是编辑体验的来源，Git 是发布事实来源；每次发布都有版本记录，随时可回滚。

## 界面与看板娘

- **液态玻璃顶栏**：通过 [glassy-liquid](https://github.com/9und30/glassy-liquid)（MIT）在浏览器中为胶囊顶栏绘制实时折射、镜面高光与渐变边缘；桌面 Chromium 使用实时 DOM 折射，Safari / Firefox 自动降级为磨砂玻璃。顶部另有 8 层 `glass-progressive-blur` 渐变雾化带：最高模糊 96px，范围收在顶部 96px 的窄带内，在顶栏下缘附近平滑消失，不遮挡正文。雾化罩在浅色模式偏柔白、深色模式偏深色，跟随站点 `html.dark` 自动切换。玻璃胶囊自身的 `blur` 从 14px 降到 **4px**，让顶部渐进模糊打底、胶囊只做轻微磨砂；底色填充保持较低不透明度（浅色 16% 白、深色 28% 深色）。折射 26、倒角 20、色散 0.24、高光 1.35 和倍率 1 继续使用稳定值，背景细节更清楚地透出来，同时不引入强折射彩边。
- **Live2D 看板娘**：使用 [oh-my-live2d](https://github.com/oh-my-live2d/oh-my-live2d)（MIT）的官方独立浏览器版作为运行时，脚本自托管在 `public/live2d/vendor/`，不参与 Vite 打包；模型是自托管的 **Shizuku**（`public/live2d/shizuku/`），不依赖第三方模型 CDN。运行时在浏览器空闲时按需加载，不阻塞首屏；只拦截库内置的 unpkg 版本检查，因此页面加载后不会产生额外外部请求。
- **交互**：点击模型会触发内置的触摸动作；桌面端把鼠标移到看板娘区域、移动端点一下模型，会出现「打个招呼」「休息一下」两个玻璃按钮。休息后原位置会留下一枚玻璃胶囊，点一下即可唤醒。开关状态保存在浏览器的 `localStorage`（`OML2D_STATUS`）；看板娘醒着时，右下角返回顶部按钮会向左让位。
- **响应式与降级**：桌面端舞台约 320 × 400，移动端缩小到约 170 × 220；在 `prefers-reduced-motion: reduce` 下不自动加载，等用户第一次点击或按键后再加载。模型加载失败只记录警告，不影响导航、文章与搜索。
- **换模型 / 关闭**：替换 `Live2dCompanion.astro` 的 `MODEL_PATH` 与尺寸配置即可；不需要看板娘时，从 `TopAppBar.astro` 移除 `<Live2dCompanion />` 即可（`public/live2d/` 可一并删除）；不想要液态玻璃时再移除 `glassy-liquid` 依赖与顶栏覆盖。若复用请遵守模型许可，详见 `CREDITS.md` 与 `public/live2d/shizuku/LICENSE`。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动 Astro 开发服务器 |
| `pnpm build` | 仅用仓库里的 Markdown 构建静态站点 |
| `pnpm sync:strapi` | 从 Strapi 同步已发布文章 |
| `pnpm sync:strapi -- --dry-run` | 预览同步差异，不写文件 |
| `pnpm check` | Astro 配置与类型检查 |

## 许可

Shirone 主题基于 MIT 许可；详见 [LyraVoid/Shirone](https://github.com/LyraVoid/Shirone) 与原仓库许可声明。`glassy-liquid`、`oh-my-live2d` 与 Shizuku 模型等第三方资源的归属与许可见 `CREDITS.md`。
