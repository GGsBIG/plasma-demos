// 架構圖裡每個元件的線稿。全部是正面平面的工程圖畫法:墨線三種粗細(s1 主結構、s2 細節、s3 細線),
// 被擋住的線用虛線(hid),紅色只留給動態(由 style.css 依目前段落點亮)。
import type { ReactNode } from "react"

export type R = { x: number; y: number; w: number; h: number }
const HEAD = 29

/* ---------- 基本元素 ---------- */

export function Txt({ x, y, c = "t", a = "start", children }: { x: number; y: number; c?: string; a?: "start" | "middle" | "end"; children: ReactNode }) {
  return <text x={x} y={y} className={c} textAnchor={a}>{children}</text>
}

/** 外框四角的對位記號 */
function Corners({ x, y, w, h }: R) {
  const g = 4, l = 7
  const d = [
    `M${x - g} ${y}h${-l}M${x} ${y - g}v${-l}`,
    `M${x + w + g} ${y}h${l}M${x + w} ${y - g}v${-l}`,
    `M${x - g} ${y + h}h${-l}M${x} ${y + h + g}v${l}`,
    `M${x + w + g} ${y + h}h${l}M${x + w} ${y + h + g}v${l}`,
  ].join("")
  return <path d={d} className="ink s3" />
}

/** 有標題列的方塊:左上一格小方塊,所屬段落進行時轉紅 */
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

/** 小表格:表頭一列、資料列細線。dashed = 虛擬(不落地),hatch = 表頭打斜線 */
function MiniTable({ x, y, w, h, dashed, hatch, rows = 4, cols = 3, cls = "" }: R & { dashed?: boolean; hatch?: boolean; rows?: number; cols?: number; cls?: string }) {
  const hh = Math.min(9, h / (rows + 1))
  const rh = (h - hh) / rows
  const lines: string[] = []
  for (let i = 1; i < rows; i++) lines.push(`M${x} ${y + hh + rh * i}h${w}`)
  for (let i = 1; i < cols; i++) lines.push(`M${x + (w / cols) * i} ${y}v${h}`)
  return (
    <g className={cls}>
      {hatch && <rect x={x} y={y} width={w} height={hh} fill="url(#hatch)" />}
      <rect x={x} y={y} width={w} height={h} className={`ink s2 ${dashed ? "hid" : ""}`} />
      <line x1={x} x2={x + w} y1={y + hh} y2={y + hh} className={`ink s2 ${dashed ? "hid" : ""}`} />
      <path d={lines.join("")} className={`ink s3 ${dashed ? "hid" : ""}`} />
    </g>
  )
}

/** 往右的小箭頭(開口 V 字) */
function Arrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return <path d={`M${x1} ${y}H${x2}M${x2 - 4} ${y - 3}L${x2} ${y}L${x2 - 4} ${y + 3}`} className="ink s2" />
}

/* ---------- 資料庫:正面的圓柱,背面看不到的半圈畫虛線 ---------- */

export function Cylinder({ x, y, w, h, label, lab = "below" }: R & { label: string; lab?: "below" | "none" }) {
  const rx = w / 2, ry = Math.min(9, w * 0.12), b = y + h - ry
  const bands = [1, 2].map((k) => y + ry + ((h - 2 * ry) * k) / 3)
  const vents = [0, 1, 2, 3].map((i) => `M${x + 10 + i * 5} ${b - 9}v6`).join("")
  return (
    <g className="cyl">
      <path d={`M${x} ${y + ry}V${b}A${rx} ${ry} 0 0 0 ${x + w} ${b}V${y + ry}`} className="ink s1 fw" />
      <path d={`M${x} ${b}A${rx} ${ry} 0 0 1 ${x + w} ${b}`} className="ink s3 hid" />
      {bands.map((by) => <path key={by} d={`M${x} ${by}A${rx} ${ry} 0 0 0 ${x + w} ${by}`} className="ink s2" />)}
      {bands.map((by) => <path key={`t${by}`} d={`M${x + w - 8} ${by + ry * 0.55 + 4}h-14`} className="ink s3" />)}
      <ellipse cx={x + rx} cy={y + ry} rx={rx} ry={ry} className="ink s1 fw" />
      <ellipse cx={x + rx} cy={y + ry} rx={rx * 0.5} ry={ry * 0.5} className="ink s3" />
      <path d={vents} className="ink s3" />
      <circle cx={x + w - 11} cy={b - 6} r={2.2} className="led" />
      {lab === "below" && <Txt x={x + rx} y={y + h + 15} a="middle">{label}</Txt>}
    </g>
  )
}

/* ---------- 文件:三張紙疊著,最前面一張有摺角 ---------- */

export function Doc({ x, y, w, h, label, kind }: R & { label: string; kind: "spec" | "dict" | "code" }) {
  const f = 10
  const sheet = (dx: number, dy: number, cls: string) => (
    <path d={`M${x + dx} ${y + dy}H${x + dx + w - f}L${x + dx + w} ${y + dy + f}V${y + dy + h}H${x + dx}Z`} className={cls} />
  )
  const ix = x + 7, iw = w - 14
  let body: ReactNode
  if (kind === "spec") {
    const ls = [0.55, 0.9, 0.8, 0.95, 0.7, 0.85, 0.5].map((k, i) => `M${ix} ${y + 22 + i * 7}h${iw * k}`)
    body = (
      <>
        <path d={`M${ix} ${y + 12}h${iw * 0.6}`} className="ink s1" />
        <path d={ls.join("")} className="ink s3" />
      </>
    )
  } else if (kind === "dict") {
    body = <MiniTable x={ix} y={y + 14} w={iw} h={h - 24} rows={5} cols={3} />
  } else {
    const ls = [0, 1, 2, 3, 4, 5].map((i) => `M${ix} ${y + 16 + i * 8}h7M${ix + 11} ${y + 16 + i * 8}h${iw * (0.35 + ((i * 37) % 50) / 100)}`)
    body = <path d={ls.join("")} className="ink s3" />
  }
  return (
    <g className="doc">
      {sheet(6, -6, "ink s3 fw")}
      {sheet(3, -3, "ink s3 fw")}
      {sheet(0, 0, "ink s1 fw")}
      <path d={`M${x + w - f} ${y}V${y + f}H${x + w}`} className="ink s2" />
      {body}
      <Txt x={x + w / 2} y={y + h + 16} a="middle">{label}</Txt>
    </g>
  )
}

