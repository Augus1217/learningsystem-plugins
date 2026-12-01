# 學習系統插件市集

這是「學習系統 v2」的插件 registry。App 原始碼：<https://github.com/Augus1217/learningsystem>。App 的「插件 → 瀏覽插件」預設讀這份清單，按一下就能安裝程式插件或套用內容包。

- Registry：<https://raw.githubusercontent.com/Augus1217/learningsystem-plugins/main/registry.json>
- App 預設會讀這個網址；讀不到時會退回 App 內建的本機 registry。

## 目錄

```
registry.json          上架清單（App 讀這份）
plugins/<id>.js        程式插件（單檔 ES module）
content/<id>.json      內容包（純資料）
scripts/validate.mjs   PR 前的格式檢查
```

## 上架流程

1. Fork 這個 repo。
2. 新增 `plugins/<id>.js` 或 `content/<id>.json`。
3. 在 `registry.json` 的 `plugins` 陣列加一筆。
4. 執行 `npm test`（會檢查 id、版本、權限、檔案路徑、內容包格式）。
5. 開 PR。PR 會自動跑同一支檢查；通過後由 repo 擁有者審核 merge。

## 程式插件格式

單檔 ES module，不能 `import` 其他檔案（App 用 blob module 載入）。必須匯出 `manifest` 與 `activate`：

```js
export const manifest = {
  id: 'daily-quote',
  label: '每日一句',
  version: '1.0.0',
  kind: 'code',
  builtin: false,
  permissions: ['data:read'],
};

export function activate(core) {
  core.registerNav({ id: 'daily-quote', label: '每日一句', icon: '<svg …>', view: 'daily-quote', order: 45 });
  core.registerView('daily-quote', {
    mount(root) {
      root.innerHTML = '<header class="view-header"><h1>每日一句</h1></header><p>…</p>';
    },
  });
}
```

### 可用的 core API

- `core.registerNav({ id, label, icon, view, order })`
- `core.registerView(id, { mount(root), unmount() })`
- `core.registerSettingsSection({ id, title, order, mount(el, core) })`
- `core.registerSlot('topbar', { mount(el) })`
- `core.data.*`：讀寫核心資料（questions、subjects、diary、progress、profile、AI 設定）
- `core.ai.*`：`ocr`、`grade`、`chat`
- `core.ui`：`modal`、`confirm`、`prompt`、`toast`
- `core.hooks.on(event, fn)`：`question.saved`、`review.finished`、`day.saved`、`data.changed`
- `core.storage('<plugin-id>')`：自己的 namespaced storage（不要用 localStorage 直接存）

### 權限

| 權限 | 意思 |
|---|---|
| `data:read` | 讀核心資料 |
| `data:write` | 透過 `core.data` 寫核心資料 |
| `ai:ocr` | 呼叫 OCR |
| `ai:grade` | 呼叫答案判定 |
| `ui` | 使用 modal／toast 等 UI |
| `net:fetch` | 對外網路請求 |

App 目前是**揭露制**：安裝前會顯示權限清單，但 webview 裡沒有真正的沙箱。安全邊界是這個 repo 的 PR 審核。

## 內容包格式

純資料、不含程式；App 只會把 JSON 合併進進度看板，不會執行任何東西。

```json
{
  "name": "八上三段進度包（數學）",
  "version": "1.0.0",
  "kind": "content",
  "applies": "progress",
  "content": {
    "subject": "數學",
    "folders": [
      { "name": "學校", "tracks": [
        { "name": "課本", "cells": ["3-1 乘法公式", "3-2 十字交乘"] }
      ]}
    ]
  }
}
```

套用規則：依科目名稱對應、同名合併、已勾的格子不動、可重複套用。

## 審核原則

- 程式插件以單檔為限，不混淆、不遠端載入程式碼。
- 權限越小越好；沒有用到網路就不要宣告 `net:fetch`。
- 內容包只能有資料，不能夾帶程式碼。
- 不接受會刪除使用者資料、未經確認就改核心資料的插件。

## 授權

目前尚未指定授權條款。若你希望別人能自由使用與修改這些插件，建議加上 MIT License；在那之前，預設保留所有權利。
