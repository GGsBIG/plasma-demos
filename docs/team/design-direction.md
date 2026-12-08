# Plasma Demo 合集：統一設計方向（提案）

> 撰寫：UI/UX 設計師　對象：CTO、前端工程師　日期：2026-11-26
> 這一輪只做研究與提案，沒有改任何程式碼。所有規格都要等使用者拍板後才實作（拍板事項見第 7 節）。
>
> **2026-11-26 方向修正（使用者）**：入口頁（hub）維持原本的 UI，**不加 ASCII 背景、不改版**。本文件中入口頁背景、`<AsciiField>`、情境索引、開啟轉場等段落都標為「已取消」，保留原文只供參考。改版重點是**每個情境裡面的 UI**：怎麼呈現才能讓觀看的人一看就懂。詳見 [decisions.md](decisions.md)。

---

## 0. 結論（3 行）

1. **三層視覺語言**：外框用 Brobridge「白紙、墨線、logo 紅、方角」；舞台用「奶油紙底的等角積木」；新加一層 **ASCII／終端機層**，只在「機器在說話」的地方出現（SQL、Agent 工具呼叫、kernel 事件、日誌、載入、章節轉場）。
2. **等角場景全部保留**，它還是敘事主角。ASCII 不畫系統架構，只畫「資料、指令、紀錄」，這樣兩者不打架，觀眾也一眼分得出「這是系統」跟「這是系統裡流動的東西」。
3. **不加新的大型動畫套件**：繼續用已安裝的 motion，ASCII 自己寫一個約 150 行的 canvas 元件；react-spring、three.js 系 ASCII 元件都不建議用。

---

## 1. 現況盤點：合集裡其實有四套視覺

| 系統 | 用在哪 | 特徵 | 問題 |
|---|---|---|---|
| A. Ruled Ledger（DESIGN.md） | hub 入口頁、元件總覽、sentinel 的情境圖（`scn/`）、views-demo | 白 #fff、墨 #111、紅 #b42622、0px 方角、不准綠色、墨線分段 | 嚴謹但偏冷，跟奶油舞台放在一起像兩個網站 |
| B. 奶油等角（designed-to-scale 風） | src 醫院（19 步）、finance、showchwan-oracle、showchwan 圖解、sentinel 圖解（`lesson/`） | 紙 #f5f0e7、卡 #fbf8f2、14px 圓角、硬陰影按鈕 `0 2px 0 ink`、綠/紅 chip | 用了綠色和圓角，跟 DESIGN.md 的 No-Green、方角規則直接衝突 |
| C. Iso Infographic（lemo-opuscar） | kubernetes 課程 | #F2E6D0、Jost、深色模式、無外框實心積木 | 字體與其他情境不同；唯一有深色模式 |
| D. Plasma 產品 UI tokens | ui-demo、ops-demo、showchwan／sentinel 的操作畫面 | shadcn 冷灰、8px 圓角 | 這是「產品真實畫面」，本來就應該不一樣，**保留** |
| E. 舊簡報 | powerbi | slate + 天藍 #0284c7 | 完全不在品牌內 |

另外兩個小發現：
- 根目錄 README.md 還寫「醫院九段捲動驅動」，但 `src/` 已經換成 Oracle 那套「步驟＋鏡頭」引擎、19 步（`src/steps.ts`）。說明文件已經跟不上程式。
- 根目錄同時裝了 `framer-motion@11` 和 `motion@14`，同一個引擎打包兩次，應該統一 import `motion/react`。

**我的判斷**：B（奶油等角）是使用者明確喜歡的方向（記憶：「iso scenes、cream paper、chunky outlined blocks、flowing packet dots、camera moves」），也是 designed-to-scale 本人的做法。所以統一方向應該是 **把 B 定為舞台標準，A 退到頁首與入口頁這層外框**，再把 C、E 往 B 收斂。DESIGN.md 要改寫，不是讓 B 去遷就 A。

---

## 2. 參考網站：具體學到什麼、用在哪