/* ---------- 工作區:前面一層實線,後面兩層只露出虛線 ---------- */

export function WorkspaceStack({ r, off }: { r: R; off: number }) {
  const { x, y, w, h } = r
  return (
    <>
      {[2, 1].map((k) => (
        <g key={k}>
          <rect x={x + off * k} y={y - off * k} width={w} height={h} className="ink s3 hid fw" />
        </g>
      ))}
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <rect x={x + 9} y={y + 11} width={7} height={7} className="mark" />
      <Txt x={x + 23} y={y + 20}>Workspace</Txt>
      <line x1={x} x2={x + w} y1={y + HEAD} y2={y + HEAD} className="ink s3" />
    </>
  )
}

/* ---------- 工作區裡的模組 ---------- */

export function Views({ r }: { r: R }) {
  const { x, y, w, h } = r
  const gap = 8, sw = (w - 20 - gap * 2) / 3, y0 = y + HEAD + 8, sh = h - HEAD - 16
  const kinds = [
    { k: "STANDARD", dashed: true },
    { k: "MATERIALIZED", hatch: true },
    { k: "PARAMETERIZED" },
  ]
  return (
    <Block r={r} title="Views">
      {kinds.map((v, i) => {
        const sx = x + 10 + i * (sw + gap)
        const ty = y0 + 14
        const th = sh - 14
        return (
          <g key={v.k}>
            <Txt x={sx} y={y0 + 7} c="m">{v.k}</Txt>
            {i === 2 ? (
              <>
                <path d={`M${sx} ${ty + 4}h${sw * 0.45}`} className="ink s2" />
                <circle cx={sx + sw * 0.3} cy={ty + 4} r={3} className="ink s2 fw knob" />
                <path d={`M${sx + sw * 0.55} ${ty + 4}h${sw * 0.45}`} className="ink s3 hid" />
                <MiniTable x={sx} y={ty + 12} w={sw} h={th - 12} cls="vt-param" />
              </>
            ) : i === 1 ? (
              <>
                <MiniTable x={sx} y={ty} w={sw} h={th} hatch />
                <g transform={`translate(${sx + sw - 13} ${ty + th - 14})`}>
                  <ellipse cx={6} cy={2.5} rx={6} ry={2.5} className="ink s2 fw" />
                  <path d="M0 2.5v6a6 2.5 0 0 0 12 0v-6" className="ink s2 fw" />
                  <ellipse cx={6} cy={2.5} rx={6} ry={2.5} className="ink s2 fw" />
                </g>
              </>
            ) : (
              <MiniTable x={sx} y={ty} w={sw} h={th} dashed />
            )}
          </g>
        )
      })}
    </Block>
  )
}

export function SqlPlayground({ r }: { r: R }) {
  const { x, y, w, h } = r
  const gx = x + 20, ly = y + HEAD + 14
  const code = ["SELECT o.id, c.name", "FROM erp.orders o", "JOIN crm.customer c", "  ON o.cid = c.id"]
  const lh = Math.min(12, (h - HEAD - 18) / code.length)
  return (
    <Block r={r} title="Query">
      <line x1={gx - 4} x2={gx - 4} y1={y + HEAD} y2={y + h} className="ink s3" />
      {code.map((c, i) => (
        <g key={i}>
          <Txt x={x + 6} y={ly + i * lh} c="code dim">{i + 1}</Txt>
          <Txt x={gx} y={ly + i * lh} c="code">{c}</Txt>
        </g>
      ))}
      <rect x={gx} y={ly + code.length * lh - 7} width={5} height={8} className="cursor" />
    </Block>
  )
}

export function Blueprint({ r }: { r: R }) {
  const { x, y, w, h } = r
  const iy = y + HEAD, ih = h - HEAD
  const tw = w * 0.32, th = Math.min(46, ih - 28)
  const ty = iy + (ih - th) / 2
  const cw = Math.min(34, w * 0.24), cx = x + w - 12 - cw
  return (
    <Block r={r} title="Data Sync">
      <MiniTable x={x + 12} y={ty} w={tw} h={th} rows={3} />
      <Arrow x1={x + 18 + tw} x2={cx - 6} y={ty + th / 2} />
      <Txt x={(x + 18 + tw + cx - 6) / 2} y={ty + th / 2 - 6} c="m" a="middle">WRITE</Txt>
      <Cylinder x={cx} y={ty + 2} w={cw} h={th - 4} label="" lab="none" />
    </Block>
  )
}

export function Atomic({ r }: { r: R }) {
  const { x, y, w, h } = r
  const iy = y + HEAD, ih = h - HEAD
  const nw = Math.min(30, w * 0.2), nh = 14
  const c1 = { x: x + 12, y: iy + ih / 2 - nh / 2 }
  const c2 = { x: x + w / 2 - nw / 2, y: iy + ih * 0.22 }
  const c3 = { x: x + w / 2 - nw / 2, y: iy + ih * 0.78 - nh }
  const c4 = { x: x + w - 12 - nw, y: iy + ih / 2 - nh / 2 }
  const link = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const x1 = a.x + nw, y1 = a.y + nh / 2, x2 = b.x, y2 = b.y + nh / 2, m = (x1 + x2) / 2
    return `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`
  }
  const node = (n: { x: number; y: number }, k: number) => (
    <g key={k}>
      <rect x={n.x} y={n.y} width={nw} height={nh} className="ink s2 fw" />
      <path d={`M${n.x + 4} ${n.y + 5}h${nw * 0.5}M${n.x + 4} ${n.y + 9}h${nw * 0.3}`} className="ink s3" />
      <circle cx={n.x} cy={n.y + nh / 2} r={1.8} className="ink s2 fw" />
      <circle cx={n.x + nw} cy={n.y + nh / 2} r={1.8} className="ink s2 fw" />
    </g>
  )
  return (
    <Block r={r} title="ETL Pipeline">
      <path d={[link(c1, c2), link(c1, c3), link(c2, c4), link(c3, c4)].join("")} className="ink s3 pipe" />
      {[c1, c2, c3, c4].map(node)}
    </Block>
  )
}

