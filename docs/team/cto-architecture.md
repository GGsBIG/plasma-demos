# plasma-demos 架構盤點與重整提案（CTO）

日期：2026-11-26　狀態：階段 0～2 完成，之後改成照三個網站分資料夾（一般客戶／秀傳醫院／秀傳Oracle減壓，見 decisions.md），本文 §2 的 apps/ 結構已被取代

## 1. 現況：為什麼會分不清楚

```
plasma-demos/                 ← 根目錄本身就是「醫院情境」的 app（src/、package.json）
├── src/                      醫院資料隔離（9 步）           引擎 B
├── finance/                  金融業（17 步）                 引擎 B（整包複製，只有 steps.ts 不同）
├── showchwan-oracle/         秀傳 Oracle 減壓               引擎 B（Scene.tsx 已分叉 ~1200 行差異）
├── views-demo/               View vs MView 圖解             引擎 A（舊版等角引擎）
├── showchwan/                秀傳醫院專案                   引擎 A + C 混合
├── sentinel/                 K8s Sentinel 情境              引擎 A + C 混合
├── ops-demo/                 Plasma 操作 demo（官網同一份） 引擎 C（Plasma UI 重播）
├── ui-demo/                  醫院 UI 操作                   引擎 C（ops-demo 換皮）
├── kubernetes/               為什麼需要 K8s 課程            獨立
├── powerbi/                  Power BI 簡報                  靜態 HTML
├── hub/                      入口頁 + 元件總覽 + build.sh（打包兩個網站）
└── 上傳WordPress/            build 產物（不進 git）
     （製造業情境在另一個 private repo：plasma-data-isolation-demo）
```

具體的混亂點：

| # | 問題 | 影響 |
|---|---|---|
| 1 | 醫院情境放在根目錄，其他情境在子資料夾 | 根目錄的 README、package.json 到底是「整個 repo」還是「醫院」分不清 |
| 2 | 資料夾名 ≠ 上線網址：`ui-demo→ui-hospital/`、`ops-demo→ops/`、`views-demo→views/`、`kubernetes→k8s/`、`src→hospital/` | 看網址找不到程式碼 |
| 3 | package 名字撞名：ui-demo 與 ops-demo 都叫 `plasma-ui-demo`；views-demo 叫 `plasma-data-isolation-demo`（跟製造業 repo 同名） | 搜尋、log 混淆 |
| 4 | 同一個等角引擎有 3 份以上複製（A 舊版、B 新版、B 的分叉） | 修一個 bug 要改 3–5 個地方，改了容易漏 |
| 5 | 10 個 app 各自一份 node_modules（共約 1.2 GB）與 package-lock | 套件版本不一致，安裝慢 |
| 6 | 根 README 描述的是舊引擎（提到 `src/scenes.ts`、`data.ts`，現在的 src/ 沒有這些檔） | 文件誤導 |
| 7 | 零碎檔：`Icon\r`、`tsconfig.tsbuildinfo`、`.DS_Store`、各資料夾 `dist/` | 雜訊 |

## 2. 目標結構（npm workspaces monorepo）

原則：**一個情境一個資料夾，資料夾名 = 上線網址**；共用的引擎抽成 package，情境只放內容。

```
plasma-demos/
├── apps/                         每個 = 網站上的一個子網址
│   ├── hub/                      入口頁 + 元件總覽（/、/tech/）
│   ├── hospital/                 ← src/
│   ├── finance/
│   ├── showchwan/
│   ├── showchwan-oracle/
│   ├── sentinel/
│   ├── views/                    ← views-demo/
│   ├── ui-hospital/              ← ui-demo/
│   ├── ops/                      ← ops-demo/
│   ├── k8s/                      ← kubernetes/
│   └── powerbi/                  靜態
├── packages/
│   ├── iso-story/                等角捲動敘事引擎（Scene、model、brainNet、autoplay、切換列）
│   ├── plasma-ui-replay/         Plasma 介面重播元件（ops / ui-hospital / showchwan / sentinel 共用）
│   └── design/                   共用 design token、主題切換、ASCII 元件（設計師的新方向放這）
├── sites/
│   ├── general.json              一般客戶網站包含哪些 app
│   └── showchwan.json            秀傳網站包含哪些 app
├── scripts/build-sites.mjs       取代 hub/build.sh，讀 sites/*.json 打包上傳 WordPress
├── docs/team/                    CTO / 設計 / 工程的決策紀錄
└── README.md                     整個 repo 的索引（每個 app 一行 + 網址 + 引擎）
```

## 3. 分階段執行（每階段結束都可以上線，畫面不壞）

| 階段 | 內容 | 誰做 | 畫面是否改變 |
|---|---|---|---|
| 0 清理 | 刪零碎檔、重寫根 README 成索引、修 package 撞名 | 前端 | 否 |
| 1 搬家 | 搬進 `apps/`、改 workspaces、新 build 腳本；逐一比對新舊 build 產物 | 前端 | 否 |
| 2 抽引擎 | 先抽 hospital + finance（完全相同）成 `packages/iso-story`，再評估 oracle、views、sentinel 要不要升級到新引擎 | 前端 | 否 |
| 3 設計系統 | 設計師定統一方向 → `packages/design`，先套在 hub 入口頁 | 設計 + 前端 | 是 |
| 4 情境逐一優化 | 每個情境先跟你討論流程，再派工 | 全員 | 是 |

## 4. 團隊運作方式

- **CTO（主 session）**：跟你討論架構與每個情境的流程；拆任務、派工、驗收（看 build、看畫面）。
- **uiux-designer**（`.claude/agents/uiux-designer.md`）：視覺方向、動效、ASCII 元素、規格與線框圖。
- **frontend-engineer**（`.claude/agents/frontend-engineer.md`）：照規格實作，每次一個明確範圍，改完必須 build 通過。
- 決策都記在 `docs/team/`，下次開 session 也接得上。
