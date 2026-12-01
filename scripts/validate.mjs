import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ALLOWED_PERMS = new Set([
  'data:read', 'data:write', 'ai:ocr', 'ai:grade', 'ui', 'net:fetch',
]);
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const errors = [];
const warn = [];

function fail(msg) { errors.push(msg); }
function isStr(v, min = 1) { return typeof v === 'string' && v.trim().length >= min; }
function relPath(p) {
  return isStr(p) && p.startsWith('./') && !p.includes('..');
}

function readJson(rel, label) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) { fail(`${label} 檔案不存在：${rel}`); return null; }
  try { return JSON.parse(fs.readFileSync(abs, 'utf8')); }
  catch (e) { fail(`${label} 不是有效 JSON：${rel}（${e.message}）`); return null; }
}

const registry = readJson('registry.json', 'registry');
if (registry) {
  if (!Array.isArray(registry.plugins)) fail('registry.json 缺少 plugins 陣列');
  else {
    const ids = new Set();
    for (const [i, p] of registry.plugins.entries()) {
      const at = `plugins[${i}]`;
      if (!p || typeof p !== 'object') { fail(`${at} 不是物件`); continue; }
      if (!isStr(p.id) || !ID_RE.test(p.id)) fail(`${at}.id 只能用小寫英數與 -`);
      else if (ids.has(p.id)) fail(`${at}.id 重複：${p.id}`);
      else ids.add(p.id);
      if (!isStr(p.name)) fail(`${at}.name 缺少`);
      if (!isStr(p.version)) fail(`${at}.version 缺少`);
      if (!isStr(p.description)) fail(`${at}.description 缺少`);
      if (!Array.isArray(p.permissions)) fail(`${at}.permissions 要是陣列`);
      else for (const perm of p.permissions) {
        if (!ALLOWED_PERMS.has(perm)) fail(`${at} 不認識的權限：${perm}`);
      }
      if (p.kind === 'code') {
        if (!relPath(p.entry)) { fail(`${at}.entry 要是 ./ 開頭的相對路徑`); continue; }
        const abs = path.join(ROOT, p.entry);
        if (!fs.existsSync(abs)) { fail(`${at}.entry 檔案不存在：${p.entry}`); continue; }
        const code = fs.readFileSync(abs, 'utf8');
        if (!code.includes('export')) fail(`${at}.entry 看起來不是 ES module`);
        if (!/export\s+(async\s+)?function\s+activate/.test(code)) fail(`${at}.entry 沒有 export activate()`);
        if (!/manifest\s*=/.test(code)) fail(`${at}.entry 沒有 manifest`);
        const m = code.match(/id\s*:\s*['"]([^'"]+)['"]/);
        if (m && m[1] !== p.id) fail(`${at} 的 manifest.id（${m[1]}）與 registry id（${p.id}）不一致`);
        if (/^\s*import\s/m.test(code)) warn.push(`${at} 有 import；App 用 blob module 載入，單檔插件不支援相對 import`);
      } else if (p.kind === 'content') {
        if (p.applies !== 'progress') fail(`${at}.applies 目前只支援 progress`);
        if (!relPath(p.pack)) { fail(`${at}.pack 要是 ./ 開頭的相對路徑`); continue; }
        const pack = readJson(p.pack, `${at}.pack`);
        if (pack) {
          if (pack.kind !== 'content') fail(`${at}.pack kind 要是 content`);
          if (pack.applies !== 'progress') fail(`${at}.pack applies 要是 progress`);
          const c = pack.content;
          if (!c || !isStr(c.subject)) fail(`${at}.pack 缺少 content.subject`);
          if (c && !Array.isArray(c.folders) && !Array.isArray(c.tracks)) {
            fail(`${at}.pack 缺少 content.folders 或 content.tracks`);
          }
        }
      } else {
        fail(`${at}.kind 要是 code 或 content`);
      }
    }
  }
}

for (const w of warn) console.warn('⚠ ' + w);
if (errors.length) {
  for (const e of errors) console.error('✗ ' + e);
  console.error(`\n${errors.length} 個錯誤`);
  process.exit(1);
}
console.log(`✓ registry 通過（${registry.plugins.length} 個項目）`);