export function Scheduler({ r }: { r: R }) {
  const { x, y, w, h } = r
  const iy = y + HEAD, ih = h - HEAD
  const cr = Math.min(ih * 0.3, 22)
  const cx = x + 14 + cr, cy = iy + ih / 2 - 4
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2
    const r1 = i % 3 === 0 ? cr - 5 : cr - 3
    return `M${cx + Math.sin(a) * r1} ${cy - Math.cos(a) * r1}L${cx + Math.sin(a) * cr} ${cy - Math.cos(a) * cr}`
  }).join("")
  const bx = x + w - 30, by = cy - 13
  return (
    <Block r={r} title="Scheduler">
      <circle cx={cx} cy={cy} r={cr} className="ink s2" />
      <path d={ticks} className="ink s3" />
      <g className="hand"><path d={`M${cx} ${cy}V${cy - cr * 0.7}`} className="ink s2" /></g>
      <path d={`M${cx} ${cy}L${cx + cr * 0.45} ${cy + cr * 0.2}`} className="ink s2" />
      <circle cx={cx} cy={cy} r={1.6} className="dot" />
      <path d={`M${cx + cr + 6} ${cy}H${bx - 6}`} className="ink s3 hid" />
      <path d={`M${bx + 9} ${by}L${bx} ${by + 15}H${bx + 8}L${bx + 3} ${by + 27}L${bx + 16} ${by + 10}H${bx + 8}L${bx + 13} ${by}Z`} className="ink s2 fw bolt" />
      <Txt x={x + w - 8} y={by + 40} c="m" a="end">TRIGGER</Txt>
      <Txt x={x + 12} y={y + h - 8} c="code dim">0 2 * * *</Txt>
    </Block>
  )
}

/* ---------- 分散式 SQL 查詢引擎:協調節點拆查詢計畫,分給一排 worker ---------- */

export function Engine({ r, cols }: { r: R; cols: number }) {
  const { x, y, w, h } = r
  const iy = y + HEAD, ih = h - HEAD
  const cw = Math.max(86, w * 0.22)
  const co = { x: x + 12, y: iy + 10, w: cw, h: ih - 20 }
  // 查詢計畫樹
  const px = co.x + co.w / 2, py = co.y + 26
  const lv = [
    [[px, py]],
    [[px - co.w * 0.22, py + 18], [px + co.w * 0.22, py + 18]],
    [[px - co.w * 0.33, py + 36], [px - co.w * 0.11, py + 36], [px + co.w * 0.11, py + 36], [px + co.w * 0.33, py + 36]],
  ]
  const edges: string[] = []
  lv[1].forEach(([a, b]) => edges.push(`M${px} ${py + 3}L${a} ${b - 3}`))
  lv[2].forEach(([a, b], i) => { const [p, q] = lv[1][i >> 1]; edges.push(`M${p} ${q + 3}L${a} ${b - 3}`) })
  // workers
  const gx = co.x + co.w + 26, gw = x + w - 12 - gx
  const gap = 8, rows = 2
  const ww = (gw - gap * (cols - 1)) / cols, wh = (ih - 20 - gap) / rows
  const workers: { x: number; y: number }[] = []
  for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) workers.push({ x: gx + c * (ww + gap), y: iy + 10 + rr * (wh + gap) })
  const busX = gx - 13
  return (
    <Block r={r} title="Query Engine">
      <rect x={co.x} y={co.y} width={co.w} height={co.h} className="ink s2 fw" />
      <Txt x={co.x + 6} y={co.y + 12} c="m">COORDINATOR</Txt>
      <line x1={co.x} x2={co.x + co.w} y1={co.y + 17} y2={co.y + 17} className="ink s3" />
      <path d={edges.join("")} className="ink s3 plan" />
      {lv.flat().map(([a, b], i) => <rect key={i} x={a - 4} y={b - 3} width={8} height={6} className="ink s2 fw pnode" />)}
      <path d={`M${co.x + co.w} ${co.y + co.h / 2}H${busX}M${busX} ${workers[0].y + wh / 2}V${workers[cols].y + wh / 2}`} className="ink s2" />
      {[0, 1].map((rr) => (
        <line key={rr} x1={busX} x2={x + w - 12} y1={workers[rr * cols].y + wh / 2} y2={workers[rr * cols].y + wh / 2} className="ink s3" />
      ))}
      {workers.map((wk, i) => {
        const bw = Math.min(6, ww / 8)
        const bars = [0.55, 0.8, 0.4, 0.68]
        return (
          <g key={i} className="worker">
            <rect x={wk.x} y={wk.y} width={ww} height={wh} className="ink s2 fw" />
            <line x1={wk.x} x2={wk.x + ww} y1={wk.y + 10} y2={wk.y + 10} className="ink s3" />
            <circle cx={wk.x + 5} cy={wk.y + 5} r={1.6} className="led" />
            <Txt x={wk.x + ww - 4} y={wk.y + 8} c="m tiny" a="end">{`W${i + 1}`}</Txt>
            {bars.map((b, k) => {
              const bh = (wh - 18) * b
              return (
                <rect key={k} x={wk.x + 6 + k * (bw + 3)} y={wk.y + wh - 4 - bh} width={bw} height={bh}
                  className="bar" style={{ animationDelay: `${(i * 0.13 + k * 0.21) % 0.8}s` }} />
              )
            })}
            <path d={`M${wk.x + ww - 4 - ww * 0.3} ${wk.y + wh - 8}h${ww * 0.3}M${wk.x + ww - 4 - ww * 0.3} ${wk.y + wh - 13}h${ww * 0.2}`} className="ink s3" />
          </g>
        )
      })}
    </Block>
  )
}

