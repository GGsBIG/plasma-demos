/* 導入前／導入後切換版(仿 2026-11-19 以前的醫院 demo):舞台是淺色線框的等角小積木,
   導入前用紅色(過載、直接存取),導入後用綠色與深灰(正常運作、經由 Plasma)。
   座標是虛擬畫布(桌機 1600×1100);手機會自動換算到 1000 寬的畫布,也可以用 mx、my 指定。 */

export type NodeKind = "db" | "bigdb" | "app" | "downstream" | "plasma" | "kb" | "serving" | "file" | "person"
export interface NodeDef { label: string; kind: NodeKind; brand?: string; variant?: string }
export type Tone = "ok" | "warn" | "danger" | "idle"
export interface Badge { tone: Tone; text: string }
export interface Put {
  x: number
  y: number
  mx?: number
  my?: number
  badge?: Badge
  dim?: boolean
  hot?: boolean // 過載:平台紅框、底下紅光
  list?: { tone: Tone; title: string; lines: string[] } // 節點上方的小卡(例如排隊的需求)
}
/** overload 直接存取、過載(紅線紅點)、isolated 經由 Plasma(深灰線、深色點)、normal 一般(灰)、risk 有風險(紅虛線)、dead 夜間批次(灰虛線) */
export type EdgeState = "overload" | "isolated" | "normal" | "risk" | "dead"
export interface Edge { from: string; to: string; state: EdgeState }
export interface Look { put: Record<string, Put>; edges: Edge[]; padL?: number /* 取景左邊多留的空白(虛擬畫布單位),例如給背景大腦 */ }

export const W = 1600
export const H = 1100
export const MW = 1000
/** 手機畫布的 x:桌機 120–1480 換算到 70–930 */
export const mobileX = (x: number) => 70 + ((x - 120) * 860) / 1360
