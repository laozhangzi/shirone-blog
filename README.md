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

- **使用系统字体**：Shirone 默认构建会从 jsDelivr 获取西文字体；部分网络无法访问该 CDN。为保证本地与 Cloudflare 构建稳定，`shirones/config/fontConfig.ts` 切换为 `system` 模式并关闭远程字体子集。需要自定义字体时，安装 Fontsource 并改用自托管方案。
- **关闭演示页面**：音乐、番剧、相册、友链等演示模块已关闭，导航精简为主页、归档、关于、GitHub，站点只展示真实的个人内容。
- **内容快照进 Git**：Strapi 是编辑体验的来源，Git 是发布事实来源；每次发布都有版本记录，随时可回滚。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动 Astro 开发服务器 |
| `pnpm build` | 仅用仓库里的 Markdown 构建静态站点 |
| `pnpm sync:strapi` | 从 Strapi 同步已发布文章 |
| `pnpm sync:strapi -- --dry-run` | 预览同步差异，不写文件 |
| `pnpm check` | Astro 配置与类型检查 |

## 许可

Shirone 主题基于 MIT 许可；详见 [LyraVoid/Shirone](https://github.com/LyraVoid/Shirone) 与原仓库许可声明。
