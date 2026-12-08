import type { NodeKind } from "../model"
import plasmaLogo from "../assets/plasma-logo.svg"
import plasmaLogoDark from "../assets/plasma-logo-dark.svg"
import { KNOWLEDGE_ICON } from "../fileIcons"

/* 等角小積木(搬自 2026-11-19 以前醫院 demo 的 src/components/Iso.tsx,把 Tailwind class 換成本 app 的 CSS)。
   面色取自主題變數(--iso-*),深淺色自動切換。 */

export const NODE_SCALE = 1.3
const BASE: Record<NodeKind, { a: number; t: number }> = {
  db: { a: 54, t: 12 }, bigdb: { a: 104, t: 16 }, downstream: { a: 48, t: 10 }, app: { a: 54, t: 12 }, plasma: { a: 136, t: 18 },
  kb: { a: 50, t: 12 }, file: { a: 34, t: 8 }, person: { a: 52, t: 12 }, serving: { a: 54, t: 12 },
}
export const sizeOf = (k: NodeKind) => ({ a: BASE[k].a * NODE_SCALE, t: BASE[k].t * NODE_SCALE })

/** 兩節點間的三次貝茲曲線:水平為主時接左右角,垂直為主時接上下角 */
export function edgePath(from: { x: number; y: number }, fk: NodeKind, to: { x: number; y: number }, tk: NodeKind): string {
  const f = sizeOf(fk)
  const t = sizeOf(tk)
  const dx = to.x - from.x
  if (Math.abs(dx) < 60) {
    const down = to.y > from.y
    const y1 = from.y + (down ? f.a / 2 + f.t : -f.a / 2)
    const y2 = to.y + (down ? -t.a / 2 : t.a / 2 + t.t)
    const m = (y2 - y1) * 0.5
    return `M ${from.x} ${y1} C ${from.x} ${y1 + m} ${to.x} ${y2 - m} ${to.x} ${y2}`
  }
  const dir = Math.sign(dx)
  const x1 = from.x + dir * f.a
  const x2 = to.x - dir * t.a
  const m = (x2 - x1) * 0.5
  return `M ${x1} ${from.y} C ${x1 + m} ${from.y} ${x2 - m} ${to.y} ${x2} ${to.y}`
}

const C = { top: "var(--iso-top)", left: "var(--iso-left)", right: "var(--iso-right)", line: "var(--iso-line)", hot: "var(--iso-hot)", raised: "var(--iso-raised)" }
const p = (u: number, v: number) => [u - v, (u + v) / 2] as const
const pts = (...xy: number[]) => xy.join(" ")

function Box({ cx, cy, w, h, top = C.top, line = C.line }: { cx: number; cy: number; w: number; h: number; top?: string; line?: string }) {
  const y = cy - h
  return (
    <g style={{ stroke: line }} strokeWidth={1} strokeLinejoin="round">
      <polygon points={pts(cx - w, y, cx, y + w / 2, cx, cy + w / 2, cx - w, cy)} style={{ fill: C.left }} />
      <polygon points={pts(cx, y + w / 2, cx + w, y, cx + w, cy, cx, cy + w / 2)} style={{ fill: C.right }} />
      <polygon points={pts(cx, y - w / 2, cx + w, y, cx, y + w / 2, cx - w, y)} style={{ fill: top }} />
    </g>
  )
}

function Cylinder({ cx, cy, r, h, hot }: { cx: number; cy: number; r: number; h: number; hot: boolean }) {
  const ry = r / 2
  return (
    <g style={{ stroke: hot ? C.hot : C.line }} strokeWidth={1}>
      <path d={`M ${cx - r} ${cy - h} L ${cx - r} ${cy} A ${r} ${ry} 0 0 0 ${cx + r} ${cy} L ${cx + r} ${cy - h} Z`} style={{ fill: C.left }} />
      <path d={`M ${cx - r} ${cy - h / 2} A ${r} ${ry} 0 0 0 ${cx + r} ${cy - h / 2}`} fill="none" />
      <ellipse cx={cx} cy={cy - h} rx={r} ry={ry} style={{ fill: hot ? "var(--iso-cyl-top-hot)" : "var(--iso-cyl-top)" }} />
    </g>
  )
}

