'use strict';

const { defineApp } = require('@strapi/strapi');

// 首次启动空数据库时自动创建一篇已发布的示例文章，用于验证 Strapi → 博客同步链路。
// 设置 STRAPI_SEED_SAMPLE=false 可以关闭。
const SAMPLE_ARTICLES = [
  {
    title: '来自 Strapi 的第一篇文章',
    slug: 'hello-from-strapi',
    description: '在 Strapi 中发布内容，同步为 Markdown 后由 Cloudflare Pages 自动部署。',
    content: "这是从 Strapi 后台发布，再同步到 Astro 博客的一篇文章。\n\n## 为什么用 Strapi 管理内容\n\nStrapi 提供了一个直观的后台：可以撰写正文、设置摘要与分类、添加标签，并在准备好之后点击发布。同步脚本会把已发布的内容写成 Markdown，进入 Git 仓库。\n\n## 一次完整的内容发布流程\n\n1. 在 Strapi 后台新建 Article，填写标题、摘要、分类、标签和正文。\n2. 点击 **Publish** 发布。\n3. 在博客仓库执行 `pnpm sync:strapi`。\n4. 检查并提交生成的 Markdown，推送到 GitHub 后由 Cloudflare Pages 自动部署。\n\n> 草稿不会出现在博客里，只有已发布的文章才会被同步。\n\n这篇文章本身就是 Strapi → Markdown → Git → Cloudflare Pages 这条链路的一次验证。",
    category: '技术',
    tags: ['Strapi', '内容管理', '工作流'],
    cover: '/covers/scene-2.webp',
    pinned: false,
  },
];

module.exports = defineApp({
  register() {},

  async bootstrap({ strapi }) {
    if (process.env.STRAPI_SEED_SAMPLE === 'false') return;
    const docs = strapi.documents('api::article.article');
    const existing = await docs.count({});
    if (existing > 0) return;
    for (const article of SAMPLE_ARTICLES) {
      await docs.create({ data: article, status: 'published' });
    }
    strapi.log.info(`Seeded ${SAMPLE_ARTICLES.length} published article(s).`);
  },
});
