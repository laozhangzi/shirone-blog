#!/usr/bin/env node
/**
 * 将 Strapi 中“已发布”的 Article 同步为 Shirone 的 Markdown 文章。
 *
 * 用法：
 *   pnpm sync:strapi
 *   pnpm sync:strapi -- --dry-run
 *
 * 环境变量（可写在博客根目录的 .env，已被 .gitignore 忽略）：
 *   STRAPI_URL         Strapi 地址，默认 http://127.0.0.1:1337
 *   STRAPI_API_TOKEN   Strapi Admin 生成的 API Token（建议只读权限）
 *
 * Git 工作流：Strapi 负责编辑与发布；本脚本把发布结果写成 Markdown；
 * 检查 git diff 后提交并推送，Cloudflare Pages 会自动构建上线。
 */
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { stringify as yamlStringify } from 'yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const POSTS_DIR = path.join(ROOT, 'shirones', 'content', 'posts');
const MANIFEST = path.join(ROOT, 'scripts', 'strapi-sync-manifest.json');
const MARKER = '<!-- strapi:managed -->';
const dryRun = process.argv.includes('--dry-run');

try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch {
  // .env 可选：也可以直接通过进程环境变量提供配置。
}

const strapiUrl = (process.env.STRAPI_URL || 'http://127.0.0.1:1337').replace(/\/+$/, '');
const token = process.env.STRAPI_API_TOKEN || process.env.STRAPI_TOKEN || '';
const headers = { Accept: 'application/json' };
if (token) headers.Authorization = `Bearer ${token}`;

async function fetchPublishedArticles() {
  const articles = [];
  let page = 1;
  let pageCount = 1;
  do {
    const params = new URLSearchParams({
      status: 'published',
      sort: 'publishedAt:asc',
      'pagination[pageSize]': '100',
      'pagination[page]': String(page),
    });
    const url = `${strapiUrl}/api/articles?${params}`;
    let response;
    try {
      response = await fetch(url, { headers });
    } catch (error) {
      throw new Error(`无法连接 Strapi（${strapiUrl}）：${error.message}。请先启动 CMS：pnpm --dir strapi develop`);
    }
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 500);
      const hint = response.status === 401 || response.status === 403
        ? '请检查 STRAPI_API_TOKEN 是否有效，以及 Token 是否有 Article 的 find 权限。'
        : '';
      throw new Error(`Strapi 请求失败 HTTP ${response.status}：${detail} ${hint}`);
    }
    const payload = await response.json();
    if (!Array.isArray(payload.data)) throw new Error('Strapi 返回格式异常：缺少 data 数组。');
    articles.push(...payload.data);
    pageCount = payload.meta?.pagination?.pageCount ?? 1;
    page += 1;
  } while (page <= pageCount);
  return articles.filter((article) => article.publishedAt);
}

const asDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : undefined);

function normalizeTags(value) {
  if (Array.isArray(value)) return value.map(String).map((s) => s.trim()).filter(Boolean);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return normalizeTags(parsed);
    } catch { /* 按逗号分隔的纯文本处理 */ }
    return value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function toMarkdown(article) {
  const slug = String(article.slug || '').trim();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(`文章「${article.title || article.id}」的 slug 无效：${JSON.stringify(slug)}。只允许小写字母、数字和连字符。`);
  }
  if (!article.title?.trim() || !article.content?.trim()) {
    throw new Error(`文章 ${slug} 缺少 title 或 content，已中止同步。`);
  }
  const published = asDate(article.publishedAt);
  const updated = asDate(article.updatedAt);
  const frontmatter = {
    title: String(article.title).trim(),
    published,
    ...(updated && updated !== published ? { updated } : {}),
    pinned: Boolean(article.pinned),
    description: String(article.description || '').trim() || '暂无摘要。',
    ...(article.cover ? { image: String(article.cover).trim() } : {}),
    tags: normalizeTags(article.tags),
    category: String(article.category || '随笔').trim() || '随笔',
    draft: false,
  };
  const body = String(article.content).replace(/\r\n/g, '\n').trim();
  const markdown = [
    '---',
    yamlStringify(frontmatter, { lineWidth: 0 }).trimEnd(),
    '---',
    '',
    `${MARKER} 本文由 Strapi 同步生成（documentId: ${article.documentId || article.id}）。请在 Strapi 后台修改后重新运行 pnpm sync:strapi。`,
    '',
    body,
    '',
  ].join('\n');
  return { slug, filename: `${slug}.md`, markdown };
}

async function readManifest() {
  try {
    const data = JSON.parse(await readFile(MANIFEST, 'utf8'));
    return Array.isArray(data.files) ? data.files : [];
  } catch {
    return [];
  }
}

async function main() {
  const articles = await fetchPublishedArticles();
  const generated = articles.map(toMarkdown);
  const duplicates = generated.map((g) => g.slug).filter((slug, i, all) => all.indexOf(slug) !== i);
  if (duplicates.length) throw new Error(`Strapi 中存在重复 slug：${[...new Set(duplicates)].join(', ')}`);

  await mkdir(POSTS_DIR, { recursive: true });
  const previous = await readManifest();
  const currentFiles = new Set(generated.map((g) => g.filename));
  let changed = 0;
  let unchanged = 0;

  for (const item of generated) {
    const destination = path.join(POSTS_DIR, item.filename);
    let existing = null;
    try { existing = await readFile(destination, 'utf8'); } catch { /* 新文章 */ }
    if (existing !== null && !existing.includes(MARKER)) {
      throw new Error(`拒绝覆盖手工维护的文章 ${item.filename}。请给 Strapi 文章换一个 slug，或移走该文件后重试。`);
    }
    if (existing === item.markdown) {
      unchanged += 1;
      continue;
    }
    if (!dryRun) await writeFile(destination, item.markdown, 'utf8');
    changed += 1;
    console.log(`${dryRun ? '[dry-run] 将写入' : '写入'} ${item.filename}`);
  }

  for (const oldFile of previous) {
    if (currentFiles.has(oldFile)) continue;
    const destination = path.join(POSTS_DIR, oldFile);
    if (!destination.startsWith(POSTS_DIR + path.sep)) continue;
    try {
      const existing = await readFile(destination, 'utf8');
      if (!existing.includes(MARKER)) {
        console.warn(`跳过清理：${oldFile} 不是 Strapi 同步生成的文件。`);
        continue;
      }
      if (!dryRun) await rm(destination, { force: true });
      console.log(`${dryRun ? '[dry-run] 将删除' : '删除'} ${oldFile}（Strapi 中已取消发布或删除）`);
      changed += 1;
    } catch { /* 文件已不存在 */ }
  }

  if (!dryRun) {
    await writeFile(MANIFEST, JSON.stringify({
      description: '由 scripts/sync-strapi.mjs 自动维护，请勿手工编辑。',
      syncedAt: new Date().toISOString(),
      files: [...currentFiles].sort(),
    }, null, 2) + '\n', 'utf8');
  }

  console.log(`同步完成：已发布 ${articles.length} 篇；${dryRun ? '预计' : ''}写入/清理 ${changed} 个文件，${unchanged} 篇无变化。`);
}

main().catch((error) => {
  console.error(`\n同步失败：${error.message}\n`);
  process.exitCode = 1;
});
