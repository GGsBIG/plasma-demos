import type { CSSProperties, ReactNode } from "react"
import { H, MW, W, mobileX, type Look, type NodeKind, type Put } from "../model"
import { NODES } from "../nodes"
import { PLASMA_LIFT, Platform, STACK_H, edgePath, sizeOf } from "./Iso"

/* 舞台:虛擬畫布上的等角小積木 + 曲線連線(光點沿線流動),依這一面出現的積木自動取景、縮放到可用區域。
   疊在上面的 DOM 物件(大腦、上傳視窗收進 Plasma 的位置…)透過 over(cam) 取得積木在舞台上的像素位置。 */

export interface Area { x: number; y: number; w: number; h: number }
export interface Cam {
  w: number
  h: number
  node: (id: string) => { x: number; y: number; top: number; bottom: number } | null
}

const pos = (p: Put, narrow: boolean) => (narrow ? { x: p.mx ?? mobileX(p.x), y: p.my ?? p.y } : { x: p.x, y: p.y })
const textW = (t: string, size: number) => [...t].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? size : size * 0.6), 0)

/** 手機:積木本體放大倍數(位置、文字不變) */
export const NODE_M = 1.1

/** 取景範圍:這一面會出現的所有畫面(含 later)的積木、名稱、徽章、小卡範圍取聯集,
 *  同一面裡徽章換字、積木變暗都不會讓鏡頭重新縮放(手機上會一直晃)。App 也用它算手機舞台要多高。 */
export function frameBounds(frames: Look[], narrow: boolean) {
  const name = narrow ? 40 : 26 // 名稱字級(虛擬畫布單位)
  const badge = narrow ? 30 : 19
  const NM = narrow ? NODE_M : 1
  const sz = (k: NodeKind) => { const r = sizeOf(k); return { a: r.a * NM, t: r.t * NM } }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const L of frames) for (const id of Object.keys(L.put)) {
    const p = L.put[id]
    const c = pos(p, narrow)
    const { a, t } = sz(NODES[id].kind)
    const lw = Math.max(textW(NODES[id].label, name), p.badge ? textW(p.badge.text, badge) + 40 : 0) / 2
    const half = Math.max(a + 6, lw + 10)
    const top = NODES[id].variant === "stack" ? c.y - ((PLASMA_LIFT + STACK_H) * 1.3 + sizeOf("plasma").a / 2) * NM - 20 : c.y - a / 2 - 62 * 1.3 * NM - (p.list ? 60 + p.list.lines.length * (narrow ? 44 : 30) : 0)
    const bottom = c.y + a / 2 + t + (NODES[id].label ? name * 1.4 : 0) + (p.badge ? badge * 2.2 : 0) + 14
    x0 = Math.min(x0, c.x - half); x1 = Math.max(x1, c.x + half)
    y0 = Math.min(y0, top); y1 = Math.max(y1, bottom)
  }
  if (x0 === Infinity) { x0 = 0; y0 = 0; x1 = narrow ? MW : W; y1 = H }
  const padL = Math.max(0, ...frames.map((L) => L.padL ?? 0))
  return { x0: x0 - padL, y0, x1, y1 }
}