/* ---------- Iceberg:metadata → manifest list → manifests → 欄式資料檔;下方是快照時間軸 ---------- */

export function Iceberg({ r }: { r: R }) {
  const { x, y, w, h } = r
  const iy = y + HEAD, ih = h - HEAD
  const top = iy + 12
  const fx = x + 12
  const docAt = (dx: number, dy: number, dw: number, dh: number, k: string) => (
    <g key={k}>
      <path d={`M${dx} ${dy}H${dx + dw - 5}L${dx + dw} ${dy + 5}V${dy + dh}H${dx}Z`} className="ink s2 fw" />
      <path d={`M${dx + 3} ${dy + 8}h${dw - 8}M${dx + 3} ${dy + 12}h${dw - 10}M${dx + 3} ${dy + 16}h${dw - 9}`} className="ink s3" />
    </g>
  )
  const chainW = Math.min(170, w * 0.42)
  const step = chainW / 3
  const dw = 20, dh = 24
  const ty = top + 14
  // 資料檔格子
  const gx = fx + chainW + 18, gw = x + w - 12 - gx
  const tw = 28, th = 18, g = 6
  const cols = Math.max(2, Math.floor((gw + g) / (tw + g)))
  const rows = Math.max(2, Math.floor((ih - 22 + g) / (th + g)))
  const tiles: { x: number; y: number; n: boolean; k: number }[] = []
  for (let rr = 0; rr < rows; rr++) for (let c = 0; c < cols; c++) {
    const k = rr * cols + c
    tiles.push({ x: gx + c * (tw + g), y: top + rr * (th + g), n: k >= rows * cols - 3, k })
  }
  const sy = y + h - 12
  return (
    <Block r={r} title="Iceberg Tables">
      <Txt x={fx} y={top + 6} c="m">{step < 58 ? "META" : "METADATA"}</Txt>
      {docAt(fx, ty, dw, dh, "m")}
      <Arrow x1={fx + dw + 4} x2={fx + step - 4} y={ty + dh / 2} />
      <Txt x={fx + step} y={top + 6} c="m">LIST</Txt>
      {docAt(fx + step + 3, ty - 3, dw, dh, "l2")}
      {docAt(fx + step, ty, dw, dh, "l1")}
      <Arrow x1={fx + step + dw + 6} x2={fx + step * 2 - 4} y={ty + dh / 2} />
      <Txt x={fx + step * 2} y={top + 6} c="m">MANIFEST</Txt>
      {docAt(fx + step * 2, ty - 6, dw * 0.85, dh * 0.7, "f1")}
      {docAt(fx + step * 2, ty + dh * 0.45, dw * 0.85, dh * 0.7, "f2")}
      <path d={`M${fx + step * 2 + dw + 2} ${ty + 2}H${gx - 8}M${fx + step * 2 + dw + 2} ${ty + dh}H${gx - 8}M${gx - 8} ${ty + 2}V${ty + dh}`} className="ink s3" />
      <Arrow x1={gx - 8} x2={gx - 2} y={ty + dh / 2} />
      {tiles.map((t) => (
        <g key={t.k} className={t.n ? "tile new" : "tile"} style={t.n ? { animationDelay: `${(t.k - (rows * cols - 3)) * 0.5}s` } : undefined}>
          <rect x={t.x} y={t.y} width={tw} height={th} className="ink s2 fw tbox" />
          <path d={`M${t.x + 7} ${t.y}v${th}M${t.x + 14} ${t.y}v${th}M${t.x + 21} ${t.y}v${th}`} className="ink s3" />
        </g>
      ))}
      {/* 快照時間軸 */}
      <line x1={fx} x2={fx + chainW - 4} y1={sy} y2={sy} className="ink s3" />
      {[0, 1, 2].map((i) => <circle key={i} cx={fx + 8 + i * 22} cy={sy} r={2.6} className="ink s2 fw" />)}
      <circle cx={fx + 8 + 3 * 22} cy={sy} r={2.6} className="snap" />
      <Txt x={fx + chainW - 4} y={sy - 5} c="m" a="end">SNAPSHOTS</Txt>
    </Block>
  )
}

/* ---------- 知識庫:文件拆成知識卡,知識卡連成關聯圖 ---------- */

export function Knowledge({ r }: { r: R }) {
  const { x, y, w, h } = r
  const iy = y + HEAD, ih = h - HEAD
  const pw = 16, ph = 20
  const px = x + 12, py = iy + ih / 2 - ph
  const cx = px + pw + 30, cw = Math.min(56, w * 0.3), chh = 15
  const cards = [0, 1, 2].map((i) => ({ x: cx, y: iy + ih / 2 - (chh * 3 + 12) / 2 + i * (chh + 6) }))
  const gx0 = cx + cw + 16, gx1 = x + w - 12
  const gw = gx1 - gx0, gy0 = iy + 14, gh = ih - 28
  const N: [number, number][] = [
    [0.15, 0.25], [0.5, 0.1], [0.85, 0.3], [0.35, 0.6], [0.7, 0.7], [0.1, 0.9], [0.95, 0.95],
  ].map(([a, b]) => [gx0 + a * gw, gy0 + b * gh])
  const E: [number, number][] = [[0, 1], [1, 2], [0, 3], [1, 3], [3, 4], [2, 4], [3, 5], [4, 6], [5, 4]]
  return (
    <Block r={r} title="Knowledge Base">
      {[0, 1].map((i) => (
        <g key={i}>
          <path d={`M${px + i * 4} ${py + i * 14}h${pw - 4}l4 4v${ph - 4}h${-pw}z`} className="ink s2 fw" />
          <path d={`M${px + i * 4 + 3} ${py + i * 14 + 8}h${pw - 8}M${px + i * 4 + 3} ${py + i * 14 + 12}h${pw - 6}`} className="ink s3" />
        </g>
      ))}
      <Arrow x1={px + pw + 8} x2={cx - 6} y={iy + ih / 2} />
      {cards.map((c, i) => (
        <g key={i} className="kcard" style={{ animationDelay: `${0.4 + i * 0.35}s` }}>
          <rect x={c.x} y={c.y} width={cw} height={chh} className="ink s2 fw kbox" />
          <circle cx={c.x + 6} cy={c.y + chh / 2} r={2} className="ink s2" />
          <path d={`M${c.x + 12} ${c.y + 6}h${cw * 0.55}M${c.x + 12} ${c.y + 10}h${cw * 0.35}`} className="ink s3" />
        </g>
      ))}
      {E.map(([a, b], i) => (
        <line key={i} x1={N[a][0]} y1={N[a][1]} x2={N[b][0]} y2={N[b][1]} className="ink s3 kedge" pathLength={1}
          style={{ animationDelay: `${1.3 + i * 0.12}s` }} />
      ))}
      {N.map(([a, b], i) => <circle key={i} cx={a} cy={b} r={i === 3 ? 5 : 3.6} className="ink s2 fw knode" style={{ animationDelay: `${1.2 + i * 0.1}s` }} />)}
    </Block>
  )
}

