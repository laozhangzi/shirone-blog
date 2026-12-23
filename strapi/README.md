# Shirone Strapi CMS

这是博客的 Strapi 5 内容管理后端，部署与使用说明见上级目录的 [README](../README.md)。

```bash
npm install
npm run build
npm run develop   # 开发模式，后台 http://127.0.0.1:1337/admin
```

- Article 内容模型：`src/api/article/`
- 首条示例内容：`src/index.js` 的 bootstrap（空数据库首次启动时写入）
- 数据库：本地 SQLite（`DATABASE_FILENAME=.tmp/data.db`）
- 本地管理员凭据：`.admin-credentials.txt`（不进入 Git）
