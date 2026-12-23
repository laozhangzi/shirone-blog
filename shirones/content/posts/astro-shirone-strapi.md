---
title: 这套博客是怎么搭起来的
published: 2026-12-23
description: Astro 7 + Shirone + Strapi + Git 工作流 + Cloudflare Pages 的搭建思路。
image: /covers/scene-2.webp
tags: [Astro, Shirone, Strapi, Cloudflare Pages]
category: 技术
draft: false
---

这篇文章记录这个博客的技术底座，也方便以后维护时快速找回思路。

## 技术栈

| 部分 | 选型 | 作用 |
| --- | --- | --- |
| 前端框架 | Astro 7 | 生成快速、静态的博客页面 |
| 主题 | Shirone | Material 3 Expressive 风格的主题与丰富组件 |
| 内容管理 | Strapi | 可视化撰写、保存与发布文章 |
| 托管 | Cloudflare Pages | 从 Git 仓库自动构建并发布到全球边缘网络 |

## 内容是怎么发布的

1. 在 Strapi 后台撰写文章，填写标题、摘要、分类、标签与 Markdown 正文。
2. 发布文章后运行同步脚本，把已发布内容写成 Markdown 文件。
3. 检查 Git 差异，提交并推送到 GitHub。
4. Cloudflare Pages 检测到新的提交，自动运行构建并上线。

## 为什么保留 Markdown

把文章同步进 Git 后，每一次修改都有版本记录，也可以随时回退。即使内容服务暂时不可用，博客仍然可以从仓库里的 Markdown 完成构建。

```bash
# 本地写作与预览
pnpm dev

# 生产构建
pnpm build

# 从 Strapi 同步已发布文章
pnpm sync:strapi
```

接下来，就在这里慢慢积攒内容吧。