/** 大資料庫:一顆大圓柱,外圈幾道分層線 */
function BigCylinder({ r, h, hot }: { r: number; h: number; hot: boolean }) {
  const ry = r / 2
  const bands = [h / 3, (2 * h) / 3]
  return (
    <g style={{ stroke: hot ? C.hot : C.line }} strokeWidth={1.2}>
      <path d={`M ${-r} ${-h} L ${-r} 0 A ${r} ${ry} 0 0 0 ${r} 0 L ${r} ${-h} Z`} style={{ fill: C.left }} />
      {bands.map((y) => <path key={y} d={`M ${-r} ${-y} A ${r} ${ry} 0 0 0 ${r} ${-y}`} fill="none" />)}
      <ellipse cx={0} cy={-h} rx={r} ry={ry} style={{ fill: hot ? "var(--iso-cyl-top-hot)" : "var(--iso-cyl-top)" }} />
    </g>
  )
}

function gearPath(r: number, teeth: number) {
  const out: string[] = []
  for (let i = 0; i < teeth * 4; i++) {
    const ang = (i / (teeth * 4)) * Math.PI * 2
    const rr = i % 4 < 2 ? r : r * 0.78
    out.push(`${(Math.cos(ang) * rr).toFixed(2)} ${(Math.sin(ang) * rr).toFixed(2)}`)
  }
  return `M ${out.join(" L ")} Z`
}
function Gear({ x, y, r, dur, reverse = false }: { x: number; y: number; r: number; dur: number; reverse?: boolean }) {
  return (
    <div className="spin" style={{ left: x - r, top: y - r, width: 2 * r, height: 2 * r, animationDuration: `${dur}s`, animationDirection: reverse ? "reverse" : undefined }}>
      <svg viewBox="-1 -1 2 2" width="100%" height="100%" className="iso-block">
        <path d={gearPath(1, 8)} style={{ fill: "var(--iso-line)" }} />
        <circle r={0.32} style={{ fill: "var(--iso-top)" }} />
      </svg>
    </div>
  )
}

export const PLASMA_LIFT = 66
/** 疊在 Plasma 上的知識庫方塊高度(未縮放) */
export const STACK_H = 62
const PLASMA_CORE = 0.86
const KB_CUBE = 1.5

function faceMatrix(side: "left" | "right", w: number, h: number) {
  const len = Math.hypot(w, w / 2)
  const ux = w / len
  const uy = w / 2 / len
  return side === "left" ? { m: `matrix(${ux} ${uy} 0 1 ${-w} ${-h})`, len } : { m: `matrix(${ux} ${-uy} 0 1 0 ${-h + w / 2})`, len }
}
function FaceLogo({ side, w, h }: { side: "left" | "right"; w: number; h: number }) {
  const { m, len } = faceMatrix(side, w, h)
  const pad = len * 0.08
  return (
    <g transform={m}>
      <image href={plasmaLogo} x={pad} y={h * 0.2} width={len - 2 * pad} height={h * 0.6} preserveAspectRatio="xMidYMid meet" className="only-light" />
      <image href={plasmaLogoDark} x={pad} y={h * 0.2} width={len - 2 * pad} height={h * 0.6} preserveAspectRatio="xMidYMid meet" className="only-dark" />
    </g>
  )
}
function FaceIcon({ side, w, h }: { side: "left" | "right" | "top"; w: number; h: number }) {
  const I = KNOWLEDGE_ICON
  const glyph = (cx: number, cy: number, size: number) => {
    const k = size / Math.max(I.w, I.h)
    return <path d={I.d} transform={`translate(${cx - (I.w * k) / 2} ${cy - (I.h * k) / 2}) scale(${k}) translate(${-I.x} ${-I.y})`} style={{ fill: "var(--dot-isolated)" }} />
  }
  if (side === "top") return <g transform={`matrix(1 0.5 -1 0.5 0 ${-h})`}>{glyph(0, 0, w * 0.7)}</g>
  const { m, len } = faceMatrix(side, w, h)
  return <g transform={m}>{glyph(len / 2, h / 2, Math.min(len, h) * 0.62)}</g>
}

