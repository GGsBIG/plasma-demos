import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import type { Badge, Look } from "./look"
import { HOT, type Industry } from "./industries"

/* ================= 效能架構 =================
   1. 靜態層(SVG):底座、方塊、圖說。只有換步驟時才變;步驟裡的一次性動畫用 CSS(只動 transform/opacity)。
   2. 鏡頭:移動、縮放包住整個場景的 HTML 圖層,交給 GPU 縮放已經畫好的圖。
   3. 動態層(HTML):流動的請求點(Web Animations)和標籤針(固定螢幕大小)。

   畫面風格依 lemo-opuscar 的 Isometric Infographic 規範:
   - 真等角、不轉不歪;實心方塊沒有外框,只靠三階面色分開(頂面亮、左面原色、右面暗,暗面偏冷)。
   - 整個系統放在一塊浮空的底座上,底座邊緣看得到分層,底下一層柔和的模糊陰影。
   - 顏色代表角色,一個色相只有一種意思;主角(爆量的服務)的色相保留給它,需要聚焦時其他東西褪成暖灰。
   - 墨線只用在資訊元素上:每一步最多一根標籤針(圓點 → 直線 → 橫線 → 標題 / 數字)。 */

/* ================= 等角投影 =================
   地面座標 (x, y, z):x 往右下、y 往左下、z 往上。畫面座標 = (x − y, (x + y) / 2 − z) */
type Pt = [number, number]
const P = (x: number, y: number, z = 0): Pt => [x - y, (x + y) / 2 - z]
const pts = (a: Pt[]) => a.map((p) => p.join(",")).join(" ")

/* ================= 色票:一個色相一種角色 ================= */
const K = {
  infra: "#5a5560", // 硬體:石墨
  hyp: "#aaa294", // Hypervisor / OS:石灰
  os: "#7d90ab", // Guest OS:板岩藍
  lib: "#a9bccb", // Bins / Libs:淡板岩
  engine: "#3c7fb1", // 平台(Container Engine、Registry、Service、維運):藍
  cp: "#2d5a86", // Control Plane:深藍
  red: "#c2412f", // 故障
  v2: "#a3621f", // 主角的新版:深琥珀
  other: "#c46f8a", // 空出來給其他工作:玫瑰
  gpu: "#3e4652",
  idle: "#cfc6b6",
  plate: "#e3d8c4",
  lit: "#b42622", // 導入進度:品牌紅
}
/** 五個服務;索引 3(HOT)是主角,琥珀色只給它用 */
const SVC = ["#5a9bcb", "#3e9a8e", "#8a78b0", "#e0912f", "#8fa34a"]
const OK_DOT = "#4f9a5a" // 正常的請求
const HOT_DOT = SVC[HOT] // 爆量的請求用主角的顏色

const WORLD = { x: -1400, y: -900, w: 2800, h: 1700 }

/* ================= 每個畫面的底座(地面座標) ================= */
type Rect = { x0: number; y0: number; x1: number; y1: number }
const BT = [7, 12, 11] // 底座三層的厚度
const BTH = BT[0] + BT[1] + BT[2]
const B_MONO: Rect = { x0: -310, y0: -110, x1: 310, y1: 150 }
const B_K8S = (l: Look): Rect => ({ x0: -420, y0: -350, x1: l.cicd || l.ops ? 500 : 360, y1: l.svc ? 390 : 220 })
function boardsOf(l: Look): Rect[] {
  switch (l.scene) {
    case "mono": return [B_MONO]
    case "micro": return [{ x0: -430, y0: -360, x1: 430, y1: MICRO_EDGE }]
    case "compare": return [{ x0: -340, y0: 60, x1: 50, y1: 250 }, { x0: -20, y0: -260, x1: 370, y1: -70 }]
    case "image": return l.image === "push" ? [{ x0: 0, y0: -300, x1: 380, y1: -100 }] : [{ x0: -270, y0: 30, x1: -30, y1: 230 }, { x0: 0, y0: -300, x1: 380, y1: -100 }]
    case "sprawl": return [{ x0: -420, y0: -70, x1: 360, y1: 220 }] // 還沒有 Control Plane,底座只放主機
    case "k8s": return [B_K8S(l)]
    case "gpu": return [{ x0: -380, y0: -50, x1: 380, y1: l.gpu === "api" ? 440 : 200 }]
    case "road": return [{ x0: -470, y0: -50, x1: 490, y1: 210 }]
    case "versus": return []
  }
}

/** 鏡頭:底座投影出來的範圍,加上比底座高的東西 */
type Box4 = { x0: number; y0: number; x1: number; y1: number }
function camOf(l: Look, tall: boolean): Box4 {
  if (l.scene === "versus") return tall ? { x0: -380, y0: -440, x1: 380, y1: 450 } : { x0: -640, y0: -230, x1: 800, y1: 320 }
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  for (const r of boardsOf(l))
    for (const [x, y] of [P(r.x0, r.y0), P(r.x1, r.y0), P(r.x1, r.y1), P(r.x0, r.y1)]) {
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y + BTH + 14)
    }
  // 比底座後角還高的東西
  if (l.scene === "mono") b.y0 = Math.min(b.y0, l.mono === "clone" ? -580 : -400)
  if (l.scene === "mono" && l.mono === "clone") b.x1 = Math.max(b.x1, 660)
  if (l.scene === "compare") b.y0 = Math.min(b.y0, -300)
  if (l.scene === "image") { b.y0 = Math.min(b.y0, -200); if (l.image === "push") b.x0 = Math.min(b.x0, -300) }
  return b
}

const Ctx = createContext<{ ind: Industry; tall: boolean }>({ ind: null as unknown as Industry, tall: false })
const Layer = createContext({ R: 1, paused: false, lite: false })

