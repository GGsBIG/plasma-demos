// 情境 ②　企業知識庫(CEO 2026-11-27 改版,一頁):
// 導入前:沒有知識庫,資訊部人員要自己對欄位、分別連三個資料庫、用三種語法,來來回回確認資料拉得對不對。
// 導入後:Plasma 連上三個資料庫,用統一的 ANSI SQL 跨資料庫查詢(這一頁還沒有知識庫,CEO 2026-11-27)。數字、語法皆為示意。
import type { Look, Put } from "./model"
import type { Stream, StoryDef } from "./types"

const P = (x: number, y: number, more: Partial<Put> = {}): Put => ({ x, y, ...more })
const ok = (text: string) => ({ tone: "ok" as const, text })
const bad = (text: string) => ({ tone: "danger" as const, text })
const warn = (text: string) => ({ tone: "warn" as const, text })
const DBS = ["depdb", "carddb", "custdb"]
const DY = [230, 560, 890]
const DIALECT = ["Oracle 語法", "T-SQL 語法", "PostgreSQL 語法"]
const dbs = (badge: (i: number) => Put["badge"], x = 1380) => Object.fromEntries(DBS.map((id, i) => [id, P(x, DY[i], { mx: 900, badge: badge(i) })]))

const before: Look = {
  put: {
    analyst: P(260, 560, { mx: 60, badge: bad("對不上，再拉一次") }),
    u3: P(700, 900, { mx: 420, my: 980, badge: warn("等資料、來回確認") }),
    ...dbs((i) => warn(["要問 ACCT_TP 是什麼", "要問用哪個欄位串", "身分證要轉大寫"][i])),
  },
  edges: [
    ...DBS.map((to) => ({ from: "analyst", to, state: "risk" as const })),
    { from: "u3", to: "analyst", state: "risk" },
  ],
}
const beforeStreams: Stream[] = [
  ...DBS.map((to, i) => ({ from: "analyst", to, label: DIALECT[i], start: 300 + i * 500, every: 2200, dur: 1300, tone: "bad" as const })),
  { from: "u3", to: "analyst", label: "這個欄位是什麼？", start: 900, every: 2200, dur: 1000, tone: "bad" },
  { from: "u3", to: "analyst", label: "好像是 D…再確認", start: 1900, every: 2200, dur: 1000, reverse: true, tone: "tx" },
]

const after: Look = {
  put: {
    analyst: P(200, 400, { mx: 40, my: 420, badge: ok("整理好放在 Plasma") }),
    u3: P(200, 860, { mx: 40, my: 860, badge: ok("直接從 Plasma 取用") }),
    plasma: P(760, 600, { mx: 470, my: 640 }),
    ...dbs(() => ok("已連線")),
  },
  edges: [
    { from: "analyst", to: "plasma", state: "normal" },
    { from: "plasma", to: "u3", state: "isolated" },
    ...DBS.map((to) => ({ from: "plasma", to, state: "isolated" as const })),
  ],
}
const afterStreams: Stream[] = [
  { from: "analyst", to: "plasma", label: "一句 SQL", start: 300, every: 3000, dur: 800, tone: "ok" },
  ...DBS.map((to) => ({ from: "plasma", to, label: "查詢", start: 1100, every: 3000, dur: 700, tone: "chg" as const })),
  ...DBS.map((to) => ({ from: "plasma", to, label: "結果", start: 1900, every: 3000, dur: 700, reverse: true, tone: "ok" as const })),
  { from: "plasma", to: "u3", label: "整理好的資料", start: 2700, every: 3000, dur: 900, tone: "ok" },
]

export const KB: StoryDef = {
  id: "kb",
  name: "企業知識庫",
  pages: [
    {
      id: "cross", short: "跨資料庫查詢", title: "要一份跨系統的資料，為什麼要來回確認好幾次？",
      before: {
        look: before, flow: { streams: beforeStreams, bar: "cross-before" }, card: { type: "map" }, end: 120000, ms: 10000,
        bullets: ["欄位意思要一個一個對應，資料不易確認", "三個資料庫，三種連線方式、三種語法", "數字對不上就再拉一次，來來回回確認"],
      },
      after: {
        look: after, flow: { streams: afterStreams, bar: "cross-after" }, card: { type: "sql" }, end: 120000, ms: 10000,
        bullets: ["導入 Plasma：三個資料庫都接到 Plasma", "統一 ANSI SQL 語法，支援各種異質跨資料庫查詢", "不用每個資料庫都學連線方式和語法", "AI 部門直接從 Plasma 取用資訊部整理好的資料"],
      },
    },
  ],
}
