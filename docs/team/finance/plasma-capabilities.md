# Plasma 能力清單（金融業 demo 用）

> 撰寫：Plasma 工程師　對象：CTO、金融業主管　日期：2026-11-27
> 依據：Plasma 官方文件繁中版（2026-11-27 讀取 sitemap 全部 55 頁中的 43 頁，SQL 函式頁只抽查字串、正規表達式、其他函式），以及 `general/hub/src/techData.tsx`、`general/finance/src/steps.ts`。
> 原則：**文件有寫才算 Plasma 有**。文件沒寫的標「文件未載明」，要 CEO／產品確認後才能放進 demo。
> 文件根網址：`https://plasma-docs.brobridge.workers.dev/zh-Hant/docs/`（下表簡寫為 `…/docs/`）

---

## 0. 先講結論

1. Plasma 的骨架是：**資料庫連線 → （選用）CDC 串流副本 → View 整理 → 用資料產品／HTTP API／Blueprint／MCP 交出去**，全部在「工作區」裡進行，每個動作可以留稽核紀錄（選用功能）。
2. 對金融業最站得住的三件事：**SQL 介面全面唯讀**（任何地方都擋 INSERT/UPDATE/DELETE/DDL）、**CDC 逐筆同步並顯示延遲（Lag）**、**AI 只能呼叫事先定義好的 SQL 工具，不能自己寫 SQL**。
3. 文件**沒有**的：欄位級／列級權限、內建遮罩功能、資料血緣圖、資料字典／知識庫上傳、部署方式、稽核紀錄保存期間與匯出、哪些資料庫支援 CDC、CDC 的機制。這些都不能直接講「Plasma 有」。

---

## 1. 能力清單

### 1.1 連接資料來源（Database Connections）
| 能力 | 文件內容 | 網址 |
|---|---|---|
| 支援的資料庫 | Oracle、SQL Server、PostgreSQL、MySQL／MariaDB（讀寫）；Informix、Db2 for i（AS/400）（唯讀） | `…/docs/database-connections/overview` |
| Db2 範圍 | **只支援 Db2 for i**；Db2 for LUW、Db2 for z/OS 不支援 | 同上 |
| 不先匯入就能查 | SQL 編輯器可直接對已連線的來源下 SQL | 同上 |
| 自動發現資料表 | 同步後列出所有資料表、欄位數、主鍵；可預覽 100 筆樣本 | `…/docs/database-connections/browsing-tables` |
| 連線前驗證 | Verify Connection 通過才能儲存；改 Host／Port／帳號要重輸密碼 | `…/docs/database-connections/adding-a-connection` |
| 連線屬於工作區 | 一個連線只屬於一個工作區，其他工作區看不到 | `…/docs/database-connections/overview` |

### 1.2 即時同步（Streaming：CDC Source／Sink，選用功能）
| 能力 | 文件內容 | 網址 |
|---|---|---|
| 逐筆同步 | 來源每一筆新增、更新、刪除即時套用到工作區副本，不用手動觸發 Job | `…/docs/streaming/about-streaming` |
| 啟用方式 | 連線開 Enable CDC 並選 **CDC Agent**（顯示 Online／Offline），再逐表開 CDC | `…/docs/database-connections/adding-a-connection`、`…/docs/streaming/streaming-sources` |
| 兩種模式 | 有主鍵 → Upsert（即時鏡像）；無主鍵 → Append Only（變更日誌）；啟動後不能切換 | `…/docs/streaming/about-streaming` |
| 延遲看得到 | Change Log 每筆變更有 Operation、Source time、Ingest time、**Lag** | `…/docs/streaming/streaming-sources` |
| 狀態與自動恢復 | Active／Inactive（暫時斷線，自動恢復）／Error；可 Reset 重建 | 同上 |
| 推到下游 | Streaming Sink 把副本持續複製到下游，**目前只能寫入 PostgreSQL** | `…/docs/streaming/streaming-sinks` |
| ⚠ 文件未載明 | 哪些資料庫類型支援 CDC（範例與 CDC Status 欄位只寫 Informix）；CDC 是讀交易日誌還是其他方式；CDC Agent 裝在哪裡、要不要在來源主機上裝東西 | — |