/* ================= 場景 ================= */
export function Scene({ l, ind, paused, lite = false }: { l: Look; ind: Industry; paused: boolean; lite?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  let body: ReactNode = null
  if (size && size.w > 0 && size.h > 0) {
    const small = size.w < 560
    const pad = Math.min(size.w, size.h) * 0.04
    const top = l.badge ? (small ? 52 : 64) : 0 // 標籤針的字通常在上方,留一點空間
    const tall = size.h / size.w > 0.72 // 舞台偏直:Before / After 上下疊
    const b = camOf(l, tall)
    const s = Math.min((size.w - pad * 2) / (b.x1 - b.x0), (size.h - pad * 2 - top) / (b.y1 - b.y0))
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const R = Math.max(0.2, Math.min(4096 / (WORLD.w * dpr), s * 1.6))
    const tx = size.w / 2 - s * ((b.x0 + b.x1) / 2 - WORLD.x)
    const ty = (size.h + top) / 2 - s * ((b.y0 + b.y1) / 2 - WORLD.y)
    const pin = l.badge && !(l.scene === "versus" && small) ? pinOf(l, tall) : null // 手機上的 Before / After 太擠,不放針
    body = (
      <Ctx.Provider value={{ ind, tall }}>
        <Layer.Provider value={{ R, paused, lite }}>
          <div className="scene-box">
            <div className="cam" style={{ width: WORLD.w * R, height: WORLD.h * R, transform: `translate3d(${tx}px, ${ty}px, 0) scale(${s / R})` }}>
              <svg className="still" width={WORLD.w * R} height={WORLD.h * R} viewBox={`${WORLD.x} ${WORLD.y} ${WORLD.w} ${WORLD.h}`} role="img" aria-label="Architecture diagram">
                <defs>
                  <filter id="board-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16" /></filter>
                </defs>
                <Still l={l} />
              </svg>
              <Moving l={l} />
              {pin && l.badge && (
                <Pin key={`${l.badge.k}|${l.badge.v}|${l.scene}`} badge={l.badge} spec={pin} R={R} s={s} small={small}
                  screen={[tx + s * (pin.at[0] - WORLD.x), ty + s * (pin.at[1] - WORLD.y)]} view={size} />
              )}
            </div>
          </div>
        </Layer.Provider>
      </Ctx.Provider>
    )
  }
  return <div ref={box} className={`scene${paused ? " paused" : ""}${lite ? " lite" : ""}`}>{body}</div>
}

function Still({ l }: { l: Look }) {
  return (
    <g key={l.scene}>
      {boardsOf(l).map((r, i) => <Board key={i} {...r} />)}
      {l.scene === "mono" && <Mono l={l} />}
      {l.scene === "micro" && <Micro l={l} />}
      {l.scene === "compare" && <Compare mode={l.compare} />}
      {l.scene === "image" && <ImageBuild mode={l.image} />}
      {l.scene === "sprawl" && <Cluster l={{ ...l, cp: false }} sprawl />}
      {l.scene === "k8s" && <Cluster l={l} />}
      {l.scene === "gpu" && <Gpus mode={l.gpu} />}
      {l.scene === "road" && <Road lit={l.road} />}
      {l.scene === "versus" && <Versus />}
    </g>
  )
}

/* ================= 基本形狀 ================= */
/** 三階面色:頂面往暖白混 20%,右側面往冷暗色混 22%(陰影略偏冷) */
function tri(c: string, dim = false): [string, string, string] {
  const base = dim ? desat(c) : c
  return [toHex(mix(base, "#fff7e6", 0.2)), base, toHex(mix(base, "#231a2c", 0.22))]
}
/** 聚焦時,配角褪成暖灰 */
function desat(c: string) {
  const [r, g, b] = hex(c)
  const l = r * 0.3 + g * 0.55 + b * 0.15
  const grey = mix(toHex([l, l, l]), "#e9dfcb", 0.45)
  return toHex(mix(c, toHex(grey), 0.82))
}

/** 實心方塊:沒有外框,只靠三階面色;label 寫在左前面 */
function Block({ x, y, z = 0, w, d, h, c, label, size, op = 1, sub, dim = false }: { x: number; y: number; z?: number; w: number; d: number; h: number; c: string; label?: string; size?: number; op?: number; sub?: string; dim?: boolean }) {
  const est = (t: string) => [...t].reduce((n, ch) => n + (ch === " " ? 0.28 : /[A-Z0-9]/.test(ch) ? 0.64 : 0.52), 0)
  size = label ? Math.min((size ?? 16) * 1.4, (w - 14) / est(label), h * 0.6) : 0
  const [T, L, Rr] = tri(c, dim)
  const top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]
  const left = [P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)]
  const right = [P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)]
  // 每一面描同色細邊,只為了蓋掉反鋸齒的接縫,看起來不是外框
  return (
    <g opacity={op}>
      <polygon points={pts(left)} fill={L} stroke={L} strokeWidth={0.6} strokeLinejoin="round" />
      <polygon points={pts(right)} fill={Rr} stroke={Rr} strokeWidth={0.6} strokeLinejoin="round" />
      <polygon points={pts(top)} fill={T} stroke={T} strokeWidth={0.6} strokeLinejoin="round" />
      {label && (
        <g transform={`matrix(1 0.5 0 1 ${P(x, y + d, z + h).join(" ")})`}>
          <text className={`face${dim ? " dim" : ""}`} x={w / 2} y={h / 2 + (sub ? -size * 0.25 : size * 0.36)} textAnchor="middle" fontSize={size}>{label}</text>
          {sub && <text className={`face sub${dim ? " dim" : ""}`} x={w / 2} y={h / 2 + size * 0.95} textAnchor="middle" fontSize={size * 0.72}>{sub}</text>}
        </g>
      )}
    </g>
  )
}

/** 浮空的底座:頂面、邊緣三層、底下一層模糊陰影 */
function Board({ x0, y0, x1, y1 }: Rect) {
  const sh = [P(x0, y0, -BTH), P(x1, y0, -BTH), P(x1, y1, -BTH), P(x0, y1, -BTH)].map(([a, b]) => [a + 10, b + 34] as Pt)
  let z = 0
  const bands = BT.map((t, i) => {
    const zt = z
    z -= t
    return (
      <g key={i}>
        <polygon className={`bd-l bd-${i}`} points={pts([P(x0, y1, zt), P(x1, y1, zt), P(x1, y1, z), P(x0, y1, z)])} />
        <polygon className={`bd-r bd-${i}`} points={pts([P(x1, y0, zt), P(x1, y1, zt), P(x1, y1, z), P(x1, y0, z)])} />
      </g>
    )
  })
  return (
    <g>
      <polygon className="bd-shadow" points={pts(sh)} filter="url(#board-blur)" />
      {bands}
      <polygon className="bd-top" points={pts([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)])} />
    </g>
  )
}