function Decor({ kind, a, hot, variant }: { kind: NodeKind; a: number; hot: boolean; variant?: string }) {
  const s = a * 0.25
  switch (kind) {
    case "bigdb":
      return <BigCylinder r={a * 0.34} h={a * 0.62} hot={hot} />
    case "db":
    case "serving": {
      const spots = [p(-s, -s), p(s, -s), p(-s, s), p(s, s)]
      return <>{spots.map(([x, y], i) => <Cylinder key={i} cx={x} cy={y} r={10} h={16} hot={hot} />)}</>
    }
    case "app": {
      if (variant === "doc") {
        // 文件:立在平台上的一張紙(摺角 + 幾行內容)
        const w = 30, h = 38, fold = 9
        return (
          <g transform={`translate(${-w / 2} ${-h - 3})`} strokeLinejoin="round">
            <path d={`M 0 0 H ${w - fold} L ${w} ${fold} V ${h} H 0 Z`} strokeWidth={1} style={{ fill: C.top, stroke: hot ? C.hot : C.line }} />
            <path d={`M ${w - fold} 0 V ${fold} H ${w} Z`} strokeWidth={1} style={{ fill: C.right, stroke: C.line }} />
            <rect x={5} y={7} width={11} height={3} style={{ fill: C.line }} />
            {[15, 20, 25, 30].map((y, i) => <line key={y} x1={5} x2={i === 3 ? 17 : w - 5} y1={y} y2={y} strokeWidth={1.4} strokeLinecap="round" style={{ stroke: C.line }} opacity={0.75} />)}
          </g>
        )
      }
      const spots = [p(-s, -s), p(s, -s * 0.2), p(-s * 0.4, s)]
      return <>{spots.map(([x, y], i) => <Box key={i} cx={x} cy={y} w={11} h={13} line={hot ? C.hot : C.line} />)}</>
    }
    case "downstream": {
      const spots = [p(-s, -s), p(s, -s), p(-s, s), p(s, s)]
      return <>{spots.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={7} ry={3.5} strokeWidth={1} style={{ fill: "var(--iso-pad)", stroke: hot ? C.hot : C.line }} />)}</>
    }
    case "file": {
      // 散在各處的文件:三張疊在一起的紙
      const w = 26, h = 32, fold = 8
      return (
        <>
          {[[-10, 4], [0, 0], [10, -4]].map(([dx, dy], i) => (
            <g key={i} transform={`translate(${-w / 2 + dx} ${-h - 4 + dy})`} strokeLinejoin="round">
              <path d={`M 0 0 H ${w - fold} L ${w} ${fold} V ${h} H 0 Z`} strokeWidth={1} style={{ fill: C.top, stroke: C.line }} />
              <path d={`M ${w - fold} 0 V ${fold} H ${w} Z`} strokeWidth={1} style={{ fill: C.right, stroke: C.line }} />
              {[12, 17, 22].map((y) => <line key={y} x1={5} x2={w - 6} y1={y} y2={y} strokeWidth={1.2} style={{ stroke: C.line }} opacity={0.7} />)}
            </g>
          ))}
        </>
      )
    }
    case "person":
      return (
        <g transform="translate(0 -6)">
          <circle cx={0} cy={-34} r={8} fill="#f59e0b" />
          <path d="M -14 -6 Q -14 -22 0 -22 Q 14 -22 14 -6 Z" fill="#f59e0b" />
        </g>
      )
    case "kb": {
      if (variant === "stack") {
        // 疊在 Plasma 上:跟 Plasma 方塊同寬、底面貼齊 Plasma 頂面(節點位置與 Plasma 相同)
        const w = BASE.plasma.a * PLASMA_CORE
        const h = STACK_H
        return (
          <g transform={`translate(0 ${-PLASMA_LIFT})`}>
            <Box cx={0} cy={0} w={w} h={h} top={C.raised} />
            <FaceIcon side="left" w={w} h={h} />
            <FaceIcon side="right" w={w} h={h} />
            <FaceIcon side="top" w={w} h={h} />
          </g>
        )
      }
      const w = a * KB_CUBE
      const h = w * 0.9
      return (
        <>
          <Box cx={0} cy={0} w={w} h={h} top={C.raised} />
          <FaceIcon side="left" w={w} h={h} />
          <FaceIcon side="right" w={w} h={h} />
          <FaceIcon side="top" w={w} h={h} />
        </>
      )
    }
    case "plasma": {
      const lift = PLASMA_LIFT
      const w = a * PLASMA_CORE
      return (
        <>
          <Box cx={0} cy={0} w={w} h={lift} top={C.raised} />
          <FaceLogo side="left" w={w} h={lift} />
          <FaceLogo side="right" w={w} h={lift} />
          <g transform={`matrix(1 0.5 -1 0.5 0 ${-lift})`}>
            <circle r={22} fill="none" style={{ stroke: "var(--iso-ring-track)" }} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            <circle r={3.2} style={{ fill: "var(--iso-ring)" }} />
          </g>
        </>
      )
    }
  }
}

