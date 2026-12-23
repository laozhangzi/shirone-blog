#!/usr/bin/env node
// 使用项目内临时目录启动 Strapi CLI，避免 Windows 系统 TEMP 中 esbuild 清理临时文件时出现 Access is denied。
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempDir = path.join(root, '.cache', 'node-temp');
mkdirSync(tempDir, { recursive: true });

const strapiBin = path.join(root, 'node_modules', '@strapi', 'strapi', 'bin', 'strapi.js');
const args = process.argv.slice(2);

const child = spawn(process.execPath, [strapiBin, ...args], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, TEMP: tempDir, TMP: tempDir, TMPDIR: tempDir },
});

child.on('error', (error) => {
  console.error(error);
  process.exit(1);
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 1);
  }
});