### 1.3 查詢與 SQL（SQL Playground、SQL 參考）
| 能力 | 文件內容 | 網址 |
|---|---|---|
| **全面唯讀** | 所有寫 SQL 的地方只允許 SELECT；INSERT、UPDATE、DELETE、CREATE、ALTER、DROP、TRUNCATE 在執行前就拒絕；「無法透過 Plasma 修改已連線的來源資料庫」 | `…/docs/sql-reference/overview`、`…/docs/sql-playground` |
| 一種方言跨來源 | ANSI SQL 風格；一個查詢可以同時 join Oracle、PostgreSQL 的表和 Materialized View | `…/docs/sql-reference/overview` |
| 可用來做遮罩的函式 | `substr`、`lpad`／`rpad`、`replace`、`regexp_replace`、`sha256`／`md5`／`hmac_sha256` 等（遮罩要自己寫在 View 的 SQL 裡） | `…/docs/sql-reference/string-functions`、`…/regexp-functions`、`…/other-functions` |
| Playground 限制 | 單一陳述式、結果上限 100 列（不提示截斷）、結果保存 30 天 | `…/docs/sql-playground` |

### 1.4 整理資料（Views）
| 能力 | 文件內容 | 網址 |
|---|---|---|
| Standard View | 每次查詢才執行，永遠最新，**每次都會查來源** | `…/docs/views/standard-views` |
| Materialized View | 手動或排程重新整理成快照；同步失敗仍可讀上一版；Sync 分頁**依 SQL 版本**列出每次執行（哪一版 SQL 產生哪次快照），紀錄保留 30 天（管理員可調） | `…/docs/views/materialized-views` |
| Parameterized View | `@參數` 執行時代入，型別檢查；可發布成 HTTP API，參數可**鎖定（pin）**讓呼叫端改不了；呼叫端的值一律當常數，不會變注入點 | `…/docs/views/parameterized-views` |
| 共同限制 | 執行超過 5 分鐘中止；單次最多回傳 10,000 列且不提示截斷（管理員可調整全站上限） | `…/docs/views/about-views` |

### 1.5 交出資料
| 能力 | 文件內容 | 網址 |
|---|---|---|
| 資料產品 | 把 View／MV／資料表發布成固定位址 `data_product.default.<key>`，跨工作區查詢 | `…/docs/data-products/about-data-products` |
| ⚠ 資料產品誰看得到 | **任何有 Plasma 帳號的人都能讀取**已發布的資料產品，成員身分只管能不能編輯刪除 | 同上、`…/docs/data-catalog/overview` |
| 資料目錄 | 全平台卡片：名稱、說明、所屬工作區、最後修改時間、資料樣本 | `…/docs/data-catalog/browsing-the-catalog`、`…/resource-details` |
| HTTP API（MV／PV） | 每個 API 項目各自設驗證（無／API Key／Basic Auth）與到期日；呼叫端不需要 Plasma 帳號；刪除即撤銷 | `…/docs/views/materialized-views`、`…/parameterized-views` |
| Data Blueprint | 把 View 結果寫進目標資料表（Overwrite／Append／Truncate），**沒有列數上限**；Execution History 有每次執行的狀態、錯誤行號、完整日誌；失敗不動目標表原內容 | `…/docs/blueprints-and-scheduling/data-blueprints` |
| 排程器 | Once／每 N 分鐘小時天週／Calendar；停機錯過的不補跑 | `…/docs/blueprints-and-scheduling/scheduler` |
| 觸發器 | Blueprint 或 MV 完成／失敗後，自動同步下一個 MV 或執行下一個 Blueprint | `…/docs/triggers` |