/** 節點平台:原點是頂面中心。會動的部分(紅光、齒輪、Plasma 圓環)放在 SVG 外的 HTML,只動 transform/opacity */
export function Platform({ kind, hot = false, variant }: { kind: NodeKind; hot?: boolean; variant?: string }) {
  const { a, t } = sizeOf(kind)
  const k = NODE_SCALE
  const b = a / 2
  const padTop = 48 * k
  const stack = kind === "kb" && variant === "stack"
  const S = sizeOf("plasma").a
  const vb = stack
    ? { x: -S - 4, y: -(PLASMA_LIFT + STACK_H) * k - S / 2 - 6, w: 2 * S + 8, h: (PLASMA_LIFT + STACK_H) * k + S + 12 }
    : { x: -a - 4, y: -b - padTop, w: 2 * a + 8, h: 2 * b + t + padTop + 4 }
  return (
    <>
      {hot && <div className="hot-glow" style={{ left: -a * 1.25, top: t / 2 - b * 1.25, width: a * 2.5, height: b * 2.5 }} />}
      <svg width={vb.w} height={vb.h} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="iso-svg" style={{ left: vb.x, top: vb.y }}>
        {kind === "plasma" && <ellipse cx={0} cy={t / 2} rx={a * 1.4} ry={b * 1.4} fill="url(#plasma-glow)" />}
        {!stack && <Box cx={0} cy={t} w={a} h={t} line={hot ? C.hot : C.line} />}
        <g transform={`scale(${k})`}><Decor kind={kind} a={a / k} hot={hot} variant={variant} /></g>
      </svg>
      {kind === "person" && (
        <>
          <Gear x={-a * 0.62} y={-30 * k} r={9 * k} dur={4} />
          <Gear x={a * 0.6} y={-8 * k} r={7 * k} dur={3} reverse />
        </>
      )}
      {kind === "plasma" && (
        <div className="iso-ring" style={{ top: -PLASMA_LIFT * k }}>
          <div className="spin" style={{ left: -22 * k, top: -22 * k, width: 44 * k, height: 44 * k, animationDuration: "2.4s" }}>
            <svg viewBox="-23 -23 46 46" width="100%" height="100%" className="iso-block">
              <circle r={22} fill="none" style={{ stroke: "var(--iso-ring)" }} strokeWidth={2.5 / k} strokeLinecap="round" strokeDasharray="95 43" />
            </svg>
          </div>
        </div>
      )}
    </>
  )
}
