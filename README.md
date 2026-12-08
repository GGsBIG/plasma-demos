# plasma-demos

Brobridge Plasma 的業務展示 demo 合集。npm workspaces monorepo:照上線的三個網站分成三個資料夾,每個情境一個子資料夾,子資料夾名就是上線網址。
架構與重整計畫見 [docs/team/cto-architecture.md](docs/team/cto-architecture.md),決策紀錄見 [docs/team/decisions.md](docs/team/decisions.md)。

## 資料夾：照三個網站分

| 網站資料夾 | 上線網址 | 裡面的情境 |
|---|---|---|
| `general/` | `brobridge.com/demos/` | 首頁 hub、醫院、金融業、醫院 UI 操作、Plasma 操作、View／MView、K8s Sentinel、為什麼需要 K8s、Power BI |
| `showchwan/` | `brobridge.com/showchwan/` | 秀傳醫院專案（首頁與元件總覽用 `general/hub` 以 `VITE_SITE=showchwan` 產生，Oracle 減壓用 `showchwan-oracle/oracle/`） |
| `showchwan-oracle/` | `brobridge.com/showchwan-oracle/` | Oracle 減壓故事（秀傳醫院網站的 `/oracle/` 也是它） |

部署方式見 [general/hub/WORDPRESS.md](general/hub/WORDPRESS.md)。

| 資料夾 | 上線網址 | 內容 | 引擎 |
|---|---|---|---|
| `general/hub/` | `/demos/`、`/demos/tech/`;秀傳版 `/showchwan/`、`/showchwan/tech/` | 首頁（選情境）與 Plasma 元件總覽 | 獨立(多頁 React) |
| `general/hospital/` | `/demos/hospital/` | 醫院資料隔離(9 頁,右上角切換導入前／導入 Plasma 後) | A 等角捲動引擎(獨立,不用 `packages/iso-story`) |
| `general/finance/` | `/demos/finance/` | 金融業(金控)資料隔離 | B(`packages/iso-story`) |
| `general/ui-hospital/` | `/demos/ui-hospital/` | 醫院 UI 操作 | C Plasma UI 重播 |
| `general/ops/` | `/demos/ops/` | Plasma 操作 demo;官網 bbg-web 的 `public/plasma-demo/` 也是它 | C Plasma UI 重播 |
| `general/views/` | `/demos/views/` | View 與 Materialized View 圖解 | A 舊版等角捲動引擎 |
| `general/sentinel/` | `/demos/sentinel/` | K8s Sentinel 情境 | A + C 混合 |
| `general/k8s/` | `/demos/k8s/` | 「為什麼需要 Kubernetes」架構圖(平面工程藍圖,完整架構 + 五個場景) | 獨立 |
| `general/powerbi/` | `/demos/powerbi/` | Plasma × Power BI 簡報 | 靜態 HTML |
| `showchwan/demo/` | `/showchwan/demo/` | 秀傳醫院專案:四家分院資料彙整 | A + C 混合 |
| `showchwan-oracle/oracle/` | `/showchwan/oracle/`;單頁版 `/showchwan-oracle/` | 秀傳 Oracle 減壓故事 | B 的分叉 |
| (另一個 private repo `plasma-data-isolation-demo`) | `/demos/manufacturing/` | 製造業資料隔離 | A 等角捲動引擎(切換導入前／後) |

`packages/`:共用程式。`iso-story` = 引擎 B(金融業用);`design` = 情境裡用的動效元件(終端卡、解密文字、ASCII 點陣)。

## 開發

第一次先在 repo 根目錄裝一次套件(所有情境共用根目錄的 `node_modules`):

    npm install

之後 cd 進想看的情境,直接開:

    cd general/hospital
    npm run dev

在根目錄 `npm run dev` 會開首頁(選情境)。首頁點進各情境讀的是打包好的 `release/`,要先跑過一次 `npm run build:sites`。

## 打包上傳 WordPress

    npm run build:sites                   # 即 ./scripts/build-sites.sh

依序 build 所有 app(含製造業 repo:預設找本 repo 旁邊的 `plasma-data-isolation-demo/`,找不到就用
`~/Brobridge/demos/plasma-data-isolation-demo`,也可以用 `MFG=路徑` 指定),產出:

| 位置 | 內容 |
|---|---|
| `release/` | 中間產物(`demos/`、`showchwan/`、`oracle/`);`general/hub` 的開發伺服器也讀它 |
| `上傳WordPress/一般客戶/`、`一般客戶.zip` | `brobridge.com/demos/` |
| `上傳WordPress/秀傳醫院/`、`秀傳醫院.zip` | `brobridge.com/showchwan/` |
| `上傳WordPress/秀傳Oracle減壓/`、`秀傳Oracle減壓.zip` | `brobridge.com/showchwan-oracle/` |

`release/` 與 `上傳WordPress/` 都不進 git。

## 其他文件

- [DESIGN.md](DESIGN.md)、[PRODUCT.md](PRODUCT.md):整個 repo 的設計與產品文件
- [docs/team/](docs/team/):CTO／設計／工程的決策紀錄
- 各情境自己的說明:[general/hospital/README.md](general/hospital/README.md)、[general/hub/README.md](general/hub/README.md)、[general/views/README.md](general/views/README.md)、[general/ops/README.md](general/ops/README.md)、[general/ui-hospital/README.md](general/ui-hospital/README.md)
