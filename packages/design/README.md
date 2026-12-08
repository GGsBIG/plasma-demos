# @plasma-demos/design

合集共用的自製動效元件（規格：`docs/team/design-direction.md` §3.3–3.5、§5）。只依賴已安裝的 `react` 與 `motion`。

```ts
import { AsciiField, TermCard, Scramble } from "@plasma-demos/design"
import "@plasma-demos/design/tokens.css" // 選用:色票、字體、時長 CSS 變數
```

> 目前根目錄還沒重跑 `npm install`，`node_modules/@plasma-demos/design` 連結還不存在；在那之前請用相對路徑 import `packages/design/src`。

## 共同行為

- 動效只動 transform／opacity，或畫在 canvas。
- `prefers-reduced-motion`（或外層 `<MotionConfig reducedMotion="always">`）時直接顯示最終狀態。
- 時長與曲線在 `src/tokens.ts`：回饋 160ms、狀態 320ms、進場 600ms、`cubic-bezier(.2,.7,.2,1)`、終端打字上限 1.6 秒。
- 字體：先用系統等寬字；之後加入 JetBrains Mono 時，字體堆疊最前面已經寫好 `"JetBrains Mono"`。

## AsciiField

單一 canvas 的 ASCII 點陣背景。每列一次 `fillText`，最多 24fps；手機（< 768px）格子 16px、桌機 12px；devicePixelRatio 上限桌機 2、手機 1.5。分頁隱藏、捲出畫面、`paused` 或 reduced-motion 時停止重畫。尺寸跟外層容器走。

| prop | 預設 | 說明 |
|---|---|---|
| `shape` | `null` | `"hospital" \| "finance" \| "k8s"`、自訂 `AsciiMask`，或 `null` |
| `density` | `.35` | 整層透明度 |
| `base` | `.45` | 背景點陣強度，設 0 就只剩輪廓 |
| `cell` | `{desktop:12, mobile:16}` | 格子大小（px） |
| `fps` | `24` | 上限 24 |
| `drift` | `.4` | 每秒往右漂移幾格 |
| `morphMs` | `600` | 換輪廓時逐格溶解的時間 |
| `box` / `mobileBox` | 右側／上半部 | 輪廓放在哪個範圍（0–1 比例） |
| `color` | CSS `color` | 字元顏色 |
| `charset` | `" .·:-=+*#"` | 由疏到密，只能放半形字 |
| `paused` | `false` | 例如接 `useLite()` |

遮罩工具：`maskFromImage(src, {channel:"alpha"|"luma"})`（非同步）、`maskFromDraw(draw)`、`maskFromRows(["  ##  ", …])`、`maskFromText("PLASMA")`、`presetMask(name)`。

## TermCard

墨底、等寬字的終端卡。`cmd` 行逐字打出，其他行整行淡入；`instant` 時立即顯示全部。

```tsx
<TermCard
  prompt="agent@ai-team"
  lines={[
    { kind: "cmd", t: "list_tables", ok: 42 },
    { kind: "cmd", t: "query billing_by_dept", ok: true,
      table: { head: ["dept", "amount"], rows: [["CARD", 12480300]] } },
    { ts: "14:03:05", t: "DELETE adm_mst", err: "REJECTED", tone: "red" },
    { kind: "out", t: ["SELECT ", { text: "TOP 10", tone: "red" }, " * FROM adm"] },
    { kind: "comment", t: "# 中文註解只放在獨立的一行" },
  ]}
  stepMs={400} maxTypeMs={1600} delayMs={600}
  tone="alarm"          // 打完後底色閃紅一次（400ms）
  replayKey={step}      // 換值就重播
  instant={jump}        // 立即顯示全部
/>
```

其他 props：`charMs`（28）、`rowMs`（結果表每列間隔 120）、`play`（false = 先不播）、`cursor`、`reserve`（預先保留高度，預設開）、`onDone`、`promptSymbol`（`›`）。
`TermLine.content` 可以放自訂節點，例如 `<Scramble>`。表格在手機上只留前 `mobileCols` 欄（預設 2）。

## Scramble

```tsx
<Scramble from="A123456789" to="A12****789" ms={600} charset="0-9A-Z" />
<Scramble from="NRS_NAME" to="護理師姓名" ms={640} charset="A-Z_" />
```

- 都是半形字：有差異的字先打亂 `scrambleSteps`（3）輪，再由左到右一碼一碼定格；每碼最多 60ms，總長等於 `ms`。
- 目標有中文：先顯示同樣長度的半形亂碼，`ms/2` 後與中文交叉淡換。中文不放進格子，是兩個疊在一起的元素。
- 其他 props：`delayMs`、`play`、`replayKey`、`mono`（預設 true）、`onDone`。

## Playground

在 repo 根目錄執行：

```bash
npx vite packages/design/playground
```

開 http://localhost:5190 。頁首的「模擬 reduced-motion」可以切換最終狀態。

型別檢查：`npx tsc --noEmit -p packages/design`
