// 接線:全部是水平/垂直的折線。水平線碰到別條線的垂直段時,自動在交叉點畫一個跳線半圓(工程圖的畫法);
// 一條線的端點落在另一條線中段、或兩條線在轉角相會,畫一個實心接點。

export type P = [number, number]

export type WireLabel = { text: string; x: number; y: number; anchor?: "start" | "middle" | "end" }

export type Wire = {
  id: string
  pts: P[]
  /** 這個場景裡,這條線上有資料在流動(紅色短線) */
  flow?: boolean
  /** 流量很大:紅色短線變密、跑得更快 */
  hot?: boolean
  /** 碰到的元件 id,滑鼠移上元件時這些線加粗 */
  n?: string[]
  arrow?: boolean
  label?: WireLabel | WireLabel[]
}

export type Built = Wire & { d: string; labels: WireLabel[] }
export type Dot = { p: P; on: boolean }

type Seg = { a: P; b: P; w: number }
const near = (a: number, b: number) => Math.abs(a - b) < 0.5

export function buildWires(wires: Wire[]): { built: Built[]; dots: Dot[] } {
  const all: Seg[][] = wires.map((w, wi) => w.pts.slice(1).map((b, i) => ({ a: w.pts[i], b, w: wi })))
  const verticals = all.flat().filter((s) => near(s.a[0], s.b[0]))

  const built: Built[] = wires.map((w, wi) => {
    let d = `M${w.pts[0][0]} ${w.pts[0][1]}`
    for (let i = 0; i < w.pts.length - 1; i++) {
      const [x1, y1] = w.pts[i]
      const [x2, y2] = w.pts[i + 1]
      if (near(y1, y2) && !near(x1, x2)) {
        const dir = x2 > x1 ? 1 : -1
        const lo = Math.min(x1, x2), hi = Math.max(x1, x2)
        const r = 4.5
        const hops = verticals
          .filter((v) => v.w !== wi)
          .filter((v) => {
            const x = v.a[0]
            const ylo = Math.min(v.a[1], v.b[1]), yhi = Math.max(v.a[1], v.b[1])
            return x > lo + 6 && x < hi - 6 && y1 > ylo + 2 && y1 < yhi - 2
          })
          .map((v) => v.a[0])
          .filter((x, k, arr) => arr.findIndex((o) => near(o, x)) === k)
          .sort((p, q) => (p - q) * dir)
        for (const hx of hops) d += ` L${hx - r * dir} ${y1} A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${hx + r * dir} ${y1}`
      }
      d += ` L${x2} ${y2}`
    }
    const labels = Array.isArray(w.label) ? w.label : w.label ? [w.label] : []
    return { ...w, d, labels }
  })

  const dots: Dot[] = []
  const add = (p: P, on: boolean) => {
    const hit = dots.find((q) => near(q.p[0], p[0]) && near(q.p[1], p[1]))
    if (hit) hit.on = hit.on || on
    else dots.push({ p, on })
  }
  wires.forEach((w, wi) => {
    w.pts.forEach((p, pi) => {
      const isEnd = pi === 0 || pi === w.pts.length - 1
      wires.forEach((o, oi) => {
        if (oi === wi) return
        for (const s of all[oi]) {
          const onV = near(s.a[0], s.b[0]) && near(p[0], s.a[0]) && p[1] > Math.min(s.a[1], s.b[1]) + 1 && p[1] < Math.max(s.a[1], s.b[1]) - 1
          const onH = near(s.a[1], s.b[1]) && near(p[1], s.a[1]) && p[0] > Math.min(s.a[0], s.b[0]) + 1 && p[0] < Math.max(s.a[0], s.b[0]) - 1
          if (onV || onH) add(p, !!(w.flow || o.flow))
        }
        if (isEnd) {
          o.pts.forEach((q, qi) => {
            if (qi > 0 && qi < o.pts.length - 1 && near(q[0], p[0]) && near(q[1], p[1])) add(p, !!(w.flow || o.flow))
          })
        }
      })
    })
  })
  return { built, dots }
}