| 參考 | 實際看到的手法（有抓到內容才寫） | 用在哪個情境、哪一步 |
|---|---|---|
| **designed-to-scale**（SPA，WebFetch 只拿到標題；我直接下載它的 CSS／JS bundle 拆來看） | 1）**整站只用一套字：JetBrains Mono**，連內文也是，「工程感」主要靠這個。2）紙 `#f4ebe0`、墨 `#1d1b18`，每章一個粉彩色塊（violet／green／orange／mint tile），**色彩代表章節，不代表好壞**。3）按鈕與卡片是**硬邊位移陰影** `1.5px 2.5px 0 ink`，不用模糊陰影。4）動效幾乎只用一條曲線 `cubic-bezier(.2,.7,.2,1)`，時長 160–340ms；只有「彈出」用回彈曲線 `(.34,1.56,.64,1)`。5）場景是資料驅動（`block/crowd/ghost/device` 物件＋座標＋`tags:[{text:'DOWN',tone:'red'}]`），跟我們 `steps.ts` 的 Look 幾乎同構。6）有 `prefers-reduced-motion`，localStorage 記主題，首屏前先套主題避免閃白。 | 統一的時長與曲線表（§3.4）直接抄它的節奏。「章節色」概念用到 K8s 課程與 hub 的分組。硬位移陰影已經在醫院版的 `.tool` 按鈕上，正式寫進規範。中文內文不能整站 mono（CJK 等寬會變成全形格），所以只把**數字、代碼、標籤**換成 mono。 |
| **motion.dev** | `useScroll`（走瀏覽器 ScrollTimeline）、`layoutId`＋`AnimatePresence` 的版面過場、`useSpring` 保留速度、mini `animate()` 約 3.2kb、`LazyMotion` 按需載入。AnimateNumber、ScrambleText、Typewriter 是 **Motion+ 付費**元件。 | 右側面板換步驟用 `AnimatePresence mode="popLayout"`；chip 數字用 `layoutId` 做位移；ASCII 元件的時間軸用 `animate()` 驅動一個數值。付費元件可以自己寫替代（§5）。 |
| **animate-ui** | Radix／shadcn 動態元件，用 CLI 拉進專案。有 Sliding Number（數字逐位滑動）、Tabs、Progress、Toast。 | 只建議在 **ui-demo／ops-demo／showchwan 操作畫面**（本來就是 shadcn）借 Sliding Number 和 Toast。等角舞台不用。 |
| **reactbits（animations 分類）** | 這頁列的是游標特效類（Dither Veil、Pixel Transition、Noise、Cursor Grid…），多數是 WebGL／游標互動。搜尋得知：ASCIIText 要 three.js，FaultyTerminal 要 ogl（WebGL），DecryptedText 只用 motion。 | **只學 DecryptedText 的手法**（字從亂碼逐字定格），自己實作在「代碼解密成中文」那幾步（§4 showchwan、finance）。Pixel Transition 的「格狀溶解」概念改成 ASCII 版做章節轉場。WebGL 元件一律不用（手機、投影機筆電會吃力）。 |
| **react-spring** | 物理彈簧、`animated` 元件不經 React 重繪、web 版約 19kb、全包 55kb。 | 跟 motion 的 `useSpring` 重疊，**不建議引入**。 |
| **ascii-magic** | 700 多支 ASCII 動畫作品（MIT），用 `<ascii-art>` 元件畫在 canvas；**只在畫面內才播放、reduced-motion 時停在單格**；有 Halftone／Dense／Blocks／Braille 等字元集。 | 這兩條播放規則直接寫進我們的 ASCII 元件規範。字元集選擇也參考它（§3.3）。不嵌它的外部 script。 |
| **ascii-motion.com／ascii-motion.app**（.app 是 SPA，只抓到「Loading」；靠 GitHub 搜尋補資料） | 瀏覽器裡逐格繪製 ASCII 動畫的編輯器，核心 MIT，可匯出 **React 元件**、HTML、文字、MP4、PNG/SVG，還有 MCP server 可讓 agent 操作。 | 當**美術工具**：設計師在這裡手繪「Brobridge 開機 logo」「Plasma 圓環」這類短循環，匯出逐格文字（JSON），放進我們自己的播放元件。 |
| **ascii.rest** | 242 支 ASCII 作品，每支是**零依賴的 TypeScript 小模組**，`mount()` 掛在 `<pre>` 或 `<canvas>`，回傳 stop 函式；MIT；一樣有畫面外暫停、reduced-motion 停單格。 | 架構最符合我們的效能規矩。建議挑 1–2 支（例如載入用的 spinner、資料圖表類）**複製原始碼進 repo**，不要從 CDN 載。 |
| **asciify／asciify backgrounds** | 圖片／影片轉 ASCII；背景有 15 種（Swell 波浪點陣、Halo 標題光暈、Contour 等高線、Mesh），GPU 繪製、`background(el, opts)`，可調字元集（含 Braille、Technical）、密度、速度、游標反應（Trail／Lantern），一樣離畫面暫停、reduced-motion 停格。 | **已取消**（入口頁不加 ASCII）。原提案：入口頁背景的**視覺參考**：「Contour／Swell 那種慢慢起伏的點陣」很適合當 hub 底圖。但它走 GPU，授權與體積沒查到，先當參考，實作自己寫 canvas 2D 版（§5）。 |

### 額外找的靈感

| 參考 | 手法 | 用在哪 |
|---|---|---|
| **samwho.dev/load-balancing**（Sam Rose） | 互動散文：每一段文字旁邊就是一個可操作的模擬（PixiJS），讀者改參數、自己看到結果。 | K8s 課程「擴充」那課：讓讀者拖一個「流量」滑桿，Pod 數跟著長。 |
| **PlanetScale「IO devices and latency」**（Ben Dicken） | 用極簡方塊動畫把「延遲」變成看得到的等待時間；作者說動畫寫了上千行 JS，但畫面極簡。 | views-demo「View 每次重算 vs MView 讀快照」：用兩條並排的時間條，讓等待時間長度直接對比。 |
| **charm.sh**（Charm 的終端機工具） | 把 CLI 做得很「好看」：單色終端輸出＋一個強調色＋粗體顯示字。 | 我們的終端機卡片：墨底、紙色字、只有 logo 紅一個強調色，不用彩虹語法高亮。 |
| **Framer「Verius」等 ASCII SaaS 模板** | ASCII 只當紋理與分隔，不搶標題。 | 驗證「ASCII 當背景紋理、標題仍是乾淨無襯線字」這條路線在產品頁行得通。 |

---

## 3. 統一設計系統（提案版 DESIGN.md 的骨架）

### 3.1 三層架構

```
┌──────────────────────────────────────────────────────────────┐
│ 外框層 SHELL   白紙 #fff｜6px 紅線頁首｜墨線｜方角             │ ← 跟官網一致
├──────────────────────────────────────────────────────────────┤
│ 舞台層 STAGE   奶油紙 #f5f0e7｜等角積木｜流動光點｜鏡頭        │ ← 敘事主角
│   ┌───────────────────────┐                                  │
│   │ 終端層 TERMINAL        │ 墨底 #1d1b18｜紙色 mono 字｜紅游標│ ← 機器在說話
│   └───────────────────────┘                                  │
└──────────────────────────────────────────────────────────────┘
```

規則：**終端層只能疊在舞台上、或取代舞台裡的一張小卡（note）**，不能變成整頁主視覺。（原本寫「入口頁背景例外」，**已取消**：入口頁不加 ASCII。）

### 3.2 色票

