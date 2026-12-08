# Gravity 兩張投影片改成 Plasma 版

> 撰寫：Plasma 工程師　對象：CEO　日期：2026-12-04
> 原稿：「Informix 轉型解決方案」架構圖、「Informix 轉型效益說明」五點。
> 原則：只寫官方文件寫得到的能力；文件沒寫的元件刪掉，不換成新名詞。

---

## 一、元件對照：留、換、刪

| Gravity 元件 | 處理 | Plasma 對應 | 依據（文件頁面） |
|---|---|---|---|
| Source DB Informix | 留 | Informix 資料庫連線（唯讀） | `database-connections/overview` |
| CDC Agent | 留 | CDC Agent：在連線上開 Enable CDC 時指定，介面顯示 Online／Offline | `database-connections/adding-a-connection` |
| CDC Adapter | 換 | Streaming Source：逐表開 CDC，在工作區產生 `cdc_<表名>` 副本 | `streaming/streaming-sources` |
| Bucket-0／1／2 | 換 | 工作區副本：有主鍵用 Upsert（即時鏡像），沒有主鍵用 Append Only（變更日誌） | `streaming/about-streaming` |
| Dispatcher | 刪 | 文件沒有對應元件 | — |
| Atomic（Subscriber → logic → Module） | 換 | View：用 SQL 整理資料，有 Standard、Materialized、Parameterized 三種。Plasma 的邏輯是寫 SQL，不是 Low-Code 拖拉 | `views/*`、`sql-reference/overview` |
| SCM／Gitea | 刪 | 文件沒有 Git 版控。Materialized View 的 Sync 分頁會依 SQL 版本列出每次同步，但這不是程式碼版控，所以不放進圖裡 | — |
| Kubernetes | 刪 | 文件明寫不涵蓋部署方式 | — |
| Target DB Oracle／SQL… | 換 | 改成兩條出口：Blueprint 寫進目標資料表；Streaming Sink 持續同步，但只能寫進 PostgreSQL | `blueprints-and-scheduling/data-blueprints`、`streaming/streaming-sinks` |
| （新增）其他交付方式 | 加 | HTTP API、資料產品、MCP（給 AI 用的查詢工具） | `views/materialized-views`、`data-products/about-data-products`、`mcp/about-mcp` |
| 右上角「DATA MESH」 | 換 | 改成「PLASMA」。文件沒有用 Data Mesh 這個詞 | — |

---

## 二、第一張：Informix 轉型解決方案（Plasma 版）

### 架構圖

```
                 ┌──────────────────────── PLASMA（工作區） ────────────────────────┐
┌──────────┐     │                                                                    │     ┌───────────────────────┐
│ Source DB│     │  ┌──────────────────┐    ┌──────────────┐    ┌──────────────────┐ │ ──▶ │ 目標資料表（Blueprint）│
│ Informix │─CDC─┼─▶│ Streaming Source │──▶ │ cdc_<表名>   │──▶ │ View（SQL）      │ │     ├───────────────────────┤
│（唯讀帳號）│Agent│  │ 逐筆新增／更新／刪除│    │ 工作區副本   │    │ Standard         │ │ ──▶ │ PostgreSQL（Sink）    │
└──────────┘     │  └──────────────────┘    └──────────────┘    │ Materialized     │ │     ├───────────────────────┤
                 │          │                                    │ Parameterized    │ │ ──▶ │ HTTP API／資料產品／MCP│
                 │          ▼                                    └──────────────────┘ │     └───────────────────────┘
                 │   Change Log（每筆有 Lag）                                          │
                 └────────────────────────────────────────────────────────────────────┘
```

- 刪掉：Kubernetes 標誌、Bucket 方塊、Dispatcher、Atomic 框、SCM。
- 箭頭方向不變，還是左進右出。

### 元件說明（六格改五格）

| 元件 | 一句說明 |
|---|---|
| **CDC Agent** | 擷取 Informix 資料表的新增、更新、刪除，送進 Plasma |
| **Streaming Source** | 逐筆套用到工作區副本 `cdc_<表名>`，每筆變更都看得到延遲（Lag） |
| **View** | 用 SQL 整理資料，可以同時 join 多個來源的表 |
| **Blueprint** | 把 View 結果寫進目標資料表，沒有列數上限，可排程，也可以設觸發條件串接 |
| **交付** | HTTP API、資料產品、MCP；每個使用端一組憑證，可設到期日，刪除後立即失效 |

---

## 三、第二張：Informix 轉型效益說明（Plasma 版）

**1. 延續既有投資，來源系統不用改程式**
Informix 只要開一組唯讀帳號。Plasma 的 SQL 全面唯讀，任何寫入指令都會在執行前被擋下。

**2. 異動即時同步，延遲看得到**
來源每一筆新增、更新、刪除，都即時套用到工作區副本，不用手動觸發。每筆變更都記錄來源時間、擷取時間和延遲；暫時斷線會自動恢復。

**3. 下游讀副本，不必每次回頭查 Informix**
應用程式讀工作區副本或 Materialized View 的快照。Materialized View 同步失敗時，還是可以讀上一版。

**4. 一種 SQL，跨多種資料庫整合**
支援 Oracle、SQL Server、PostgreSQL、MySQL／MariaDB、Informix、Db2 for i。一個查詢可以同時 join 不同資料庫的表。

**5. 多種交付方式，權限可收回**
- 小量資料走 HTTP API，單次最多 10,000 列。
- 完整資料集用 Blueprint 寫進目標資料表。
- 要持續同步到下游，用 Sink 寫進 PostgreSQL。
- AI 透過 MCP 只能呼叫事先寫好的查詢工具。
- 每個使用端各自一組憑證，刪掉就立即失效。

---

## 四、原稿刪掉的說法與原因

| 原稿說法 | 為什麼刪 |
|---|---|
| 「低負載 < 1% 系統負荷」 | 文件沒有效能數字，CDC 對來源的負載也要向產品確認 |
| 「效能加倍」「資料供應速度加倍」 | 沒有數字依據 |
| 「相容任何 Kubernetes 1.15+ 環境」「發揮容器效益」「橫向擴展」 | 文件不涵蓋部署 |
| 「微服務架構」「私有化資料庫」 | 文件沒有這個定位 |
| 「混合、異地、跨境整合，無縫接軌雲端」 | 文件沒寫部署位置，也沒寫跨境 |
| 「解決事件遺失容錯和資料還原」「快照機制就地還原」 | 文件只寫暫時斷線自動恢復，以及可以 Reset 重建。斷線期間的變更會不會補傳，要向產品確認 |
| 「資料節點（Data Node）」「訂閱（Subscribe）」 | 文件沒有這些元件 |
| 「減少單點故障」 | 文件沒寫高可用架構 |

## 五、上台前要向產品確認

1. CDC Agent 裝在哪裡、會不會吃 Informix 的 CPU 和日誌空間（talk-track 第 3、4 題）。
2. 斷線期間的異動會不會補傳（talk-track 第 8 題）。
3. 除了 Informix，還有哪些資料庫支援 CDC（talk-track 第 5 題）。這兩張投影片只講 Informix，所以不受影響。
