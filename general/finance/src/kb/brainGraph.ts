import { BRAIN_NODES } from "@plasma-demos/iso-story/brainNet"
import type { GNode } from "./graph"

/* 大腦形狀的知識網路(設計師,CEO 2026-11-27 第二版:Obsidian 力導向圖風格,但整體是一顆側面的大腦)。
   座標系同 brainNet(0–100;x 4–96、y 8–92),額葉在左、枕葉在右、小腦與腦幹在右下。
   - 節點:在輪廓內做 Poisson 取樣(輪廓附近密一點,勾出腦形);兩道腦溝(中央溝、外側溝)留空,分出腦葉
   - 群集 = 腦葉,每葉一個顏色;群集內連到最近的 2–3 顆,群集之間只有少數長連線;輪廓外有幾支放射狀小分支
   - 知識節點(graph.json)也放進來,當作各群集裡的大節點,cite 高亮就畫在它們身上
   版面只算一次(固定種子),畫面上的隨機動畫在 KnowledgeGraph 裡。 */

export const LOBES = ["frontal", "parietal", "occipital", "temporal", "cerebellum", "stem"] as const
export type Lobe = 0 | 1 | 2 | 3 | 4 | 5

export interface BNode { u: number; v: number; r: number; c: Lobe; id?: string; leaf?: boolean; ph: number; fq: number }
export interface BEdge { a: number; b: number; c: Lobe; long?: boolean }
export interface Brain { nodes: BNode[]; edges: BEdge[]; byId: Record<string, number> }

const CEREBRUM = (x: number, y: number) => ((x - 50) / 46) ** 2 + ((y - 37) / (y < 37 ? 29 : 24)) ** 2 < 1
const CEREBELLUM = (x: number, y: number) => ((x - 73) / 15) ** 2 + ((y - 62) / 9) ** 2 < 1
const STEM = (x: number, y: number) => y > 55 && y < 90 && Math.abs(x - (57 + (y - 55) * 0.05)) < 5.2 - (y - 55) * 0.05
export function inside(x: number, y: number) {
  if (CEREBRUM(x, y)) return true
  if (((x - 42) / 30) ** 2 + ((y - 56) / 11) ** 2 < 1) return true // 顳葉下緣
  if (CEREBELLUM(x, y) || STEM(x, y)) return true
  for (const [nx, ny] of BRAIN_NODES) if ((x - nx) ** 2 + (y - ny) ** 2 < 22) return true
  return false
}

// 腦溝:中央溝(頂部往前下)、外側溝(顳葉上緣)、頂枕溝
const segD = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
  const dx = x2 - x1, dy = y2 - y1
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - x1 - t * dx, py - y1 - t * dy)
}
const SULCI: [number, number, number, number][] = [[50, 8, 41, 44], [22, 50, 46, 44], [46, 44, 70, 40], [72, 12, 70, 40]]
const side = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => (x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)

function lobeOf(x: number, y: number): Lobe {
  if (STEM(x, y) && y > 64) return 5
  if (CEREBELLUM(x, y) && !CEREBRUM(x, y)) return 4
  // 外側溝以下 = 顳葉
  const belowLat = x < 46 ? side(x, y, 22, 50, 46, 44) > 0 : side(x, y, 46, 44, 70, 40) > 0
  if (belowLat && x > 18 && x < 74) return 3
  if (side(x, y, 50, 8, 41, 44) > 0) return 0 // 中央溝以前 = 額葉
  if (x > 70) return 2
  return 1
}

/** 固定種子的亂數(mulberry32) */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const cache = new Map<string, Brain>()

