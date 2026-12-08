// 接線:全部是水平/垂直的折線。水平線碰到別條線的垂直段時,自動在交叉點畫一個跳線半圓(工程圖的畫法);
// 一條線的端點落在另一條線中段、或兩條線在轉角相會,畫一個實心接點。

export type P = [number, number]
export type Ph = "connect" | "cdc" | "docs" | "ask" | "share"

export type Wire = {
  id: string
  pts: P[]
  /** cdc = 雙線(持續同步) */
  kind?: "line" | "cdc"
  /** 哪些段落這條線會亮起(紅色流動) */
  ph: Ph[]
  /** 碰到的元件 id,滑鼠移上元件時這些線加粗 */
  n: string[]
  arrow?: boolean
  label?: WireLabel | WireLabel[]
}

export type WireLabel = { text: string; x: number; y: number; anchor?: "start" | "middle" | "end" }

export type Built = Wire & { d: string; len: number }

type Seg = { a: P; b: P; w: number }

const near = (a: number, b: number) => Math.abs(a - b) < 0.5

function segsOf(w: Wire, wi: number): Seg[] {
  const out: Seg[] = []
  for (let i = 0; i < w.pts.length - 1; i++) out.push({ a: w.pts[i], b: w.pts[i + 1], w: wi })
  return out
}

export type Dot = { p: P; ph: Ph[] }

export function buildWires(wires: Wire[]): { built: Built[]; dots: Dot[] } {
  const all = wires.map(segsOf)
  const verticals = all.flat().filter((s) => near(s.a[0], s.b[0]))

  const built = wires.map((w, wi) => {
    let d = `M${w.pts[0][0]} ${w.pts[0][1]}`
    let len = 0
    for (let i = 0; i < w.pts.length - 1; i++) {
      const [x1, y1] = w.pts[i]
      const [x2, y2] = w.pts[i + 1]
      len += Math.abs(x2 - x1) + Math.abs(y2 - y1)
      if (near(y1, y2) && !near(x1, x2)) {
        const dir = x2 > x1 ? 1 : -1
        const lo = Math.min(x1, x2), hi = Math.max(x1, x2)
        const hops = verticals
          .filter((v) => v.w !== wi)
          .filter((v) => {
            const x = v.a[0]
            const ylo = Math.min(v.a[1], v.b[1]), yhi = Math.max(v.a[1], v.b[1])
            return x > lo + 6 && x < hi - 6 && y1 > ylo + 2 && y1 < yhi - 2
          })
          .map((v) => ({ x: v.a[0], r: wires[v.w].kind === "cdc" ? 6.5 : 4.5 }))
          .filter((h, k, arr) => arr.findIndex((o) => near(o.x, h.x)) === k)
          .sort((p, q) => (p.x - q.x) * dir)
        for (const h of hops) {
          d += ` L${h.x - h.r * dir} ${y1} A${h.r} ${h.r} 0 0 ${dir > 0 ? 1 : 0} ${h.x + h.r * dir} ${y1}`
          len += (Math.PI - 2) * h.r
        }
      }
      d += ` L${x2} ${y2}`
    }
    return { ...w, d, len }
  })

  // 接點
  const dots: Dot[] = []
  const add = (p: P, ph: Ph[]) => {
    const hit = dots.find((q) => near(q.p[0], p[0]) && near(q.p[1], p[1]))
    if (hit) ph.forEach((k) => { if (!hit.ph.includes(k)) hit.ph.push(k) })
    else dots.push({ p, ph: [...ph] })
  }
  wires.forEach((w, wi) => {
    w.pts.forEach((p, pi) => {
      const isEnd = pi === 0 || pi === w.pts.length - 1
      wires.forEach((o, oi) => {
        if (oi === wi) return
        // p 落在 o 某一段的中間
        for (const s of all[oi]) {
          const onV = near(s.a[0], s.b[0]) && near(p[0], s.a[0]) && p[1] > Math.min(s.a[1], s.b[1]) + 1 && p[1] < Math.max(s.a[1], s.b[1]) - 1
          const onH = near(s.a[1], s.b[1]) && near(p[1], s.a[1]) && p[0] > Math.min(s.a[0], s.b[0]) + 1 && p[0] < Math.max(s.a[0], s.b[0]) - 1
          if (onV || onH) add(p, [...w.ph, ...o.ph])
        }
        // p 是 w 的端點,同時是 o 的轉角(匯流)
        if (isEnd) {
          o.pts.forEach((q, qi) => {
            if (qi > 0 && qi < o.pts.length - 1 && near(q[0], p[0]) && near(q[1], p[1])) add(p, [...w.ph, ...o.ph])
          })
        }
      })
    })
  })
  return { built, dots }
}
