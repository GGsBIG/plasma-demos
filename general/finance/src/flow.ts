// CDC 情境「核心減壓」(CEO 2026-11-27 選 C):月底白天,報表、資料倉儲、稽核、儀表板都直接查核心 → 核心負載衝高、櫃台變慢;
// 導入 Plasma CDC 後查詢改讀 Plasma 的副本。舞台上的資料筆是週期性冒出來的,位置全由這一面的時鐘 t 算。數字皆為示意。

/** 查詢系統:幾 ms 開始連上、每隔幾 ms 送一筆、一筆跑多久 */
export const QUERIES = [
  { id: "rpt", label: "月底報表", start: 600, every: 1400, dur: 1100 },
  { id: "dw", label: "資料倉儲抽檔", start: 1600, every: 1300, dur: 1100 },
  { id: "audit", label: "稽核查詢", start: 2600, every: 1500, dur: 1100 },
  { id: "dash", label: "儀表板刷新", start: 3600, every: 1200, dur: 1100 },
] as const
/** 這個時間點連上核心(或 Plasma)的查詢系統數 */
export const onlineAt = (t: number) => QUERIES.filter((q) => t >= q.start).length
/** 核心負載 %:導入前每接一個系統就往上加;導入後只剩櫃台交易和一條唯讀同步 */
const LOAD = [32, 58, 74, 88, 96]
export const loadAt = (t: number, after: boolean) => (after ? 34 : LOAD[onlineAt(t)])
/** 櫃台一筆交易要幾秒(示意) */
const WAIT = [1, 2, 4, 7, 12]
export const waitAt = (t: number, after: boolean) => (after ? 1 : WAIT[onlineAt(t)])
/** 櫃台交易:每隔 TELLER_EVERY 送一筆,跑的時間隨負載變長 */
export const TELLER_EVERY = 1800
export const tellerDur = (n: number, after: boolean) => (after ? 700 : 700 + n * 450)
/** 導入後:核心 → Plasma 的異動,每隔 CHANGE_EVERY 一筆 */
export const CHANGE_EVERY = 900
export const CHANGE_DUR = 700
/** 這一面一直跑(資料持續流動),時鐘上限 */
export const RUN = 120000