| Token | 值 | 用途 |
|---|---|---|
| `--shell-paper` | #ffffff | 頁首、入口頁卡片 |
| `--ink` | #211e1b | 舞台裡所有墨線、文字（比 #111 暖一點，跟奶油紙搭） |
| `--red` | #b42622 | 問題、目前位置、聯絡按鈕、終端游標（The One Red Rule 維持） |
| `--red-deep` | #8f1d1a | 主按鈕 hover |
| `--stage-paper` | #f5f0e7 | 舞台底 |
| `--stage-card` | #fbf8f2 | 舞台卡、右側面板 |
| `--line` | #ddd2c0 | 卡片邊、分隔 |
| `--muted` | #6b6359 | 次要文字 |
| `--term-bg` | #1d1b18 | 終端卡底色（取自 designed-to-scale 的墨色） |
| `--term-fg` | #efe6d6 | 終端文字 |
| `--term-dim` | #8a8072 | 終端裡的時間戳、提示字 |
| `--ok` | #2f7d4f（**待拍板**） | 只在舞台裡表示「解決後的數字」；外框層不用 |
| 角色色（積木面） | 沿用 `src/Scene.tsx` 的 `C` 表 | 既有系統米色、新應用玻璃藍、Plasma 紅白…，**代表角色，不代表好壞** |

綠色要不要留，是第一個拍板題（§7-1）。我的建議：**留，但只限舞台內的 chip 數值與「回答正確」標籤**，外框與按鈕一律不用綠；DESIGN.md 的 No-Green 改成「外框層 No-Green」。

### 3.3 字體

| 角色 | 字體 | 說明 |
|---|---|---|
| 中文內文、標題 | 系統字（SF Pro／PingFang TC／微軟正黑體） | 不變，載入成本 0 |
| 數字、代碼、chip 值、步驟編號、ASCII | **JetBrains Mono**（`@fontsource/jetbrains-mono`，只打包 latin 子集 400／700，約 2×20KB） | designed-to-scale 的核心質感；同一套 mono 讓 ASCII 格子對得齊 |
| K8s 課程標題 | Jost（保留） | 使用者已校準過，不動；但課程裡的程式碼改用 JetBrains Mono |

**ASCII 的硬規則**：ASCII 網格裡**只放半形字元**。中文是全形，會撐破格子。終端卡裡的中文說明要放在**獨立一行、不參與對齊**（例如 `# 查詢本月住院計費` 這種註解行可以，但表格欄位裡不放中文；表格要有中文時改用一般 HTML 表格加 mono 數字）。

ASCII 字元集（由疏到密）：
- 背景點陣：` .·:-=+*#`（10 階）
- 進度條：`░▒▓█`
- 方框：`┌─┐│└┘├┤`（box-drawing）
- 載入 spinner：Braille `⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏`

### 3.4 動效原則與時長

| Token | 時長 | 曲線 | 用途（它幫觀眾看懂什麼） |
|---|---|---|---|
| `--t-micro` | 160ms | `cubic-bezier(.2,.7,.2,1)` | hover、按下；回饋「我點到了」 |
| `--t-state` | 320ms | 同上 | chip 數值變化、面板換段；「這個數字變了」 |
| `--t-enter` | 600ms | 同上 | 卡片、標籤出現 |
| `--t-drop` | 850ms | `(.34,1.56,.64,1)` 回彈 | 等角積木落下；「新東西加進系統了」 |
| `--t-camera` | 1300ms | `(.65,0,.25,1)` | 鏡頭推移；「注意力移到這裡」 |
| `--t-wipe` | 360ms | linear（逐欄） | ASCII 章節轉場；「換一個痛點了」 |
| 逐字 stagger | 24–32ms／字 | — | 標題 reveal、終端打字 |
| 項目 stagger | 120ms／行 | — | 終端輸出逐行、changes 清單 |

原則：
1. **一步只有一個主動效**。積木落下時，終端卡等它落完（延遲 ≥ 600ms）才開始打字。
2. 終端打字的總時長上限 **1.6 秒**，超過就整行直接出現。簡報時講者不能等。
3. 數字變化一律「舊值往上滑出、新值從下滑入」＋ mono 字，不做數字從 0 跑上去的計數器（從 0 跑會讓 92% → 30% 看起來像先降到 0）。
4. reduced-motion：所有持續動畫停在**最終畫面**（ASCII 停在第一格或最後一格，打字直接顯示全文），過場改成 120ms 淡入。
5. 自動播放模式與手動模式的動效一致，只差停留時間。

### 3.5 效能預算（沿用既有規矩，補 ASCII 部分）

- ASCII **一律畫在單一 canvas**，每列一次 `fillText`（整列字串），不逐格畫；40 列就是每格 40 次呼叫。
- 小型 ASCII（spinner、≤ 2,000 字的終端卡）可以用**單一 `<pre>` 更新 `textContent`**，≤ 15fps。
- 背景 ASCII ≤ 24fps；手機格子放大（桌機 12px、手機 16px），格數約減半；`devicePixelRatio` 上限桌機 2、手機 1.5。
- `visibilitychange`＋`IntersectionObserver` 暫停（醫院版 `useHidden()` 已經有，抽成共用 hook）。
- 既有的 `useLite()`（開場量 FPS < 45 就降級）也套到 ASCII：lite 模式只畫一格靜態。
- 不用 `filter: blur`；ASCII 的「光暈」用字元密度做，不用濾鏡。

### 3.6 動效與線條原則（2026-11-27 採用自 hairline）

> 來源：[finance/hairline-review.md](finance/hairline-review.md)。CEO 決定**只取原則**：不裝 `@lucasmarkes/hairline` 套件，也不裝 `hairline-create` skill。以下 6 條套用到全合集的等角舞台（`packages/iso-story`）與終端層，寫進下一版 DESIGN.md。