/** 地上的圖說:大寫、字距拉開、底色描邊 */
function Caption({ at, text, size = 22 }: { at: Pt; text: string; size?: number }) {
  return <text className="caption" x={at[0]} y={at[1]} textAnchor="middle" fontSize={size}>{text}</text>
}
/** 一層淡淡的落地陰影 */
function Shadow({ x, y, w, d }: { x: number; y: number; w: number; d: number }) {
  return <polygon className="shadow" points={pts([P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)].map(([a, b]) => [a + 4, b + 6] as Pt))} />
}
/** 落下、著地時壓扁一下 */
function Drop({ children, delay = 0, cls = "drop", style }: { children: ReactNode; delay?: number; cls?: string; style?: CSSProperties }) {
  return <g className={cls} style={{ animationDelay: `${delay}s`, ...style }}>{children}</g>
}
const at = (t: number) => ({ "--in": `${t}s`, "--out": "999s" }) as CSSProperties
const until = (t: number) => ({ "--out": `${t}s` }) as CSSProperties

/* ================= 01 Monolith ================= */
const MW = 500 // 寬(x)
const MD = 110 // 深(y)
const COL = MW / 5
const MZ = { infra: 0, hyp: 44, os: 78, lib: 122, app: 156, top: 240 }
const APPH = 84
/** 請求從底座外面的空中斜斜進來,過了底座邊緣才貼平飛向目標(不會看起來掉在底座下面) */
const inbound = (x: number, y0: number, y1: number, z: number, edge: number): Pt[] => [P(x, y0, z + Math.max(0, (y0 - edge) / 2 + 28)), P(x, edge, z), P(x, y1, z)]
const monoLane = (i: number): Pt[] => inbound(-MW / 2 + COL * (i + 0.5), 270, MD / 2 + 4, MZ.app + 42, B_MONO.y1)

function MonoStack({ x = 0, y = 0, app, ghost = false, state }: { x?: number; y?: number; app: string; ghost?: boolean; state: Look["mono"] }) {
  const { ind } = useContext(Ctx)
  const x0 = x - MW / 2
  const y0 = y - MD / 2
  const down = state === "down"
  const maint = state === "maint"
  const focus = state === "spike" // 爆量時,其他服務褪色,只留主角
  const op = ghost ? 0.4 : 1
  const gc = (c: string) => (ghost ? K.idle : c)
  return (
    <g>
      {!ghost && <Shadow x={x0} y={y0} w={MW} d={MD} />}
      <Drop><Block x={x0} y={y0} z={MZ.infra} w={MW} d={MD} h={44} c={gc(K.infra)} label="Infrastructure" size={17} op={op} /></Drop>
      <Drop delay={0.1}><Block x={x0} y={y0} z={MZ.hyp} w={MW} d={MD} h={34} c={gc(K.hyp)} label="Hypervisor" op={op} /></Drop>
      <Drop delay={0.2}><Block x={x0} y={y0} z={MZ.os} w={MW} d={MD} h={44} c={gc(K.os)} label="Guest OS" size={17} op={op} /></Drop>
      <Drop delay={0.3}><Block x={x0} y={y0} z={MZ.lib} w={MW} d={MD} h={34} c={gc(K.lib)} label="Bins / Libs" op={op} /></Drop>
      {/* 五個服務格;每一格的變紅疊在自己那一格上,前後順序才對 */}
      {ind.services.map((name, i) => (
        <g key={name}>
          <Drop delay={0.45 + i * 0.07}>
            <Block x={x0 + COL * i} y={y0} z={MZ.app} w={COL} d={MD} h={APPH} c={gc(SVC[i])} label={name} op={op} dim={focus && i !== HOT} />
          </Drop>
          {!ghost && i === HOT && (state === "spike" || down) && (
            <g className="rise" style={{ animationDelay: "0.9s" }}>
              <Block x={x0 + COL * i} y={y0} z={MZ.app} w={COL} d={MD} h={APPH} c={K.red} label={name} />
            </g>
          )}
          {!ghost && i !== HOT && down && (
            <g className="seq last" style={at(1.6 + Math.abs(i - HOT) * 0.35)}>
              <Block x={x0 + COL * i} y={y0} z={MZ.app} w={COL} d={MD} h={APPH} c={K.red} label={name} />
            </g>
          )}
        </g>
      ))}
      {/* 停機上線:整個 App 變灰 */}
      {maint && (
        <g className="seq last" style={at(1.2)}>
          <Block x={x0} y={y0} z={MZ.app} w={MW} d={MD} h={APPH} c={K.idle} label={`${app} · redeploying`} size={18} />
        </g>
      )}
    </g>
  )
}
function Mono({ l }: { l: Look }) {
  const { ind } = useContext(Ctx)
  const clone = l.mono === "clone"
  return (
    <g>
      {clone && [2, 1].map((k) => (
        <g key={k} className="seq last" style={at(0.8 + k * 0.4)}>
          <MonoStack x={0} y={-170 * k} app={ind.app} ghost state="normal" />
        </g>
      ))}
      <MonoStack app={ind.app} state={l.mono} />
      <Caption at={add(P(0, MD / 2), [0, 70])} text={ind.app} />
    </g>
  )
}

/* ================= 02 Microservices ================= */
const SB = 130
const SD = 100
const MH = 76
const VMH = 36
const svcX = (i: number) => -340 + 170 * i
const MICRO_EDGE = 110
const microLane = (i: number, z: number): Pt[] => inbound(svcX(i), 250, SD / 2 + 4, z, MICRO_EDGE)
const COPIES = [-150, -300] // hot 服務加開的位置(往後排)