export function buildBrain(count: number, known: GNode[]): Brain {
  const key = `${count}|${known.map((n) => n.id).join(",")}`
  const hit = cache.get(key)
  if (hit) return hit
  const R = rng(20261127)
  const nodes: BNode[] = []
  const byId: Record<string, number> = {}
  const mk = (u: number, v: number, r: number, extra: Partial<BNode> = {}): BNode => ({ u, v, r, c: lobeOf(u, v), ph: R() * Math.PI * 2, fq: 0.35 + R() * 0.55, ...extra })
  // 知識節點先放:大一點
  for (const n of known) {
    byId[n.id] = nodes.length
    nodes.push(mk(n.bx, n.by, n.kind === "doc" ? 4.6 : n.kind === "concept" ? 3.4 : n.kind === "section" || n.kind === "table" ? 3.2 : 2.4, { id: n.id }))
  }
  // 群聚:腦內隨機幾個中心,附近節點比較密(像力導向圖裡的一團一團)
  const hubs: [number, number][] = []
  while (hubs.length < 16) { const x = 8 + R() * 84, y = 12 + R() * 56; if (inside(x, y)) hubs.push([x, y]) }
  const clump = (x: number, y: number) => Math.min(1, hubs.reduce((s, [hx, hy]) => s + Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / 60), 0))
  // 其他節點:Poisson 取樣,輪廓附近、群聚中心附近比較容易留下
  const minD = Math.sqrt(5200 / count) * 0.8
  const nearRim = (x: number, y: number) => [[3, 0], [-3, 0], [0, 3], [0, -3], [2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2]].some(([dx, dy]) => !inside(x + dx, y + dy))
  let tries = 0
  while (nodes.length < count + known.length && tries < count * 80) {
    tries++
    const x = 4 + R() * 92, y = 8 + R() * 84
    if (!inside(x, y)) continue
    if (SULCI.some((s) => segD(x, y, ...s) < 2.9)) continue
    const rim = nearRim(x, y)
    const cl = clump(x, y)
    if (!rim && R() > 0.18 + 0.82 * cl) continue
    const d = rim ? minD * 0.8 : minD * (1.15 - 0.45 * cl)
    if (nodes.some((n) => (n.u - x) ** 2 + (n.v - y) ** 2 < d * d)) continue
    const k = R()
    const r = k < 0.04 ? 3 + R() * 1.4 : k < 0.25 ? 1.7 + R() * 0.8 : 0.9 + R() * 0.8
    nodes.push(mk(x, y, r))
  }
  const base = nodes.length
  // 群集內:連到最近的 2–3 顆
  const edges: BEdge[] = []
  const seen = new Set<string>()
  const add = (a: number, b: number, long = false) => {
    const k = a < b ? `${a}-${b}` : `${b}-${a}`
    if (a === b || seen.has(k)) return
    seen.add(k)
    edges.push({ a, b, c: nodes[a].c, long })
  }
  for (let i = 0; i < base; i++) {
    const n = nodes[i]
    const near = nodes
      .map((m, j) => ({ j, d: (m.u - n.u) ** 2 + (m.v - n.v) ** 2 }))
      .filter((o) => o.j !== i && nodes[o.j].c === n.c && o.d < (minD * 3.2) ** 2)
      .sort((p, q) => p.d - q.d)
    const k = n.id ? 4 : R() < 0.5 ? 4 : 3
    for (const o of near.slice(0, k)) add(i, o.j)
  }
  // 群集之間:少數長連線
  for (let t = 0; t < Math.round(count / 22); t++) {
    const a = Math.floor(R() * base)
    const cand = nodes.map((m, j) => ({ j, d: Math.hypot(m.u - nodes[a].u, m.v - nodes[a].v) })).filter((o) => nodes[o.j].c !== nodes[a].c && o.d > 10 && o.d < 32)
    if (cand.length) add(a, cand[Math.floor(R() * cand.length)].j, true)
  }
  // 輪廓外:放射狀的小分支(2–3 節)
  const rimIdx = nodes.map((n, i) => i).filter((i) => i >= known.length && nearRim(nodes[i].u, nodes[i].v))
  const cx = 50, cy = 42
  for (let t = 0; t < Math.round(count / 26); t++) {
    let from = rimIdx[Math.floor(R() * rimIdx.length)]
    if (from === undefined) break
    const ang = Math.atan2(nodes[from].v - cy, nodes[from].u - cx) + (R() - 0.5) * 0.6
    const len = 2 + Math.floor(R() * 2)
    for (let s = 0; s < len; s++) {
      const p = nodes[from]
      const step = 2.2 + R() * 1.6
      const u = p.u + Math.cos(ang + (R() - 0.5) * 0.8) * step, v = p.v + Math.sin(ang + (R() - 0.5) * 0.8) * step * 0.9
      if (v > 90 || u < 0 || u > 100 || v < 2) break
      const j = nodes.length
      nodes.push({ ...mk(u, v, 0.7 + R() * 0.6, { leaf: true }), c: p.c })
      add(from, j)
      from = j
    }
  }
  const out = { nodes, edges, byId }
  cache.set(key, out)
  return out
}
