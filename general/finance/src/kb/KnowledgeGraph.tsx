import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import type { GraphBeat, GraphSpec } from "../types"
import { G_BY_ID, G_EDGES, G_NODES, LOCKED, REL_NAME, visibleIds, type GNode } from "./graph"
import { buildBrain, type Lobe } from "./brainGraph"
import { plasmaTop, stageGeo } from "./stageGeo"

/* 知識圖譜大腦(CEO 指定的視覺比喻,不是 Plasma 的介面)。
   第二版(CEO 2026-11-27):Obsidian 力導向圖風格的知識網路,但整體是一顆側面的大腦。
   數百顆大小不一的節點依腦葉分成群集(以 Plasma 藍為主的多色:藍、青、靛紫、青綠、少量粉紫),
   群集內連線密、群集之間少數長連線,輪廓外有放射狀小分支。節點密度與腦溝的空隙勾出腦形。
   活著的感覺(單一 canvas,每幀重畫;只在這個 canvas 裡動,不碰版面):
     節點各自以不同頻率小幅漂移(兩個正弦疊加,像彈簧在原位附近晃)、隨機某顆脈動放大、
     訊號光點沿隨機的邊跑、偶爾某條邊閃亮。全部用亂數錯開,不會整齊同步。手機 30fps、節點減量。
   grow(導入後、上傳完成那一刻起算):
     0–900     鏡頭從「只有 Plasma」拉遠到整個舞台(IsoStage 原本就有的轉場)
     650–1250  Plasma 頂面射出光柱
     750–1650  知識庫從 Plasma 裡升起,過頭一點再落定;資料粒子沿光柱往上送
     1650      知識庫落地:等角漣漪
     1600–2900 節點從知識庫往外依距離冒出(灰),連線跟著長出
     2650–3700 腦葉一群一群點亮(灰 → 群集顏色,點亮那一下連線閃一次)
     3900      GROW_DONE_MS,之後是活著的網路
   brain:直接畫終態。被引用的節點(beats 的 cite)白芯 + 光暈 + 粗線,其他節點略暗,讓引用跳出來。 */

export interface Box { x: number; y: number; w: number; h: number }

/** grow 時間軸(ms,從上傳完成、grow 開始算) */
export const GROW_T = {
  beam: 650, beamFull: 1250, beamOut: 2000,
  rise: 750, land: 1650, parts: 800,
  nodes: 1600, nodeSpread: 1300, nodeDur: 450,
  light: 2650, lightStep: 150, lightDur: 350,
  done: 3900,
}
/** 大腦成形的時間點:前端用它決定對話框何時彈出 */
export const GROW_DONE_MS = GROW_T.done
const T = GROW_T

/** 配色(依淺色/深色主題由 App 傳入)。lobes:額葉、頂葉、枕葉、顳葉、小腦、腦幹 */
export interface Palette {
  brain: string; filler: string; edge: string; hl: string; ink: string; bFill: string; bFill2: string; aFill: string; concept: string; lock: string
  lobes?: string[]; neutral?: string; core?: string; signal?: string; edgeA?: number
}
export const PAL_LIGHT: Palette = {
  brain: "#254ed2", filler: "#b9cdf3", edge: "#254ed2", hl: "#1238d6", ink: "#1f2a37", bFill: "#254ed2", bFill2: "#2a8fc4", aFill: "#ffffff", concept: "#9cc3ea", lock: "#b8bec9",
  lobes: ["#254ed2", "#2a8fc4", "#5a4fd0", "#0f9c8f", "#b14ec0", "#3b5bdb"], neutral: "#a7afbf", core: "#ffffff", signal: "#1238d6", edgeA: 0.3,
}
export const PAL_DARK: Palette = {
  brain: "#7f9ff6", filler: "#2b3f59", edge: "#7f9ff6", hl: "#b3c6ff", ink: "#e5e7eb", bFill: "#5f86f2", bFill2: "#5cb1d8", aFill: "#141414", concept: "#3f6aa0", lock: "#4b4b55",
  lobes: ["#5f86f2", "#5cb1d8", "#8f7ff7", "#3fd0bf", "#d47ce4", "#7f9ff6"], neutral: "#4b5263", core: "#ffffff", signal: "#ffffff", edgeA: 0.42,
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3)
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
/** 彈簧(k100 / c18 的閉式解,稍微過頭再回彈) */
const springE = (p: number) => { const t = p * 1.1; const w = 10, z = 0.9, wd = w * Math.sqrt(1 - z * z); return p >= 1 ? 1 : 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t)) }
/** 往上衝過頭一點再落下 */
const riseE = (p: number) => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2) }
const rgba = (hex: string, a: number) => `rgba(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)}, ${a})`