### 1.6 AI（MCP，選用功能）
| 能力 | 文件內容 | 網址 |
|---|---|---|
| AI 不寫 SQL | 工具＝事先寫好、帶具名參數的 SQL；助理只能 Search（找工具）與 Execute（帶參數執行），「只能提出您已定義好的那些問題」 | `…/docs/mcp/about-mcp`、`…/docs/faq` |
| 參數把關 | 必填、型別（integer 會拒絕 "10"）、Enum 允許值、數值範圍、字串長度與 pattern，執行前檢查 | `…/docs/mcp/building-a-tool` |
| 結果有上限且會告知 | 單次最多 1,000 列，截斷時**會告知**客戶端並建議縮小範圍 | 同上 |
| 給 AI 的說明 | 工具 Description、參數 Description、Context Resource（底層資料表意義、怎麼解讀結果） | 同上 |
| 每個客戶端一把鑰匙 | Access entry：各自驗證方式與到期日，刪除即失效 | `…/docs/mcp/access-entries` |
| 模型設定 | 管理員設定 OpenAI 相容端點（Base URL、Model、Embedding Model），全平台一次只能啟用一個；工具搜尋需要 Embedding Model | `…/docs/administration/ai-connections` |
| ⚠ 限制 | 任何工作區成員都能建立、編輯、刪除工具與 access entry，MCP 沒有額外的管理員限制 | `…/docs/mcp/about-mcp` |

### 1.7 隔離、權限、稽核
| 能力 | 文件內容 | 網址 |
|---|---|---|
| 工作區隔離 | 連線、View、Blueprint、排程各工作區獨立，互相看不到；只有資料產品跨工作區 | `…/docs/workspaces/about-workspaces` |
| 角色 | 工作區 Owner／Manager／Member；**角色只管工作區設定與成員**，任何成員都能建立編輯連線、View、Blueprint、資料產品、MCP 工具 | 同上 |
| 系統角色 | 只有 admin 與 user；admin 可存取所有工作區 | `…/docs/administration/managing-users` |
| 稽核紀錄（選用） | 每筆有 Time、Actor、Category、Action、Resource、**Outcome（success／failure／denied）**、Severity；詳情有 IP、User Agent、Request ID、Reason；分類含 `data_access`（資料讀取，例如執行查詢）、`authorization`、`access_control` 等；**UI 無法編輯或刪除**；系統層看全平台，工作區層 Owner／Manager 看自己工作區 | `…/docs/administration/audit-log`、`…/docs/workspaces/workspace-profile` |
| 監控 | 儀表板有 Engine 健康、Query Watcher、Streaming Health、DB Connections、MV／Blueprint 狀態 | `…/docs/getting-started/dashboard-tour` |

---

## 2. 文件沒有、不能直接說 Plasma 有的東西

| 項目 | 文件現況 | 現在 demo 有沒有用到 |
|---|---|---|
| 欄位級、列級權限 | 沒有。只有工作區隔離＋「只交出整理好的 View」 | 第 8–9 步「各單位權限分開」要改寫法 |
| 內建遮罩功能 | 沒有。只能在 View 的 SQL 裡用函式自己遮 | 第 9 步「身分證號遮罩後才給」可講，但要講成「交出去的 View 就是遮好的」 |
| 客戶同意範圍控管 | 沒有專門功能。只能在 View／工具 SQL 裡 join 同意註記表過濾 | 第 7 步「只顯示客戶同意共享的資料」 |
| 資料字典／規格書上傳、知識庫 | 公開文件沒有。連線詳細頁有一個 **Upload** 按鈕、狀態清單出現 **Analyzing**，但文件沒說明用途 | 第 13–14 步「匯入資料字典」、Plasma 大腦 |
| 資料血緣（lineage）圖 | 沒有。可追溯的只有：View 的 SQL 本身、MV 依 SQL 版本的同步紀錄、資料產品的 Path、Blueprint 執行日誌 | 主管要的「這個數字從哪來」 |
| 稽核紀錄保存期間、匯出、送 SIEM | 沒有 | 主管要的「稽核時一次調得出來」 |
| 稽核是否記錄 HTTP API／MCP 外部呼叫、是否記錄 SQL 內容 | 沒寫（只說 data_access 含「執行查詢」） | 第 14 步「AI 查詢有紀錄」 |
| 部署方式（地端、隔離網段、資料不出境） | 文件明說不涵蓋部署 | 主管列為第一個會被問的問題 |
| 效能數字（延遲秒數、負載降幅、吞吐量） | 沒有 | 現在 demo 的 95%→34%、5 天→當天都是示意 |
| 資料庫 CDC 支援清單、CDC 機制 | 沒有（只看得到 Informix 例子） | 「核心不用改、即時同步」 |
| 金融業客戶案例、資安認證 | 沒有 | — |