| # | 原則 | 我們的做法 | 它幫觀眾看懂什麼 | 驗收 |
|---|---|---|---|---|
| H1 | **外亮內暗的線條層次** | 積木外框用 `--ink` 1.2px；頂面內摺線與次要稜線用 `--line`（或 ink 35%）0.8px；不畫被遮住的垂直稜線 | 外形一眼可辨、畫面線條變少，系統之間的連線不會跟積木的線搶 | 截一張靜止畫面，次要線條明顯比外框淡 |
| H2 | **一步只有一個亮處** | 每一步只有一個物件（這一步的痛點或解法所在）可以用紅色描邊或紅色標籤；其他物件維持墨色。The One Red Rule 的舞台版本 | 不用讀字就知道「看這裡」 | 每一步數一次，同時出現的紅色焦點 ≤ 1 處（流動的紅點不算） |
| H3 | **依距離錯開** | 一群物件一起出現或變化時，延遲 = 與起點（通常是 Plasma 或被點到的物件）的距離序 × 40ms（範圍 30–60ms），不照陣列順序 | 動作從原因往外擴散，看得出「從 Plasma 開始改變」 | 最後一個物件在第一個落定前就開始動（像一個動作，不像排隊） |
| H4 | **靜止畫面要有構圖** | 每一步播完停住的那一格就是縮圖：主體偏離正中、有前後高低、焦點清楚；不能是一排整齊的方塊 | 講者暫停、客戶截圖轉傳時，單張圖就說得清楚 | 每一步截最後一格，單獨看能說出這一步在講什麼 |
| H5 | **兩種時鐘** | 「換成哪一個」（換步、選物件、標籤換字）用 ease-out（沿用 §3.4 的 `--t-state`／`--t-enter`）；「跟著一個數值變化」（負載量表、Lag 指示、鏡頭跟隨）用彈簧（k 100、c 18、m 1 或 motion 的等效值）。**任何動作都不用線性**（ASCII wipe 的逐欄推進例外） | 數值變化看起來連續、有慣性，不會一格一格跳 | 拉長數值變化時不出現等速直線運動 |
| H6 | **靜止就睡** | 沒有東西在動時整個 rAF 迴圈停掉；畫面外、背景分頁暫停（已有 `useHidden()`）；reduced-motion 直接落到最終畫面 | （效能）投影筆電與舊手機不卡 | 停在某一步 3 秒後，Performance 面板的 CPU 回到接近 0 |

**不採用的 hairline 規則**：不准用顏色、圖裡不准有字、只回應游標、一張圖只講一件事。這幾條跟我們靠角色色、系統名稱、講者按鍵換步的敘事方式衝突（理由見評估文件 §2.3）。

---

## 4. 各情境改善點

每項標出：哪一步、哪個元件、規格、它幫觀眾看懂什麼。

### 4.1 hub 入口頁（`hub/src/home.tsx`、`pages/home.css`）——**已取消**

> **已取消（2026-11-26 使用者決定）**：入口頁維持原本的 UI，用途就是讓人選情境。以下改善 1–3 與線框全部不做，保留原文只供參考。

**現況**：滿版橋梁照片＋主標輪播（6 則）＋頁籤進度條＋6 顆白色按鈕。頁籤和按鈕其實是同一份清單出現兩次。

**改善 1：頁籤與按鈕合併成「情境索引」**
頁籤（進度條＋短名）和下方卡片（完整名）重複。合併成一排索引：每一列是「編號＋名稱＋進度條」，輪播到哪列，那列就亮紅、進度條在那列跑。手機上這排就是唯一的導覽，少掉一整組元件。

**改善 2：背景加 ASCII 資料場（`<AsciiField>`）**
保留橋梁照片作為底（品牌資產），上面疊一層低密度 ASCII 點陣，像資料流過橋：點陣由左往右以 0.4 格／秒漂移，橋面所在的帶狀區域密度較高。主標輪播到某個情境時，點陣在 600ms 內**變形成該情境的小圖示輪廓**（醫院 = 5 個圓柱、金融 = 金庫、K8s = 方格 Pod 群），讓觀眾在讀字之前就感覺到「這一則在講什麼」。是否要完全換掉照片是拍板題（§7-2）。

**改善 3：開啟 demo 的轉場**
現在 `.viewer` 是 220ms 淡入，iframe 載入前是一片白。改成：點擊 → ASCII 格子從點擊位置向外擴散填滿畫面（360ms）→ 中央一行 mono 開機字 `plasma://hospital  loading ⠋` → iframe `onLoad` 後格子逐欄溶解露出 demo（360ms）。等待時間從「白畫面」變成「品牌畫面」。

**桌機線框（1440×900）**

```
┌────────────────────────────────────────────────────────────────────────────┐
│▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ 6px logo 紅 ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀│
│ BROBRIDGE                                               [ 預約專人諮詢 ]   │
├────────────────────────────────────────────────────────────────────────────┤
│ · . : · . · : + · . · . : · . · . · . : · . · . : · . · . · . : · . · . ·  │
│ . · .  既有系統          · . · : + * # * + : · . · . · . · . : · . · . · . │
│ · . :  不需遷移        . · : + * #  ▄▄▄  # * + : · . · . · . · . · . · . · │
│ . · .                  · : + * # ▐███▌ # * + : · . · ← ASCII 點陣漂移，      │
│ · . :  健保申報、FHIR 和院內 AI 都從   ▐███▌ (5 個圓柱輪廓) 這一則是醫院    │
│ . · .  Plasma 取資料，門診照常運作。    ▀▀▀  : · . · . · . · . · . · . · .  │
│ · . : · . · : + · . · . : · . · . · . : · . · . : · . · . · . : · . · . ·  │
│                                                                            │
│  01 製造業情境        ────────────                                         │
│  02 醫院情境          ████████░░░░  ← 輪播到這列：紅底白字、進度條在跑      │
│  03 金融業情境        ────────────                                         │
│  04 K8s Sentinel 情境 ────────────                                         │
│  05 為什麼需要 Kubernetes ────────                                         │
│  06 元件總覽          ────────────                                         │
│ ~~~~~~~~~~~~~~~~~~ 橋梁照片仍在最底層，ASCII 透明度 .35 ~~~~~~~~~~~~~~~~~~ │
└────────────────────────────────────────────────────────────────────────────┘
```

