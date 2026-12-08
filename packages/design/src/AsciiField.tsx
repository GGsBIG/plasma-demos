import { useEffect, useRef, type CSSProperties } from "react"
import { animate } from "motion/react"
import { presetMask, type AsciiMask, type MaskPreset } from "./masks"
import { useHidden, useReduced } from "./hooks"
import { charset as CHARSETS, dur, ease, monoFont } from "./tokens"

/** 輪廓放在畫面裡的哪一塊(皆為 0–1 的比例,左上角起算),輪廓會等比縮放塞進這塊 */
export interface FieldBox {
  x: number
  y: number
  w: number
  h: number
}

export interface AsciiFieldProps {
  /** 要變形成的輪廓:內建名稱、自訂遮罩,或 null(只剩背景點陣) */
  shape?: MaskPreset | AsciiMask | null
  /** 整層透明度 0–1(疊在照片上建議 .35) */
  density?: number
  /** 背景點陣強度 0–1;0 = 只畫輪廓 */
  base?: number
  /** 格子大小(px = 字級 = 列高),手機放大讓格數約減半 */
  cell?: { desktop: number; mobile: number }
  /** 更新率,上限 24 */
  fps?: number
  /** 點陣由左往右漂移的速度(格/秒) */
  drift?: number
  /** 換輪廓的變形時間 */
  morphMs?: number
  /** 桌機時輪廓放的位置 */
  box?: FieldBox
  /** 手機(< 768px)時輪廓放的位置,預設在上半部 */
  mobileBox?: FieldBox
  /** 字元顏色;不給就用 CSS 的 color(可用 className 控制) */
  color?: string
  /** 由疏到密的字元,只放半形 */
  charset?: string
  /** 外部要求暫停(例如 useLite() 判定為輕量模式):停在目前畫面 */
  paused?: boolean
  className?: string
  style?: CSSProperties
}

const DEFAULT_BOX: FieldBox = { x: 0.52, y: 0.12, w: 0.42, h: 0.76 }
const DEFAULT_MOBILE_BOX: FieldBox = { x: 0.08, y: 0.05, w: 0.84, h: 0.4 }

interface Grid {
  cols: number
  rows: number
  cw: number
  ch: number
  /** 每格固定的亂數:決定變形時誰先變、以及抖色(dither),固定才不會閃 */
  jit: Float32Array
  from: Float32Array
  to: Float32Array
  /** 組字用的暫存 */
  line: string[]
}

/**
 * 單一 canvas 的 ASCII 點陣背景。每列一次 fillText;≤ 24fps;
 * 分頁隱藏、捲出畫面、paused、或 reduced-motion 時停止更新(reduced-motion 直接畫最終輪廓)。
 * 尺寸跟著外層:給它一個有寬高的容器(例如 position:absolute; inset:0)。
 */