/* ---------- 資料目錄:搜尋列 + 一格格資料產品 ---------- */

export function Catalog({ r }: { r: R }) {
  const { x, y, w, h } = r
  const iy = y + HEAD, ih = h - HEAD
  const sy = iy + 10
  const cols = Math.max(3, Math.floor((w - 24 + 8) / 44)), rows = 2
  const tw = (w - 24 - (cols - 1) * 8) / cols, th = (ih - 36 - 8) / rows
  return (
    <Block r={r} title="Data Catalog">
      <rect x={x + 12} y={sy} width={w - 24} height={14} className="ink s2" />
      <circle cx={x + 20} cy={sy + 6.5} r={3.2} className="ink s2" />
      <path d={`M${x + 22.5} ${sy + 9}l3 3M${x + 30} ${sy + 7}h${(w - 24) * 0.35}`} className="ink s3" />
      {Array.from({ length: rows * cols }, (_, i) => {
        const tx = x + 12 + (i % cols) * (tw + 8), ty = sy + 22 + Math.floor(i / cols) * (th + 8)
        return (
          <g key={i} className={i === 1 ? "prod pub" : "prod"}>
            <rect x={tx} y={ty} width={tw} height={th} className="ink s2 fw pbox" />
            <path d={`M${tx} ${ty + 8}h7l3 -4l-3 -4h-7z`} className="ink s2 tag" transform={`translate(0 0)`} />
            <path d={`M${tx + 5} ${ty + th - 9}h${tw * 0.5}M${tx + 5} ${ty + th - 5}h${tw * 0.3}`} className="ink s3" />
          </g>
        )
      })}
    </Block>
  )
}

/* ---------- 管理:權限、稽核紀錄 ---------- */

export function Governance({ r }: { r: R }) {
  const { x, y, w, h } = r
  const iy = y + HEAD, ih = h - HEAD
  const rows = ["Access Control", "Audit Log"]
  const rh = ih / rows.length
  return (
    <Block r={r} title="Management">
      {rows.map((t, i) => {
        const cy = iy + rh * i + rh / 2
        const gx = x + 14
        let glyph: ReactNode
        if (i === 0) glyph = (
          <>
            <path d={`M${gx + 2} ${cy - 1}v-4a5 5 0 0 1 10 0v4`} className="ink s2" />
            <rect x={gx} y={cy - 1} width={14} height={10} className="ink s2 fw" />
            <circle cx={gx + 7} cy={cy + 3.5} r={1.4} className="dot" />
          </>
        )
        else glyph = (
          <>
            <rect x={gx} y={cy - 8} width={14} height={16} className="ink s2 fw" />
            <path d={`M${gx + 3} ${cy - 4}h8M${gx + 3} ${cy}h8M${gx + 3} ${cy + 4}h5`} className="ink s3" />
          </>
        )
        return (
          <g key={t}>
            {i > 0 && <line x1={x + 10} x2={x + w - 10} y1={iy + rh * i} y2={iy + rh * i} className="ink s3 hid" />}
            {glyph}
            <Txt x={gx + 26} y={cy + 5} c="t2">{t}</Txt>
          </g>
        )
      })}
    </Block>
  )
}

/* ---------- 平台邊上的接口 ---------- */

export function Port({ x, y, w, h }: R) {
  const vertical = h > w
  const pins = vertical
    ? [0.3, 0.5, 0.7].map((k) => `M${x + 4} ${y + h * k}h${w - 8}`).join("")
    : [0.3, 0.5, 0.7].map((k) => `M${x + w * k} ${y + 4}v${h - 8}`).join("")
  return (
    <g className="port">
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <path d={pins} className="ink s3" />
    </g>
  )
}

/* ---------- 取用端 ---------- */

function Window({ r, title }: { r: R; title: string }) {
  const { x, y, w, h } = r
  return (
    <>
      <Corners {...r} />
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <line x1={x} x2={x + w} y1={y + HEAD} y2={y + HEAD} className="ink s3" />
      {[0, 1, 2].map((i) => <circle key={i} cx={x + 10 + i * 8} cy={y + 14.5} r={2.4} className="ink s3" />)}
      <rect x={x + 37} y={y + 11} width={7} height={7} className="mark" />
      <Txt x={x + 51} y={y + 20}>{title}</Txt>
    </>
  )
}

