// 桌機版:等角(30°)線框。元件都用「地面座標」(x 往右下、y 往左下、z 往上)寫,最後一步才投影到畫面。
// 只畫看得到的三個面(白色填滿 + 墨線),右前面加平行細線當陰影排線;文字一律正立。
// 接線畫在地面上、在方塊之前畫,所以方塊會自然蓋住被擋住的那一段。
import type { ReactNode } from "react"
import { HelmGlyph, Txt, vars } from "./base"
import type { P } from "./wires"

const C = Math.cos(Math.PI / 6)
export const VIEW = { s: 1, o: [580, 46] as P }
export const pj = (x: number, y: number, z = 0): P => [VIEW.o[0] + (x - y) * C * VIEW.s, VIEW.o[1] + (x + y) * 0.5 * VIEW.s - z * VIEW.s]

const f = (n: number) => Math.round(n * 10) / 10
const poly = (ps: P[]) => ps.map((p) => `${f(p[0])},${f(p[1])}`).join(" ")
const line = (ps: P[]) => "M" + ps.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")
/** 在高度 z 的水平面上的一組點 */
const flat = (ps: [number, number][], z: number) => ps.map(([x, y]) => pj(x, y, z))
const rectAt = (x: number, y: number, w: number, d: number, z: number) => flat([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], z)

/* ---------- 基本形 ---------- */

type Bx = { x: number; y: number; z?: number; w: number; d: number; h: number }

export function IsoBox({ x, y, z = 0, w, d, h, hatch = false, cls = "", children }: Bx & { hatch?: boolean; cls?: string; children?: ReactNode }) {
  const T = rectAt(x, y, w, d, z + h)
  const B1 = pj(x + w, y, z), B2 = pj(x + w, y + d, z), B3 = pj(x, y + d, z)
  const step = 7
  const hatchD = hatch
    ? Array.from({ length: Math.floor((d - 4) / step) }, (_, i) => line([pj(x + w, y + 4 + i * step, z + 1), pj(x + w, y + 4 + i * step, z + h - 1)])).join("")
    : ""
  return (
    <g className={`isobox ${cls}`}>
      <polygon points={poly([T[3], T[2], B2, B3])} className="ink s1 fw face" />
      <polygon points={poly([T[2], T[1], B1, B2])} className="ink s1 fw face" />
      {hatch && <path d={hatchD} className="ink s3 hatch" />}
      <polygon points={poly(T)} className="ink s1 fw face" />
      {children}
    </g>
  )
}

/** 圓柱:地面半徑 r 的圓投影後是軸對齊的橢圓 */
export function IsoCyl({ cx, cy, z, r, h }: { cx: number; cy: number; z: number; r: number; h: number }) {
  const rx = r * 1.2247 * VIEW.s, ry = r * 0.7071 * VIEW.s
  const [tx, ty] = pj(cx, cy, z + h)
  const by = ty + h * VIEW.s
  const mid = ty + (h * VIEW.s) / 2
  return (
    <g className="cyl">
      <path d={`M${f(tx - rx)} ${f(ty)}V${f(by)}A${f(rx)} ${f(ry)} 0 0 0 ${f(tx + rx)} ${f(by)}V${f(ty)}Z`} className="ink s1 fw face" />
      <path d={`M${f(tx - rx)} ${f(mid)}A${f(rx)} ${f(ry)} 0 0 0 ${f(tx + rx)} ${f(mid)}`} className="ink s3" />
      <ellipse cx={f(tx)} cy={f(ty)} rx={f(rx)} ry={f(ry)} className="ink s1 fw face" />
      <ellipse cx={f(tx)} cy={f(ty)} rx={f(rx * 0.5)} ry={f(ry * 0.5)} className="ink s3" />
    </g>
  )
}

/** 粗估文字寬度(放標題左邊的小方塊用) */
const textW = (s: string, size: number) => [...s].reduce((a, ch) => a + (/[　-鿿]/.test(ch) ? 1 : ch === " " ? 0.3 : /[A-Z]/.test(ch) ? 0.66 : 0.55), 0) * size

