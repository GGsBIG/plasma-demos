/** AsciiField 的輪廓遮罩:0–1 的灰階點陣(0 = 不出現,1 = 最密的字元)。
 *  遮罩用自己的解析度存,AsciiField 會依格子數重新取樣,所以同一張遮罩桌機、手機都能用。 */
export interface AsciiMask {
  w: number
  h: number
  /** 長度 w*h,逐列存放 */
  data: Float32Array
}

type Channel = "alpha" | "luma"

function readCanvas(ctx: CanvasRenderingContext2D, w: number, h: number, channel: Channel, invert: boolean): AsciiMask {
  const px = ctx.getImageData(0, 0, w, h).data
  const data = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], a = px[i * 4 + 3] / 255
    let v = channel === "alpha" ? a : ((0.299 * r + 0.587 * g + 0.114 * b) / 255) * a
    if (invert) v = 1 - v
    data[i] = v
  }
  return { w, h, data }
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const ctx = c.getContext("2d", { willReadFrequently: true })
  if (!ctx) throw new Error("canvas 2d 不可用")
  return ctx
}

/** 用 canvas 2D 畫一張遮罩。預設讀 alpha:畫的地方越不透明,字元越密。 */
export function maskFromDraw(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  w = 120,
  h = 80,
  channel: Channel = "alpha",
): AsciiMask {
  const ctx = canvas(w, h)
  draw(ctx, w, h)
  return readCanvas(ctx, w, h, channel, false)
}

/** 由圖片產生遮罩(PNG/SVG 去背圖用 alpha;一般照片用 luma,暗底亮物)。
 *  圖片要同源或有 CORS,否則讀不到像素。 */
export async function maskFromImage(
  src: string | HTMLImageElement,
  opts: { w?: number; h?: number; channel?: Channel; invert?: boolean } = {},
): Promise<AsciiMask> {
  const img = typeof src === "string" ? await loadImage(src) : src
  if (typeof src !== "string" && !img.complete) await img.decode()
  const w = opts.w ?? 120
  const h = opts.h ?? Math.max(1, Math.round((w * img.naturalHeight) / Math.max(1, img.naturalWidth)))
  const ctx = canvas(w, h)
  ctx.drawImage(img, 0, 0, w, h)
  return readCanvas(ctx, w, h, opts.channel ?? "alpha", !!opts.invert)
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => ok(img)
    img.onerror = () => fail(new Error(`圖片載入失敗:${src}`))
    img.src = src
  })
}

/** 由字元畫產生遮罩:每個字元一格,依 ramp 中的位置決定濃度(不在 ramp 裡的非空白字元 = 1)。
 *  例:["  ##  ", " #### "] */
export function maskFromRows(rows: string[], ramp = " .·:-=+*#"): AsciiMask {
  const w = Math.max(...rows.map((r) => r.length))
  const h = rows.length
  const data = new Float32Array(w * h)
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x]
      const i = ramp.indexOf(ch)
      data[y * w + x] = i >= 0 ? i / (ramp.length - 1) : ch === " " ? 0 : 1
    }
  })
  return { w, h, data }
}

/** 由文字(只建議半形)產生遮罩,例如 "PLASMA" */
export function maskFromText(text: string, opts: { font?: string; w?: number; h?: number } = {}): AsciiMask {
  const w = opts.w ?? 160
  const h = opts.h ?? 48
  return maskFromDraw((ctx) => {
    ctx.font = opts.font ?? `800 ${Math.round(h * 0.8)}px system-ui, sans-serif`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillStyle = "#000"
    ctx.fillText(text, w / 2, h / 2 + h * 0.04, w * 0.96)
  }, w, h)
}

/* ── 內建輪廓(§4.1:醫院 = 5 個圓柱、金融 = 金庫、K8s = 方格 Pod 群) ───────────── */