export function AiAssistant({ r }: { r: R }) {
  const { x, y, w, h } = r
  const by = y + HEAD + 6
  const qw = w * 0.52
  const ib = y + h - 22
  return (
    <>
      <Window r={r} title="AI Assistant" />
      <g className="q">
        <rect x={x + w - 10 - qw} y={by} width={qw} height={18} className="ink s2 fw qbox" />
        <path d={`M${x + w - 4 - qw} ${by + 7}h${qw * 0.75}M${x + w - 4 - qw} ${by + 12}h${qw * 0.45}`} className="ink s3" />
      </g>
      <g className="ans">
        <path d={`M${x + 10} ${by + 28}h12v12h-12z`} className="ink s2" />
        <path d={`M${x + 13} ${by + 34}l3 3l4 -6`} className="ink s3" />
        {[0.62, 0.75, 0.5, 0.68].slice(0, Math.max(2, Math.floor((ib - by - 34) / 8))).map((k, i) => (
          <line key={i} x1={x + 28} x2={x + 28 + (w - 40) * k} y1={by + 31 + i * 7} y2={by + 31 + i * 7} className="ink s3 aline" pathLength={1}
            style={{ animationDelay: `${0.15 + i * 0.18}s` }} />
        ))}
      </g>
      <rect x={x + 10} y={ib} width={w - 20} height={14} className="ink s2" />
      <rect x={x + 15} y={ib + 3.5} width={4} height={7} className="cursor" />
      <path d={`M${x + w - 22} ${ib + 4}l7 3l-7 3z`} className="ink s2" />
    </>
  )
}

export function OtherWorkspaces({ r }: { r: R }) {
  const { x, y, w, h } = r
  const fx = x + 14, fy = y + HEAD + 12, fw = w - 40, fh = h - HEAD - 22
  return (
    <>
      <Corners {...r} />
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <rect x={x + 9} y={y + 11} width={7} height={7} className="mark" />
      <Txt x={x + 23} y={y + 20}>Other Workspaces</Txt>
      <line x1={x} x2={x + w} y1={y + HEAD} y2={y + HEAD} className="ink s3" />
      <rect x={fx + 12} y={fy - 6} width={fw} height={fh} className="ink s3 hid fw" />
      <rect x={fx + 6} y={fy - 3} width={fw} height={fh} className="ink s3 hid fw" />
      <rect x={fx} y={fy} width={fw} height={fh} className="ink s2 fw" />
      <g className="prod pub">
        <rect x={fx + 8} y={fy + 6} width={Math.min(46, fw * 0.4)} height={fh - 12} className="ink s2 fw pbox" />
        <path d={`M${fx + 8} ${fy + 14}h7l3 -4l-3 -4h-7z`} className="ink s2 tag" />
      </g>
      <path d={`M${fx + 64} ${fy + 10}h${fw - 76}M${fx + 64} ${fy + 16}h${(fw - 76) * 0.6}M${fx + 64} ${fy + 22}h${(fw - 76) * 0.8}`} className="ink s3" />
    </>
  )
}

export function BiApps({ r }: { r: R }) {
  const { x, y, w, h } = r
  const iy = y + HEAD + 6, ih = h - HEAD - 14
  const cw = w * 0.5 - 16
  const bars = [0.4, 0.65, 0.5, 0.85, 0.7, 0.95]
  const bw = (cw - 6) / bars.length - 3
  const base = iy + ih
  const lx = x + w * 0.5 + 6, lw = w * 0.5 - 16
  const pts = [0.7, 0.55, 0.62, 0.35, 0.42, 0.2].map((k, i) => `${lx + (lw / 5) * i},${iy + ih * k}`).join(" ")
  return (
    <>
      <Window r={r} title="BI · Apps" />
      <path d={`M${x + 10} ${iy}V${base}H${x + 10 + cw}`} className="ink s2" />
      {bars.map((b, i) => (
        <rect key={i} x={x + 14 + i * (bw + 3)} y={base - (ih - 4) * b} width={bw} height={(ih - 4) * b} className="ink s2 fw bi-bar" style={{ animationDelay: `${i * 0.08}s` }} />
      ))}
      <path d={`M${lx} ${iy}V${base}H${lx + lw}`} className="ink s3" />
      <polyline points={pts} className="ink s2 bi-line" pathLength={1} />
    </>
  )
}

/* ---------- 底座 ---------- */

/* Kubernetes 圖示:Kubernetes by HashiCorp(github.com/hashicorp/design-system),
   取自 svgrepo.com/svg/448233,授權見 svgrepo.com/page/licensing/#Logo。原圖 16×16 */