/** 元件名稱:左邊一格小方塊(流程進行時轉紅)+ 正立的文字 */
export function Name({ at, text, a = "middle", c = "t", dx = 0, dy = 0 }: { at: P; text: string; a?: "start" | "middle" | "end"; c?: string; dx?: number; dy?: number }) {
  const size = c.includes("t2") ? 13.5 : 15
  const w = textW(text, size) + 13
  const x0 = at[0] + dx - (a === "middle" ? w / 2 : a === "end" ? w : 0)
  const y = at[1] + dy
  return (
    <g className="name">
      <rect x={f(x0)} y={f(y - 9)} width={7} height={7} className="mark" />
      <Txt x={f(x0 + 13)} y={f(y)} c={c}>{text}</Txt>
    </g>
  )
}

/* ---------- Pod ---------- */

const PW = 40, PH = 22

/** reg = 平常就在的 Pod;extra = 擴充時才長出來;crash = 會掛掉的那一個;respawn = 自動補上的那一個 */
export function Pod({ x, y, z, kind, i = 0, k = 0 }: { x: number; y: number; z: number; kind: string; i?: number; k?: number }) {
  const [cx, cy] = pj(x + PW / 2, y + PW / 2, z + PH)
  const X = flat([[x + 10, y + 10], [x + 30, y + 30]], z + PH), X2 = flat([[x + 30, y + 10], [x + 10, y + 30]], z + PH)
  return (
    <g className={`pod ${kind}`} style={vars({ i, k })}>
      <IsoBox x={x} y={y} z={z} w={PW} d={PW} h={PH} />
      <text x={f(cx)} y={f(cy + 3)} className="m ver v1" textAnchor="middle">v1</text>
      <text x={f(cx)} y={f(cy + 3)} className="m ver v2" textAnchor="middle">v2</text>
      {kind.includes("crash") && <path d={line(X) + line(X2)} className="xmark" />}
    </g>
  )
}

/* ---------- Worker Node:底座 + 6 個 Pod 位置(2 欄 × 3 列) ---------- */

export const NODE = { y: 150, w: 160, d: 250, h: 28 }
const SLOTS: [number, number][] = [[24, 22], [96, 22], [24, 86], [96, 86], [24, 150], [96, 150]]

export function IsoNode({ x0, n, kinds, i0, k0 }: { x0: number; n: number; kinds: string[]; i0: number; k0: number }) {
  const z = NODE.h
  // 由後往前畫(x + y 小的先畫)
  const order = SLOTS.map((s, idx) => ({ s, idx })).sort((a, b) => a.s[0] + a.s[1] - (b.s[0] + b.s[1]))
  let ri = i0, ei = k0
  const idxOf: { i: number; k: number }[] = kinds.map((kd) => ({ i: kd.includes("reg") ? ri++ : 0, k: kd === "extra" ? ei++ : 0 }))
  const ticks = Array.from({ length: 9 }, (_, i) => line([pj(x0 + 14 + i * 16, NODE.y + NODE.d, z - 2), pj(x0 + 14 + i * 16, NODE.y + NODE.d, z - 7)])).join("")
  return (
    <>
      <IsoBox x={x0} y={NODE.y} w={NODE.w} d={NODE.d} h={NODE.h} hatch />
      <path d={ticks} className="ink s3" />
      {SLOTS.map(([sx, sy], idx) => <polygon key={`s${idx}`} points={poly(rectAt(x0 + sx, NODE.y + sy, PW, PW, z))} className="ink s3 hid slot" />)}
      {order.map(({ s: [sx, sy], idx }) => kinds[idx] !== "empty" && (
        <Pod key={idx} x={x0 + sx} y={NODE.y + sy} z={z} kind={kinds[idx]} i={idxOf[idx].i} k={idxOf[idx].k} />
      ))}
      <Name at={pj(x0 + 14, NODE.y + NODE.d - 12, z)} text={`Node ${n}`} a="start" dy={4} />
    </>
  )
}

