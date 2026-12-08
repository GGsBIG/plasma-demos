// 情境 ③　AI 問答(CEO 2026-11-27 新增,一頁):
// 導入前:一個問題要開需求單、等資料團隊排單,或問一般 AI 只能猜代碼。
// 導入後:先上傳文件 → 從 Plasma 長出知識庫 → 長出大腦(Plasma 與知識庫的背景)→ 說明欄換成 AI Agent 對話框:
// 問「上禮拜」會先二次確認日期與測試戶,再唯讀查詢、跨資料庫追問,答案附依據。數字皆為示意。
import type { Look, Put } from "./model"
import type { AnswerSpec, ChatSpec, Stream, StoryDef } from "./types"
import { GROW_DONE_MS } from "./kb/KnowledgeGraph" // 大腦成形(設計師的 grow 時間軸)

const P = (x: number, y: number, more: Partial<Put> = {}): Put => ({ x, y, ...more })
const ok = (text: string) => ({ tone: "ok" as const, text })
const bad = (text: string) => ({ tone: "danger" as const, text })
const DBS = ["depdb", "carddb", "custdb"]

const before: Look = {
  put: {
    u3: P(220, 560, { mx: 40, badge: bad("等了三天") }),
    datateam: P(720, 560, { mx: 430, badge: bad("需求單排隊中") }),
    ...Object.fromEntries(DBS.map((id, i) => [id, P(1300, [230, 560, 890][i], { mx: 880 })])),
  },
  edges: [{ from: "u3", to: "datateam", state: "risk" }, ...DBS.map((to) => ({ from: "datateam", to, state: "normal" as const }))],
}
const beforeStreams: Stream[] = [
  { from: "u3", to: "datateam", label: "開需求單", start: 300, every: 2500, dur: 1200, tone: "bad" },
  ...DBS.map((to, i) => ({ from: "datateam", to, label: "寫 SQL", start: 1500 + i * 300, every: 2500, dur: 1200, tone: "tx" as const })),
]
const BEFORE_CARD: AnswerSpec = {
  type: "answer", who: "AI 部門 · 一般 AI", role: "staff",
  qa: [{ at: 1200, q: "上個月新開了幾個數位帳戶？", big: "1,356", a: "戶", aAt: 1700, citeAt: 2100, cite: [{ k: "依據", v: "無（猜 ACCT_TP 的意思）", tone: "bad" }] }],
}

const after: Look = {
  put: {
    plasma: P(460, 860, { mx: 260, my: 860, badge: ok("Plasma 知識庫") }),
    kb: P(460, 860, { mx: 260, my: 860 }), // 疊在 Plasma 上(同位置,要排在 plasma 後面才畫在上層)
    agent: P(1140, 860, { mx: 700, my: 860, badge: ok("接上 Plasma") }),
    u3: P(1480, 860, { mx: 960, my: 860, badge: ok("直接問") }),
    // 多個資料庫接到 Plasma(左邊一排)
    ...Object.fromEntries(DBS.map((id, i) => [id, P(-260, [560, 860, 1160][i], { mx: -200, my: [600, 860, 1120][i] })])),
  },
  edges: [
    { from: "agent", to: "plasma", state: "isolated" },
    { from: "u3", to: "agent", state: "normal" },
    ...DBS.map((from) => ({ from, to: "plasma", state: "isolated" as const })),
  ],
}
// ---------- 導入後的時間軸(t 從上傳完成開始) ----------
// 上傳 → 知識庫長出 → 大腦成形(背景)→ 說明欄條列淡出、對話框彈出 → 問 → 思考 → 二次確認(停住等觀眾選)→ 答 → 追問 → 答
const C = GROW_DONE_MS + 400 // 對話框彈出
const K = C + 7000 // 二次確認:停在這裡(確認句要在這之前串流完)
const END = K + 10500

const once = (from: string, to: string, label: string, start: number, tone: Stream["tone"], reverse = false): Stream =>
  ({ from, to, label, start, every: 1e9, until: start + 1, dur: 700, tone, reverse }) // until 一定要給:減少動態效果時 t＝Infinity,沒有 until 會讓 RecordFlow 的迴圈跑不完
const afterStreams: Stream[] = [
  ...DBS.map((from, i) => ({ from, to: "plasma", label: "", dot: true, start: GROW_DONE_MS + i * 500, every: 1500, dur: 900, until: 600000, tone: "chg" as const })),
  once("u3", "agent", "問題", C + 1800, "ok"),
  once("agent", "plasma", "查知識庫", C + 2100, "chg"),
  once("agent", "plasma", "代碼定義", C + 3200, "ok", true),
  once("u3", "agent", "確認", K + 150, "ok"), // 晚 150ms:時鐘停在 K 時這筆還沒出發
  once("agent", "plasma", "唯讀查詢", K + 400, "chg"),
  once("agent", "plasma", "答案＋依據", K + 1900, "ok", true),
  once("u3", "agent", "追問", K + 5200, "ok"),
  once("agent", "plasma", "跨資料庫查詢", K + 5500, "chg"),
  once("agent", "plasma", "答案＋依據", K + 6900, "ok", true),
]