const K8S_HEPT = "M4.5 14.569c.214.278.539.431.874.431h5.251c.335 0 .66-.165.875-.434l3.258-4.178c.214-.278.288-.633.214-.978l-1.165-5.207a1.128 1.128 0 00-.606-.777l-4.714-2.31A1.062 1.062 0 008.002 1c-.168 0-.335.038-.485.115l-4.715 2.32a1.129 1.129 0 00-.605.777L1.032 9.42c-.084.345 0 .7.214.978L4.5 14.568z"
const K8S_WHEEL = "M12.741 9.128c.098.002.196.01.293.024l.058.013.031.008a.308.308 0 01.26.371.306.306 0 01-.396.223h-.004l-.003-.001-.003-.002a1.58 1.58 0 00-.03-.006l-.05-.01a2.55 2.55 0 01-.274-.106 2.867 2.867 0 00-.533-.157.242.242 0 00-.171.064 4.656 4.656 0 00-.131-.023 3.971 3.971 0 01-1.764 2.212c.015.042.032.083.051.123a.239.239 0 00-.023.18c.074.17.165.332.271.484.06.078.114.16.164.244l.028.057.012.025a.306.306 0 01-.381.44.308.308 0 01-.172-.18l-.01-.02a1.57 1.57 0 01-.028-.058 2.546 2.546 0 01-.089-.28 2.837 2.837 0 00-.21-.512.242.242 0 00-.156-.095l-.03-.053-.035-.064a3.97 3.97 0 01-2.823-.007l-.07.125a.25.25 0 00-.132.064 2.13 2.13 0 00-.237.548 2.518 2.518 0 01-.088.28 1.196 1.196 0 01-.025.05l-.013.027v.001a.306.306 0 01-.421.173.308.308 0 01-.173-.314.306.306 0 01.041-.12l.014-.03.026-.052c.05-.085.104-.166.164-.244.108-.156.2-.322.277-.496a.302.302 0 00-.028-.173l.056-.133A3.972 3.972 0 014.22 9.532l-.134.023a.34.34 0 00-.176-.062 2.871 2.871 0 00-.533.156c-.09.04-.181.075-.274.105a1.017 1.017 0 01-.05.011l-.03.007H3.02l-.002.002h-.005a.308.308 0 01-.397-.349.306.306 0 01.261-.245l.005-.001h.002l.006-.002c.024-.006.054-.014.076-.018.097-.013.195-.021.293-.023.186-.013.37-.043.549-.09a.422.422 0 00.131-.133l.128-.037a3.938 3.938 0 01.625-2.752l-.098-.087a.338.338 0 00-.062-.176 2.854 2.854 0 00-.455-.319 2.557 2.557 0 01-.254-.148l-.048-.038-.015-.013-.004-.003a.323.323 0 01-.076-.45.295.295 0 01.244-.107.365.365 0 01.213.08l.022.017c.016.013.034.026.046.037.072.067.139.139.202.213.125.137.263.262.412.372.056.03.121.036.182.018l.11.078a3.938 3.938 0 012.552-1.224l.008-.129a.332.332 0 00.099-.158 2.844 2.844 0 00-.034-.553 2.56 2.56 0 01-.042-.29v-.082-.005A.306.306 0 018 2.82a.308.308 0 01.306.337v.087a2.529 2.529 0 01-.041.29 2.85 2.85 0 00-.035.553.242.242 0 00.1.153v.007l.007.129c.967.088 1.87.522 2.54 1.223l.116-.082a.34.34 0 00.186-.02c.149-.11.287-.236.412-.373.063-.075.13-.146.202-.213l.051-.04.017-.014a.307.307 0 11.381.477l-.024.02c-.015.012-.03.025-.043.034a2.537 2.537 0 01-.254.148 2.87 2.87 0 00-.455.32.241.241 0 00-.058.172l-.05.044-.058.053c.542.806.77 1.783.637 2.745l.123.036c.031.055.077.101.133.132.179.048.363.078.548.09zM7.291 5.24c.107-.024.216-.043.326-.056l-.09 1.6-.008.004a.268.268 0 01-.293.256.27.27 0 01-.135-.05l-.002.001-1.316-.93c.419-.41.945-.696 1.518-.825zm1.618 1.75l1.308-.924a3.182 3.182 0 00-1.833-.882l.09 1.598h.002a.268.268 0 00.294.256.27.27 0 00.135-.05l.004.002zm2.248 1.656L9.609 8.2l-.002-.006a.27.27 0 01-.185-.343.27.27 0 01.08-.12L9.5 7.73l1.195-1.067c.366.594.527 1.29.46 1.983zM9.096 9.5l.618 1.49a3.148 3.148 0 001.275-1.598l-1.593-.269-.002.003a.26.26 0 00-.166.023.27.27 0 00-.13.348l-.002.003zm-.385 1.905c-.573.13-1.17.1-1.727-.088l.777-1.4h.001a.27.27 0 01.475-.001h.006l.779 1.402a3.286 3.286 0 01-.311.087zm-2.418-.422l.611-1.474-.004-.006a.268.268 0 00-.297-.37L6.6 9.13l-1.579.267a3.16 3.16 0 001.272 1.586zm-.997-4.32l1.201 1.071-.001.007a.269.269 0 01-.106.462l-.001.005-1.54.443a3.134 3.134 0 01.447-1.988zm2.95 1.154h-.492l-.307.38.11.476.443.213.442-.212.11-.476-.306-.381z"