/* ---------- Control Plane:一塊底板 + 四個方塊 + Cluster State 圓柱 ---------- */

export const CP = { x: 340, y: 20, w: 540, d: 90, h: 12 }
const CP_SUBS: { name: string; lit: string }[] = [
  { name: "API Server", lit: "lit-deploy lit-ops" },
  { name: "Scheduler", lit: "lit-heal lit-scale" },
  { name: "Controller", lit: "lit-heal lit-deploy" },
  { name: "Autoscaler", lit: "lit-scale" },
  { name: "Cluster State", lit: "lit-heal lit-deploy" },
]

export function IsoControlPlane() {
  const sh = 26, sz = CP.h, sy = CP.y + 12, sd = 66
  return (
    <>
      <IsoBox x={CP.x} y={CP.y} w={CP.w} d={CP.d} h={CP.h} hatch />
      {CP_SUBS.map((s, i) => {
        const sx = CP.x + 12 + i * 106
        const isState = i === 4
        const cx = sx + 47, cy = sy + sd / 2
        return (
          <g key={s.name} className={`sub ${s.lit}`}>
            {isState ? <IsoCyl cx={cx} cy={cy} z={sz} r={30} h={sh} /> : (
              <IsoBox x={sx} y={sy} z={sz} w={94} d={sd} h={sh} hatch>
                <path d={line(flat([[sx + 12, sy + sd - 12], [sx + 40, sy + sd - 12]], sz + sh)) + line(flat([[sx + 12, sy + sd - 20], [sx + 30, sy + sd - 20]], sz + sh))} className="ink s3" />
              </IsoBox>
            )}
            <Name at={pj(cx, cy, sz + sh)} text={s.name} c="t2" dy={isState ? 5 : -2} />
          </g>
        )
      })}
      <Name at={pj(CP.x, CP.y, CP.h)} text="Control Plane" a="end" dx={-14} dy={4} />
    </>
  )
}

/* ---------- 入口 ---------- */

export function IsoIngress() {
  const x = 40, y = 300, w = 110, d = 100, h = 34
  const chev = [0, 1].map((k) => line(flat([[x + 30 + k * 26, y + 28], [x + 52 + k * 26, y + 50], [x + 30 + k * 26, y + 72]], h))).join("")
  return (
    <>
      <IsoBox x={x} y={y} w={w} d={d} h={h} hatch>
        <path d={chev} className="ink s2 glyph" />
      </IsoBox>
      <Name at={pj(x, y, h)} text="Ingress" a="start" dx={10} dy={-10} />
    </>
  )
}

export function IsoService() {
  const x = 190, y = 300, w = 100, d = 100, h = 26
  const src = pj(x + 26, y + 50, h)
  const outs = [22, 50, 78].map((dy) => pj(x + 76, y + dy, h))
  return (
    <>
      <IsoBox x={x} y={y} w={w} d={d} h={h} hatch>
        <path d={outs.map((o) => line([src, o])).join("")} className="ink s3 glyph" />
        <circle cx={f(src[0])} cy={f(src[1])} r={3.2} className="ink s2 fw glyph" />
        {outs.map((o, i) => <circle key={i} cx={f(o[0])} cy={f(o[1])} r={2.6} className="ink s2 fw glyph" />)}
      </IsoBox>
      <Name at={pj(x, y, h)} text="Service" a="start" dx={10} dy={-10} />
    </>
  )
}

