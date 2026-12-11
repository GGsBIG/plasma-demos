// 流程圖裡每個元件的線稿:正面平面的工程圖畫法,墨線三種粗細(s1 主結構、s2 細節、s3 細線),
// 紅色只留給進行中的步驟與資料流動(由 style.css 依目前步驟點亮)。
import type { ReactNode } from "react"

export type R = { x: number; y: number; w: number; h: number }
export const HEAD = 29

export function Txt({ x, y, c = "t", a = "start", children }: { x: number; y: number; c?: string; a?: "start" | "middle" | "end"; children: ReactNode }) {
  return <text x={x} y={y} className={c} textAnchor={a}>{children}</text>
}

/** 方塊四角的對位記號 */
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

/** 有標題列的方塊:左上一格小方塊,進行中轉紅;右上角是步驟編號 */
export function Block({ r, title, tag, children }: { r: R; title: string; tag?: string; children?: ReactNode }) {
  const { x, y, w, h } = r
  return (
    <>
      <Corners {...r} />
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw box" />
      <rect x={x + 9} y={y + 11} width={7} height={7} className="mark" />
      <Txt x={x + 23} y={y + 20}>{title}</Txt>
      {tag && <Txt x={x + w - 9} y={y + 19} c="m lab num" a="end">{tag}</Txt>}
      <line x1={x} x2={x + w} y1={y + HEAD} y2={y + HEAD} className="ink s3" />
      {children}
    </>
  )
}

function MiniTable({ x, y, w, h, rows = 4, cols = 3 }: R & { rows?: number; cols?: number }) {
  const hh = Math.min(9, h / (rows + 1))
  const rh = (h - hh) / rows
  const lines: string[] = []
  for (let i = 1; i < rows; i++) lines.push(`M${x} ${y + hh + rh * i}h${w}`)
  for (let i = 1; i < cols; i++) lines.push(`M${x + (w / cols) * i} ${y}v${h}`)
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} className="ink s2" />
      <line x1={x} x2={x + w} y1={y + hh} y2={y + hh} className="ink s2" />
      <path d={lines.join("")} className="ink s3" />
    </g>
  )
}

/* ---------- 圖示:都畫在 40×40 的格子裡 ---------- */

export type IconKind = "paper" | "scan" | "spark" | "branch" | "braces" | "grid" | "tag" | "db" | "sample" | "search" | "check"

export function Icon({ k, x, y }: { k: IconKind; x: number; y: number }) {
  let body: ReactNode
  switch (k) {
    case "paper":
      body = <>
        <path d="M13 6H31V36H13Z" className="ink s2 fw" />
        <path d="M9 2H27V32H9Z" className="ink s2 fw ic" />
        <path d="M13 10h10M13 15h10M13 20h7" className="ink s2 ic" />
      </>
      break
    case "scan":
      body = <>
        <path d="M10 12L13 6H27L30 12" className="ink s2 ic" />
        <rect x={4} y={14} width={32} height={18} className="ink s2 ic" />
        <path d="M4 20H36M10 27H30" className="ink s2" />
      </>
      break
    case "spark":
      body = <>
        <path d="M17 6C18 15 20 18 29 20C20 22 18 25 17 34C16 25 14 22 5 20C14 18 16 15 17 6Z" className="ink s2 ic" />
        <path d="M32 2v9M27.5 6.5h9" className="ink s2" />
      </>
      break
    case "branch":
      body = <>
        <circle cx={6} cy={20} r={3} className="ink s2" />
        <path d="M9 20H18M18 20L26 11H36M18 20L26 29H36M18 20H33" className="ink s2 ic" />
        <circle cx={34} cy={20} r={3} className="dot" />
      </>
      break
    case "braces":
      body = <>
        <rect x={8} y={3} width={24} height={34} rx={2} className="ink s2 ic" />
        <path d="M17 12C14 12 15 19 13 20C15 21 14 28 17 28M23 12C26 12 25 19 27 20C25 21 26 28 23 28" className="ink s2" />
      </>
      break
    case "grid":
      body = <>
        <rect x={3} y={7} width={34} height={26} className="ink s2 ic" />
        <path d="M3 15.7H37M3 24.3H37M14.3 7V33M25.7 7V33" className="ink s2" />
      </>
      break
    case "tag":
      body = <>
        <path d="M4 6H19L36 23L23 36L4 17Z" className="ink s2 ic" />
        <circle cx={11} cy={13} r={2.5} className="ink s2" />
      </>
      break
    case "db":
      body = <>
        <path d="M6 9V31A14 5 0 0 0 34 31V9" className="ink s2 ic" />
        <ellipse cx={20} cy={9} rx={14} ry={5} className="ink s2 ic" />
        <path d="M6 20A14 5 0 0 0 34 20" className="ink s2" />
      </>
      break
    case "sample":
      body = <>
        <rect x={4} y={10} width={18} height={26} className="ink s2 ic" />
        <rect x={16} y={4} width={20} height={26} className="ink s2 fw" />
        <path d="M21 11h10M21 16h10M21 21h7" className="ink s2" />
      </>
      break
    case "search":
      body = <>
        <circle cx={17} cy={17} r={11} className="ink s2 ic" />
        <path d="M25 25L36 36M17 11V23M11 17H23" className="ink s2" />
      </>
      break
    case "check":
      body = <>
        <circle cx={20} cy={20} r={15} className="ink s2 ic" />
        <path d="M13 20L18 25L28 14" className="ink s2" />
      </>
      break
  }
  return <g className="icon" transform={`translate(${x} ${y})`}>{body}</g>
}