function Micro({ l }: { l: Look }) {
  const { ind } = useContext(Ctx)
  const vms = l.micro === "vms"
  const base = vms ? VMH : 0
  const center = P(0, 0, 60)
  const focus = l.micro === "scale"
  return (
    <g>
      {l.micro === "scale" && COPIES.slice().reverse().map((dy, k) => (
        <g key={dy} className="extra last" style={at(1.2 + (1 - k) * 0.35)}>
          <Shadow x={svcX(HOT) - SB / 2} y={dy - SD / 2} w={SB} d={SD} />
          <Block x={svcX(HOT) - SB / 2} y={dy - SD / 2} w={SB} d={SD} h={MH} c={SVC[HOT]} label={ind.services[HOT]} />
        </g>
      ))}
      {vms && COPIES.slice().reverse().map((dy, k) => (
        <g key={dy} className="seq last" style={at(1.4 + k * 0.3)}>
          <Block x={svcX(HOT) - SB / 2} y={dy - SD / 2} w={SB} d={SD} h={VMH} c={K.os} label="Booting…" size={14} op={0.45} />
        </g>
      ))}
      {ind.services.map((name, i) => {
        const x = svcX(i) - SB / 2
        const y = -SD / 2
        const c = P(svcX(i), 0, 60)
        const fail = l.micro === "fail" && i === HOT
        return (
          <g key={name}>
            <Shadow x={x} y={y} w={SB} d={SD} />
            {vms && <Drop delay={0.1 + i * 0.06}><Block x={x} y={y} w={SB} d={SD} h={VMH} c={K.os} label="Guest OS" size={14} /></Drop>}
            <g className={l.micro === "split" ? "split" : "drop"} style={{ "--dx": `${center[0] - c[0]}px`, "--dy": `${center[1] - c[1]}px`, animationDelay: `${0.2 + i * 0.1}s` } as CSSProperties}>
              <Block x={x} y={y} z={base} w={SB} d={SD} h={MH} c={SVC[i]} label={name} dim={focus && i !== HOT} />
            </g>
            {fail && (
              <g className="seq last" style={at(0.9)}>
                <Block x={x} y={y} z={base} w={SB} d={SD} h={MH} c={K.red} label={name} sub="Down" />
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
}

/* ================= 03 Containers:Machine Virtualization vs Containers ================= */
const CW = 310
const CDP = 110
const CA: [number, number] = [-300, 100] // 左:VM
const CB: [number, number] = [20, -220] // 右:容器(x + y 相同 → 畫面上同高)
const ccx = (k: number) => 8 + k * 100
function Compare({ mode }: { mode: Look["compare"] }) {
  const { ind } = useContext(Ctx)
  const pick = [0, 1, HOT]
  const cw = 94
  const stack = ([x, y]: [number, number], vm: boolean) => {
    const appZ = vm ? 126 : 106
    const late = mode === "boot" && vm
    const cy = y + 10
    const cd = CDP - 20
    return (
      <g>
        <Shadow x={x} y={y} w={CW} d={CDP} />
        <Drop><Block x={x} y={y} w={CW} d={CDP} h={40} c={K.infra} label="Infrastructure" size={17} /></Drop>
        <Drop delay={0.15}><Block x={x} y={y} z={40} w={CW} d={CDP} h={32} c={K.hyp} label={vm ? "Hypervisor" : "Operating System"} /></Drop>
        {!vm && <Drop delay={0.3}><Block x={x} y={y} z={72} w={CW} d={CDP} h={32} c={K.engine} label="Container Engine" /></Drop>}
        {pick.map((s, k) => (
          <g key={s}>
            {vm && (
              <Drop delay={0.3 + k * 0.08}>
                <Block x={x + ccx(k)} y={cy} z={72} w={cw} d={cd} h={52} c={K.os} label="Guest OS" size={15} />
              </Drop>
            )}
            {vm && mode === "os" && (
              <g className="pulse" style={{ animationDelay: `${0.8 + k * 0.2}s` }}>
                <Block x={x + ccx(k)} y={cy} z={72} w={cw} d={cd} h={52} c={K.red} label="Guest OS" size={15} />
              </g>
            )}
            <Drop delay={late ? 2.6 + k * 0.25 : 0.5 + k * 0.08}>
              <Block x={x + ccx(k)} y={cy} z={appZ} w={cw} d={cd} h={30} c={tint(SVC[s], 0.35)} label="Bins / Libs" size={13} />
            </Drop>
            <Drop delay={late ? 2.8 + k * 0.25 : 0.6 + k * 0.08}>
              <Block x={x + ccx(k)} y={cy} z={appZ + 30} w={cw} d={cd} h={32} c={SVC[s]} label={ind.services[s]} size={15} />
            </Drop>
          </g>
        ))}
      </g>
    )
  }
  return (
    <g>
      {stack(CA, true)}
      {stack(CB, false)}
      <Caption at={add(P(CA[0] + CW / 2, CA[1] + CDP), [0, 84])} text="Machine Virtualization" size={19} />
      <Caption at={add(P(CB[0] + CW / 2, CB[1] + CDP), [0, 84])} text="Containers" size={19} />
    </g>
  )
}

/* ================= 03 Containers:Image ================= */
const IM: [number, number] = [-230, 70]
const IW = 160
const ID = 120
const RG: [number, number] = [40, -260]
const RW = 300
const RD = 120
const rslot = (k: number): [number, number] => [RG[0] + 14 + k * 96, RG[1] + 18]
function ImageBuild({ mode }: { mode: Look["image"] }) {
  const { ind } = useContext(Ctx)
  const [x, y] = IM
  const hot = ind.services[HOT]
  const layers: [string, string][] = [["Base image", K.hyp], ["Dependencies", K.lib], [`${hot} code`, SVC[HOT]]]
  const tag = `${ind.hotId}:1.0`
  const imgAt = P(x + IW / 2, y + ID / 2)
  const dst = P(rslot(2)[0] + 42, rslot(2)[1] + 42, 30)
  return (
    <g>
      {mode !== "layers" && (
        <g>
          <Shadow x={RG[0]} y={RG[1]} w={RW} d={RD} />
          <Drop><Block x={RG[0]} y={RG[1]} w={RW} d={RD} h={30} c={K.engine} label="Registry" /></Drop>
          {[0, 1].map((k) => (
            <Drop key={k} delay={0.2 + k * 0.1}><Block x={rslot(k)[0]} y={rslot(k)[1]} z={30} w={84} d={84} h={46} c={SVC[k]} label={`${ind.services[k].toLowerCase()}:2.3`} size={11} /></Drop>
          ))}
        </g>
      )}
      {mode === "layers" && layers.map(([t, c], k) => (
        <Drop key={t} delay={0.3 + k * 0.6}>
          {k === 0 && <Shadow x={x} y={y} w={IW} d={ID} />}
          <Block x={x} y={y} z={k * 34} w={IW} d={ID} h={34} c={c} label={t} />
        </Drop>
      ))}
      {mode === "build" && (
        <>
          <Shadow x={x} y={y} w={IW} d={ID} />
          {layers.map(([t, c], k) => (
            <g key={t} className="die" style={until(1.1)}><Block x={x} y={y} z={k * 34} w={IW} d={ID} h={34} c={c} label={t} /></g>
          ))}
          <g className="extra last" style={at(1.2)}><Block x={x} y={y} w={IW} d={ID} h={102} c={SVC[HOT]} label={tag} size={18} sub="Image" /></g>
        </>
      )}
      {mode === "push" && (
        <g transform={`translate(${dst.join(" ")})`}>
          <g className="slide" style={{ "--dx": `${imgAt[0] - dst[0]}px`, "--dy": `${imgAt[1] - dst[1] - 40}px`, animationDelay: "0.6s" } as CSSProperties}>
            <Block x={-42} y={-42} w={84} d={84} h={46} c={SVC[HOT]} label={tag} size={11} />
          </g>
        </g>
      )}
      {mode !== "push" && <Caption at={add(P(x + IW / 2, y + ID), [0, 66])} text="Dockerfile" />}
    </g>
  )
}

/* ================= 04 Kubernetes(以及「容器多了沒人管」) ================= */
const NW = 220
const ND = 180
const NODE: [number, number][] = [[-360, 0], [-120, 0], [120, 0]] // 斜排,畫面比較方
const PS = 28 // Pod 邊長
const slotOf = (n: number, k: number): [number, number] => [NODE[n][0] + 22 + (k % 5) * 38, NODE[n][1] + 22 + Math.floor(k / 5) * 38]
const CPX: [number, number] = [-120, -300]
const CPW = 160
const SVCAT: [number, number] = [-10, 330]
const OPS = (k: number): [number, number] => [80 + k * 135, -320] // Control Plane 右邊沿 x 排,誰都不擋誰的字
type PodItem = { key: string; n: number; k: number; c: string; cls?: string; style?: CSSProperties }

/** 依狀態排出每個節點上的 Pod */
function podPlan(l: Look, sprawl: boolean): PodItem[] {
  const out: PodItem[] = []
  const used = [0, 0, 0]
  const take = (n: number) => used[n]++
  if (sprawl) {
    // 沒人管:分布不均,有兩個掛了
    const per = [11, 5, 2]
    let s = 0
    per.forEach((cnt, n) => {
      for (let i = 0; i < cnt; i++) out.push({ key: `s${n}-${i}`, n, k: take(n), c: (n === 0 && i === 3) || (n === 1 && i === 2) ? K.red : SVC[s++ % 5], style: { animationDelay: `${0.3 + (n * 6 + i) * 0.06}s` } })
    })
    return out
  }
  // 其他服務:每台各一份
  for (let n = 0; n < 3; n++)
    [0, 1, 2, 4].forEach((s, j) => out.push({ key: `o${s}-${n}`, n, k: take(n), c: SVC[s], style: { animationDelay: `${0.5 + (n * 4 + j) * 0.05}s` } }))
  const hotC = l.ver === "v2" || l.ver === "back" ? K.v2 : SVC[HOT]
  const live = l.nodeDown ? [0, 1] : [0, 1, 2]
  // hot 服務:輪流放到每台
  const n0 = Math.max(l.replicas, l.from)
  for (let i = 0; i < n0; i++) {
    const n = i % 3
    const k = take(n)
    const key = `h${i}`
    if (l.replicas > l.from && i >= l.from) out.push({ key, n, k, c: SVC[HOT], cls: "extra last", style: at(1.2 + (i - l.from) * 0.12) })
    else if (l.replicas < l.from && i >= l.replicas) out.push({ key, n, k, c: SVC[HOT], cls: "die", style: until(1.2 + (i - l.replicas) * 0.08) })
    else if ((l.ver === "roll" || l.ver === "back") && i < 3) {
      const [ca, cb] = l.ver === "roll" ? [SVC[HOT], K.v2] : [K.v2, SVC[HOT]]
      out.push({ key, n, k, c: ca, cls: "die", style: until(1 + i * 1.3) })
      out.push({ key: `${key}b`, n, k, c: cb, cls: "extra last", style: at(1.3 + i * 1.3) })
    } else if (l.crash && i === 1) {
      out.push({ key, n, k, c: hotC, cls: "die", style: until(2.2) })
      out.push({ key: `${key}r`, n, k, c: K.red, cls: "flash", style: { "--in": "1s", "--out": "2.2s" } as CSSProperties })
      out.push({ key: "heal", n: 2, k: 9, c: hotC, cls: "extra last", style: at(3) })
    } else out.push({ key, n, k, c: hotC })
  }
  // 整台節點掛了:上面的 Pod 消失,搬到其他節點
  if (l.nodeDown) {
    const gone = out.filter((p) => p.n === 2 && !p.cls)
    gone.forEach((p, j) => {
      p.cls = "die"
      p.style = until(1.4)
      const n = live[j % 2]
      out.push({ key: `${p.key}m`, n, k: take(n), c: p.c, cls: "extra last", style: at(2.4 + j * 0.15) })
    })
  }
  // 縮回之後:其他工作接手空出來的資源
  if (l.others) for (let i = 0; i < 9; i++) {
    const n = i % 3
    out.push({ key: `w${i}`, n, k: take(n), c: K.other, cls: "extra last", style: at(2.4 + i * 0.12) })
  }
  return out
}
const hotPods = (l: Look) => podPlan(l, false).filter((p) => (p.c === SVC[HOT] || p.c === K.v2) && p.cls !== "die" && !p.key.endsWith("r"))
const podTop = (p: { n: number; k: number }): Pt => {
  const [x, y] = slotOf(p.n, p.k)
  return P(x + PS / 2, y + PS / 2, 34 + PS)
}

function Cluster({ l, sprawl = false }: { l: Look; sprawl?: boolean }) {
  const { ind } = useContext(Ctx)
  const pods = l.pods ? podPlan(l, sprawl) : []
  // 聚焦:擴充那一步只留主角的顏色;縮回那一步只留接手的工作
  const focus = !sprawl && (l.replicas > l.from || l.others)
  const keep = (c: string) => (l.others ? c === K.other : c === SVC[HOT])
  return (
    <g>
      {l.cicd && <Pipeline />}
      {l.ops && ["Metrics", "Logs", "RBAC"].map((t, k) => (
        <Drop key={t} delay={0.5 + k * 0.15}>
          <Shadow x={OPS(k)[0]} y={OPS(k)[1]} w={120} d={75} />
          <Block x={OPS(k)[0]} y={OPS(k)[1]} w={120} d={75} h={44} c={K.engine} label={t} />
        </Drop>
      ))}
      {l.cp && (
        <g>
          <Shadow x={CPX[0]} y={CPX[1]} w={CPW} d={CPW} />
          <Drop delay={0.2}><Block x={CPX[0]} y={CPX[1]} w={CPW} d={CPW} h={80} c={K.cp} label="Control Plane" size={18} /></Drop>
        </g>
      )}
      {NODE.map(([x, y], n) => (
        <g key={n}>
          <Shadow x={x} y={y} w={NW} d={ND} />
          <Drop delay={n * 0.1}><Block x={x} y={y} w={NW} d={ND} h={34} c={K.infra} label={sprawl ? `Host ${n + 1}` : `Node ${n + 1}`} /></Drop>
          {l.nodeDown && n === 2 && <g className="seq last" style={at(0.9)}><Block x={x} y={y} w={NW} d={ND} h={34} c={K.red} label="Node 3 · NotReady" /></g>}
        </g>
      ))}
      {[...pods].sort((a, b) => {
        const [ax, ay] = slotOf(a.n, a.k)
        const [bx, by] = slotOf(b.n, b.k)
        return ax + ay - (bx + by)
      }).map((p) => {
        const [x, y] = slotOf(p.n, p.k)
        return (
          <g key={p.key} className={p.cls ?? "drop"} style={p.style}>
            <Block x={x} y={y} z={34} w={PS} d={PS} h={PS} c={p.c} dim={focus && !keep(p.c)} />
          </g>
        )
      })}
      {l.svc && (
        <g>
          <Shadow x={SVCAT[0] - 90} y={SVCAT[1] - 30} w={180} d={60} />
          <Drop delay={0.3}><Block x={SVCAT[0] - 90} y={SVCAT[1] - 30} w={180} d={60} h={34} c={K.engine} label={`${ind.hotId}-svc`} size={14} /></Drop>
        </g>
      )}
    </g>
  )
}
const pipeAt = (k: number): [number, number] => [100 + k * 140, -330]
const pipePath = (): Pt[] => [P(pipeAt(0)[0] + 45, pipeAt(0)[1] + 45, 20), P(pipeAt(2)[0] + 45, pipeAt(2)[1] + 45, 20), P(CPX[0] + CPW, CPX[1] + CPW / 2, 40)]
function Pipeline() {
  const names: [string, string][] = [["Git", K.cp], ["Build", K.hyp], ["Registry", K.engine]]
  return (
    <g>
      {names.map(([t, c], k) => (
        <Drop key={t} delay={0.2 + k * 0.15}>
          <Shadow x={pipeAt(k)[0]} y={pipeAt(k)[1]} w={90} d={90} />
          <Block x={pipeAt(k)[0]} y={pipeAt(k)[1]} w={90} d={90} h={40} c={c} label={t} size={13} />
        </Drop>
      ))}
    </g>
  )
}

/* ================= 05 GPU ================= */
const GX = (k: number): [number, number] => [-330 + k * 170, 0]
const GW = 150
const TEAMS = ["Team A", "Team B", "Team C", "Team D"]
const GAPI: [number, number] = [-70, 360]
function Gpus({ mode }: { mode: Look["gpu"] }) {
  const pool = mode !== "owned"
  const slices = [[0, 1, 0, 2], [3, 0, 1, -1], [2, 2, 3, 1], [1, 3, 0, 2]]
  const tc = [SVC[0], SVC[1], SVC[2], SVC[HOT]]
  return (
    <g>
      {[0, 1, 2, 3].map((k) => {
        const [x, y] = GX(k)
        const busy = k % 2 === 0
        return (
          <g key={k}>
            <Shadow x={x} y={y} w={GW} d={GW} />
            <Drop delay={k * 0.1}><Block x={x} y={y} w={GW} d={GW} h={40} c={K.gpu} label={`GPU ${k + 1}`} size={14} /></Drop>
            {pool && <g className="fade-in" style={{ animationDelay: "0.4s" }}><Block x={x} y={y} z={40} w={GW} d={GW} h={18} c={K.plate} /></g>}
            {!pool && <Drop delay={0.4 + k * 0.1}><Block x={x + 15} y={y + 15} z={40} w={GW - 30} d={GW - 30} h={28} c={busy ? tc[k] : K.idle} label={busy ? TEAMS[k] : "Idle"} size={13} /></Drop>}
            {pool && [0, 1, 2, 3].map((q) => {
              const owner = slices[k][q]
              const qx = x + 12 + (q % 2) * 64
              const qy = y + 12 + Math.floor(q / 2) * 64
              return <Drop key={q} delay={0.9 + k * 0.12 + q * 0.06}><Block x={qx} y={qy} z={58} w={60} d={60} h={18} c={owner < 0 ? K.idle : tc[owner]} /></Drop>
            })}
          </g>
        )
      })}
      {mode === "api" && (
        <g>
          <Shadow x={GAPI[0] - 90} y={GAPI[1] - 40} w={180} d={80} />
          <Drop delay={0.3}><Block x={GAPI[0] - 90} y={GAPI[1] - 40} w={180} d={80} h={34} c={K.engine} label="Model API" /></Drop>
        </g>
      )}
    </g>
  )
}

/* ================= 06 Getting started ================= */
const STEPS = ["Assess", "Pilot", "Platform", "Expand", "Optimize"]
const roadX = (k: number) => -420 + k * 175
function Road({ lit }: { lit: number }) {
  return (
    <g>
      {STEPS.map((t, k) => {
        const x = roadX(k)
        const on = k < lit
        return (
          <g key={t}>
            <Shadow x={x} y={0} w={160} d={160} />
            <Drop delay={0.2 + k * 0.15}><Block x={x} y={0} w={160} d={160} h={24 + k * 26} c={on ? K.lit : K.idle} label={t} size={16} sub={`0${k + 1}`} /></Drop>
          </g>
        )
      })}
    </g>
  )
}

/* ================= 最後:Before vs After(兩塊底座並排) ================= */
const VS = {
  wide: { mono: { tx: -340, ty: 60, k: 0.62 }, k8s: { tx: 400, ty: 20, k: 0.5 }, cap: [[-340, 268], [400, 268]] },
  tall: { mono: { tx: 12, ty: -205, k: 0.62 }, k8s: { tx: -17, ty: 232, k: 0.5 }, cap: [[-12, 10], [-12, 430]] },
}
function Versus() {
  const { ind, tall } = useContext(Ctx)
  const v = tall ? VS.tall : VS.wide
  const k8s: Look = { scene: "k8s", traffic: "off", mono: "normal", micro: "split", compare: "both", image: "layers", cp: true, replicas: ind.peak, from: ind.peak, others: false, crash: false, nodeDown: false, ver: "v1", svc: false, pods: true, cicd: false, ops: false, gpu: "owned", road: 0, badge: null }
  return (
    <g>
      <g transform={`translate(${v.mono.tx} ${v.mono.ty}) scale(${v.mono.k})`}><Board {...B_MONO} /><MonoStack app={ind.app} state="down" /></g>
      <g transform={`translate(${v.k8s.tx} ${v.k8s.ty}) scale(${v.k8s.k})`}><Board {...B_K8S(k8s)} /><Cluster l={k8s} /></g>
      <Caption at={v.cap[0] as Pt} text="Before · Monolith" size={20} />
      <Caption at={v.cap[1] as Pt} text="After · Kubernetes" size={20} />
    </g>
  )
}

/* ================= 標籤針的位置(畫面座標)與方向 =================
   方向依每一站決定,字不能蓋住主角;沒指定就看左右哪邊放得下 */
type PinSpec = { at: Pt; dir?: "left" | "right"; down?: boolean; up?: number }
function pinOf(l: Look, tall: boolean): PinSpec | null {
  const hotCol = (z = MZ.app + APPH): Pt => P(-MW / 2 + COL * (HOT + 0.5), 0, z)
  const A = (at: Pt, o: Omit<PinSpec, "at"> = {}): PinSpec => ({ at, ...o })
  switch (l.scene) {
    case "mono":
      if (l.mono === "clone") return A(P(0, -340, MZ.app + APPH))
      if (l.mono === "maint") return A(P(0, 0, MZ.app + APPH))
      return A(hotCol())
    case "micro": {
      const base = l.micro === "vms" ? VMH : 0
      if (l.micro === "fail") return A(P(svcX(0), 0, MH))
      if (l.micro === "scale") return A(P(svcX(HOT), COPIES[1], MH))
      if (l.micro === "vms") return A(P(svcX(HOT), COPIES[1], VMH))
      return A(P(svcX(HOT), 0, base + MH))
    }
    case "compare":
      // 兩疊中間的空檔
      if (l.compare === "os") return A(P(CA[0] + ccx(2) + 47, CA[1] + 55, 188), { dir: "right" })
      return A(P(CB[0] + ccx(1) + 47, CB[1] + 55, 168))
    case "image":
      if (l.image === "push") return A(P(rslot(2)[0] + 42, rslot(2)[1] + 42, 76))
      return A(P(IM[0] + IW / 2, IM[1] + ID / 2, 102))
    case "sprawl": return A(P(NODE[0][0] + 110, NODE[0][1] + 60, 34 + PS))
    case "k8s": {
      if (l.cicd) return A(P(pipeAt(0)[0] + 45, pipeAt(0)[1] + 45, 40), { dir: "right", up: 120 })
      if (l.ops) return A(P(OPS(2)[0] + 60, OPS(2)[1] + 37, 44), { dir: "left", down: true })
      if (l.svc) return A(P(SVCAT[0] + 70, SVCAT[1], 34), { dir: "left", down: true })
      if (l.nodeDown) return A(P(NODE[2][0] + NW / 2, NODE[2][1] + ND / 2, 34))
      if (l.others) { const w = podPlan(l, false).find((p) => p.key === "w0"); return w ? A(podTop(w)) : null }
      if (l.crash) { const h = podPlan(l, false).find((p) => p.key === "heal"); return h ? A(podTop(h)) : null }
      const hp = hotPods(l)
      if (!hp.length) return null
      return l.replicas > l.from ? A(podTop(hp[0]), { dir: "left", up: 120 }) : A(podTop(hp[hp.length - 1]))
    }
    case "gpu":
      if (l.gpu === "api") return A(P(GAPI[0] + 50, GAPI[1], 34), { down: true })
      return A(P(GX(1)[0] + GW / 2, GX(1)[1] + GW / 2, l.gpu === "pool" ? 76 : 68))
    case "road": {
      const k = Math.max(0, l.road - 1)
      return A(P(roadX(k) + 80, 80, 24 + k * 26))
    }
    case "versus": {
      const m = (tall ? VS.tall : VS.wide).mono
      const [x, y] = hotCol()
      return A([m.tx + x * m.k, m.ty + y * m.k])
    }
  }
}

/** 標籤針:圓點 → 直線 → 橫線 → 標題 / 數字。放在鏡頭裡跟著場景走,但反向縮放,字在螢幕上永遠同樣大 */
function Pin({ badge, spec, R, s, screen, view, small }: { badge: Badge; spec: PinSpec; R: number; s: number; screen: Pt; view: { w: number; h: number }; small: boolean }) {
  const a = spec.at
  const k = small ? 0.72 : 1
  const up = Math.round((spec.up ?? 64) * k)
  const len = Math.round(40 * k)
  const textW = Math.max(badge.k.length * 10.5, badge.v.length * 16) * k + 12
  // 依偏好順序試:指定(或預設往右)的方向 → 另一邊 → 往下的兩邊;第一個整個放得進舞台、又不壓到右上角按鈕的就用它
  const tools = { x: view.w - 150, y: 60 }
  /** 超出多少 px(0 = 放得下) */
  const over = (left: boolean, down: boolean) => {
    const x0 = left ? screen[0] - len - 10 - textW : screen[0] + len + 10
    const x1 = x0 + textW
    const y0 = down ? screen[1] + up - 22 * k : screen[1] - up - 22 * k
    const y1 = y0 + 62 * k
    const tool = y0 < tools.y ? Math.max(0, x1 - tools.x) : 0
    return Math.max(0, 8 - x0) + Math.max(0, x1 - (view.w - 8)) + Math.max(0, 6 - y0) + Math.max(0, y1 - (view.h - 6)) + tool
  }
  const prefL = spec.dir === "left"
  const prefD = spec.down ?? false
  const tries: [boolean, boolean][] = [[prefL, prefD], [!prefL, prefD], [prefL, !prefD], [!prefL, !prefD]]
  const [left, down] = tries.find(([l, d]) => over(l, d) === 0) ?? [...tries].sort((a, b) => over(...a) - over(...b))[0]
  const cls = `pin${badge.tone ? ` ${badge.tone}` : ""}${down ? " down" : ""}${left ? " left" : ""}${small ? " small" : ""}`
  return (
    <div className={cls} style={{ left: (a[0] - WORLD.x) * R, top: (a[1] - WORLD.y) * R, transform: `scale(${R / s})`, "--up": `${up}px`, "--len": `${len}px` } as CSSProperties}>
      <i className="pin-leader" />
      <i className="pin-rule" />
      <i className="pin-dot" />
      <div className="pin-text">
        {badge.k && <b className="pin-t">{badge.k}</b>}
        <span className="pin-n">{badge.v}</span>
      </div>
    </div>
  )
}

/* ================= 動態層:請求點 ================= */
function Moving({ l }: { l: Look }) {
  const spike = l.traffic === "spike"
  const out: ReactNode[] = []
  if (l.traffic === "off") return null
  if (l.scene === "mono" && l.mono !== "maint") {
    for (let i = 0; i < 5; i++) {
      if (l.mono === "down") continue
      const hot = i === HOT && spike
      out.push(<Dots key={`m${i}${l.traffic}`} path={monoLane(i)} color={hot ? HOT_DOT : OK_DOT} heavy={hot} />)
    }
  }
  if (l.scene === "micro") {
    for (let i = 0; i < 5; i++) {
      if (l.micro === "fail" && i === HOT) continue
      const hot = i === HOT && spike
      out.push(<Dots key={`s${i}${l.traffic}${l.micro}`} path={microLane(i, (l.micro === "vms" ? VMH : 0) + 28)} color={hot ? HOT_DOT : OK_DOT} heavy={hot} />)
    }
  }
  if (l.scene === "k8s") {
    const targets = hotPods(l).slice(0, 3)
    if (l.svc) {
      out.push(<Dots key="in" path={inbound(SVCAT[0], 620, SVCAT[1] + 32, 17, B_K8S(l).y1)} color={spike ? HOT_DOT : OK_DOT} heavy={spike} />)
      targets.forEach((p, j) => out.push(<Dots key={`lb${j}`} path={[P(SVCAT[0], SVCAT[1] - 30, 34), podTop(p)]} color={spike ? HOT_DOT : OK_DOT} />))
    } else
      NODE.forEach(([x, y], n) => {
        if (l.nodeDown && n === 2) return
        out.push(<Dots key={`n${n}${l.traffic}`} path={inbound(x + NW / 2, y + ND + 260, y + ND + 4, 17, B_K8S(l).y1)} color={spike ? HOT_DOT : OK_DOT} heavy={spike} />)
      })
  }
  if (l.scene === "k8s" && l.cicd) out.push(<Dots key="ci" path={pipePath()} color={K.cp} square />)
  if (l.scene === "gpu" && l.gpu === "api") out.push(<Dots key="api" path={inbound(GAPI[0], GAPI[1] + 260, GAPI[1] + 42, 17, 440)} color={OK_DOT} />)
  return <>{out}</>
}

function along(path: Pt[], cum: number[], d: number): Pt {
  let i = 1
  while (i < cum.length - 1 && cum[i] < d) i++
  const seg = cum[i] - cum[i - 1] || 1
  const t = Math.max(0, Math.min(1, (d - cum[i - 1]) / seg))
  return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t]
}

function Dots({ path, color, heavy = false, square = false }: { path: Pt[]; color: string; heavy?: boolean; square?: boolean }) {
  const { R, paused, lite } = useContext(Layer)
  const host = useRef<HTMLDivElement>(null)
  const cum = [0]
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  const total = cum[cum.length - 1]
  const spacing = (heavy ? 26 : 70) * (lite ? 1.7 : 1)
  const speed = heavy ? 260 : 170
  const n = Math.max(1, Math.floor(total / spacing))
  const key = `${R}|${path.map((p) => p.map((v) => v.toFixed(0)).join(",")).join(";")}|${n}`

  useLayoutEffect(() => {
    const el = host.current
    if (!el) return
    const fade = Math.min(0.15, 24 / total)
    const ds = new Set([0, total * fade, total * (1 - fade), total, ...cum])
    const frames = [...ds].sort((a, b) => a - b).map((d) => {
      const [x, y] = along(path, cum, d)
      const off = d / total
      return { offset: off, opacity: off < fade ? off / fade : off > 1 - fade ? (1 - off) / fade : 1, transform: `translate3d(${(x - WORLD.x) * R}px, ${(y - WORLD.y) * R}px, 0)` }
    })
    const dur = (total / speed) * 1000
    const anims = [...el.children].map((dot, i) => (dot as HTMLElement).animate(frames, { duration: dur, iterations: Infinity, delay: -(dur * i) / n + 600, easing: "linear" }))
    return () => anims.forEach((a) => a.cancel())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  useEffect(() => {
    host.current?.getAnimations({ subtree: true }).forEach((a) => (paused ? a.pause() : a.play()))
  }, [paused, key])

  const size = (square ? 12 : heavy ? 11 : 12) * R
  return (
    <div ref={host} className="fx">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={`dot${square ? " sq" : ""}`} style={{ width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, background: color }} />
      ))}
    </div>
  )
}

/* ================= 小工具 ================= */
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]]
function hex(c: string) {
  const n = parseInt(c.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const toHex = (a: number[]) => `#${a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`
const mix = (a: string, b: string, t: number) => { const A = hex(a); const B = hex(b); return A.map((v, i) => v + (B[i] - v) * t) }
const tint = (c: string, k: number) => toHex(mix(c, "#ffffff", k))