export function IsoClients() {
  const x = 40, y = 500, w = 110, d = 60
  return (
    <>
      <IsoBox x={x} y={y} w={w} d={d} h={4} />
      {[0, 1, 2].map((k) => {
        const px = x + 10 + k * 34, py = y + 22, pw = 26, ph = k === 1 ? 46 : 38
        const scr = [10, 18, 26].map((zz) => line([pj(px + 4, py + 5, 4 + ph - zz), pj(px + 4 + (k === 1 ? 16 : 12), py + 5, 4 + ph - zz)])).join("")
        return (
          <IsoBox key={k} x={px} y={py} z={4} w={pw} d={5} h={ph}>
            <path d={scr} className="ink s3" />
          </IsoBox>
        )
      })}
      <Name at={pj(x, y, 4)} text="Clients" a="end" dx={-12} dy={-14} />
    </>
  )
}

/* ---------- 開發流程:Git → CI/CD → Registry ---------- */

export const PIPE = { y: -200, d: 80 }

export function IsoGit() {
  const x = 700, y = PIPE.y, w = 110, d = PIPE.d, h = 30
  const m = y + 50
  const main = line(flat([[x + 16, m], [x + 94, m]], h))
  const br = line(flat([[x + 34, m], [x + 52, m - 24], [x + 94, m - 24]], h))
  const dots = flat([[x + 16, m], [x + 34, m], [x + 72, m], [x + 94, m], [x + 74, m - 24]], h)
  return (
    <>
      <IsoBox x={x} y={y} w={w} d={d} h={h} hatch>
        <path d={main + br} className="ink s2 glyph" />
        {dots.map((p, i) => <circle key={i} cx={f(p[0])} cy={f(p[1])} r={2.6} className="ink s2 fw glyph" />)}
      </IsoBox>
      <Name at={pj(x, y, h)} text="Git Repo" dy={-14} />
    </>
  )
}

export function IsoCI() {
  const x = 520, y = PIPE.y, w = 110, d = PIPE.d, h = 30
  const steps = [0, 1, 2].map((k) => poly(rectAt(x + 14 + k * 32, y + 28, 18, 18, h)))
  const arrows = [0, 1].map((k) => line(flat([[x + 34 + k * 32, y + 37], [x + 44 + k * 32, y + 37]], h))).join("")
  return (
    <>
      <IsoBox x={x} y={y} w={w} d={d} h={h} hatch>
        {steps.map((s, i) => <polygon key={i} points={s} className="ink s2 fw glyph step" style={vars({ i })} />)}
        <path d={arrows} className="ink s3" />
      </IsoBox>
      <Name at={pj(x, y, h)} text="CI/CD" dy={-14} />
    </>
  )
}

export function IsoRegistry() {
  const x = 340, y = PIPE.y, w = 110, d = PIPE.d
  return (
    <>
      {[0, 1, 2].map((k) => <IsoBox key={k} x={x} y={y} z={k * 14} w={w} d={d} h={10} hatch cls={`layer l${k}`} />)}
      <Name at={pj(x, y, 38)} text="Registry" dy={-14} />
    </>
  )
}

/* ---------- 監控台:桌面 + 一面朝 +x 的螢幕 ---------- */

/** 監控跑在 Cluster 裡,放在底板左後方 */
export const MON = { x: 24, y: 150, w: 92, d: 96 }

export function IsoMonitor() {
  const x = MON.x, y = MON.y, w = MON.w, d = MON.d
  const sx = x + 4, sy = y + 8, sw = 10, sd = 80, sz = 12, sh = 70
  const fx = sx + sw
  const vals = [0.35, 0.55, 0.42, 0.7, 0.5, 0.82, 0.62]
  const chart = vals.map((v, i) => pj(fx, sy + 8 + i * 10.8, sz + 38 + v * 24))
  const axis = line([pj(fx, sy + 6, sz + 64), pj(fx, sy + 6, sz + 36), pj(fx, sy + 76, sz + 36)])
  const logs = [0.8, 0.55, 0.7, 0.4].map((k, i) => ({ d: line([pj(fx, sy + 8, sz + 28 - i * 6), pj(fx, sy + 8 + 64 * k, sz + 28 - i * 6)]), i }))
  return (
    <>
      <IsoBox x={x} y={y} w={w} d={d} h={sz} hatch />
      <IsoBox x={sx} y={sy} z={sz} w={sw} d={sd} h={sh}>
        <path d={axis} className="ink s3" />
        <polyline points={poly(chart)} className="ink s2 chart" pathLength={1} />
        {logs.map((l) => <path key={l.i} d={l.d} className="ink s3 logl" pathLength={1} style={vars({ i: l.i })} />)}
        <polygon points={poly([pj(fx, sy + 70, sz + 66), pj(fx, sy + 75, sz + 58), pj(fx, sy + 65, sz + 58)])} className="ink s2 fw alert" />
      </IsoBox>
      <Name at={pj(sx, sy, sz + sh)} text="Monitoring" a="start" dx={12} dy={-6} />
    </>
  )
}