/** 一個步驟方塊:直式(桌機)圖示在中間、說明在下面;橫式(手機)圖示在左、說明在右 */
export function StepBox({ r, tag, title, sub, icon, horiz }: { r: R; tag: string; title: string; sub: string[]; icon: IconKind; horiz?: boolean }) {
  const { x, y, w, h } = r
  if (horiz) {
    const by = y + HEAD, bh = h - HEAD
    const ty = by + bh / 2 - ((sub.length - 1) * 21) / 2 + 6
    return (
      <Block r={r} title={title} tag={tag}>
        <Icon k={icon} x={x + 12} y={by + (bh - 40) / 2} />
        <line x1={x + 62} x2={x + 62} y1={by} y2={y + h} className="ink s3" />
        {sub.map((s, i) => <Txt key={i} x={x + 74} y={ty + i * 21} c="t2">{s}</Txt>)}
      </Block>
    )
  }
  const iy = y + HEAD + 12
  const sy = y + h - 12 - (sub.length - 1) * 21
  return (
    <Block r={r} title={title}>
      <Txt x={x + 9} y={y + HEAD + 17} c="m lab num">{tag}</Txt>
      <Icon k={icon} x={x + w / 2 - 20} y={iy} />
      {sub.map((s, i) => <Txt key={i} x={x + w / 2} y={sy + i * 21} c="t2" a="middle">{s}</Txt>)}
    </Block>
  )
}

/** 圓角標籤(時間軸上的進度、任務完成、沒有通用規則) */
export const textW = (s: string, px: number) => [...s].reduce((n, ch) => n + (/[　-鿿＀-￯]/.test(ch) ? px : px * 0.58), 0)

export function Pill({ cx, cy, text, cls = "" }: { cx: number; cy: number; text: string; cls?: string }) {
  const w = textW(text, 16.5) + 38, h = 28
  return (
    <g className={`pill ${cls}`}>
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} className="ink s1 fw" />
      <rect x={cx - w / 2 + 11} y={cy - 3} width={6} height={6} className="redfill" />
      <Txt x={cx + 6} y={cy + 5} c="t2 b" a="middle">{text}</Txt>
    </g>
  )
}

/** Profile 庫:一種資料類型一份 */
export function Library({ r, chips }: { r: R; chips: string[] }) {
  const { x, y, w, h } = r
  const gap = 8, cw = (w - 20 - gap * (chips.length - 1)) / chips.length
  const cy = y + HEAD + (h - HEAD) / 2 - 13
  return (
    <Block r={r} title="Profile 庫">
      <Txt x={x + w - 10} y={y + 20} c="t2" a="end">一種類型一份</Txt>
      {chips.map((c, i) => (
        <g key={c}>
          <rect x={x + 10 + i * (cw + gap)} y={cy} width={cw} height={26} className="ink s2 fw chip" />
          <Txt x={x + 10 + i * (cw + gap) + cw / 2} y={cy + 18} c="t2 b" a="middle">{c}</Txt>
        </g>
      ))}
    </Block>
  )
}

/** Profile 範例的程式碼 */
const CODE: { t: string; k?: string }[] = [
  { t: "class Invoice {", k: "class" },
  { t: "  invoice_no string @assert(format," },
  { t: "    {{ this|regex_match(\"[A-Z]{2}-\\d{8}\") }})" },
  { t: "  amount float @check(positive, {{ this > 0 }})" },
  { t: "  date string @description(\"民國年轉 ISO 8601\")" },
  { t: "}" },
  { t: "function ExtractInvoice(doc: image) -> Invoice {", k: "function" },
  { t: "  client Extractor", k: "client" },
  { t: "  prompt #\"萃取統一發票 {{ ctx.output_format }}\"#", k: "prompt" },
  { t: "}" },
]

