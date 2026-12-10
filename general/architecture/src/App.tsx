import { useCallback, useEffect, useMemo, useState } from "react"
import { desktop, mobile, type Layout } from "./layouts"
import { buildWires, type Ph } from "./wires"
import logo from "./assets/brobridge-logo.webp"

const HOME = { href: "../#architecture", label: "回到 Demo 首頁" }

const PHASES: { k: Ph; t: string }[] = [
  { k: "connect", t: "唯讀連線串接資料源" },
  { k: "cdc", t: "Batch / CDC 取得資料" },
  { k: "docs", t: "文件整理成知識圖譜" },
  { k: "ask", t: "透過 MCP 串接 Agent" },
  { k: "share", t: "資料發布給各方取用" },
]
/** 線條畫完之後才加上箭頭 */
const BUILD_MS = 5200
/** AI 提問:問題往內、答案往回,來回切換的間隔 */
const HALF_MS = 2400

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
  const [half, setHalf] = useState(0)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), BUILD_MS)
    return () => window.clearTimeout(t)
  }, [])

  // 再點一次目前的流程 = 回到完整架構
  const go = useCallback((i: number) => { setPhase((cur) => (cur === i ? -1 : i)); setHalf(0) }, [])

  useEffect(() => {
    if (PHASES[phase]?.k !== "ask") return
    const t = window.setInterval(() => setHalf((h) => 1 - h), HALF_MS)
    return () => window.clearInterval(t)
  }, [phase])

  // 方向鍵切換流程,Esc 回到完整架構(簡報時用)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { setPhase((c) => (c + 1) % PHASES.length); setHalf(0) }
      if (e.key === "ArrowLeft") { setPhase((c) => (c <= 0 ? PHASES.length - 1 : c - 1)); setHalf(0) }
      if (e.key === "Escape") setPhase(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <div className="app">
      <header className="top">
        <a href={HOME.href} target="_top" aria-label={HOME.label}><img src={logo} alt="Brobridge" className="top-logo" /></a>
        <span className="top-title">Plasma 架構概覽</span>
      </header>
      <main className="stage">
        <Diagram key={narrow ? "m" : "d"} layout={layout} phase={phase} half={half} ready={ready} />
      </main>
      <nav className="phases" aria-label="資料流程">
        <div className="now" aria-live="polite">{phase >= 0 ? PHASES[phase].t : "完整架構"}</div>
        <button type="button" className="all" aria-pressed={phase < 0} onClick={() => { setPhase(-1); setHalf(0) }}>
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

function Diagram({ layout, phase, half, ready }: { layout: Layout; phase: number; half: number; ready: boolean }) {
  const { built, dots } = useMemo(() => buildWires(layout.wires), [layout])
  const [hover, setHover] = useState<string | null>(null)
  const ph = phase >= 0 ? PHASES[phase].k : "none"
  const focus = phase >= 0
  const n = layout.nodes.length
  return (
    <svg className={`dg ph-${ph} h${half}${focus ? " focus" : ""}`} viewBox={`0 0 ${layout.w} ${layout.h}`} role="img"
      aria-label="Plasma 架構:資料庫與文件從左邊接入,平台內有工作區、查詢引擎、Iceberg 資料表、知識庫與資料目錄,右邊是 AI Agent、BI、其他工作區與目標資料庫,底下是 Kubernetes 與 S3 儲存"
      preserveAspectRatio="xMidYMin meet">
      <defs>
        <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" className="hatchline" />
        </pattern>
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
      <rect x={22} y={22} width={layout.w - 44} height={layout.h - 44} fill="url(#grid5)" />
      {layout.frame}

      {layout.nodes.map((nd, i) => (
        <g key={nd.id} className={`node ${nd.ph.map((p) => `on-${p}`).join(" ")}${nd.ctx ? " ctx" : ""}${focus && !nd.fixed && !nd.ph.includes(ph as Ph) ? " dim" : ""}`}
          style={{ animationDelay: `${0.15 + (i / n) * 3.2}s` }}
          onPointerEnter={() => setHover(nd.id)} onPointerLeave={() => setHover(null)}>
          {nd.el}
        </g>
      ))}

      <g className="wires">
        {built.map((w, i) => {
          const cls = ["wire", ...w.ph.map((p) => `w-${p}`), hover && w.n.includes(hover) ? "hl" : "", focus && !w.ph.includes(ph as Ph) ? "dim" : ""].join(" ")
          const delay = { animationDelay: `${2.6 + (i / built.length) * 2}s` }
          return (
            <g key={w.id} className={cls}>
              {w.kind === "cdc" ? (
                <>
                  <path d={w.d} className="base cdc-o" pathLength={1} style={delay} markerEnd={w.arrow && ready ? "url(#arr)" : undefined} />
                  <path d={w.d} className="cdc-i" style={delay} />
                </>
              ) : (
                <path d={w.d} className="base" pathLength={1} style={delay} markerEnd={w.arrow && ready ? "url(#arr)" : undefined} />
              )}
              <path d={w.d} className="flow" />
              {(Array.isArray(w.label) ? w.label : w.label ? [w.label] : []).map((l) => (
                <text key={l.text} x={l.x} y={l.y} className="m lab wl" textAnchor={l.anchor ?? "start"} style={delay}>{l.text}</text>
              ))}
            </g>
          )
        })}
        {dots.map((d, i) => (
          <circle key={i} cx={d.p[0]} cy={d.p[1]} r={2.6} className={`jdot${focus && !d.ph.includes(ph as Ph) ? " dim" : ""}`} style={{ animationDelay: "4.4s" }} />
        ))}
      </g>
    </svg>
  )
}
