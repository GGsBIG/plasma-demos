import { useCallback, useEffect, useMemo, useState } from "react"
import { desktop, mobile, type Layout, type Node } from "./layouts"
import { buildWires, type Ph } from "./wires"
import logo from "./assets/brobridge-logo.webp"

const HOME = { href: "../#k8s", label: "回到 Demo 首頁" }

const PHASES: { k: Ph; t: string }[] = [
  { k: "route", t: "請求怎麼進來" },
  { k: "scale", t: "流量暴增，自動擴充" },
  { k: "heal", t: "掛了自動補回" },
  { k: "deploy", t: "新版上線不停機" },
  { k: "ops", t: "統一監控與維運" },
]
/** 線條畫完之後才加上箭頭 */
const BUILD_MS = 5200

function useNarrow() {
  const q = "(max-width: 760px)"
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setM(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return m
}

export function App() {
  const narrow = useNarrow()
  const layout = useMemo(() => (narrow ? mobile() : desktop()), [narrow])
  // -1 = 完整架構(全部黑線);0~4 = 只突顯該流程,其他淡成灰白。不自動輪播,由使用者切換
  const [phase, setPhase] = useState(-1)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), BUILD_MS)
    return () => window.clearTimeout(t)
  }, [])

  // 再點一次目前的流程 = 回到完整架構
  const go = useCallback((i: number) => setPhase((cur) => (cur === i ? -1 : i)), [])

  // 方向鍵切換流程,Esc 回到完整架構(簡報時用)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setPhase((c) => (c + 1) % PHASES.length)
      if (e.key === "ArrowLeft") setPhase((c) => (c <= 0 ? PHASES.length - 1 : c - 1))
      if (e.key === "Escape") setPhase(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <div className="app">
      <header className="top">
        <a href={HOME.href} target="_top" aria-label={HOME.label}><img src={logo} alt="Brobridge" className="top-logo" /></a>
        <span className="top-title">為什麼需要 Kubernetes</span>
      </header>
      <main className="stage">
        <Diagram key={narrow ? "m" : "d"} layout={layout} phase={phase} ready={ready} />
      </main>
      <nav className="phases" aria-label="Kubernetes 流程">
        <div className="now" aria-live="polite">{phase >= 0 ? PHASES[phase].t : "完整架構"}</div>
        <button type="button" className="all" aria-pressed={phase < 0} onClick={() => setPhase(-1)}>
          <span className="track" aria-hidden="true" />
          <span className="num">00</span>
          <span className="lbl">完整架構</span>
          <span className="short">總覽</span>
        </button>
        {PHASES.map((p, i) => (
          <button key={p.k} type="button" aria-pressed={i === phase} onClick={() => go(i)}>
            <span className="track" aria-hidden="true" />
            <span className="num">{String(i + 1).padStart(2, "0")}</span>
            <span className="lbl">{p.t}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

function Diagram({ layout, phase, ready }: { layout: Layout; phase: number; ready: boolean }) {
  const { built, dots } = useMemo(() => buildWires(layout.wires, layout.proj), [layout])
  const [hover, setHover] = useState<string | null>(null)
  const ph = phase >= 0 ? PHASES[phase].k : "none"
  const focus = phase >= 0
  const seqN = layout.seq.length

  const renderNode = (nd: Node) => {
    const at = Math.max(0, layout.seq.indexOf(nd.id))
    const cls = [
      "node", `nd-${nd.id}`,
      ...nd.ph.map((p) => `on-${p}`),
      ...(nd.lit ?? nd.ph).map((p) => `lit-${p}`),
      nd.ctx ? "ctx" : "",
      focus && !nd.fixed && !nd.ph.includes(ph as Ph) ? "dim" : "",
    ].join(" ")
    return (
      <g key={nd.id} className={cls} style={{ animationDelay: `${0.15 + (at / seqN) * 3.2}s` }}
        onPointerEnter={() => setHover(nd.id)} onPointerLeave={() => setHover(null)}>
        {nd.el}
      </g>
    )
  }
  // 等角版:底板先畫、接線畫在地面上、方塊最後畫(方塊會蓋住被擋住的那段線)
  const iso = !!layout.proj
  const under = iso ? layout.nodes.filter((n) => n.under) : []
  const back = iso ? layout.nodes.filter((n) => n.back) : []
  const over = iso ? layout.nodes.filter((n) => !n.under && !n.back) : layout.nodes

  return (
    <svg className={`dg ${iso ? "iso" : "flat"} ph-${ph}${focus ? " focus" : ""}`} viewBox={`0 0 ${layout.w} ${layout.h}`} role="img"
      aria-label="Kubernetes 架構:使用者的請求經 Ingress、Service 分到三台 Node 上的 Pod;Control Plane 負責排程、擴充與自動修復;開發端由 Git、CI/CD、Registry 交付新版;監控台收集各 Node 的指標與日誌;底下是儲存與伺服器"
      preserveAspectRatio="xMidYMin meet">
      <defs>
        <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" className="grid-minor" />
        </pattern>
        <pattern id="grid5" width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="url(#grid)" />
          <path d="M50 0H0V50" className="grid-major" />
        </pattern>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
          <path d="M1 1L9 5L1 9" className="arrhead" />
        </marker>
      </defs>
      <rect x={iso ? 22 : 0} y={iso ? 22 : 0} width={layout.w - (iso ? 44 : 0)} height={layout.h - (iso ? 44 : 0)} fill="url(#grid5)" />
      {layout.frame}

      {under.map(renderNode)}

      <g className="wires">
        {built.map((w, i) => w.layer === "mid" ? null : renderWire(w, i))}
        {dots.map(renderDot)}
      </g>
      {back.map(renderNode)}
      <g className="wires">
        {built.map((w, i) => w.layer === "mid" ? renderWire(w, i) : null)}
      </g>

      {over.map(renderNode)}
    </svg>
  )

  function renderWire(w: (typeof built)[number], i: number) {
    const cls = ["wire", ...w.ph.map((p) => `w-${p}`), hover && w.n.includes(hover) ? "hl" : "", focus && !w.ph.includes(ph as Ph) ? "dim" : ""].join(" ")
    const delay = { animationDelay: `${2.6 + (i / built.length) * 2}s` }
    return (
      <g key={w.id} className={cls}>
        <path d={w.d} className="base" pathLength={1} style={delay} markerEnd={w.arrow && ready ? "url(#arr)" : undefined} />
        <path d={w.d} className="flow" />
        {w.labels.map((l) => (
          <text key={l.text} x={l.x} y={l.y} className="m lab wl" textAnchor={l.anchor} style={delay}>{l.text}</text>
        ))}
      </g>
    )
  }

  function renderDot(d: (typeof dots)[number], i: number) {
    return <circle key={i} cx={d.p[0]} cy={d.p[1]} r={2.6} className={`jdot${focus && !d.ph.includes(ph as Ph) ? " dim" : ""}`} style={{ animationDelay: "4.4s" }} />
  }
}