/** 光暈貼圖(徑向漸層,不用模糊濾鏡) */
function haloSprite(hex: string, a: number) {
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const ctx = c.getContext("2d")!
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, rgba(hex, a)); g.addColorStop(0.35, rgba(hex, a * 0.45)); g.addColorStop(1, rgba(hex, 0))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return c
}

interface Live { pulses: { i: number; t0: number; d: number }[]; sigs: { e: number; t0: number; d: number; fwd: boolean }[]; flashes: { e: number; t0: number; d: number }[]; next: [number, number, number] }

interface Props {
  spec: GraphSpec
  t: number // 這一步的時鐘
  rev: number
  region: Box
  origin: { x: number; y: number } // 知識庫頂面(像素)
  include: Set<string>
  mobile: boolean
  instant: boolean
  paused: boolean
  dim: boolean
  toward?: { x: number; y: number } | null // 被引用時光點跑向卡片
  tie?: { x: number; y: number } | null // ACCT_TP → 這個點(即時副本)
  pal?: Palette
}

export function KnowledgeGraph({ spec, t, rev, region, origin, include, mobile, instant, paused, dim, toward, tie, pal = PAL_LIGHT }: Props) {
  const HL = pal.hl
  const LOBE = pal.lobes ?? PAL_LIGHT.lobes!
  const NEUTRAL = pal.neutral ?? "#a7afbf"
  const root = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const vis = useMemo(() => visibleIds(include, mobile), [include, mobile])
  const known = useMemo(() => G_NODES.filter((n) => vis.has(n.id)), [vis])
  const growMode = spec.mode === "grow"
  const grow = growMode && !instant
  const [tau, setTau] = useState(grow ? 0 : Infinity)
  const beat: GraphBeat | null = useMemo(() => {
    let b: GraphBeat | null = null
    for (const x of spec.beats ?? []) if (t >= x.at) b = x
    return b
  }, [spec, t])
  const cite = beat?.cite ?? null
  const conflict = beat?.conflict ?? null

  // ---------- 版面:大腦位置 ----------
  const BW = Math.min(region.w * (mobile ? 0.96 : 0.82), region.h * 1.22)
  const BH = BW * 0.74
  const bx0 = region.x + (region.w - BW) / 2
  const by0 = Math.max(4, region.y + region.h - BH)
  const bmap = (x: number, y: number) => ({ x: bx0 + ((x - 4) / 92) * BW, y: by0 + ((y - 8) / 84) * BH })
  const bpos = (n: GNode) => bmap(n.bx, n.by)
  const stemFrom = bmap(56, 89)
  const reach = Math.max(BW, BH) * 0.75 // 依距離錯開的尺度

  // ---------- 網路:節點、連線(版面固定),畫面座標 ----------
  const brain = useMemo(() => buildBrain(mobile ? 190 : 360, known), [mobile, known])
  const net = useMemo(() => {
    const N = brain.nodes.length
    const xs = new Float32Array(N), ys = new Float32Array(N), start = new Float32Array(N)
    const k = BW / 520 // 節點大小隨大腦大小,手機不會太擠
    const rs = new Float32Array(N)
    brain.nodes.forEach((n, i) => {
      const p = bmap(n.u, n.v)
      xs[i] = p.x; ys[i] = p.y
      rs[i] = n.r * Math.max(0.75, Math.min(1.35, k)) * (mobile ? 1.05 : 1)
      start[i] = T.nodes + clamp01(Math.hypot(p.x - origin.x, p.y - origin.y) / reach) * T.nodeSpread + (n.ph / 6.283) * 110
    })
    // 連線:網路本身 + 知識圖譜的關係(cite 用)
    const edges = brain.edges.map((e) => ({ a: e.a, b: e.b, c: e.c, g: false }))
    const ekey = new Map<string, number>()
    for (const e of G_EDGES) {
      const a = brain.byId[e.a], b = brain.byId[e.b]
      if (a === undefined || b === undefined) continue
      ekey.set(`${e.a}>${e.b}`, edges.length); ekey.set(`${e.b}>${e.a}`, edges.length)
      edges.push({ a, b, c: brain.nodes[a].c, g: true })
    }
    // 腦葉點亮的順序:離知識庫近的先亮
    const cen = [0, 1, 2, 3, 4, 5].map((c) => {
      let sx = 0, sy = 0, n = 0
      brain.nodes.forEach((m, i) => { if (m.c === c) { sx += xs[i]; sy += ys[i]; n++ } })
      return n ? Math.hypot(sx / n - origin.x, sy / n - origin.y) : 1e9
    })
    const order = [0, 1, 2, 3, 4, 5].sort((a, b) => cen[a] - cen[b])
    const litAt = new Float32Array(6)
    order.forEach((c, k) => { litAt[c] = T.light + k * T.lightStep })
    return { xs, ys, rs, start, edges, ekey, litAt }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brain, bx0, by0, BW, origin.x, origin.y, mobile])

  // ---------- grow 的時鐘(牆上時鐘,跟 CSS 的進場延遲同步;暫停後接著走;換步就從頭) ----------
  const tauRef = useRef(0)
  tauRef.current = tau === Infinity ? 0 : tau
  useLayoutEffect(() => { setTau(grow ? 0 : Infinity) }, [rev, grow])
  useEffect(() => {
    if (!grow || paused || tau >= T.done) return
    let raf = 0
    const start = performance.now() - tauRef.current
    const tick = (now: number) => {
      setTau(Math.min(T.done, now - start))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grow, paused, rev, tau >= T.done])
  const tt = grow ? tau : Infinity
  const settled = tt >= T.done

  // ---------- 知識庫從 Plasma 裡升起:直接寫積木的 transform(跟著 tau,暫停時一起停) ----------
  const [geo, setGeo] = useState<{ base: { x: number; y: number }; kb: { x: number; y: number }; dy: number } | null>(null)
  useLayoutEffect(() => {
    if (!growMode) return
    const iso = root.current?.closest(".iso")
    const g = stageGeo(iso)
    const kb = g?.node("kb"), pl = g?.node("plasma")
    const base = g && plasmaTop(g)
    if (!g || !kb || !pl || !base) { setGeo(null); return }
    setGeo((o) => (o && o.base.x === base.x && o.base.y === base.y && o.kb.x === kb.x && o.kb.y === kb.y ? o : { base, kb: { x: kb.x, y: kb.y }, dy: pl.ly - kb.ly - 12 }))
  })
  useLayoutEffect(() => {
    if (!growMode) return
    const el = root.current?.closest(".iso")?.querySelector<HTMLElement>(".inode.k-kb .inode-in")
    if (!el) return
    if (!grow || !geo || tt >= T.land + 50) { el.style.transform = ""; el.style.opacity = ""; el.style.transition = ""; return }
    el.style.transition = "none"
    const p = clamp01((tt - T.rise) / (T.land - T.rise))
    const y = geo.dy * (1 - riseE(p))
    el.style.transform = `translateY(${y.toFixed(1)}px) scale(${(0.62 + 0.38 * easeOut(p)).toFixed(3)})`
    el.style.opacity = String(clamp01(p * 5))
  }, [tt, grow, growMode, geo])
  useEffect(() => () => {
    const el = root.current?.closest(".iso")?.querySelector<HTMLElement>(".inode.k-kb .inode-in")
    if (el) { el.style.transform = ""; el.style.opacity = ""; el.style.transition = "" }
  }, [])

  // ---------- 被引用的節點:換一組時,亮起有 320ms 的過渡 ----------
  const citeKey = cite ? cite.nodes.join(",") : ""
  const [hl, setHl] = useState(1)
  useEffect(() => {
    if (instant || !citeKey) { setHl(1); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = clamp01((now - t0) / 320)
      setHl(p)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [citeKey, instant])

  // ---------- 畫布 ----------
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const W = Math.ceil(Math.max(region.x + region.w, tie?.x ?? 0, origin.x + 40, bx0 + BW + 30) + 4)
  const H = Math.ceil(Math.max(region.y + region.h, origin.y, tie?.y ?? 0, by0 + BH + 20) + 4)
  const sprites = useMemo(() => ({ lobe: LOBE.map((c) => haloSprite(c, 0.55)), hl: haloSprite(HL.length === 7 ? HL : "#254ed2", 0.6) }), [LOBE.join(","), HL]) // eslint-disable-line react-hooks/exhaustive-deps
  const live = useRef<Live>({ pulses: [], sigs: [], flashes: [], next: [0, 0, 0] })

  // 每幀要的狀態放 ref,rAF 迴圈不用跟著 React 重建
  const draw = (now: number) => {
    const c = cv.current
    if (!c) return
    const ctx = c.getContext("2d")!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const { xs, ys, rs, start, edges, litAt } = net
    const nodes = brain.nodes
    const N = nodes.length
    const growing = tt !== Infinity && !settled
    const moving = !instant && (settled || tt >= T.light)
    const sec = now / 1000
    const amp = mobile ? 1.5 : 2.4
    const citeIdx = new Set<number>()
    for (const id of cite?.nodes ?? []) { const i = brain.byId[id]; if (i !== undefined) citeIdx.add(i) }
    const focus = citeIdx.size ? 1 - 0.38 * hl : 1 // 有引用時其他節點略暗
    const base = (dim ? 0.6 : 1) * focus

    // 位置:原位 + 漂移(兩個正弦疊加,每顆頻率、相位不同);grow 時從知識庫那一側冒出
    const px = new Float32Array(N), py = new Float32Array(N), sc = new Float32Array(N), al = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      const n = nodes[i]
      let x = xs[i], y = ys[i], s = 1, a = 1
      if (moving) {
        const k = n.id ? 0.45 : 1
        x += amp * k * (Math.sin(sec * n.fq + n.ph) + 0.5 * Math.sin(sec * n.fq * 1.73 + n.ph * 2.1))
        y += amp * k * (Math.cos(sec * n.fq * 0.81 + n.ph * 1.3) + 0.5 * Math.sin(sec * n.fq * 1.37 + n.ph * 0.7))
      }
      if (growing) {
        const p = clamp01((tt - start[i]) / T.nodeDur)
        const e = 0.72 + 0.28 * easeOut(p)
        x = origin.x + (x - origin.x) * e; y = origin.y + (y - origin.y) * e
        s = springE(p); a = clamp01(p * 3)
      }
      px[i] = x; py[i] = y; sc[i] = s; al[i] = a
    }
    // 腦葉點亮進度(0 灰 → 1 群集顏色);bump 是點亮那一下的閃光
    const lit = [0, 1, 2, 3, 4, 5].map((c) => (growing ? clamp01((tt - litAt[c]) / T.lightDur) : 1))
    const bump = lit.map((l) => Math.sin(Math.PI * l))

    // 隨機事件:脈動、訊號、閃邊(亂數間隔,不同步)
    const L = live.current
    if (moving && !paused) {
      const nowMs = now
      const rate = mobile ? 1.6 : 1
      if (nowMs > L.next[0]) { L.pulses.push({ i: Math.floor(Math.random() * N), t0: nowMs, d: 700 + Math.random() * 700 }); L.next[0] = nowMs + (120 + Math.random() * 380) * rate }
      if (nowMs > L.next[1]) { L.sigs.push({ e: Math.floor(Math.random() * edges.length), t0: nowMs, d: 650 + Math.random() * 900, fwd: Math.random() < 0.5 }); L.next[1] = nowMs + (70 + Math.random() * 220) * rate }
      if (nowMs > L.next[2]) { L.flashes.push({ e: Math.floor(Math.random() * edges.length), t0: nowMs, d: 500 + Math.random() * 600 }); L.next[2] = nowMs + (260 + Math.random() * 600) * rate }
      L.pulses = L.pulses.filter((p) => nowMs - p.t0 < p.d)
      L.sigs = L.sigs.filter((p) => nowMs - p.t0 < p.d)
      L.flashes = L.flashes.filter((p) => nowMs - p.t0 < p.d)
    }
    const pulse = new Float32Array(N)
    for (const p of L.pulses) pulse[p.i] = Math.max(pulse[p.i], Math.sin(Math.PI * clamp01((now - p.t0) / p.d)))

    // 連線:每個腦葉一條 path(灰、彩各一次,點亮時交叉淡換)
    const EA = pal.edgeA ?? 0.3
    ctx.lineWidth = mobile ? 0.6 : 0.75
    for (let c = 0; c < 6; c++) {
      for (const pass of [0, 1]) {
        const w = pass ? lit[c] : 1 - lit[c]
        if (w <= 0.01) continue
        ctx.strokeStyle = pass ? LOBE[c] : NEUTRAL
        ctx.globalAlpha = Math.min(1, EA * base * w * (1 + 1.6 * bump[c]))
        ctx.beginPath()
        for (const e of edges) {
          if (e.c !== c) continue
          const a = e.a, b = e.b
          let p = 1
          if (growing) { p = clamp01((tt - Math.max(start[a], start[b]) - 180) / 320); if (p <= 0) continue }
          ctx.moveTo(px[a], py[a]); ctx.lineTo(px[a] + (px[b] - px[a]) * p, py[a] + (py[b] - py[a]) * p)
        }
        ctx.stroke()
      }
    }
    // 偶爾某條邊閃亮
    ctx.lineWidth = 1.5
    for (const f of L.flashes) {
      const e = edges[f.e]
      if (!e) continue
      ctx.globalAlpha = 0.85 * base * Math.sin(Math.PI * clamp01((now - f.t0) / f.d))
      ctx.strokeStyle = LOBE[e.c]
      ctx.beginPath(); ctx.moveTo(px[e.a], py[e.a]); ctx.lineTo(px[e.b], py[e.b]); ctx.stroke()
    }
    // 被引用的路徑:粗線 + 白芯
    if (cite) {
      ctx.lineCap = "round"
      for (const [x, y] of cite.edges) {
        const a = brain.byId[x], b = brain.byId[y]
        if (a === undefined || b === undefined) continue
        const mx = px[a] + (px[b] - px[a]) * hl, my = py[a] + (py[b] - py[a]) * hl
        ctx.globalAlpha = 1
        ctx.strokeStyle = HL; ctx.lineWidth = 3.6
        ctx.beginPath(); ctx.moveTo(px[a], py[a]); ctx.lineTo(mx, my); ctx.stroke()
        ctx.strokeStyle = pal.core ?? "#fff"; ctx.lineWidth = 1.2
        ctx.beginPath(); ctx.moveTo(px[a], py[a]); ctx.lineTo(mx, my); ctx.stroke()
      }
    }
    // 光暈:脈動中的節點、點亮那一下的大節點、被引用的節點
    for (let i = 0; i < N; i++) {
      const n = nodes[i]
      let k = pulse[i] * 0.9
      if (bump[n.c] > 0 && rs[i] > 2.6) k = Math.max(k, bump[n.c] * 0.8)
      if (k <= 0.02 || !al[i]) continue
      const R = rs[i] * 4.5 * (1 + pulse[i] * 0.4)
      ctx.globalAlpha = k * base
      ctx.drawImage(sprites.lobe[n.c], px[i] - R, py[i] - R, R * 2, R * 2)
    }
    for (const i of citeIdx) {
      const R = (rs[i] + 8) * (mobile ? 2.4 : 3)
      ctx.globalAlpha = hl
      ctx.drawImage(sprites.hl, px[i] - R, py[i] - R, R * 2, R * 2)
    }
    // 訊號光點沿邊跑
    for (const s of L.sigs) {
      const e = edges[s.e]
      if (!e) continue
      const p = easeInOut(clamp01((now - s.t0) / s.d))
      const [a, b] = s.fwd ? [e.a, e.b] : [e.b, e.a]
      const x = px[a] + (px[b] - px[a]) * p, y = py[a] + (py[b] - py[a]) * p
      const fade = Math.sin(Math.PI * p)
      ctx.globalAlpha = 0.7 * fade * base
      ctx.drawImage(sprites.lobe[e.c], x - 7, y - 7, 14, 14)
      ctx.globalAlpha = fade * base
      ctx.fillStyle = pal.signal ?? "#fff"
      ctx.beginPath(); ctx.arc(x, y, mobile ? 1.3 : 1.6, 0, Math.PI * 2); ctx.fill()
    }
    // 節點:每個腦葉一批(灰、彩各一次)
    for (let c = 0; c < 6; c++) {
      for (const pass of [0, 1]) {
        const w = pass ? lit[c] : 1 - lit[c]
        if (w <= 0.01) continue
        ctx.fillStyle = pass ? LOBE[c] : NEUTRAL
        ctx.globalAlpha = 0.92 * base * w
        ctx.beginPath()
        for (let i = 0; i < N; i++) {
          const n = nodes[i]
          if (n.c !== c || !al[i] || citeIdx.has(i) || n.id === LOCKED) continue
          const r = rs[i] * sc[i] * (1 + 0.7 * pulse[i]) * (1 + 0.25 * bump[c] * (rs[i] > 2.6 ? 1 : 0))
          if (r <= 0.2) continue
          ctx.moveTo(px[i] + r, py[i]); ctx.arc(px[i], py[i], r, 0, Math.PI * 2)
        }
        ctx.fill()
      }
    }
    // 知識節點:細白框,看得出是「大節點」
    ctx.strokeStyle = pal.core ?? "#fff"
    ctx.lineWidth = 1
    for (const id in brain.byId) {
      const i = brain.byId[id]
      if (!al[i] || citeIdx.has(i)) continue
      const r = rs[i] * sc[i] * (1 + 0.7 * pulse[i])
      ctx.globalAlpha = 0.8 * base * al[i]
      if (id === LOCKED) { ctx.fillStyle = pal.lock; ctx.beginPath(); ctx.arc(px[i], py[i], r, 0, Math.PI * 2); ctx.fill(); continue }
      ctx.beginPath(); ctx.arc(px[i], py[i], r, 0, Math.PI * 2); ctx.stroke()
    }
    // 被引用的節點:白芯 + 藍圈 + 外圈
    for (const i of citeIdx) {
      const r = Math.max(4, rs[i]) * (1 + 0.35 * hl) * sc[i]
      ctx.globalAlpha = 1
      ctx.fillStyle = pal.core ?? "#fff"
      ctx.beginPath(); ctx.arc(px[i], py[i], r, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = HL; ctx.lineWidth = 2.6; ctx.stroke()
      ctx.globalAlpha = 0.55 * hl; ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.arc(px[i], py[i], r + 4.5, 0, Math.PI * 2); ctx.stroke()
    }
    // 衝突:紅色虛線圈
    if (conflict) for (const id of conflict) {
      const i = brain.byId[id]
      if (i === undefined) continue
      ctx.globalAlpha = 1; ctx.strokeStyle = "#dc2626"; ctx.setLineDash([3, 3]); ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(px[i], py[i], rs[i] + 6, 0, Math.PI * 2); ctx.stroke()
      ctx.setLineDash([])
    }
    // 腦幹:非背景版才畫(大腦在知識庫上方時,用一條虛線接回知識庫)
    if (!spec.bg && (tt === Infinity || tt >= T.light)) {
      ctx.globalAlpha = 0.6; ctx.setLineDash([4, 4]); ctx.strokeStyle = pal.brain; ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.moveTo(stemFrom.x, stemFrom.y); ctx.lineTo(origin.x, origin.y); ctx.stroke()
      ctx.setLineDash([])
    }
    // 文件和資料串起來:ACCT_TP → 即時副本
    const ti = brain.byId.f_acct_tp
    if (tie && t >= (spec.tieAt ?? 0) && ti !== undefined) {
      ctx.globalAlpha = 0.9; ctx.strokeStyle = HL; ctx.lineWidth = 2; ctx.setLineDash([6, 5])
      ctx.beginPath(); ctx.moveTo(px[ti], py[ti]); ctx.lineTo(tie.x, tie.y); ctx.stroke()
      ctx.setLineDash([])
    }
    ctx.globalAlpha = 1
  }
  const drawRef = useRef(draw)
  drawRef.current = draw
  // grow 期間與每次狀態變動:React 這一幀直接畫
  useEffect(() => { drawRef.current(performance.now()) })
  // 活著的網路:自己的 rAF(桌機 60fps、手機 30fps);暫停、背景分頁、減少動態效果時停
  const alive = !instant && !paused && (settled || tt >= T.light)
  useEffect(() => {
    if (!alive) return
    let raf = 0, last = 0
    const step = mobile ? 33 : 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (document.hidden || now - last < step) return
      last = now
      drawRef.current(now)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [alive, mobile])

  // 光點:從被引用的節點跑到卡片
  const dotKey = `${rev}|${citeKey}`
  const [dot, setDot] = useState<{ from: { x: number; y: number }; key: string } | null>(null)
  useEffect(() => {
    if (!cite || !toward || instant) { setDot(null); return }
    const n = G_BY_ID[cite.nodes[cite.nodes.length > 1 ? 1 : 0]]
    if (!n || !vis.has(n.id)) return
    const timer = window.setTimeout(() => setDot({ from: bpos(n), key: dotKey }), 200)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dotKey])

  // ---------- DOM 標籤(背景版由 CSS 隱藏) ----------
  const labels: { id: string; x: number; y: number; text: string; cls: string }[] = []
  if (settled) {
    const show = new Set<string>(mobile ? [] : ["f_acct_tp", "c_digital"])
    for (const id of cite?.nodes ?? []) show.add(id)
    if (!mobile) for (const id of conflict ?? []) show.add(id)
    for (const id of show) {
      const n = G_BY_ID[id]
      if (!n || !vis.has(id)) continue
      const p = bpos(n)
      const hit = (cite?.nodes ?? []).includes(id) || !!conflict?.includes(id)
      const flip = p.x > region.x + region.w * 0.62 ? " flip" : ""
      labels.push({ id, x: p.x, y: p.y, text: n.kind === "doc" ? `《${n.label}》` : n.label, cls: (hit ? "kg-name hit" : "kg-name") + flip })
    }
    // 名稱彼此疊到時,就近找空位:同側上下一行 → 換到節點另一側 → 最後才往下推
    const boxes: { x0: number; x1: number; y: number }[] = []
    const hits = (x0: number, w: number, y: number) => boxes.some((b) => x0 < b.x1 && x0 + w > b.x0 && Math.abs(y - b.y) < 16)
    for (const l of labels) {
      const w = l.text.length * 13
      const flipped = l.cls.includes("flip")
      const at = (flip: boolean) => (flip ? l.x - 10 - w : l.x + 10)
      const tries: [boolean, number][] = [[flipped, 0], [flipped, -18], [flipped, 18], [!flipped, 0], [!flipped, -18], [!flipped, 18]]
      const ok = tries.find(([f, dy]) => l.y + dy >= region.y + 20 && !hits(at(f), w, l.y + dy))
      if (ok) {
        const [f, dy] = ok
        l.y += dy
        if (f !== flipped) l.cls = f ? `${l.cls} flip` : l.cls.replace(" flip", "")
      } else while (hits(at(flipped), w, l.y)) l.y += 18
      const x0 = at(l.cls.includes("flip"))
      boxes.push({ x0, x1: x0 + w, y: l.y })
    }
  }
  const edgeNames: { k: string; x: number; y: number; text: string }[] = []
  if (settled && cite) for (const [a, b] of cite.edges) {
    if (!vis.has(a) || !vis.has(b)) continue
    const e = G_EDGES.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))
    if (!e) continue
    const pa = bpos(G_BY_ID[a]), pb = bpos(G_BY_ID[b])
    edgeNames.push({ k: `${a}>${b}`, x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, text: REL_NAME[e.rel] })
  }
  const lockPos = vis.has(LOCKED) && (settled || tt >= T.light) ? bpos(G_BY_ID[LOCKED]) : null

  // ---------- 升起的光柱、粒子、落地漣漪(grow 前半段) ----------
  const fxEls: React.ReactNode[] = []
  if (grow && geo && tt < T.beamOut + 50) {
    const { base, kb } = geo
    const len = Math.max(40, base.y - origin.y + 30)
    const bw = mobile ? 30 : 46
    const up = easeOut(clamp01((tt - T.beam) / (T.beamFull - T.beam)))
    const out = clamp01((tt - (T.beamOut - 400)) / 400)
    if (up > 0) fxEls.push(
      <div key="beam" className="kg-beam" style={{ left: base.x - bw / 2, top: base.y - len, width: bw, height: len, transform: `scaleY(${up.toFixed(3)})`, opacity: (1 - out).toFixed(3) }} />,
      <div key="pad" className="kg-pad" style={{ left: base.x - bw * 1.6, top: base.y - bw * 0.8, width: bw * 3.2, height: bw * 1.6, transform: `scale(${(0.6 + 0.4 * up).toFixed(3)})`, opacity: (up * (1 - out)).toFixed(3) }} />,
    )
    const NP = mobile ? 9 : 14
    for (let i = 0; i < NP; i++) {
      const s = T.parts + i * 60
      const p = (tt - s) / 560
      if (p <= 0 || p >= 1) continue
      const jx = (((i * 37) % 11) / 10 - 0.5) * bw * 0.7
      const y = base.y - (base.y - origin.y + 10) * easeInOut(p)
      fxEls.push(<i key={`p${i}`} className={`kg-bit${i % 3 === 0 ? " c" : ""}`} style={{ transform: `translate3d(${(base.x + jx).toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(1 - p * 0.5).toFixed(2)})`, opacity: (p < 0.15 ? p / 0.15 : 1 - Math.max(0, (p - 0.7) / 0.3)).toFixed(2) }} />)
    }
    const rp = (tt - T.land + 60) / 700
    if (rp > 0 && rp < 1) {
      const rw = (mobile ? 90 : 140) * (0.4 + 1.1 * easeOut(rp))
      fxEls.push(<i key="ring" className="kg-ring" style={{ left: kb.x - rw / 2, top: kb.y - rw / 4, width: rw, height: rw / 2, opacity: (0.9 * (1 - rp)).toFixed(3) }} />)
    }
  }
  const showGlow = !grow || tt >= T.nodes

  return (
    <div ref={root} className={`kg${dim ? " dim" : ""}${growMode ? " kg-grow" : ""}`} aria-hidden>
      {showGlow && <div className="kg-glow" style={{ left: bx0 - BW * 0.1, top: by0 - BH * 0.15, width: BW * 1.2, height: BH * 1.25 }} />}
      <canvas ref={cv} width={W * dpr} height={H * dpr} style={{ width: W, height: H }} />
      {fxEls}
      {labels.map((l) => (
        <span key={`${l.id}${l.cls}`} className={l.cls} style={{ transform: `translate3d(${l.x}px, ${l.y}px, 0)` }}><b>{l.text}</b></span>
      ))}
      {edgeNames.map((e) => (
        <span key={e.k} className="kg-rel" style={{ transform: `translate3d(${e.x}px, ${e.y}px, 0)` }}><b>{e.text}</b></span>
      ))}
      {lockPos && (
        <span key={`lock${beat?.wiggle ? rev : ""}`} className={`kg-lock${beat?.wiggle ? " wiggle" : ""}`} style={{ transform: `translate3d(${lockPos.x}px, ${lockPos.y}px, 0)` }}>
          <svg viewBox="0 0 12 14" width="12" height="14"><rect x="1" y="6" width="10" height="7.5" rx="1.5" fill="currentColor" /><path d="M3.2 6V4.2a2.8 2.8 0 0 1 5.6 0V6" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
          {beat?.wiggle && <i className="kg-stamp">DENIED</i>}
        </span>
      )}
      {beat?.scan && <i key={`scan${rev}`} className="kg-scan" style={{ left: origin.x, top: origin.y, width: BW * 1.3, height: BW * 1.3 }} />}
      {dot && toward && (
        <i key={dot.key} className="kg-dot" style={{ ["--fx" as string]: `${dot.from.x}px`, ["--fy" as string]: `${dot.from.y}px`, ["--tx" as string]: `${toward.x}px`, ["--ty" as string]: `${toward.y}px` }} />
      )}
      {showGlow && <span className="kg-credit">Brain by Clockwise from the Noun Project</span>}
    </div>
  )
}
