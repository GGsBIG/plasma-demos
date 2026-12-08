import data from "./graph.json"

export type GKind = "doc" | "section" | "table" | "column" | "concept"
export interface GNode { id: string; kind: GKind; layer: "A" | "B" | "C"; label: string; cat: string; m: number; gx: number; gy: number; bx: number; by: number }
export interface GEdge { a: string; b: string; rel: "contain" | "cite" | "define" }

export const G_NODES = data.nodes as GNode[]
export const G_EDGES = data.edges as GEdge[]
export const G_BY_ID = Object.fromEntries(G_NODES.map((n) => [n.id, n]))
export const REL_NAME: Record<GEdge["rel"], string> = { contain: "包含", cite: "引用", define: "定義" }
export const LOCKED = "d_aml"

/** 黑白版:分類只用灰階。B 層(規章、手冊)實心黑/深灰,A 層(資料表、欄位)空心,概念淺灰 */
export const CAT_COLOR: Record<string, string> = {
  rule: "#111111", manual: "#555555", table: "#111111", code: "#111111", metric: "#111111", "": "#bdbdbd",
}
export const nodeColor = (n: GNode) => (n.id === LOCKED ? "#d6d6d6" : n.layer === "A" ? "#ffffff" : CAT_COLOR[n.cat] ?? "#bdbdbd")
export const nodeR = (n: GNode) => (n.kind === "doc" ? 9 : n.kind === "section" || n.kind === "table" ? 5 : 3.5)

/** 上傳時取消勾選的文件,連同只屬於它的章節、資料表、欄位都不出現 */
export function visibleIds(include: Set<string>, mobile: boolean): Set<string> {
  const out = new Set(G_NODES.filter((n) => (!mobile || n.m) && (n.kind !== "doc" || include.has(n.id))).map((n) => n.id))
  for (let pass = 0; pass < 3; pass++) {
    for (const n of G_NODES) {
      if (n.kind === "doc" || n.kind === "concept" || !out.has(n.id)) continue
      const parents = G_EDGES.filter((e) => e.b === n.id && e.rel === "contain").map((e) => e.a)
      if (parents.length && parents.every((p) => !out.has(p))) out.delete(n.id)
    }
  }
  return out
}