/** 快速回覆:日期範圍、要不要排除測試戶、兩個答案(示意) */
const OPTIONS = [
  { label: "改成 11/17–11/23", range: "11/17–11/23", test: false, n1: "279", n2: "61" }, // CEO:只留這一個快速回覆
]
const CHAT: ChatSpec = {
  at: C,
  hold: K,
  autoPickMs: 1500,
  options: OPTIONS.map((o) => o.label),
  pre: [
    {
      q: "上禮拜新開了幾個數位帳戶？", typeAt: C + 700, sendAt: C + 1800,
      think: {
        at: C + 2000, done: C + 4900,
        steps: [
          { at: C + 2100, text: "查 Plasma 知識庫：「數位帳戶」的代碼" },
          { at: C + 2900, text: "資料字典：ACCT_TP＝D 是數位帳戶" },
          { at: C + 3600, text: "「上禮拜」是哪幾天？要先確認日期範圍" },
          { at: C + 4200, text: "IS_TEST＝Y 是測試戶，要不要排除？" },
        ],
      },
      reply: { at: C + 5000, text: "想先跟你確認兩件事：\n1.「上禮拜」是指 11/16（一）到 11/22（日）嗎？\n2. 測試戶要不要排除？" },
    },
  ],
  post: (i) => {
    const o = OPTIONS[i] ?? OPTIONS[0]
    const cond = o.test ? "ACCT_TP＝D（含測試戶）" : "ACCT_TP＝D、IS_TEST＝N"
    return [
      {
        q: o.label, sendAt: K,
        think: {
          at: K + 300, done: K + 1900,
          steps: [
            { at: K + 400, text: `唯讀查詢 存款系統：開戶日 ${o.range}` },
            { at: K + 1100, text: `條件：${cond}` },
          ],
        },
        reply: {
          at: K + 2000, text: `${o.range} 新開的數位帳戶${o.test ? "（含測試戶）" : "，排除測試戶後"}共`, big: o.n1, unit: "戶", citeAt: K + 3100,
          cite: [
            { kind: "kb", text: "資料字典：ACCT_TP＝D 是數位帳戶" },
            ...(o.test ? [] : [{ kind: "kb" as const, text: "資料字典：IS_TEST＝Y 是測試戶" }]),
            { kind: "sql", text: `唯讀查詢 存款系統（OPEN_DT ${o.range}）` },
          ],
        },
      },
      {
        q: "其中有幾戶也辦了信用卡？", typeAt: K + 4200, sendAt: K + 5200,
        think: {
          at: K + 5400, done: K + 7000,
          steps: [
            { at: K + 5500, text: "跨資料庫查詢：存款系統 × 信用卡系統" },
            { at: K + 6200, text: "用客戶主檔的 CUST_ID 串起兩個系統" },
          ],
        },
        reply: {
          at: K + 7100, text: `這 ${o.n1} 戶裡，也辦了信用卡的有`, big: o.n2, unit: "戶", citeAt: K + 8000,
          cite: [
            { kind: "kb", text: "客戶主檔：CUST_ID 串起存款與信用卡" },
            { kind: "sql", text: "唯讀查詢 存款系統 × 信用卡系統" },
          ],
        },
      },
    ]
  },
  closing: { at: K + 9000, text: "查不到的資料，我會直接說查不到，不會猜。" },
}

export const AI: StoryDef = {
  id: "ai",
  name: "AI 問答",
  pages: [
    {
      id: "ask", short: "AI 問答", title: "想知道一個數字，要等幾天？",
      before: {
        look: before, flow: { streams: beforeStreams, bar: "ask-before" }, card: BEFORE_CARD, end: 120000, ms: 9000,
        bullets: ["想要一個數字，要開需求單、等資料團隊排單", "問一般 AI，它看不懂代碼，只能猜", "猜出來的數字，沒有依據"],
      },
      after: {
        look: after, title: "直接問 AI Agent，問一句就拿到答案和依據", flow: { streams: afterStreams }, gate: "upload", chat: CHAT, end: END, ms: END + 6000,
        graph: {
          mode: "grow", bg: true,
          beats: [
            // 時間對上對話框的思考步驟:查代碼 → 查存款系統 → 跨庫串 CUST_ID
            { at: C + 2100, cite: { nodes: ["d_dict", "f_acct_tp", "c_digital", "f_is_test", "c_test"], edges: [["d_dict", "f_acct_tp"], ["f_acct_tp", "c_digital"], ["d_dict", "f_is_test"], ["f_is_test", "c_test"]] } },
            { at: K + 400, cite: { nodes: ["d_tbl", "t_acct", "f_acct_tp", "f_is_test", "f_open_dt"], edges: [["d_tbl", "t_acct"], ["t_acct", "f_acct_tp"], ["t_acct", "f_is_test"], ["t_acct", "f_open_dt"]] } },
            { at: K + 5500, cite: { nodes: ["t_acct", "t_cust", "f_cust_id", "t_card", "d_cardtbl"], edges: [["t_acct", "f_cust_id"], ["t_cust", "f_cust_id"], ["f_cust_id", "t_card"], ["d_cardtbl", "t_card"]] } },
          ],
        },
        bullets: ["Plasma 知識庫長成一顆大腦", "接上 AI Agent，用對話直接問", "簡單一問一答，就拿到答案和依據", "跨資料庫的問題也答得出來"],
      },
    },
  ],
}