**手機線框（390×844）**

```
┌──────────────────────────────────┐
│▀▀▀▀▀▀▀▀▀▀▀▀ 4px 紅 ▀▀▀▀▀▀▀▀▀▀▀▀▀▀│
│ BROBRIDGE           [ 諮詢 ]     │
├──────────────────────────────────┤
│ . · : + * # * + : · .  (16px 格) │
│ · : + # ▐██▌ # + : ·  點陣只占上半 │
│ . · : + * # * + : · .            │
│                                  │
│ 既有系統                          │
│ 不需遷移                          │
│ 健保申報、FHIR 和院內 AI 都從     │
│ Plasma 取資料。                   │
│                                  │
│┌────────────────────────────────┐│
││01 製造業情境                  ›││
│├────────────────────────────────┤│
││02 醫院情境  ███████░░░        ›││ ← 紅底
│├────────────────────────────────┤│
││03 金融業情境                  ›││
││04 K8s Sentinel                ›││
││05 為什麼需要 Kubernetes        ›││
││06 元件總覽                    ›││
│└────────────────────────────────┘│
└──────────────────────────────────┘
矮螢幕（< 640px 高）：先藏說明、再把點陣藏掉，索引永遠完整可見。
```

### 4.2 醫院資料隔離（`src/`，19 步）

**改善 1：第 4–5 步「蜘蛛網 → 單一入口」的 SQL 方言卡改成終端卡**
現在是 note 小卡列四行文字。改成 `<TermCard>`：第 4 步四行依序打出，各行前面是資料庫名稱、後面的語法差異部分（`ROWNUM`、`TOP`、`LIMIT`、`FIRST`）用紅色；第 5 步切換時，四行**同時打亂成亂碼（240ms）後收斂成一行** `plasma> SELECT … LIMIT 10`，下面一行 `→ 5 sources · 1 dialect`。觀眾不用讀，看「四行變一行」就懂了。

**改善 2：第 13–14 步「誤下 DELETE → 唯讀」用同一張終端卡講完**
第 13 步：`ai@hospital> DELETE FROM ADM_MST WHERE …` 打完後，整張卡底色閃一次紅（opacity .0→.25→0，400ms），舞台上的資料庫同時進入 down 狀態。第 14 步：同一行再出現一次，下面接 `ERROR  permission denied (read-only via Plasma)`，Plasma 積木上亮一個小鎖。前後兩步用**同一個指令**，觀眾直接比對結果不同。

**改善 3：第 18 步「AI Agent 透過 MCP 自己取資料」的工具呼叫逐行出現**
現在 note 只寫 `list_tables → describe_columns → query`。改成下面這個終端卡（見線框），每行間隔 400ms 出現，同時對應的連線上跑一顆紅點，Plasma 大腦閃一下。最後一行結果用 mono 數字表。這是全場最「技術感」的一步，值得多 1.5 秒。

**第 18 步桌機線框**

```
┌─ 舞台 stage-card ──────────────────────────────────────────┬─ 右側面板 340px ─────┐
│ [住院計費 12 分鐘] [協調 0 次]          [重播][暫停][自動] │ 跨部門協作  導入後  │
│                                                            │                      │
│        ╱╲ HIS ╲         ┌──────────────────────────────┐   │ 18 AI Agent 透過 MCP │
│       ╱  ╲     ╲  ●──▶  │ agent@ai-team  ▌              │   │    自己取資料         │
│      ▕ DB ▏     ╲       │ › list_tables            ✓ 42 │   │                      │
│        ...  ◇ Plasma ◇  │ › describe_columns ADM   ✓ 18 │   │ + 不用等 IT 排程      │
│              (大腦閃)   │ › query  billing_by_dept  ✓   │   │ + 全程在院內地端      │
│                    ●──▶ │ ┌──────────┬────────────┐     │   │                      │
│        ▣ AI Agent       │ │ dept     │ amount     │     │   │                      │
│                         │ │ CARD     │ 12,480,300 │     │   │                      │
│                         │ │ ONC      │  9,112,050 │     │   │                      │
│                         │ └──────────┴────────────┘     │   │ [← ] [ 成果 → ]      │
│                         └──────────────────────────────┘   │                      │
└────────────────────────────────────────────────────────────┴──────────────────────┘
時間軸：0ms 鏡頭到位 → 600ms 卡片 pop-in → 900/1300/1700ms 三行工具呼叫
       （每行出現時，Plasma→Agent 線上跑一顆紅點）→ 2100ms 結果表逐列 120ms
表格欄位只用英文代碼＋mono 數字；中文說明在右側面板。
```

**手機（< 760px）**：終端卡不疊在舞台上，改成**貼在舞台底部的抽屜**（高 40%，可上滑展開），寬度 100%，字級 13px，表格只留 2 欄。

### 4.3 金融業（`finance/`，17 步，同引擎）

**改善 1：第 8–9 步「資料權限」的遮罩動畫**
`A123456789` → `A12****789`：中間 4 碼先打亂（120ms × 3 次），再一碼一碼定格成 `*`（每碼 60ms）。整個變化 ≤ 600ms。觀眾看到「同一筆資料被遮起來」，不需要讀「權限分開」四個字。這是 DecryptedText 手法的最佳用處。

