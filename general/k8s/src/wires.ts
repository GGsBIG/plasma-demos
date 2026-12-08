// 接線:全部是沿兩個軸走的折線,座標寫在「地面」上(手機版就是畫面座標;桌機版是等角圖的地面座標,最後才投影)。
// 沿 x 走的線碰到別條沿 y 走的線,自動畫跳線:平面版是半圓,等角版是往上拱起的一小段(像跨過去)。
// 一條線的端點落在另一條線中段、或兩條線在轉角相會,畫一個實心接點。

export type P = [number, number]
export type Ph = "route" | "scale" | "heal" | "deploy" | "ops"
/** 地面座標 (x, y, z) → 畫面座標 */
export type Proj = (x: number, y: number, z?: number) => P

export type WireLabel = { text: string; x: number; y: number; anchor?: "start" | "middle" | "end"; dx?: number; dy?: number }

export type Wire = {
  id: string
  pts: P[]
  /** 哪些流程這條線會亮起(紅色流動) */
  ph: Ph[]
  /** 碰到的元件 id,滑鼠移上元件時這些線加粗 */
  n: string[]
  arrow?: boolean
  label?: WireLabel | WireLabel[]
  /** 等角版:線離地面的高度(預設 0 = 畫在地面上) */
  z?: number
  /** 等角版:mid = 畫在後排元件之後、前排元件之前 */
  layer?: "mid"
}

export type Built = Wire & { d: string; labels: { text: string; x: number; y: number; anchor: "start" | "middle" | "end" }[] }
export type Dot = { p: P; ph: Ph[] }

type Seg = { a: P; b: P; w: number }
const near = (a: number, b: number) => Math.abs(a - b) < 0.5
const f = (n: number) => Math.round(n * 10) / 10

export function buildWires(wires: Wire[], proj?: Proj): { built: Built[]; dots: Dot[] } {
  const pj: Proj = proj ?? ((x, y) => [x, y])
  const M = (x: number, y: number, z = 0) => { const p = pj(x, y, z); return `${f(p[0])} ${f(p[1])}` }
  const all: Seg[][] = wires.map((w, wi) => w.pts.slice(1).map((b, i) => ({ a: w.pts[i], b, w: wi })))
  const verticals = all.flat().filter((s) => near(s.a[0], s.b[0]))

  const built: Built[] = wires.map((w, wi) => {
    const z0 = w.z ?? 0
    let d = `M${M(w.pts[0][0], w.pts[0][1], z0)}`
    for (let i = 0; i < w.pts.length - 1; i++) {
      const [x1, y1] = w.pts[i]
      const [x2, y2] = w.pts[i + 1]
      if (near(y1, y2) && !near(x1, x2)) {
        const dir = x2 > x1 ? 1 : -1
        const lo = Math.min(x1, x2), hi = Math.max(x1, x2)
        const r = proj ? 7 : 4.5
        const hops = verticals
          .filter((v) => v.w !== wi)
          .filter((v) => {
            const x = v.a[0]
            const ylo = Math.min(v.a[1], v.b[1]), yhi = Math.max(v.a[1], v.b[1])
            return x > lo + 8 && x < hi - 8 && y1 > ylo + 2 && y1 < yhi - 2
          })
          .map((v) => v.a[0])
          .filter((x, k, arr) => arr.findIndex((o) => near(o, x)) === k)
          .sort((p, q) => (p - q) * dir)
        for (const hx of hops) {
          if (!proj) {
            d += ` L${hx - r * dir} ${y1} A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${hx + r * dir} ${y1}`
          } else {
            // 等角:在 x-z 平面拱起半圈,投影後看起來就是從另一條線上方跨過
            d += ` L${M(hx - r * dir, y1, z0)}`
            for (let k = 1; k <= 10; k++) {
              const t = (k / 10) * Math.PI
              d += ` L${M(hx - r * dir * Math.cos(t), y1, z0 + r * 1.3 * Math.sin(t))}`
            }
          }
        }
      }
      d += ` L${M(x2, y2, z0)}`
    }
    const labels = (Array.isArray(w.label) ? w.label : w.label ? [w.label] : []).map((l) => {
      const p = pj(l.x, l.y)
      return { text: l.text, x: f(p[0] + (l.dx ?? 0)), y: f(p[1] + (l.dy ?? 0)), anchor: l.anchor ?? "start" }
    })
    return { ...w, d, labels }
  })

  // 接點(在地面上判斷,最後投影)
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
        for (const s of all[oi]) {
          const onV = near(s.a[0], s.b[0]) && near(p[0], s.a[0]) && p[1] > Math.min(s.a[1], s.b[1]) + 1 && p[1] < Math.max(s.a[1], s.b[1]) - 1
          const onH = near(s.a[1], s.b[1]) && near(p[1], s.a[1]) && p[0] > Math.min(s.a[0], s.b[0]) + 1 && p[0] < Math.max(s.a[0], s.b[0]) - 1
          if (onV || onH) add(p, [...w.ph, ...o.ph])
        }
        if (isEnd) {
          o.pts.forEach((q, qi) => {
            if (qi > 0 && qi < o.pts.length - 1 && near(q[0], p[0]) && near(q[1], p[1])) add(p, [...w.ph, ...o.ph])
          })
        }
      })
    })
  })
  return { built, dots: dots.map((d) => ({ ...d, p: pj(d.p[0], d.p[1]) })) }
}
