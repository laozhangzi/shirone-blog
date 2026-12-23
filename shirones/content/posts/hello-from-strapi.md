---
title: 来自 Strapi 的第一篇文章
published: 2026-12-23
pinned: false
description: 在 Strapi 中发布内容，同步为 Markdown 后由 Cloudflare Pages 自动部署。
image: /covers/scene-2.webp
tags:
  - Strapi
  - 内容管理
  - 工作流
category: 技术
draft: false
---

<!-- strapi:managed --> 本文由 Strapi 同步生成（documentId: hel8cnq5c85pfpfxces50qge）。请在 Strapi 后台修改后重新运行 pnpm sync:strapi。

这是从 Strapi 后台发布，再同步到 Astro 博客的一篇文章。

## 为什么用 Strapi 管理内容

Strapi 提供了一个直观的后台：可以撰写正文、设置摘要与分类、添加标签，并在准备好之后点击发布。同步脚本会把已发布的内容写成 Markdown，进入 Git 仓库。

## 一次完整的内容发布流程

1. 在 Strapi 后台新建 Article，填写标题、摘要、分类、标签和正文。
2. 点击 **Publish** 发布。
3. 在博客仓库执行 `pnpm sync:strapi`。
4. 检查并提交生成的 Markdown，推送到 GitHub 后由 Cloudflare Pages 自动部署。

> 草稿不会出现在博客里，只有已发布的文章才会被同步。

这篇文章本身就是 Strapi → Markdown → Git → Cloudflare Pages 这条链路的一次验证。
