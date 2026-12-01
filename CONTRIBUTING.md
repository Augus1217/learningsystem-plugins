# 貢獻插件

## 你要改的檔案

- `plugins/<id>.js`：程式插件（單檔）
- `content/<id>.json`：內容包（純資料）
- `registry.json`：上架清單

## 步驟

1. Fork、開 branch。
2. 新增插件或內容包。
3. 在 `registry.json` 加一筆：

```json
{
  "id": "my-plugin",
  "name": "我的插件",
  "version": "1.0.0",
  "description": "一句話說明",
  "kind": "code",
  "permissions": ["data:read"],
  "entry": "./plugins/my-plugin.js"
}
```

內容包用：

```json
{
  "id": "my-pack",
  "name": "我的進度包",
  "version": "1.0.0",
  "description": "純資料",
  "kind": "content",
  "applies": "progress",
  "permissions": [],
  "pack": "./content/my-pack.json"
}
```

4. 跑 `npm test`。
5. 開 PR，說明這個插件做什麼、需要哪些權限。

## 會被退件的情況

- 單檔插件偷 `import` 其他檔案（App 載不到）。
- 宣告了用不到的權限。
- 內容包裡有程式碼或外部執行指令。
- 未經確認就刪除／覆蓋使用者資料。
- 混淆過的程式碼。