function K8sLogo({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 16})`} className="k8s-logo">
      <path d={K8S_HEPT} fill="var(--ink)" />
      <path d={K8S_WHEEL} fill="var(--paper)" fillRule="evenodd" />
    </g>
  )
}

export function K8sBand({ r, nodes, note = "" }: { r: R; nodes: number; note?: string }) {
  const { x, y, w, h } = r
  const cx = x + 22, cy = y + h / 2, size = 26
  const nx0 = x + 152, nw = Math.min(84, (w - 152 - (note ? 160 : 12)) / nodes - 8)
  return (
    <>
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <K8sLogo x={cx - size / 2} y={cy - size / 2} size={size} />
      <Txt x={x + 44} y={cy + 5}>Kubernetes</Txt>
      {Array.from({ length: nodes }, (_, i) => {
        const nx = nx0 + i * (nw + 8), ny = y + 7, nh = h - 14
        return (
          <g key={i}>
            <rect x={nx} y={ny} width={nw} height={nh} className={`ink s2 fw ${i === nodes - 1 ? "hid" : ""}`} />
            {[0, 1, 2].map((k) => (
              <g key={k}>
                <rect x={nx + 5 + k * ((nw - 10) / 3)} y={ny + 5} width={(nw - 10) / 3 - 4} height={nh - 10} className={`ink s3 ${i === nodes - 1 ? "hid" : ""}`} />
                <circle cx={nx + 5 + k * ((nw - 10) / 3) + 4} cy={ny + 9} r={1.3} className={i === nodes - 1 ? "ink s3" : "dot"} />
              </g>
            ))}
          </g>
        )
      })}
      {note && <Txt x={x + w - 10} y={cy + 4} c="m lab" a="end">{note}</Txt>}
    </>
  )
}

/* S3 圖示:取自 AWS Architecture Icons(Arch_Amazon-Simple-Storage-Service_64)的白色線稿,
   拿掉綠色底,改成墨色。原圖線稿範圍約 x 5~59、y 4~60(64×64 座標) */
const S3_GLYPH = "M52.8359,34.8926 L53.2199,32.1886 C56.7609,34.3096 56.8069,35.1856 56.8059132,35.2096 C56.7999,35.2146 56.1959,35.7186 52.8359,34.8926 L52.8359,34.8926 Z M50.8929,34.3526 C44.7729,32.5006 36.2499,28.5906 32.8009,26.9606 C32.8009,26.9466 32.8049,26.9336 32.8049,26.9196 C32.8049,25.5946 31.7269,24.5166 30.4009,24.5166 C29.0769,24.5166 27.9989,25.5946 27.9989,26.9196 C27.9989,28.2446 29.0769,29.3226 30.4009,29.3226 C30.9829,29.3226 31.5109,29.1056 31.9279,28.7606 C35.9859,30.6816 44.4429,34.5346 50.6079,36.3546 L48.1699,53.5606 C48.1629,53.6076 48.1599,53.6546 48.1599,53.7016 C48.1599,55.2166 41.4529,57.9996 30.4939,57.9996 C19.4189,57.9996 12.6409,55.2166 12.6409,53.7016 C12.6409,53.6556 12.6379,53.6106 12.6319,53.5656 L7.5379,16.3586 C11.9469,19.3936 21.4299,20.9996 30.4999,20.9996 C39.5559,20.9996 49.0229,19.3996 53.4409,16.3736 L50.8929,34.3526 Z M6.9999,12.4776 C7.0719,11.1616 14.6339,5.9996 30.4999,5.9996 C46.3639,5.9996 53.9269,11.1606 53.9999,12.4776 L53.9999,12.9266 C53.1299,15.8776 43.3299,18.9996 30.4999,18.9996 C17.6479,18.9996 7.8429,15.8676 6.9999,12.9126 L6.9999,12.4776 Z M55.9999,12.4996 C55.9999,9.0346 46.0659,3.9996 30.4999,3.9996 C14.9339,3.9996 4.9999,9.0346 4.9999,12.4996 L5.0939,13.2536 L10.6419,53.7776 C10.7749,58.3096 22.8609,59.9996 30.4939,59.9996 C39.9659,59.9996 50.0289,57.8216 50.1589,53.7806 L52.5549,36.8836 C53.8879,37.2026 54.9849,37.3656 55.8659,37.3656 C57.0489,37.3656 57.8489,37.0766 58.3339,36.4986 C58.7319,36.0246 58.8839,35.4506 58.7699,34.8396 C58.5109,33.4556 56.8679,31.9636 53.5219,30.0546 L55.8979,13.2926 L55.9999,12.4996 Z"

function S3Logo({ x, y, size }: { x: number; y: number; size: number }) {
  const k = size / 56
  return <path d={S3_GLYPH} transform={`translate(${x - 5 * k} ${y - 4 * k}) scale(${k})`} fill="var(--ink)" className="s3-logo" />
}

export function S3Band({ r, buckets }: { r: R; buckets: number }) {
  const { x, y, w, h } = r
  const cy = y + h / 2
  const b = (bx: number, by: number, bw: number, bh: number, k: number) => (
    <g key={k}>
      <path d={`M${bx} ${by}L${bx + bw * 0.12} ${by + bh}H${bx + bw * 0.88}L${bx + bw} ${by}`} className="ink s2 fw" />
      <ellipse cx={bx + bw / 2} cy={by} rx={bw / 2} ry={3.2} className="ink s2 fw" />
      <path d={`M${bx + bw * 0.2} ${by + bh * 0.45}h${bw * 0.6}M${bx + bw * 0.24} ${by + bh * 0.7}h${bw * 0.52}`} className="ink s3" />
    </g>
  )
  const bx0 = x + 248, bw = 30, bstep = Math.min(64, (w - 258) / buckets)
  return (
    <>
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <S3Logo x={x + 9} y={cy - 13} size={26} />
      <Txt x={x + 44} y={cy + 5}>S3-Compatible Storage</Txt>
      {Array.from({ length: buckets }, (_, i) => b(bx0 + i * bstep, cy - 8, bw, 18, i))}
    </>
  )
}

/** 工程圖的標題欄 */
export function TitleBlock({ r }: { r: R }) {
  const { x, y, w, h } = r
  const r1 = y + h * 0.58
  return (
    <>
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <path d={`M${x} ${r1}H${x + w}M${x + w * 0.55} ${r1}V${y + h}`} className="ink s3" />
      <Txt x={x + 12} y={y + h * 0.42} c="tb">PLASMA</Txt>
      <rect x={x + w - 18} y={y + 10} width={8} height={8} className="redfill" />
      <Txt x={x + 12} y={r1 + (y + h - r1) / 2 + 5} c="t2">Architecture</Txt>
      <Txt x={x + w * 0.55 + 12} y={r1 + (y + h - r1) / 2 + 4} c="m lab">REV 2026.12</Txt>
    </>
  )
}

/** 圖框:雙線外框 + 四邊分區刻度 */
export function Frame({ w, h, zx, zy }: { w: number; h: number; zx: number; zy: number }) {
  const o = 10, i = 22
  const ticks: string[] = []
  const labels: ReactNode[] = []
  for (let k = 1; k < zx; k++) {
    const tx = i + ((w - 2 * i) / zx) * k
    ticks.push(`M${tx} ${o}V${i}M${tx} ${h - o}V${h - i}`)
  }
  for (let k = 0; k < zx; k++) {
    const tx = i + ((w - 2 * i) / zx) * (k + 0.5)
    void tx
  }
  for (let k = 1; k < zy; k++) {
    const ty = i + ((h - 2 * i) / zy) * k
    ticks.push(`M${o} ${ty}H${i}M${w - o} ${ty}H${w - i}`)
  }
  for (let k = 0; k < zy; k++) {
    const ty = i + ((h - 2 * i) / zy) * (k + 0.5)
    const L = String.fromCharCode(65 + k)
    void ty; void L
  }
  return (
    <g className="frame">
      <rect x={o} y={o} width={w - 2 * o} height={h - 2 * o} className="ink s3" />
      <rect x={i} y={i} width={w - 2 * i} height={h - 2 * i} className="ink s1" />
      <path d={ticks.join("")} className="ink s3" />
      {labels}
    </g>
  )
}
