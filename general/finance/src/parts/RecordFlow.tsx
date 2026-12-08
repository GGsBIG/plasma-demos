import { useLayoutEffect, useRef } from "react"
import { loadAt, waitAt } from "../flow"
import type { FlowSpec, Stream } from "../types"

/* 舞台上的資料筆:畫在等角舞台鏡頭裡(虛擬畫布座標),沿連線曲線移動。
   React 只決定「哪幾筆存在」(依步驟時鐘 t,每 100ms 一次);位置由一個 rAF 迴圈直接寫 transform:
   用 SVGPathElement.getPointAtLength 算曲線上的點,不依賴 CSS offset-path(iOS 內嵌瀏覽器不可靠),
   每幀只改 transform/opacity,不觸發 React 重繪,手機也順。暫停時迴圈停。 */

export interface FlowCam {
  pt: (id: string) => { x: number; y: number } | null
  path: (from: string, to: string) => string | null
}

// 量曲線用的隱藏 SVG(Safari 要掛在文件裡 getPointAtLength 才準)
const measure = new Map<string, { el: SVGPathElement; len: number }>()
let host: SVGSVGElement | null = null
function pathOf(d: string) {
  let m = measure.get(d)
  if (!m) {
    if (!host) {
      host = document.createElementNS("http://www.w3.org/2000/svg", "svg")
      host.setAttribute("width", "0"); host.setAttribute("height", "0"); host.setAttribute("aria-hidden", "true")
      host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"
      document.body.appendChild(host)
    }
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path")
    el.setAttribute("d", d)
    host.appendChild(el)
    m = { el, len: el.getTotalLength() }
    measure.set(d, m)
  }
  return m
}

interface Live { key: string; d: string; born: number; dur: number; rev: boolean; dot: boolean; tone: string; label: string }

function collect(out: Live[], s: Stream, i: number, t: number, d: string, dot: boolean) {
  if (t < s.start) return
  const durOf = (k: number) => (s.durAt ? s.durAt(s.start + k * s.every) : (s.dur ?? 1000))
  const maxDur = s.durAt ? Math.max(durOf(0), s.durAt(t)) : durOf(0)
  const last = Math.floor((Math.min(t, s.until ?? Infinity) - s.start) / s.every)
  for (let k = Math.max(0, last - Math.ceil(maxDur / s.every) - 1); k <= last; k++) {
    const born = s.start + k * s.every
    const dur = durOf(k)
    if (t < born || t - born >= dur) continue
    out.push({ key: `${i}-${k}`, d, born, dur, rev: !!s.reverse, dot, tone: s.tone, label: s.label })
  }
}

export function RecordFlow({ spec, t, cam, narrow, paused = false }: { spec: FlowSpec; t: number; cam: FlowCam; narrow: boolean; paused?: boolean }) {
  const live: Live[] = []
  if (Number.isFinite(t)) {
    // 手機:同一個標籤同時跑好幾條(扇出)時只畫點,避免膠囊互相蓋住
    const seen = new Map<string, number>()
    spec.streams.forEach((s) => seen.set(s.label, (seen.get(s.label) ?? 0) + 1))
    spec.streams.forEach((s, i) => {
      const d = cam.path(s.from, s.to)
      if (d) collect(live, s, i, t, d, !!s.dot || (narrow && (seen.get(s.label) ?? 0) > 1))
    })
  }
  // 步驟時鐘每 100ms 跳一次;rAF 用「上次的 t + 經過的牆上時間」內插,位置才會連續
  const clock = useRef({ t, at: performance.now() })
  if (clock.current.t !== t) clock.current = { t, at: performance.now() }
  const items = useRef(live)
  items.current = live
  const root = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const place = () => {
      const el = root.current
      if (!el) return
      const now = clock.current.t + (paused ? 0 : Math.min(150, performance.now() - clock.current.at))
      const kids = el.children
      for (let j = 0; j < kids.length; j++) {
        const node = kids[j] as HTMLElement
        const it = items.current[j]
        if (!it) continue
        const p = Math.max(0, Math.min(1, (now - it.born) / it.dur))
        const { el: path, len } = pathOf(it.d)
        const pt = path.getPointAtLength((it.rev ? 1 - p : p) * len)
        node.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%)`
        node.style.opacity = p > 0.9 ? String(Math.max(0, (1 - p) * 10)) : "1"
      }
    }
    place()
    if (paused) return
    let raf = 0
    const loop = () => { place(); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  })

  return (
    <div ref={root} className={`rflow${narrow ? " m" : ""}`}>
      {live.map((it) => (it.dot
        ? <i key={it.key} className={`rdot rmove c-${it.tone}`} />
        : <div key={it.key} className={`rchip rmove c-${it.tone}`}>{it.label}</div>))}
    </div>
  )
}

/** 舞台上方的狀態列 */
export function FlowBar({ bar, t }: { bar: FlowSpec["bar"]; t: number }) {
  if (bar === "load-before" || bar === "load-after") {
    const after = bar === "load-after"
    const load = loadAt(t, after)
    const wait = waitAt(t, after)
    const level = load >= 85 ? "bad" : load >= 65 ? "warn" : "good"
    return (
      <div className={`fclock load ${level}`}>
        <span className="ld-g"><span className="ld-k">核心負載</span><span className="ld-bar"><i style={{ width: `${load}%` }} /></span><span className="ld-v mono">{load}%</span></span>
        <span className="ld-sep" />
        <span className="ld-g"><span className="ld-k">櫃台一筆存款</span><span className="ld-v mono">{wait} 秒</span></span>
        <sup className="note">示意</sup>
      </div>
    )
  }
  if (bar === "cross-before") {
    const n = Math.min(5, 1 + Math.floor(t / 2200))
    return (
      <div className="fclock load bad">
        <span className="ld-g"><span className="ld-k">來回確認</span><span className="ld-v mono">第 {n} 次</span></span>
        <span className="ld-sep" />
        <span className="ld-g"><span className="ld-k">三個資料庫</span><span className="ld-v sm">三種連線、三種語法</span></span>
      </div>
    )
  }
  if (bar === "cross-after") {
    return (
      <div className="fclock load good">
        <span className="ld-g"><span className="ld-v mono">1</span><span className="ld-k">句 SQL</span></span>
        <span className="ld-sep" />
        <span className="ld-g"><span className="ld-v mono">3</span><span className="ld-k">個資料庫一起查</span></span>
        <span className="ld-sep" />
        <span className="ld-g"><span className="ld-v sm">不用分別學連線和語法</span></span>
      </div>
    )
  }
  if (bar === "ask-before") {
    const d = Math.min(3, 1 + Math.floor(t / 2500))
    return (
      <div className="fclock load bad">
        <span className="ld-g"><span className="ld-k">一個問題</span><span className="ld-v sm">開需求單、等資料團隊排單</span></span>
        <span className="ld-sep" />
        <span className="ld-g"><span className="ld-k">已經等了</span><span className="ld-v mono">{d} 天</span></span>
        <sup className="note">示意</sup>
      </div>
    )
  }
  return (
    <div className="fclock load good">
      <span className="ld-g"><span className="ld-k">直接問 AI Agent</span><span className="ld-v sm">問一句，就拿到答案和依據</span></span>
    </div>
  )
}