export function AsciiField({
  shape = null,
  density = 0.35,
  base = 0.45,
  cell = { desktop: 12, mobile: 16 },
  fps = 24,
  drift = 0.4,
  morphMs = dur.enter,
  box = DEFAULT_BOX,
  mobileBox = DEFAULT_MOBILE_BOX,
  color,
  charset = CHARSETS.field,
  paused = false,
  className,
  style,
}: AsciiFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hidden = useHidden(canvasRef)
  const reduced = useReduced()
  const stopped = paused || hidden || reduced

  // 讓繪圖迴圈拿到最新的 props,但 props 改變不必重建迴圈
  const cfg = useRef({ base, cell, fps, drift, box, mobileBox, color, charset, morphMs })
  cfg.current = { base, cell, fps, drift, box, mobileBox, color, charset, morphMs }

  const api = useRef<{
    setShape: (m: AsciiMask | null, animated: boolean) => void
    start: () => void
    stop: () => void
    relayout: () => void
  } | null>(null)

  // 建立畫布與繪圖迴圈(只建一次)
  useEffect(() => {
    const cv = canvasRef.current!
    const ctx = cv.getContext("2d")
    if (!ctx) return
    let grid: Grid | null = null
    let target: AsciiMask | null = null
    let p = 1 // 變形進度 0–1
    let t = 0 // 動畫時間(秒),只在播放時前進
    let raf = 0
    let last = 0
    let morph: { stop: () => void } | null = null
    let fg = "#211e1b"

    const narrow = () => window.matchMedia("(max-width: 767px)").matches

    const raster = (m: AsciiMask | null, g: Grid, out: Float32Array) => {
      out.fill(0)
      if (!m) return
      const b = narrow() ? cfg.current.mobileBox : cfg.current.box
      const W = g.cols * g.cw, H = g.rows * g.ch
      const bw = b.w * W, bh = b.h * H
      const s = Math.min(bw / m.w, bh / m.h)
      const ox = b.x * W + (bw - m.w * s) / 2
      const oy = b.y * H + (bh - m.h * s) / 2
      for (let r = 0; r < g.rows; r++) {
        const v = ((r + 0.5) * g.ch - oy) / s - 0.5
        if (v < -1 || v > m.h) continue
        for (let c = 0; c < g.cols; c++) {
          const u = ((c + 0.5) * g.cw - ox) / s - 0.5
          if (u < -1 || u > m.w) continue
          // 拉高對比:淡的地方收掉、實心處直接到最密的字元,輪廓才認得出來
          out[r * g.cols + c] = smooth(0.06, 0.6, sample(m, u, v))
        }
      }
    }

    const layout = () => {
      const rect = cv.getBoundingClientRect()
      const n = narrow()
      const dpr = Math.min(window.devicePixelRatio || 1, n ? 1.5 : 2)
      const size = n ? cfg.current.cell.mobile : cfg.current.cell.desktop
      cv.width = Math.max(1, Math.round(rect.width * dpr))
      cv.height = Math.max(1, Math.round(rect.height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `${size}px ${monoFont}`
      ctx.textBaseline = "top"
      const cw = ctx.measureText("#").width || size * 0.6
      const ch = size
      const cols = Math.ceil(rect.width / cw)
      const rows = Math.ceil(rect.height / ch)
      const len = cols * rows
      const jit = new Float32Array(len)
      for (let i = 0; i < len; i++) jit[i] = hash(i % cols, Math.floor(i / cols))
      grid = { cols, rows, cw, ch, jit, from: new Float32Array(len), to: new Float32Array(len), line: new Array(cols) }
      raster(target, grid, grid.to)
      grid.from.set(grid.to)
      morph?.stop()
      p = 1
      fg = cfg.current.color ?? (getComputedStyle(cv).color || fg)
    }

    /** 第 i 格目前的輪廓濃度(變形中就依每格亂數錯開時間,看起來像逐格溶解) */
    const shapeAt = (g: Grid, i: number) => {
      if (p >= 1) return g.to[i]
      const q = clamp01((p - g.jit[i] * 0.35) / 0.65)
      return g.from[i] + (g.to[i] - g.from[i]) * q
    }

    const draw = () => {
      const g = grid
      if (!g) return
      const { base: amp, drift: dv, charset: cs } = cfg.current
      const L = cs.length - 1
      const W = g.cols * g.cw, H = g.rows * g.ch
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = fg
      const shift = t * dv
      for (let r = 0; r < g.rows; r++) {
        for (let c = 0; c < g.cols; c++) {
          const i = r * g.cols + c
          // 背景:兩層 value noise,往右漂移
          const x = c - shift
          const n = noise(x * 0.09, r * 0.16 + 3.1) * 0.65 + noise(x * 0.23 + 7, r * 0.31) * 0.35
          const bg = smooth(0.38, 1, n) * amp
          const m = shapeAt(g, i)
          // 輪廓內壓低背景雜訊,輪廓本身只做少量起伏
          const v = Math.max(bg * (1 - m), m * (0.88 + 0.12 * n))
          const k = Math.min(L, Math.floor(v * L + 0.25 + g.jit[i] * 0.5))
          g.line[c] = cs[k]
        }
        ctx.fillText(g.line.join(""), 0, r * g.ch)
      }
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const gap = 1000 / Math.min(24, Math.max(1, cfg.current.fps))
      if (now - last < gap) return
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 0
      last = now
      t += dt
      draw()
    }

    api.current = {
      setShape(m, animated) {
        target = m
        if (!grid) return
        morph?.stop()
        if (!animated) {
          raster(m, grid, grid.to)
          grid.from.set(grid.to)
          p = 1
          draw()
          return
        }
        // 從「目前看到的樣子」開始變,中途換輪廓也不會跳
        const snap = new Float32Array(grid.to.length)
        for (let i = 0; i < snap.length; i++) snap[i] = shapeAt(grid, i)
        grid.from.set(snap)
        raster(m, grid, grid.to)
        p = 0
        morph = animate(0, 1, {
          duration: cfg.current.morphMs / 1000,
          ease,
          onUpdate: (v) => (p = v),
        })
      },
      start() {
        if (raf) return
        last = 0
        raf = requestAnimationFrame(frame)
      },
      stop() {
        cancelAnimationFrame(raf)
        raf = 0
        morph?.stop()
        if (grid && p < 1) {
          grid.from.set(grid.to)
          p = 1
        }
        draw()
      },
      relayout() {
        layout()
        draw()
      },
    }

    layout()
    draw()
    const ro = new ResizeObserver(() => api.current?.relayout())
    ro.observe(cv)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
      morph?.stop()
      api.current = null
    }
  }, [])

  // 換輪廓
  const mask = typeof shape === "string" ? presetMask(shape) : shape
  const first = useRef(true)
  useEffect(() => {
    const a = api.current
    if (!a) return
    a.setShape(mask, !first.current && !stopped)
    first.current = false
    // 只在輪廓換了的時候變形;stopped 改變不需要重來
  }, [mask])

  // 播放/暫停
  useEffect(() => {
    const a = api.current
    if (!a) return
    if (stopped) a.stop()
    else a.start()
  }, [stopped])

  // 格子大小、輪廓位置、顏色改了要重排
  const boxKey = `${box.x},${box.y},${box.w},${box.h}|${mobileBox.x},${mobileBox.y},${mobileBox.w},${mobileBox.h}`
  const layoutKey = `${cell.desktop}/${cell.mobile}|${boxKey}|${color ?? ""}|${charset}`
  const firstLayout = useRef(true)
  useEffect(() => {
    if (firstLayout.current) {
      firstLayout.current = false
      return
    }
    api.current?.relayout()
  }, [layoutKey])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ display: "block", width: "100%", height: "100%", opacity: density, pointerEvents: "none", ...style }}
    />
  )
}

/* ── 小工具 ───────────────────────────────────────────────────────────── */

function clamp01(x: number) {
  return x < 0 ? 0 : x > 1 ? 1 : x
}

function smooth(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

/** 2D value noise,0–1 */
function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = x - ix, fy = y - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

/** 雙線性取樣遮罩,超出範圍 = 0 */
function sample(m: AsciiMask, u: number, v: number) {
  const x0 = Math.floor(u), y0 = Math.floor(v)
  const fx = u - x0, fy = v - y0
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.data[y * m.w + x])
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx
  const bot = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx
  return top + (bot - top) * fy
}