**改善 2：第 10–11 步「洗錢防制」的交易流水**
在 AML 應用旁放一張窄終端卡，交易紀錄每 300ms 往上捲一行（`14:03 TRF 12,000  ok`）。導入前：14:05 那筆可疑交易混在裡面照樣捲走，到卡片底部才出現灰字 `batch @ 02:00`；導入後：14:05 那行出現時立刻停住、整行轉紅、右邊出現 `ALERT`。前後差異就是「有沒有停下來」。卡片內最多 8 行，單一 `<pre>` 更新。

**改善 3：第 14 步「稽核紀錄」改成真正的 log 格式**
現在的 note 已經是兩行紀錄，只要換成 TermCard 的 log 樣式：時間戳 `--term-dim`、`SELECT ok` 紙色、`DELETE  REJECTED` 紅色並加一格閃爍游標。和醫院第 14 步共用元件。

### 4.4 秀傳醫院專案（`showchwan/`：圖解 `lesson/`＋操作畫面＋情境 pip）

**改善 1：圖解「看懂欄位」那步，代碼解密成中文**
`NRS_NAME`、`DEPT_C` 等欄位名旁，中文意義用解密效果出現：先出現同長度的亂碼（只用半形），320ms 後換成中文「護理師姓名」。CJK 不參與網格，所以亂碼階段跟中文是兩個元素交叉淡換，不是逐字替換。對應「上傳文件 → AI 看懂每個欄位」的敘事。

**改善 2：圖解「一句 SQL」那步，一句查詢分成三條**
終端卡打出一句 SQL，打完瞬間從卡片拉出三條紅點連線分別流向 HIS（Oracle）、NIS、ERP，三個回應合流回卡片，卡片下方出現 `3 sources · 1 query · 812 rows`（標示示意數字）。

**改善 3：操作畫面的「AI 正在分析文件…」改成 ASCII 進度**
現在是 lucide 轉圈 icon＋文字。改成單一 DOM 節點：Braille spinner＋`░▒▓█` 進度條＋正在讀的檔名（`spec_his_v3.pdf`），每 80ms 更新一次。讓觀眾知道「它在讀文件」，而不只是「在轉圈」。這個元件 ui-demo、ops-demo 共用。

### 4.5 Oracle 減壓（`showchwan-oracle/`，10 步）

**改善 1：Oracle 負載用 ASCII 量表，搭配大數字**
第 2、5、7 步的 Oracle 標籤下加一行 `[███████████░] 92%`（12 格），切到第 7 步時格子一格一格熄掉（每格 40ms）到 `[████░░░░░░░░] 30%`，數字用 mono 滑動換值。比單看 chip 更直覺看到「降了多少」，而且量表就在 Oracle 旁邊，不用眼睛跳到左上角。

**改善 2：第 6 步「Plasma 即時同步」在連線上顯示變更紀錄**
Oracle → PostgreSQL 的管線旁邊，飄過 3–4 個極短的 mono 標籤（`INSERT ORD`、`UPDATE PAT`），跟著現有的光點一起移動、到 PostgreSQL 後淡出。讓「即時同步」看得出是「一筆一筆變更在流」，而不只是一條線。標籤和光點同畫在既有 canvas／fx 層，不另開圖層。

**改善 3：第 4 步遷移 VM 時，ESXi 原位留虛線鬼影**
（使用者喜歡的「dashed ghost outlines for shrunk」）六支應用離開 ESXi 時，原位留下虛線輪廓 1.2 秒再淡到 .45，讓「ESXi 空出來了」可以看見。已有 `.ghost` 樣式，只是確認這一步有用到。

### 4.6 K8s Sentinel（`sentinel/`：圖解 `lesson/`＋操作畫面＋情境圖 `scn/`）

**改善 1：「攔截」那步加 kernel 事件串流**
在被植入的 Pod 旁放終端卡，模擬 eBPF 事件：`execve /usr/bin/node  ok`、`connect 10.0.3.4:5432  ok`，然後 `execve /tmp/xmrig` 那行轉紅，下一行 `SIGKILL  pid 4412  policy=no-miner`，同時 Pod 積木上蓋一個紅色 `KILLED` 戳章（drop 動畫）。這一步本來就是在講「在 kernel 層看見」，終端輸出就是最直接的證據。

**改善 2：「看見」那步用 ASCII 程序樹**
`pstree` 格式畫出容器裡的程序（`node ─┬─ worker` …），學習期正常樹是墨色；異常程序出現時新長出一支紅色分支。比在等角圖上加文字標籤乾淨。

**改善 3：情境圖 `scn/` 的白底改成奶油舞台**
同一個情境裡，圖解（`lesson/`）是奶油、情境圖（`scn/`）是白紙，切換「回到圖解」時像換了一個網站。`scn.css` 的 `--paper` 換成 `--stage-paper`，積木灰改用醫院版的暖灰。另外手機上「右下角小畫面（pip）」太小看不清，建議 < 760px 改成上方兩個分頁切換（Sentinel｜情境圖）。

### 4.7 View 與 Materialized View（`views-demo/`）

**改善 1：「什麼時候執行」那頁用兩條並排的查詢紀錄**
參考 PlanetScale 的延遲視覺化：左邊 View、右邊 MView 各一張終端卡，每次查詢印一行：
`08:05 SELECT → scan 3 sources   2.8s` vs `08:05 SELECT → read snapshot   0.04s`，
時間長度同時畫成一條 `█` 條，長度與秒數成比例。觀眾看條的長短就懂。

**改善 2：「資料多新」那頁加時間戳對比**
MView 快照上掛一個 mono 時鐘 `Synced 08:00`，來源資料庫新增訂單時 `08:10` 紅字出現，兩個時間戳之間畫一條虛線標出「10 分鐘落差」。

**改善 3：視覺換到奶油舞台**
views-demo 還是舊引擎（白底、捲動驅動）。短期只換色票與字體對齊；長期建議搬到 `src/` 的步驟引擎（跟醫院、金融一樣只換 steps.ts），維護成本最低。這需要 CTO 排工程時間。