/* ---------- Cluster 底板與底下兩層 ---------- */

export const DECK = { w: 900, d: 470, h: 22 }

/** 板子的說明:在左前面點一個點,引線往下拉到左下的空白處,名稱放在引線左邊 */
function Callout({ px, z, to, text }: { px: number; z: number; to: number; text: string }) {
  const [x, y] = pj(px, DECK.d, z)
  return (
    <>
      <circle cx={f(x)} cy={f(y)} r={2.2} className="dot" />
      <path d={`M${f(x)} ${f(y)}V${to}H${f(x - 10)}`} className="ink s3 leader" />
      <Name at={[x, to]} text={text} a="end" dx={-16} dy={5} />
    </>
  )
}

export function IsoDeck() {
  const z = 0
  const ticks = Array.from({ length: 29 }, (_, i) => line([pj(15 + i * 30, DECK.d, z - 1), pj(15 + i * 30, DECK.d, z - (i % 5 === 0 ? 9 : 5))])).join("")
  const ticks2 = Array.from({ length: 15 }, (_, i) => line([pj(DECK.w, 15 + i * 30, z - 1), pj(DECK.w, 15 + i * 30, z - (i % 5 === 0 ? 9 : 5))])).join("")
  const hc: [number, number] = [250, 150]
  const hept = (r: number) => Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 - Math.PI / 4
    return pj(hc[0] + Math.cos(a) * r, hc[1] + Math.sin(a) * r, z)
  })
  const c = pj(hc[0], hc[1], z)
  return (
    <>
      <IsoBox x={0} y={0} z={-DECK.h} w={DECK.w} d={DECK.d} h={DECK.h} />
      <path d={ticks + ticks2} className="ink s3" />
      <polygon points={poly(rectAt(14, 14, DECK.w - 28, DECK.d - 28, z))} className="ink s3 hid" />
      <HelmGlyph c={c} outer={hept(36)} inner={hept(12)} />
      <Callout px={500} z={-DECK.h / 2} to={752} text="Kubernetes Cluster" />
    </>
  )
}

export function IsoLayer({ z, h, text, kind, px, to }: { z: number; h: number; text: string; kind: "storage" | "servers"; px: number; to: number }) {
  // 上一層與這一層之間的支柱(三個看得到的角)
  const posts = [[0, DECK.d], [DECK.w, DECK.d], [DECK.w, 0]].map(([x, y]) => line([pj(x, y, z + h), pj(x, y, z + h + 28)])).join("")
  const marks = kind === "storage"
    ? Array.from({ length: 8 }, (_, i) => line([pj(60 + i * 100, DECK.d, z + 5), pj(100 + i * 100, DECK.d, z + 5)])).join("")
    : Array.from({ length: 22 }, (_, i) => line([pj(30 + i * 40, DECK.d, z + 4), pj(30 + i * 40, DECK.d, z + h - 4)])).join("")
  return (
    <>
      <path d={posts} className="ink s3 hid" />
      <IsoBox x={0} y={0} z={z} w={DECK.w} d={DECK.d} h={h} hatch />
      <path d={marks} className="ink s3" />
      <Callout px={px} z={z + h / 2} to={to} text={text} />
    </>
  )
}
