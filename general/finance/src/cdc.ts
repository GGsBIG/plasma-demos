// 情境 ①　資料庫即時同步 · 核心減壓(CEO 2026-11-27 選 C)。
// 導入前:月底白天,報表、資料倉儲、稽核、儀表板都直接查核心 → 核心負載衝高,櫃台交易變慢。
// 導入後:Plasma CDC 把核心的異動即時同步到 Plasma,查詢改讀 Plasma 的副本;核心只多一組唯讀帳號。
// 依 Plasma 工程師:不說「零負載」、不放同步秒數、報表要講清楚是讀副本。數字皆為示意。
import type { Look, Put } from "./model"
import type { Stream, StoryDef } from "./types"
import { CHANGE_DUR, CHANGE_EVERY, QUERIES, RUN, TELLER_EVERY, onlineAt, tellerDur } from "./flow"

const P = (x: number, y: number, more: Partial<Put> = {}): Put => ({ x, y, ...more })
const ok = (text: string) => ({ tone: "ok" as const, text })
const bad = (text: string) => ({ tone: "danger" as const, text })
const Y = [200, 450, 700, 950]
const MY = [200, 440, 680, 920] // 手機:積木放大後拉開一點,名稱、徽章才不會碰到下一個
const QX = 1420

// 導入前:系統一個一個連上核心
const beforeLook = (n: number): Look => ({
  put: {
    teller: P(200, 560, { mx: 40, badge: n >= 3 ? bad("客戶在等") : n >= 2 ? bad("變慢了") : ok("正常") }),
    core: P(680, 560, { mx: 400, hot: n >= 3, badge: n >= 3 ? bad("忙不過來") : n >= 1 ? bad("白天被直接查詢") : ok("正常") }),
    ...Object.fromEntries(QUERIES.map((q, i) => [q.id, P(QX, Y[i], { my: MY[i], dim: i >= n, badge: i < n ? bad("直接查核心") : undefined })])),
  },
  edges: [
    { from: "teller", to: "core", state: "normal" },
    ...QUERIES.slice(0, n).map((q) => ({ from: q.id, to: "core", state: "overload" as const })),
  ],
})

const afterLook: Look = {
  put: {
    teller: P(200, 560, { mx: 0, badge: ok("正常") }),
    core: P(560, 560, { mx: 300, badge: ok("負載降低") }),
    plasma: P(960, 560, { mx: 660, my: 600, badge: ok("Plasma 即時副本") }),
    ...Object.fromEntries(QUERIES.map((q, i) => [q.id, P(QX, Y[i], { my: MY[i], mx: 1000, badge: ok("改讀 Plasma") })])),
  },
  edges: [
    { from: "teller", to: "core", state: "normal" },
    { from: "core", to: "plasma", state: "isolated" },
    ...QUERIES.map((q) => ({ from: "plasma", to: q.id, state: "isolated" as const })),
  ],
}

// 資料筆:導入前查詢打到核心、櫃台交易越跑越慢;導入後查詢打到 Plasma,核心的異動流進 Plasma
const beforeStreams: Stream[] = [
  ...QUERIES.map((q) => ({ from: q.id, to: "core", label: q.label, start: q.start, every: q.every, dur: q.dur, tone: "bad" as const, dot: true })),
  { from: "teller", to: "core", label: "臨櫃存款", start: 300, every: TELLER_EVERY, durAt: (t: number) => tellerDur(onlineAt(t), false), tone: "tx" },
]
const afterStreams: Stream[] = [
  ...QUERIES.map((q) => ({ from: "plasma", to: q.id, label: q.label, start: q.start, every: q.every, dur: q.dur, reverse: true, tone: "ok" as const, dot: true })),
  { from: "teller", to: "core", label: "臨櫃存款", start: 300, every: TELLER_EVERY, dur: tellerDur(0, true), tone: "tx" },
  { from: "core", to: "plasma", label: "異動", start: 200, every: CHANGE_EVERY, dur: CHANGE_DUR, tone: "chg" },
]

export const CDC: StoryDef = {
  id: "cdc",
  name: "資料庫即時同步",
  pages: [
    {
      id: "relief", short: "核心減壓", title: "核心資料庫負載太高",
      before: {
        look: beforeLook(0), flow: { streams: beforeStreams, bar: "load-before" },
        later: QUERIES.map((q, i) => ({ at: q.start, look: beforeLook(i + 1) })),
        card: { type: "teller" },
        end: RUN, ms: 9000,
        bullets: ["月底報表、資料倉儲、稽核、儀表板，核心資料庫負載太高", "查詢一多，核心忙不過來，櫃台交易跟著變慢", "只好規定報表晚上才能跑"],
      },
      after: {
        look: afterLook, flow: { streams: afterStreams, bar: "load-after" },
        card: { type: "sync" },
        end: RUN, ms: 9000,
        bullets: ["導入 Plasma CDC：核心的異動即時同步到 Plasma", "報表、查詢改讀 Plasma 的副本，不再打核心資料庫", "核心資料庫負載降低"],
      },
    },
  ],
}