export function IsoStage({ look, frame, area, w, h, narrow, paused, grow, over, inCam }: { look: Look; frame?: Look[]; area: Area; w: number; h: number; narrow: boolean; paused: boolean; grow?: string; over?: (cam: Cam) => ReactNode; inCam?: (c: { pt: (id: string) => { x: number; y: number } | null; path: (a: string, b: string) => string | null }) => ReactNode }) {
  const NM = narrow ? NODE_M : 1
  const sz = (k: NodeKind) => { const r = sizeOf(k); return { a: r.a * NM, t: r.t * NM } }
  const ids = Object.keys(look.put)
  const { x0, y0, x1, y1 } = frameBounds(frame?.length ? frame : [look], narrow)
  const s = Math.min(area.w / (x1 - x0), area.h / (y1 - y0), narrow ? 0.62 : 0.72)
  const tx = area.x + area.w / 2 - ((x0 + x1) / 2) * s
  const ty = area.y + area.h / 2 - ((y0 + y1) / 2) * s
  const cam: Cam = {
    w, h,
    node: (id) => {
      const p = look.put[id]
      if (!p) return null
      const c = pos(p, narrow)
      const { a, t } = sz(NODES[id].kind)
      const stack = NODES[id].variant === "stack"
      const lift = (stack ? (PLASMA_LIFT + STACK_H) * 1.3 + sizeOf("plasma").a / 2 - a / NM / 2 : NODES[id].kind === "plasma" ? 66 * 1.3 : NODES[id].kind === "kb" ? 50 * 1.3 * 1.5 * 0.9 : 30) * NM
      return { x: tx + c.x * s, y: ty + c.y * s, top: ty + (c.y - a / 2 - lift) * s, bottom: ty + (c.y + a / 2 + t) * s }
    },
  }
  const vpt = (id: string) => (look.put[id] ? pos(look.put[id], narrow) : null)
  const vpath = (a: string, b: string) => (look.put[a] && look.put[b] ? edgePath(pos(look.put[a], narrow), NODES[a].kind, pos(look.put[b], narrow), NODES[b].kind) : null)

  return (
    <div className={`iso${paused ? " paused" : ""}${narrow ? " m" : ""}`}>
      <div className="iso-cam" style={{ transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
        <svg className="iso-edges" width={narrow ? MW : W} height={H} aria-hidden>
          <defs>
            <radialGradient id="plasma-glow">
              <stop offset="0" stopColor="var(--iso-glow)" stopOpacity="var(--iso-glow-opacity)" />
              <stop offset="1" stopColor="var(--iso-glow)" stopOpacity="0" />
            </radialGradient>
          </defs>
          {look.edges.map((e, i) => {
            const a = look.put[e.from], b = look.put[e.to]
            if (!a || !b) return null
            const d = edgePath(pos(a, narrow), NODES[e.from].kind, pos(b, narrow), NODES[e.to].kind)
            return (
              <g key={`${e.from}>${e.to}`} className={`edge e-${e.state}`} style={{ "--i": i } as CSSProperties}>
                <path className="e-line" d={d} />
                {(e.state === "overload" || e.state === "isolated" || e.state === "normal") && <path className="e-dots" d={d} />}
              </g>
            )
          })}
        </svg>
        {ids.map((id) => {
          const n = NODES[id]
          const p = look.put[id]
          const c = pos(p, narrow)
          const { a, t } = sz(n.kind)
          return (
            <div key={id} className={`inode k-${n.kind}${p.dim ? " dim" : ""}${id === grow ? " grow" : ""}`} style={{ transform: `translate(${c.x}px, ${c.y}px)` }}>
              <div className="inode-in">
                {NM === 1 ? <Platform kind={n.kind} hot={p.hot} variant={n.variant} /> : <div className="inode-big" style={{ "--nm": NM } as CSSProperties}><Platform kind={n.kind} hot={p.hot} variant={n.variant} /></div>}
                {p.list && (
                  <div className={`ilist t-${p.list.tone}`} style={{ bottom: a / 2 + 62 * 1.3 * NM + 8 }}>
                    <b>{p.list.title}</b>
                    {p.list.lines.map((l, i) => <span key={l} style={{ animationDelay: `${0.5 + i * 0.25}s` }}>{l}</span>)}
                  </div>
                )}
                <div className="ilabel" style={{ top: a / 2 + t + 10 }}>
                  {n.label && <span className="iname">{n.label}</span>}
                  {p.badge && <span key={p.badge.text} className={`ibadge t-${p.badge.tone}`}><i />{p.badge.text}</span>}
                </div>
              </div>
            </div>
          )
        })}
        {inCam?.({ pt: vpt, path: vpath })}
      </div>
      {over?.(cam)}
    </div>
  )
}