### 4.8 醫院 UI 操作／Plasma 操作（`ui-demo/`、`ops-demo/`）

這兩個是「產品真實畫面」，保留 Plasma 產品 tokens，不套奶油舞台。只改**外面那層字幕與章節**。

**改善 1：章節字幕改成終端提示列**
現在的 `SC0 = "0 · 登入 Plasma"` 字幕，改成畫面下方一條墨底列：`[1/5] 連接院內系統  ▌`，進度用 `■■□□□`。切章節時用 ASCII wipe（360ms）蓋過畫面，蓋住 UI 跳頁的生硬感。

**改善 2：ChatGPTAgent 的工具呼叫顯示**
Agent 回答前，用可收合的 mono 行顯示它呼叫了哪些 MCP 工具（同 §4.2 第 18 步的格式），預設展開 1.5 秒後自動收合成一行 `› 3 tool calls`。證明 Agent 真的去 Plasma 拿資料，不是編答案。

**改善 3：分析中提示共用 §4.4 改善 3 的 ASCII 進度元件。**

### 4.9 為什麼需要 Kubernetes（`kubernetes/`，6 章 21 課）

課程頁可以有豐富文字（使用者明確說過），也已經校準過一次風格。**不大改，只補終端與數字**。

**改善 1：「自動擴充」那課加 `kubectl get pods -w` 串流**
流量暴增時，config 卡旁的終端卡每 200ms 多一行 `checkout-7f9c-x2kq  0/1  ContainerCreating` → `1/1  Running`，同時舞台上 Pod 積木一顆顆落下。文字串流跟積木數量同步，課程學員可以把畫面跟真實指令對起來。

**改善 2：config 卡數字變化**
`replicas: 3` → `replicas: 10` 時，數字用 mono 滑動換值，那一行底色閃 `--hl` 一次（320ms）。現在是直接換字，容易沒注意到。

**改善 3：「Monolith 倒下」那課的錯誤洪水**
終端卡快速捲出 `502 Bad Gateway` 十幾行（每行 50ms），最後停在 `upstream timed out`，比單一紅色狀態更有「整個倒了」的感覺。之後第二次爆量（Kubernetes 接住）用同一張卡，只有 `200 OK` 在捲，前後呼應。
程式碼字體從 `ui-monospace` 換成 JetBrains Mono，跟其他情境一致；Jost 保留。

### 4.10 Power BI 簡報（`powerbi/index.html`）

**改善 1：換掉天藍色票**：`--accent:#0284c7` 等改成 logo 紅與墨色；`.cols .plas h3` 的綠色改墨色粗體。
**改善 2：DAX／SQL 區塊改成終端卡樣式**（墨底、紙色 mono、紅色關鍵字）。
**改善 3：頁首加 6px 紅線與 Brobridge logo**，跟其他情境一致。這份是靜態 HTML，改 CSS 就好，半天工作量。

---

## 5. 套件建議

| 套件 | 建議 | 理由 | 代價 |
|---|---|---|---|
| **motion**（已安裝 14.x） | 採用，當唯一動畫引擎 | `AnimatePresence`／`layoutId` 做面板與 chip；`animate()` 驅動 ASCII 時間軸；`useReducedMotion` 統一處理 | 0；但要**移除 `framer-motion`**，所有 import 改成 `motion/react`，避免打包兩份（約省 30–40KB gzip 前） |
| **Motion+**（付費，一次買斷） | 可選 | 有 ScrambleText（1kb）、Typewriter、AnimateNumber（2.5kb），品質好、省自己寫 | 要付費（價格請上 motion.dev/pricing 確認）、需要私有 token 進 CI。自己寫的話約 2 個工作天 |
| **react-spring** | **不採用** | 跟 motion 的彈簧完全重疊；我們的過場是「步驟切換」不是手勢拖曳，用不到它的強項 | 引入 web 版約 19KB，兩套動畫 API 並存會讓前端難維護 |
| **自寫 `<TermCard>`／`<Scramble>`**（`<AsciiField>` **已取消**） | **採用（主方案）** | canvas 2D、每列一次 fillText、可暫停、吃 `useLite()`；完全符合 repo 的效能規矩；約 150＋120＋60 行 | 前端約 3–4 天；要自己測手機 |
| **ascii.rest 作品** | 選 1–2 支，複製原始碼進 repo | 零依賴 TS 模組、MIT、`mount()` 介面乾淨，有畫面外暫停 | 要確認每支作品的授權標註；不要 CDN 載入 |
| **ascii-motion（編輯器）** | 當設計工具，不當執行期依賴 | 手繪開機 logo、Plasma 圓環這類短循環，匯出逐格文字給我們的播放器 | 0（MIT，可自架或直接用網站） |
| **asciify-engine** | **已取消**（入口頁不加 ASCII 背景） | 效果最好看（Swell、Contour），但走 GPU；授權與體積沒查到 | WebGL 在舊手機與投影筆電有風險；新增依賴 |
| **reactbits ASCIIText／FaultyTerminal** | **不採用** | 分別要 three.js（約 150KB）與 ogl（WebGL），對我們的手機與效能預算太重 | — |
| **animate-ui** | 只在 ui-demo／ops-demo 借 Sliding Number、Toast | 那兩個本來就是 shadcn 架構 | 會拉進 Radix 元件；不要用到奶油舞台裡（圓角、風格不合） |
| **@fontsource/jetbrains-mono** | 採用 | 自架字體，不靠 Google Fonts（WordPress 靜態站也能用）；latin 子集小 | 每個情境多約 40KB 字型（400＋700），可只載 400 再用合成粗體 |

**元件介面草案（給前端）**