function cylinder(ctx: CanvasRenderingContext2D, cx: number, top: number, rw: number, bodyH: number) {
  const ry = rw * 0.32
  // 身體:左右暗、中間亮,做出立體的密度變化
  const g = ctx.createLinearGradient(cx - rw, 0, cx + rw, 0)
  g.addColorStop(0, "rgba(0,0,0,.5)")
  g.addColorStop(0.45, "rgba(0,0,0,.95)")
  g.addColorStop(1, "rgba(0,0,0,.55)")
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(cx, top + bodyH, rw, ry, 0, 0, Math.PI)
  ctx.lineTo(cx - rw, top)
  ctx.lineTo(cx + rw, top)
  ctx.closePath()
  ctx.fill()
  // 頂面
  ctx.fillStyle = "rgba(0,0,0,.72)"
  ctx.beginPath()
  ctx.ellipse(cx, top, rw, ry, 0, 0, Math.PI * 2)
  ctx.fill()
  // 兩道環(資料庫圓柱的分層)
  ctx.strokeStyle = "rgba(0,0,0,.3)"
  ctx.lineWidth = 1.5
  for (const k of [0.36, 0.7]) {
    ctx.beginPath()
    ctx.ellipse(cx, top + bodyH * k, rw, ry, 0, 0, Math.PI)
    ctx.stroke()
  }
}

const builders = {
  hospital: () =>
    maskFromDraw((ctx, w, h) => {
      const n = 5
      const rw = w / (n * 2 + 1.6)
      for (let i = 0; i < n; i++) {
        const cx = rw * 1.8 + i * rw * 2.1
        const lift = i % 2 ? h * 0.16 : 0
        cylinder(ctx, cx, h * 0.18 + lift, rw * 0.92, h * 0.5)
      }
    }),
  finance: () =>
    maskFromDraw((ctx, w, h) => {
      const s = h * 0.86
      const x = (w - s) / 2, y = (h - s) / 2
      ctx.fillStyle = "rgba(0,0,0,.6)"
      ctx.fillRect(x, y, s, s)
      ctx.clearRect(x + s * 0.08, y + s * 0.08, s * 0.84, s * 0.84)
      ctx.fillStyle = "rgba(0,0,0,.28)"
      ctx.fillRect(x + s * 0.08, y + s * 0.08, s * 0.84, s * 0.84)
      const cx = w / 2, cy = h / 2, r = s * 0.26
      ctx.fillStyle = "rgba(0,0,0,.95)"
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalCompositeOperation = "destination-out"
      ctx.beginPath()
      ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalCompositeOperation = "source-over"
      ctx.strokeStyle = "rgba(0,0,0,.9)"
      ctx.lineWidth = s * 0.05
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3 - Math.PI / 2
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 1.35)
        ctx.stroke()
      }
      // 門閂
      ctx.fillStyle = "rgba(0,0,0,.8)"
      ctx.fillRect(x + s * 0.84, y + s * 0.3, s * 0.06, s * 0.12)
      ctx.fillRect(x + s * 0.84, y + s * 0.58, s * 0.06, s * 0.12)
    }),
  k8s: () =>
    maskFromDraw((ctx, w, h) => {
      const cols = 5, rows = 3
      const g = Math.min(w / (cols + 1), h / (rows + 0.6))
      const ox = (w - cols * g) / 2, oy = (h - rows * g) / 2
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const on = (r * 7 + c * 3) % 5 !== 1 // 留幾格空位,像有 Pod 還沒起來
          const x = ox + c * g + g * 0.12, y = oy + r * g + g * 0.12, s = g * 0.76
          ctx.fillStyle = on ? "rgba(0,0,0,.85)" : "rgba(0,0,0,.22)"
          ctx.fillRect(x, y, s, s)
          if (on) ctx.clearRect(x + s * 0.3, y + s * 0.3, s * 0.4, s * 0.4)
        }
    }),
} satisfies Record<string, () => AsciiMask>

export type MaskPreset = keyof typeof builders
const cache = new Map<MaskPreset, AsciiMask>()

/** 取內建輪廓(第一次用到才畫,之後快取) */
export function presetMask(name: MaskPreset): AsciiMask {
  let m = cache.get(name)
  if (!m) cache.set(name, (m = builders[name]()))
  return m
}

export const maskPresets = Object.keys(builders) as MaskPreset[]
