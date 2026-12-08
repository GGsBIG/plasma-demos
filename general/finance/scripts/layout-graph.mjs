// 知識圖譜的座標:開發時跑一次(node scripts/layout-graph.mjs),結果寫進 src/kb/graph.json,執行時不跑物理模擬。
// 1. 力導向排版:B 層(規章、手冊)群在左、A 層(資料表、欄位)群在右、概念在中間
// 2. 每個節點配一個大腦節點(packages/iso-story/src/brainNet.ts 的座標)當「收成大腦」的目標位置
import { readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const src = JSON.parse(readFileSync(resolve(here, "graph-src.json"), "utf8"))
const brainTs = readFileSync(resolve(here, "../../../packages/iso-story/src/brainNet.ts"), "utf8")
const nodesBlock = brainTs.split("BRAIN_NODES")[1].split("BRAIN_LINES")[0]
const BRAIN = [...nodesBlock.matchAll(/\[([\d.]+), ([\d.]+), ([\d.]+)\]/g)].map((m) => ({ x: +m[1], y: +m[2] }))

let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const N = src.nodes.map(([id, kind, layer, label, cat, mobile]) => ({ id, kind, layer, label, cat, m: mobile }))
const idx = Object.fromEntries(N.map((n, i) => [n.id, i]))
const E = src.edges.map(([a, b, rel]) => ({ a: idx[a], b: idx[b], rel }))
const home = { B: 0.22, C: 0.5, A: 0.78 }
N.forEach((n) => { n.x = home[n.layer] + (rnd() - 0.5) * 0.25; n.y = 0.5 + (rnd() - 0.5) * 0.6 })
const W = 1.7 // 畫布寬高比
for (let it = 0; it < 600; it++) {
  const fx = N.map(() => 0), fy = N.map(() => 0)
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
    const dx = (N[i].x - N[j].x) * W, dy = N[i].y - N[j].y
    const d2 = Math.max(dx * dx + dy * dy, 0.0004)
    const f = 0.0016 / d2
    fx[i] += dx * f; fy[i] += dy * f; fx[j] -= dx * f; fy[j] -= dy * f
  }
  for (const e of E) {
    const dx = (N[e.b].x - N[e.a].x) * W, dy = N[e.b].y - N[e.a].y
    const d = Math.hypot(dx, dy) || 0.001
    const f = (d - 0.11) * 0.06
    fx[e.a] += (dx / d) * f; fy[e.a] += (dy / d) * f; fx[e.b] -= (dx / d) * f; fy[e.b] -= (dy / d) * f
  }
  N.forEach((n, i) => {
    fx[i] += (home[n.layer] - n.x) * 0.05
    fy[i] += (0.5 - n.y) * 0.02
    const cool = 1 - it / 650
    n.x += Math.max(-0.02, Math.min(0.02, fx[i] / W)) * cool
    n.y += Math.max(-0.02, Math.min(0.02, fy[i])) * cool
  })
}
const xs = N.map((n) => n.x), ys = N.map((n) => n.y)
const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
N.forEach((n) => { n.gx = +(0.04 + ((n.x - x0) / (x1 - x0)) * 0.92).toFixed(4); n.gy = +(0.06 + ((n.y - y0) / (y1 - y0)) * 0.88).toFixed(4) })

// 收成大腦:依畫面位置配最近、還沒被用掉的大腦節點(大的先挑)
const order = [...N].sort((a, b) => ["doc", "concept", "table", "section", "column"].indexOf(a.kind) - ["doc", "concept", "table", "section", "column"].indexOf(b.kind))
const used = new Set()
for (const n of order) {
  const tx = 6 + n.gx * 88, ty = 12 + n.gy * 72
  let best = -1, bd = Infinity
  BRAIN.forEach((p, k) => { if (used.has(k)) return; const d = Math.hypot(p.x - tx, p.y - ty); if (d < bd) { bd = d; best = k } })
  used.add(best)
  n.bx = BRAIN[best].x; n.by = BRAIN[best].y
}
const out = {
  nodes: N.map(({ id, kind, layer, label, cat, m, gx, gy, bx, by }) => ({ id, kind, layer, label, cat, m, gx, gy, bx, by })),
  edges: src.edges.map(([a, b, rel]) => ({ a, b, rel })),
}
writeFileSync(resolve(here, "../src/kb/graph.json"), JSON.stringify(out, null, 0).replace(/\},\{/g, "},\n{"))
console.log(N.length, "nodes", E.length, "edges")
