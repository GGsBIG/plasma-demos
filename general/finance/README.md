# Plasma 金融業 Demo(v3)

同一個 app、兩篇(CEO 2026-11-27 定案:仿 2026-11-19 以前醫院 demo 的「導入前｜導入 Plasma 後」切換風格):

- `#cdc/step=n`:資料庫即時同步(3 頁);`#kb/step=n`:企業知識庫(4 頁);網址加 `/after` 直接看導入後
- 每頁一個痛點,舞台右上角切換導入前／後(按 P 也可以);頁首右上角明暗切換;最下方一列切換兩篇與頁籤
- 知識庫第 1 頁切到導入後會跳出上傳視窗,觀眾按 Upload 才長出知識庫與大腦

結構:`src/cdc.ts`、`src/kb.ts` 頁面內容;`src/App.tsx` 外框;`src/parts/Iso.tsx`、`IsoStage.tsx` 等角小積木與舞台;
`src/parts/` 其他卡片、時間條、上傳視窗;`src/kb/` 知識圖譜大腦(座標用 `node scripts/layout-graph.mjs` 產生)。

開發(在 repo 根目錄):

    npm run dev:finance
    npm run build -w @plasma-demos/finance

上線位置:`/demos/finance/`(由 `npm run build:sites` 打包,輸出路徑沒變)。
