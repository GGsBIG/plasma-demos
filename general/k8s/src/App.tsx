import { useEffect, useMemo, useState } from "react"
import { SCENES, type Layout } from "./scenes"
import { buildWires } from "./wires"
import logo from "./assets/brobridge-logo.webp"

const HOME = { href: "../#k8s", label: "回到 Demo 首頁" }
/** 一拍多長:場景裡的數字、Pod 狀態每一拍更新一次 */
const TICK_MS = 700
/** 線條畫完之後才加上箭頭 */
const BUILD_MS = 1900

function useMedia(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setM(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [q])
  return m
}

export function App() {
  const narrow = useMedia("(max-width: 760px)")
  const still = useMedia("(prefers-reduced-motion: reduce)")
  // 0 = 完整架構;1~5 = 各流程的場景。不自動輪播,由使用者切換
  const [scene, setScene] = useState(0)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setTick(0)
    if (still || scene === 0) return
    const id = window.setInterval(() => setTick((n) => n + 1), TICK_MS)
    return () => window.clearInterval(id)
  }, [scene, still])

  // 方向鍵切換場景,Esc 回到完整架構(簡報時用)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setScene((c) => (c + 1) % SCENES.length)
      if (e.key === "ArrowLeft") setScene((c) => (c - 1 + SCENES.length) % SCENES.length)
      if (e.key === "Escape") setScene(0)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const sc = SCENES[scene]
  const t = still ? sc.still : tick
  const layout = useMemo(() => (narrow ? sc.m(t) : sc.d(t)), [sc, narrow, t])

  return (
    <div className="app">
      <header className="top">
        <a href={HOME.href} target="_top" aria-label={HOME.label}><img src={logo} alt="Brobridge" className="top-logo" /></a>
        <span className="top-title">為什麼需要 Kubernetes</span>
      </header>
      <main className="stage">
        <Diagram key={`${scene}-${narrow ? "m" : "d"}`} layout={layout} label={sc.t} />
      </main>
      <nav className="phases" aria-label="Kubernetes 場景">
        <div className="now" aria-live="polite">{sc.t}</div>
        {SCENES.map((s, i) => (
          <button key={s.k} type="button" className={i === 0 ? "all" : undefined} aria-pressed={i === scene} onClick={() => setScene(i)}>
            <span className="track" aria-hidden="true" />
            <span className="num">{String(i).padStart(2, "0")}</span>
            <span className="lbl">{s.t}</span>
            {i === 0 && <span className="short">總覽</span>}
          </button>
        ))}
      </nav>
    </div>
  )
}

function Diagram({ layout, label }: { layout: Layout; label: string }) {
  const { built, dots } = useMemo(() => buildWires(layout.wires), [layout])
  const [hover, setHover] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), BUILD_MS)
    return () => window.clearTimeout(id)
  }, [])
  const n = layout.nodes.length

  return (
    <svg className="dg" viewBox={`0 0 ${layout.w} ${layout.h}`} role="img" aria-label={`Kubernetes 架構:${label}`} preserveAspectRatio="xMidYMin meet">
      <defs>
        <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" className="grid-minor" />
        </pattern>
        <pattern id="grid5" width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="url(#grid)" />
          <path d="M50 0H0V50" className="grid-major" />
        </pattern>
        <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" className="hatchline" />
        </pattern>
        <pattern id="hatchred" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" className="hatchline red" />
        </pattern>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
          <path d="M1 1L9 5L1 9" className="arrhead" />
        </marker>
      </defs>
      <rect x={layout.frame ? 22 : 0} y={layout.frame ? 22 : 0} width={layout.w - (layout.frame ? 44 : 0)} height={layout.h - (layout.frame ? 44 : 0)} fill="url(#grid5)" />
      {layout.frame}

      {layout.nodes.map((nd, i) => (
        <g key={nd.id} className="node" style={{ animationDelay: `${0.05 + (i / n) * 0.9}s` }}
          onPointerEnter={() => setHover(nd.id)} onPointerLeave={() => setHover(null)}>
          {nd.el}
        </g>
      ))}

      <g className="wires">
        {built.map((w, i) => (
          <g key={w.id} className={["wire", w.flow ? "on" : "", w.hot ? "hot" : "", hover && w.n?.includes(hover) ? "hl" : ""].join(" ")}>
            <path d={w.d} className="base" pathLength={1} style={{ animationDelay: `${0.7 + (i / built.length) * 0.8}s` }} markerEnd={w.arrow && ready ? "url(#arr)" : undefined} />
            <path d={w.d} className="flow" />
            {w.labels.map((l) => (
              <text key={l.text} x={l.x} y={l.y} className="m lab wl" textAnchor={l.anchor ?? "start"}>{l.text}</text>
            ))}
          </g>
        ))}
        {dots.map((d, i) => <circle key={i} cx={d.p[0]} cy={d.p[1]} r={2.6} className="jdot" />)}
      </g>
    </svg>
  )
}
