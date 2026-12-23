# Shirone Strapi CMS

这是博客的 Strapi 内容管理后端（当前版本 **5.68.0**），部署与使用说明见上级目录的 [README](../README.md)。

```bash
npm install
npm run build
npm run develop   # 开发模式，可编辑内容类型；后台 http://127.0.0.1:1337/admin
npm run start     # 生产模式，仅管理内容
```

- Article 内容模型：`src/api/article/`
- 首条示例内容：`src/index.js` 的 bootstrap（空数据库首次启动时写入）
- 数据库：本地 SQLite（`DATABASE_FILENAME=.tmp/data.db`）
- 管理员账号与密码由你在后台自行管理；`.admin-credentials.txt` 不再保存有效凭据，且被 Git 忽略。
- `tsconfig.json` 用于隔离上级 Astro 项目的 TypeScript 配置，否则 `develop` 会误读父级 tsconfig。

## Windows 构建说明

所有 npm 脚本通过 `scripts/run-strapi.mjs` 启动 Strapi，并把子进程的 `TEMP` / `TMP` 指向项目内的 `.cache/node-temp/`（已忽略）。这修复了 Windows 上 `esbuild` 清理系统临时文件时报 `Access is denied` 的问题；直接运行 `npm run build` 或 `npm run develop` 即可，无需手动设置环境变量。

## npm 镜像说明

本目录 `.npmrc` 使用 npmmirror。升级到 5.68.0 时镜像尚未同步 `@strapi/utils` 与 `@strapi/typescript-utils` 两个包，因此 `package.json` 的 `overrides` 将这两个包固定到 npm 官方 tarball，并用 `replace-registry-host=never` 防止 npm 把官方地址重写回镜像。等镜像补齐后，可移除 `overrides` 与 `.npmrc` 并重新生成 `package-lock.json`。
