import type { Look } from "./model"

export type StoryId = "cdc" | "kb" | "ai"

/** 依據條的一行 */
export interface Cite {
  k: string // 依據、工具
  v: string
  layer?: "A" | "B"
  tone?: "bad" | "dim"
  more?: string[] // 點開看原文段落(示意)
}
export interface QA {
  at: number // 問題出現的時間(ms,從這一步開始算)
  q: string
  a: string
  big?: string // 大數字(Scramble 定格)
  aAt?: number // 回答出現(預設 at + 500)
  cite?: Cite[]
  citeAt?: number // 依據條出現(預設 aAt + 600)
  note?: string // 工具底下的小字
  link?: boolean // 「這份資料怎麼來的 →」跳 CDC
  stamp?: boolean // 大 DENIED
  tool?: string // 閃現的工具呼叫(TermCard 一行)
}
export interface AnswerSpec {
  type: "answer"
  who: string
  role: "staff" | "data"
  qa: QA[]
}
export interface FieldSpec { type: "field" }
export interface TermSpec { type: "term" }
export interface SyncSpec { type: "sync" }
export interface TellerSpec { type: "teller" }
export interface MapSpec { type: "map" }
export interface SqlSpec { type: "sql" }
export type CardSpec = AnswerSpec | FieldSpec | TermSpec | SyncSpec | TellerSpec | MapSpec | SqlSpec

/** 知識圖譜在這一步的狀態;時間都從這一步開始算 */
export interface GraphBeat {
  at: number
  cite?: { nodes: string[]; edges: [string, string][]; label?: string } | null
  conflict?: [string, string] | null
  scan?: boolean
  wiggle?: boolean // 鎖頭晃一下
}
export interface GraphSpec {
  mode: "grow" | "brain"
  beats?: GraphBeat[]
  tie?: string // 一條虛線從 ACCT_TP 接到這個積木(例如即時副本:文件和資料串起來)
  tieAt?: number
  bg?: boolean // 大腦鋪在整個舞台背景(積木在前面),不另外佔上方一塊
}

/** 一頁的一面(導入前或導入後) */
export interface Side {
  bullets: string[]
  title?: string // 這一面自己的標題(沒給就用頁標題)
  look: Look
  later?: { at: number; look: Look }[] // 這一面裡晚一點才換的畫面(例如知識庫頭上的小牌)
  card?: CardSpec
  card2?: { at: number; card: CardSpec } // 晚一點換成另一張卡
  gap?: "full" | "shrink" | "short" | "compare"
  flow?: FlowSpec // 舞台上方的狀態列 + 沿線流動的資料筆
  graph?: GraphSpec
  gate?: "upload" // 要等觀眾按 Upload
  chat?: ChatSpec // 說明欄換成 AI Agent 對話框(AI 問答導入後)
  end?: number // 動畫到幾 ms 播完(時鐘停在這裡)
  ms?: number // 自動播放停多久
}

/** 一頁 = 一個痛點,同一頁切換導入前／導入 Plasma 後 */
export interface Page {
  id: string
  short: string
  title: string
  before: Side
  after: Side
}

export interface StoryDef {
  id: StoryId
  name: string
  pages: Page[]
}

/** 一條週期性的資料流:從 start 開始每 every 冒出一筆,沿 from → to 的曲線跑 dur(或 durAt(t)) */
export interface Stream {
  from: string
  to: string
  label: string
  start: number
  every: number
  dur?: number
  durAt?: (t: number) => number
  until?: number
  reverse?: boolean // 沿 from → to 的曲線反向跑(畫面上的線是 from → to)
  dot?: boolean // 群眾流量:只畫小圓點不寫字(標籤和節點同名時用)
  tone: "bad" | "ok" | "chg" | "tx"
}
export interface FlowSpec { streams: Stream[]; bar?: "load-before" | "load-after" | "cross-before" | "cross-after" | "ask-before" | "ask-after" }

/** AI Agent 對話框(說明欄):時間都從這一步開始算(上傳完成後的時鐘);到 hold 時鐘停住,等觀眾選快速回覆 */
export interface ChatCite { kind: "kb" | "sql"; text: string }
export interface ChatThink { at: number; done: number; steps: { at: number; text: string }[] }
export interface ChatReply {
  at: number // 開始逐字串流
  text: string
  big?: string // 大數字(串流完才跳出來,旁邊標「示意」)
  unit?: string
  cite?: ChatCite[]
  citeAt?: number
}
export interface ChatTurn {
  q: string // 使用者那一句
  typeAt?: number // 有的話:先在輸入列逐字打出來;沒有:直接出現(快速回覆)
  sendAt: number
  think?: ChatThink
  reply?: ChatReply
}
export interface ChatSpec {
  at: number // 條列淡出、對話框彈出
  hold: number // 二次確認:時鐘停在這裡,等觀眾選
  options: string[] // 快速回覆
  pre: ChatTurn[] // 確認之前
  post: (choice: number) => ChatTurn[] // 確認之後(第一個 turn 的 q 就是選的那句)
  closing?: { at: number; text: string } // 最後補一句
  autoPickMs: number // 自動播放時多久代點第一個
}