```ts
// 共用套件 packages/demo-kit（或先放 hub/src/kit 再複製）
// <AsciiField> 已取消（入口頁不加 ASCII 背景），以下保留原草案
<AsciiField
  density={0.35}            // 0–1，點陣透明度
  cell={{ desktop: 12, mobile: 16 }}
  fps={24}
  shape={"hospital"}        // 變形目標輪廓（預先算好的 0–1 灰階遮罩）
  paused={hidden || lite}
/>
<TermCard
  prompt="agent@ai-team"
  lines={[{ t: "› list_tables", ok: "42" }, ...]}
  stepMs={400}  maxTypeMs={1600}
  tone="normal" | "alarm"   // alarm = 底色閃紅一次
/>
<Scramble from="A123456789" to="A12****789" ms={600} charset="0-9A-Z" />
<Meter value={92} cells={12} />   // [███████████░] 92%
```

---

## 6. 給前端工程師的實作清單（依價值排序）

| 優先 | 工作 | 檔案 | 估時 |
|---|---|---|---|
| P0 | 移除 framer-motion，統一 `motion/react` | 根目錄 `package.json`、各情境 import | 0.5 天 |
| P0 | 建立共用 tokens（§3.2–3.4）與 JetBrains Mono | 新增 `kit/tokens.css`，各情境 `style.css` 開頭引用 | 1 天 |
| P1 | `<TermCard>`＋`<Scramble>`＋`<Meter>` | `kit/` | 2 天 |
| P1 | 醫院第 4–5、13–14、18 步；金融第 8–9、10–11、14 步 | `src/steps.ts`、`src/Scene.tsx`（note 加 `kind:"term"`）、`finance/` 同步 | 2 天 |
| P1 | Oracle 量表與同步標籤 | `showchwan-oracle/src/Scene.tsx` | 1 天 |
| ~~P2~~ | **已取消**：~~`<AsciiField>`＋入口頁索引改版＋開啟轉場~~ | `hub/src/home.tsx`、`pages/home.css` | 3 天 |
| P2 | Sentinel kernel 串流、pstree、scn 換奶油色、手機分頁 | `sentinel/src/lesson/*`、`scn/scn.css`、`App.tsx` | 2 天 |
| P2 | showchwan 解密欄位、一句 SQL、分析進度 | `showchwan/src/lesson/*`、`app/ScPages.tsx` | 1.5 天 |
| P3 | K8s 終端串流與 config 數字 | `kubernetes/src/Scene.tsx`、`App.tsx` | 1 天 |
| P3 | ui-demo／ops-demo 字幕列與工具呼叫 | `demo/Overlay`、`agent/ChatGPTAgent.tsx` | 1.5 天 |
| P3 | powerbi 換色票 | `powerbi/index.html` | 0.5 天 |
| P3 | views-demo 換色票（長期：搬到步驟引擎） | `views-demo/src/index.css` | 0.5 天（搬引擎另估） |
| — | 更新 README（醫院 19 步、新引擎）與 DESIGN.md（三層系統） | 根目錄 | 0.5 天 |

驗收：每個改動都要在 390px 手機、1440 桌機、投影（1280×720）三種尺寸看過；reduced-motion 開啟時畫面要停在最終狀態；背景分頁時 CPU 回到 ~0。

---

## 7. 需要使用者拍板的事

1. **綠色要不要留？** DESIGN.md 寫 No-Green，但目前奶油舞台（醫院、金融、Oracle、K8s）都用綠色表示「變好」。我的建議：舞台內保留、外框層禁用，並改寫 DESIGN.md。
2. **入口頁背景**（**已決定：不加 ASCII，入口頁維持原 UI**）：(A) 保留橋梁照片＋疊一層 ASCII 點陣（建議，保留品牌照片）；(B) 整個換成 ASCII 場；(C) 不加 ASCII。
3. **圓角**：DESIGN.md 規定 0px 方角，但奶油舞台的卡片是 12–14px 圓角。建議：外框層方角、舞台卡片保留圓角（跟 designed-to-scale 一樣）。
4. **要不要買 Motion+**（ScrambleText／Typewriter／AnimateNumber），還是自己寫（多約 2 天）。
5. **深色模式**：目前只有 K8s 課程有。要不要全合集都做？做的話終端層幾乎不用改，但等角積木色要每個情境重調，工作量大，我建議先不做。
6. **Sentinel 情境圖改奶油色**、**views-demo 搬到步驟引擎**，這兩件會動到結構，需要 CTO 排優先順序。
7. **ASCII 的份量**：本提案把 ASCII 限制在「機器在說話」的地方。如果使用者想要更重的終端機美學（例如整個章節轉場都是 ASCII 動畫），要先確認，因為會跟「次要文字越少越好」的偏好拉扯。

---

## 參考來源

- designed-to-scale（下載 CSS／JS bundle 分析）：https://designed-to-scale.vercel.app/
- https://motion.dev/ 、Motion+ 元件說明：https://motion.dev/plus 、https://motion.dev/docs/react-animate-number 、https://motion.dev/docs/react-scramble-text
- https://animate-ui.com/
- https://reactbits.dev/c/animations ；元件依賴參考：https://www.reactbits.dev/r/ASCIIText-JS-TW.json 、https://21st.dev/@deleted_reactbits/components/faulty-terminal.md 、https://21st.dev/@deleted_reactbits/components/decrypted-text.md
- https://www.react-spring.dev/
- https://www.ascii-magic.com/ascii
- https://www.ascii-motion.com/ 、https://ascii-motion.app/（SPA）、MCP：https://glama.ai/mcp/servers/CameronFoxly/ascii-motion-mcp
- https://ascii.rest/
- https://asciify.org/ 、https://asciify.org/backgrounds
- https://samwho.dev/load-balancing/
- https://planetscale.com/blog/io-devices-and-latency
- Charm：https://processtypefoundry.com/blog/2021/10/anchor-in-use-charm/
- Verius（ASCII SaaS 模板）：https://www.framer.com/community/posts/Piu7BsCgVDYJuhHEkVLfXT/
