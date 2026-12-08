// 平面與等角共用的基本元素:文字、對位記號、方塊、視窗、圖框、標題欄。
// 墨線三種粗細(s1 主結構、s2 細節、s3 細線),被擋住或虛擬的東西用虛線(hid),紅色只留給動態。
import type { CSSProperties, ReactNode } from "react"

export type R = { x: number; y: number; w: number; h: number }
export const HEAD = 29

/** 給動畫錯開時間用的 CSS 變數 */
export const vars = (v: Record<string, number>) => Object.fromEntries(Object.entries(v).map(([k, n]) => [`--${k}`, n])) as CSSProperties

export function Txt({ x, y, c = "t", a = "start", children }: { x: number; y: number; c?: string; a?: "start" | "middle" | "end"; children: ReactNode }) {
  return <text x={x} y={y} className={c} textAnchor={a}>{children}</text>
}

/** 外框四角的對位記號 */
export function Corners({ x, y, w, h }: R) {
  const g = 4, l = 7
  const d = [
    `M${x - g} ${y}h${-l}M${x} ${y - g}v${-l}`,
    `M${x + w + g} ${y}h${l}M${x + w} ${y - g}v${-l}`,
    `M${x - g} ${y + h}h${-l}M${x} ${y + h + g}v${l}`,
    `M${x + w + g} ${y + h}h${l}M${x + w} ${y + h + g}v${l}`,
  ].join("")
  return <path d={d} className="ink s3" />
}

/** 有標題列的方塊:左上一格小方塊,所屬流程進行時轉紅 */
export function Block({ r, title, children, corners = true }: { r: R; title: string; children?: ReactNode; corners?: boolean }) {
  const { x, y, w, h } = r
  return (
    <>
      {corners && <Corners {...r} />}
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <rect x={x + 9} y={y + 11} width={7} height={7} className="mark" />
      <Txt x={x + 23} y={y + 20}>{title}</Txt>
      <line x1={x} x2={x + w} y1={y + HEAD} y2={y + HEAD} className="ink s3" />
      {children}
    </>
  )
}

/** 視窗:標題列左邊三個圓點 */
export function Window({ r, title, children }: { r: R; title: string; children?: ReactNode }) {
  const { x, y, w, h } = r
  return (
    <>
      <Corners {...r} />
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <line x1={x} x2={x + w} y1={y + HEAD} y2={y + HEAD} className="ink s3" />
      {[0, 1, 2].map((i) => <circle key={i} cx={x + 10 + i * 8} cy={y + 14.5} r={2.4} className="ink s3" />)}
      <rect x={x + 37} y={y + 11} width={7} height={7} className="mark" />
      <Txt x={x + 51} y={y + 20}>{title}</Txt>
      {children}
    </>
  )
}

/** Kubernetes 舵輪:七邊形 + 七根輻條。pts 傳入已經算好的七個外角(平面或投影後) */
export function HelmGlyph({ c, outer, inner }: { c: [number, number]; outer: [number, number][]; inner: [number, number][] }) {
  return (
    <g className="helm">
      <polygon points={outer.map((p) => p.join(",")).join(" ")} className="ink s2 fw" />
      <path d={outer.map((p, i) => `M${inner[i][0]} ${inner[i][1]}L${p[0] + (c[0] - p[0]) * 0.18} ${p[1] + (c[1] - p[1]) * 0.18}`).join("")} className="ink s3" />
      <polygon points={inner.map((p) => p.join(",")).join(" ")} className="ink s2" />
    </g>
  )
}

/** 工程圖的標題欄 */
export function TitleBlock({ r, name, sub }: { r: R; name: string; sub: string }) {
  const { x, y, w, h } = r
  const r1 = y + h * 0.58
  return (
    <>
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <path d={`M${x} ${r1}H${x + w}M${x + w * 0.55} ${r1}V${y + h}`} className="ink s3" />
      <Txt x={x + 12} y={y + h * 0.42} c="tb">{name}</Txt>
      <rect x={x + w - 18} y={y + 10} width={8} height={8} className="redfill" />
      <Txt x={x + 12} y={r1 + (y + h - r1) / 2 + 5} c="t2">{sub}</Txt>
      <Txt x={x + w * 0.55 + 12} y={r1 + (y + h - r1) / 2 + 4} c="m lab">REV 2026.12</Txt>
    </>
  )
}

/** 圖框:雙線外框 + 四邊刻度 */
export function Frame({ w, h, zx, zy }: { w: number; h: number; zx: number; zy: number }) {
  const o = 10, i = 22
  const ticks: string[] = []
  for (let k = 1; k < zx; k++) {
    const tx = i + ((w - 2 * i) / zx) * k
    ticks.push(`M${tx} ${o}V${i}M${tx} ${h - o}V${h - i}`)
  }
  for (let k = 1; k < zy; k++) {
    const ty = i + ((h - 2 * i) / zy) * k
    ticks.push(`M${o} ${ty}H${i}M${w - o} ${ty}H${w - i}`)
  }
  return (
    <g className="frame">
      <rect x={o} y={o} width={w - 2 * o} height={h - 2 * o} className="ink s3" />
      <rect x={i} y={i} width={w - 2 * i} height={h - 2 * i} className="ink s1" />
      <path d={ticks.join("")} className="ink s3" />
    </g>
  )
}
