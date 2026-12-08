# @plasma-demos/iso-story

等角步驟敘事引擎(引擎 B)。醫院(`general/hospital`)與金融業(`general/finance`)共用;app 只寫情境內容。

## 用法

app 的 `src/steps.ts` export 這六個值(形狀見 `Story` 型別):

| export | 內容 |
|---|---|
| `TITLE` | 左上角標題 |
| `HOME_KEY` | logo 回 Demo 首頁時的 `#錨點` |
| `CHIP_KEYS` | 上方三個數字晶片的名稱 |
| `NODES` | 場景物件(`Record<string, NodeDef>`) |
| `STEPS` | 每一步的畫面狀態(`Step[]`) |
| `EMPTY` | 重播用的空場景(`Look`) |

`src/main.tsx`:

```ts
import { mountIsoStory } from "@plasma-demos/iso-story"
import * as steps from "./steps"

mountIsoStory(steps) // 畫到 #root;第二個參數可指定別的元素
```

型別(`Story`、`Step`、`Look`、`NodeDef`、`Put`、`Link`、`Tone`、`ChipTone`……)都從 `@plasma-demos/iso-story` 匯出。
資料庫品牌圖示:`import oracleLogo from "@plasma-demos/iso-story/assets/db/oracle.svg"`(另有 postgresql、mssql、mysql、ibm)。

## 結構

- `src/index.tsx`:`mountIsoStory`,載入 `style.css`,把內容交給 `story.ts`、算好場景範圍(`initScene`)再 render
- `src/story.ts`:目前情境的內容(`App.tsx`、`Scene.tsx` 從這裡讀,以前是 `import "./steps"`)
- `src/App.tsx`:外框、步驟軸、自動播放、`#step=N` 網址
- `src/Scene.tsx`:等角場景;`src/model.ts`:資料型別;`src/brainNet.ts`:大腦圖座標
- `src/assets/`:logo 與資料庫圖示

不另外 build:`package.json` 的 `exports` 直接指到 `.ts` 原始碼,由各 app 的 Vite 一起打包(圖片、CSS 照 Vite 規則處理)。
型別檢查:`npm run typecheck -w @plasma-demos/iso-story`(各 app 的 `tsc -b` 也會一併檢查用到的引擎檔)。

## 自己組外框的 app(金融業)

金融業兩篇不用 `mountIsoStory`,而是 `setStory(...)`、`initScene()` 之後直接用 `<Scene>`。以下都是可選的,醫院不設就跟以前一樣:

- `Scene` 的 `under` / `over`:傳入 `(cam: Cam) => ReactNode`,在鏡頭圖層下方/上方疊 DOM;`cam.pt(x, y, z)` 把地面座標換成舞台像素,`cam.node(id)` 給物件的中心、頂端、底端
- `Kind` 多了 `shelf`(文件櫃)、`replica`(即時副本薄板);`Flow` 多了 `line`(接上但沒有資料在跑);`NodeDef.cool`(藍灰色人員)
- `BRAIN_NODES`、`BRAIN_LINES` 也從入口匯出(知識圖譜收成大腦的目標座標)