export function CodePanel({ r, small }: { r: R; small?: boolean }) {
  const { x, y, w, h } = r
  const lh = small ? 21 : 27
  const y0 = y + HEAD + 26
  return (
    <Block r={r} title="Profile 範例（BAML 示意）：統一發票">
      <line x1={x + 30} x2={x + 30} y1={y + HEAD} y2={y + h} className="ink s3" />
      {CODE.map((c, i) => {
        const kw = c.k && c.t.trimStart().startsWith(c.k) ? c.k : ""
        const lead = c.t.length - c.t.trimStart().length
        return (
          <g key={i}>
            <Txt x={x + 22} y={y0 + i * lh} c={`code dim${small ? " sm" : ""}`} a="end">{i + 1}</Txt>
            <text x={x + 40} y={y0 + i * lh} className={`code${small ? " sm" : ""}`} xmlSpace="preserve">
              {kw ? <>{" ".repeat(lead)}<tspan className="kw">{kw}</tspan>{c.t.trimStart().slice(kw.length)}</> : c.t}
            </text>
          </g>
        )
      })}
      <rect x={x + 40} y={y0 + (CODE.length - 1) * lh + 6} width={6} height={10} className="cursor" />
    </Block>
  )
}

/* ---------- 問題:文件類型多、格式多 ---------- */

export type DocKind = "spec" | "dict" | "code"

export function Doc({ x, y, w, h, label, kind, small }: R & { label: string; kind: DocKind; small?: boolean }) {
  const f = 9
  const sheet = (dx: number, dy: number, cls: string) => (
    <path d={`M${x + dx} ${y + dy}H${x + dx + w - f}L${x + dx + w} ${y + dy + f}V${y + dy + h}H${x + dx}Z`} className={cls} />
  )
  const ix = x + 7, iw = w - 14
  let body: ReactNode
  if (kind === "spec") {
    const ls = [0.55, 0.9, 0.8, 0.95, 0.7, 0.85, 0.5].slice(0, Math.floor((h - 26) / 7)).map((k, i) => `M${ix} ${y + 22 + i * 7}h${iw * k}`)
    body = <><path d={`M${ix} ${y + 12}h${iw * 0.6}`} className="ink s1" /><path d={ls.join("")} className="ink s3" /></>
  } else if (kind === "dict") {
    body = <MiniTable x={ix} y={y + 14} w={iw} h={h - 24} rows={4} cols={3} />
  } else {
    const ls = [0, 1, 2, 3, 4, 5].slice(0, Math.floor((h - 20) / 8)).map((i) => `M${ix} ${y + 16 + i * 8}h5M${ix + 8} ${y + 16 + i * 8}h${iw * (0.3 + ((i * 37) % 45) / 100)}`)
    body = <path d={ls.join("")} className="ink s3" />
  }
  return (
    <g className="doc">
      {sheet(4, -4, "ink s3 fw")}
      {sheet(0, 0, "ink s1 fw")}
      <path d={`M${x + w - f} ${y}V${y + f}H${x + w}`} className="ink s2" />
      {body}
      <Txt x={x + w / 2} y={y + h + (small ? 17 : 20)} a="middle" c={small ? "t2 b" : "t"}>{label}</Txt>
    </g>
  )
}

export function Chip({ x, y, w, text }: { x: number; y: number; w: number; text: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={26} rx={13} className="ink s2 fw" />
      <Txt x={x + w / 2} y={y + 18} c="t2" a="middle">{text}</Txt>
    </g>
  )
}

/* ---------- 圖框與標題欄 ---------- */

export function TitleBlock({ r }: { r: R }) {
  const { x, y, w, h } = r
  const r1 = y + h * 0.56
  return (
    <>
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <path d={`M${x} ${r1}H${x + w}M${x + w * 0.6} ${r1}V${y + h}`} className="ink s3" />
      <Txt x={x + 12} y={y + h * 0.4} c="tb">紙本數位化</Txt>
      <rect x={x + w - 18} y={y + 10} width={8} height={8} className="redfill" />
      <Txt x={x + 12} y={r1 + (y + h - r1) / 2 + 5} c="t2">從紙本檔案到資料平台</Txt>
      <Txt x={x + w * 0.6 + 10} y={r1 + (y + h - r1) / 2 + 4} c="m lab">REV 2026.12</Txt>
    </>
  )
}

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