---

## 3. 補充（2026-11-27 第二次查證）：「知識庫」在 Plasma 到底對應什麼

### 3.1 公開官方文件裡有的（可以直接講）
- **MCP 工具的說明欄位**：工具 Description（助理搜尋工具時讀）、參數 Description、**Context Resource**（「底層資料表的意義或如何解讀結果」）。→ `…/docs/mcp/building-a-tool`
- **View／資料產品的說明**：View Description、資料產品的名稱、說明、所屬工作區，顯示在資料目錄卡片上。→ `…/docs/data-products/about-data-products`、`…/docs/data-catalog/browsing-the-catalog`
- **連線頁的 Upload 按鈕、Analyzing 狀態**：繁中、英文文件都只在截圖說明和狀態清單裡出現，**沒有任何用途說明**。→ `…/docs/database-connections/browsing-tables`、`…/adding-a-connection`
- 公開文件**沒有**「知識庫」「資料字典」「文件上傳」的章節。

### 3.2 Brobridge 官方 Plasma plugin 的 skill 說明裡有的（非公開文件，要 CEO 確認能不能對外講）
來源：本機安裝的 `plasma-plugin`，其中 `plasma-knowledge-lookup`、`plasma-mcp-setup` 兩個 skill，以及 `plasma-create-pview/references/knowledge-sql.md`。
- **Plasma 知識庫（知識服務）**：保存來源系統的「設計知識」，包括資料表與欄位意義、業務規則、代碼、推導、品質陷阱、設計意圖。**不保存實際資料列。**
- **透過 Plasma 遠端 MCP gateway 提供**：跟 view 工具在同一台 server，用 OAuth 登入，綁定一個 workspace。權限 scope 有 `views:read`、`knowledge:read`、`query:run`（唯讀 SQL）、`views:write`（建立 mview／pview）。
- **知識工具**：`overview`、`search_knowledge`、`find_tables`、`get_table_card`、`list_columns`、`get_column_card`（型別、意義、空值、來源註解、值域）、`get_value_domain`／`search_value_candidates`／`plan_value_filter`（代碼值域）、`trace_lineage`（衍生數值依賴哪些來源）、`read_source`（讀原始措辭）、`list_conflicts`。
- **知識單元類型**：business_rule、validity_rule、state_machine、event_lifecycle、antipattern_trap、data_quality_issue 等。
- **每項事實附證據**：來源位置與信心分數。`authority=user_qa` 是人工裁定的答案，優先於一般來源。
- **衝突與缺口**：`access_mode` 分 `direct`／`definition_required`／`blocked`（宣告與目錄衝突時，解決前不產生 SQL）。查不到就明列知識缺口，不從欄位名稱猜。
- **知識要「產生並發布」版本**：沒有已發布版本會回 `no published knowledge`。
- **部署可能沒接**：`whoami` 會顯示「未設定：這個 Plasma 部署沒有接上知識服務」，所以這是**選用元件**。
- **查不到**：知識從哪裡產生（上傳文件？分析 schema？），是否就是連線頁的 Upload／Analyzing，以及上傳文件的格式、大小、存放位置。

### 3.3 兩套 MCP 不要混為一談
| | 公開文件的 MCP（Group／Tool／Access entry） | plugin 的 Plasma MCP gateway |
|---|---|---|
| 給誰用 | 一般使用者的 AI 助理 | 資料人員＋AI 建 view／mview |
| AI 能不能寫 SQL | **不能**，只能挑工具、填參數 | 能執行唯讀 SQL（`query:run`），能建 view（`views:write`） |
| 驗證 | API Key／Basic Auth／無，各 entry 自訂到期日 | OAuth，Plasma 帳號登入 |
| 知識庫工具 | 沒有 | 有（`knowledge:read`） |
