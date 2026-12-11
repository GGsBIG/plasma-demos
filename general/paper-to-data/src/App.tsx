import { useCallback, useEffect, useMemo, useState } from "react"
import { DESIGN, LIB_CHIPS, MAIN, desktop, mobile, type Layout } from "./layouts"
import { Chip, CodePanel, Doc, Frame, Library, Pill, StepBox, TitleBlock, Txt } from "./parts"
import { buildWires } from "./wires"
import logo from "./assets/brobridge-logo.webp"

const HOME = { href: "../#paper-to-data", label: "回到 Demo 首頁" }
/** 線條畫完之後才加上箭頭 */
const BUILD_MS = 4200
/** 自動播放:每一步停留的時間 */
const HOLD_MS = 2000
/** 第 18 步「完整方案」:主流程 01→08 依序點亮,每一格間隔 */
const FINAL_TICK_MS = 1000
const FINAL = 18

type Step = {
  g: string; t: string; s: string
  /** 進行中(小方塊轉紅) */
  act?: string[]
  /** 維持黑色 */
  on?: string[]
  /** 線上跑紅色短線 */
  flow?: string[]
  /** 時間軸進度停在第幾步(0 起算)與標籤 */
  prog?: number; pill?: string
  /** 文件類型圖(第 4、9、10 步),出現時下方的 Profile 區收起來 */
  fan?: boolean
  warn?: boolean; noRule?: boolean; done?: boolean
}

const m = (...i: number[]) => i.map((k) => `m${k}`)
const a = (...i: number[]) => i.map((k) => `a${k}`)
const upTo = (n: number) => Array.from({ length: Math.max(0, n) }, (_, k) => k)
const ALL_MAIN = [...m(...upTo(8)), ...a(...upTo(7))]
const LOWER = ["d0", "d1", "d2", "d3", "lib", "code", "hdrD", "dab", "dbc", "dcd", "fail", "pub", "cmp", "load", "new"]

const mainStep = (k: number, t: string, s: string, pill: string, extra: Partial<Step> = {}): Step => ({
  g: "主流程", t, s, act: m(k), on: [...m(...upTo(k)), ...a(...upTo(k - 1))], flow: k > 0 ? a(k - 1) : [], prog: k, pill, ...extra,
})

const STEPS: Step[] = [
  mainStep(0, "原始紙本檔案", "資料都在紙上，系統讀不到", "紙本"),
  mainStep(1, "掃描成文件", "變成影像或 PDF，但內容還不是資料", "影像・PDF"),
  mainStep(2, "AI 資料萃取", "從 Image、PDF、Text 抽出文字、表格與版面", "原始內容"),
  mainStep(3, "辨識資料類型，選擇對應的 Profile", "進來的文件類型多、格式也多，要先認出是哪一類", "哪一類？", { fan: true }),
  mainStep(4, "載入 Profile（DSL & Rules）", "Profile 用 BAML 撰寫：class 定義欄位，@assert 定義驗證規則", "+ Profile"),
  mainStep(5, "分析並建立結構化數位資料", "執行 Profile 的 BAML 函式，輸出有型別、通過驗證的資料", "結構化資料"),
  mainStep(6, "貼標", "AI Agent、ETL 或第三方貼標工具，三者可互換", "已貼標"),
  mainStep(7, "進資料平台落地", "結構化且貼好標的資料寫入平台，主流程完成", "落地"),
  { g: "問題", t: "問題：類型與格式太多元", s: "版面、欄位、語意都不同，沒有通用的規則", on: ALL_MAIN, fan: true },
  { g: "問題", t: "沒有 Profile，主流程卡在第 4 步", s: "需要先為每種資料準備好 Profile", act: m(3, 4, 5), fan: true, warn: true, noRule: true },
  { g: "Profile 設計", t: "解法：先為每種資料類型設計 Profile", s: "在主流程之外加一條設計流程，從範本與測試資料開始", act: ["d0"], on: ["hdrD"] },
  { g: "Profile 設計", t: "分析資料特徵：人工或 AI", s: "找出這類文件的版面、欄位、格式與驗證條件", act: ["d1"], on: ["hdrD"], flow: ["dab"] },
  { g: "Profile 設計", t: "生成對應的 Profile", s: "把分析結果寫成 BAML：欄位型別、驗證規則與萃取函式", act: ["d2", "code"], on: ["hdrD"], flow: ["dbc"] },
  { g: "Profile 設計", t: "用測試資料驗證", s: "試跑並比對結果，不通過就修正再測", act: ["d3"], on: ["hdrD"], flow: ["dcd", "fail"] },
  { g: "Profile 設計", t: "通過後發布到 Profile 庫", s: "一種資料類型一份，每種類型只做一次", act: ["d3", "lib"], on: ["hdrD"], flow: ["pub"] },
  { g: "整合", t: "整合：Profile 庫接上主流程", s: "第 4 步比對類型，第 5 步載入對應的 BAML Profile", act: [...m(3, 4), "lib"], flow: ["cmp", "load"] },
  { g: "整合", t: "遇到新類型：只加 Profile", s: "認不出的文件回到設計流程，主流程不用改", act: [...m(3), "d0"], on: ["hdrD"], flow: ["new"] },
  { g: "整合", t: "完整方案", s: "每份文件走主流程，到第 4、5 步向 Profile 庫取用對應的 Profile",
    act: m(7), on: [...ALL_MAIN, ...LOWER], flow: [...a(...upTo(7)), "cmp", "load"], prog: 7, pill: "落地", done: true },
]
const GROUPS = ["主流程", "問題", "Profile 設計", "整合"]
const OVERVIEW = { t: "從紙本檔案到資料平台", s: "上層是每份文件都走一次的主流程，下層是每種資料類型做一次的 Profile 設計流程" }

function useNarrow() {
  const q = "(max-width: 760px)"
  const [n, setN] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setN(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return n
}

export function App() {
  const narrow = useNarrow()
  const layout = useMemo(() => (narrow ? mobile() : desktop()), [narrow])
  // 0 = 完整架構(全部黑線);1~18 = 各步驟。不自動輪播,由使用者切換
  const [step, setStep] = useState(0)
  const [ready, setReady] = useState(false)
  useEffect(() => { const t = window.setTimeout(() => setReady(true), BUILD_MS); return () => window.clearTimeout(t) }, [])

  // 自動播放:開場畫完後從第 1 步開始,播到第 18 步再回到第 1 步循環;
  // 使用者手動切換(點按鈕、方向鍵、Esc)就停止,重新整理頁面才會再開始
  const [auto, setAuto] = useState(true)
  useEffect(() => {
    if (!auto || !ready) return
    const t = window.setTimeout(() => setStep((c) => (c >= STEPS.length ? 1 : c + 1)), step === 0 ? 0 : step === FINAL ? 9 * FINAL_TICK_MS - 50 : HOLD_MS)
    return () => window.clearTimeout(t)
  }, [auto, ready, step])

  const go = useCallback((i: number) => { setAuto(false); setStep((cur) => (cur === i && i > 0 ? 0 : i)) }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowRight", "ArrowLeft", "Escape"].includes(e.key)) setAuto(false)
      if (e.key === "ArrowRight") setStep((c) => (c + 1) % (STEPS.length + 1))
      if (e.key === "ArrowLeft") setStep((c) => (c <= 0 ? STEPS.length : c - 1))
      if (e.key === "Escape") setStep(0)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const cur = step > 0 ? STEPS[step - 1] : OVERVIEW
  return (
    <div className="app">
      <header className="top">
        <a href={HOME.href} target="_top" aria-label={HOME.label}><img src={logo} alt="Brobridge" className="top-logo" /></a>
        <span className="top-title">從紙本檔案到資料平台</span>
      </header>
      <main className="stage">
        <Diagram key={narrow ? "m" : "d"} layout={layout} step={step} ready={ready} />
      </main>
      <div className="now" aria-live="polite">
        <span className="now-num">{String(step).padStart(2, "0")}</span>
        <strong>{cur.t}</strong>
        <span className="now-sub">{cur.s}</span>
      </div>
      <nav className="phases" aria-label="流程步驟">
        <button type="button" className="all" aria-pressed={step === 0} onClick={() => { setAuto(false); setStep(0) }}>
          <span className="track" aria-hidden="true" />
          <span className="num">00</span>
          <span className="lbl">完整架構</span>
        </button>
        {GROUPS.map((g) => (
          <div key={g} className="grp">
            <span className="grp-name">{g}</span>
            <div className="grp-btns">
              {STEPS.map((s, i) => s.g === g && (
                <button key={i} type="button" aria-pressed={step === i + 1} aria-label={s.t} onClick={() => go(i + 1)}>
                  <span className="track" aria-hidden="true" />
                  <span className="num">{String(i + 1).padStart(2, "0")}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </div>
  )
}

type St = "on" | "act" | "dim" | "gone"

/** 第 18 步:從第 1 步依序走到第 8 步,Profile 庫在第 4、5 步接上;走完停 2 秒,再從第 1 步重播 */
function finalAt(k: number): Step {
  const base = STEPS[FINAL - 1]
  if (k >= 7) return base
  return {
    ...base,
    act: m(k),
    on: [...m(...upTo(k)), ...a(...upTo(k - 1)), ...LOWER],
    flow: [...(k > 0 ? a(k - 1) : []), ...(k === 3 ? ["cmp"] : []), ...(k === 4 ? ["load"] : [])],
    prog: k, pill: STEPS[k].pill, done: false,
  }
}

function Diagram({ layout: L, step, ready }: { layout: Layout; step: number; ready: boolean }) {
  const [k, setK] = useState(0)
  useEffect(() => {
    setK(0)
    if (step !== FINAL) return
    const t = window.setInterval(() => setK((v) => (v + 1) % 9), FINAL_TICK_MS)
    return () => window.clearInterval(t)
  }, [step])
  // 文件類型圖與 Profile 區不會同時出現,分開算跳線與接點
  const { built, dots } = useMemo(() => {
    const f = buildWires(L.wires.filter((w) => w.id.startsWith("fan-")))
    const o = buildWires(L.wires.filter((w) => !w.id.startsWith("fan-")))
    return { built: [...o.built, ...f.built], dots: [...o.dots, ...f.dots] }
  }, [L])
  const S = step === FINAL ? finalAt(k) : step > 0 ? STEPS[step - 1] : null
  const fan = !!S?.fan
  const isFan = (id: string) => id.startsWith("fan-")
  const st = (id: string): St => {
    if (isFan(id)) return fan ? "on" : "gone"
    if (fan && LOWER.includes(id)) return "gone"
    if (!S) return "on"
    if (S.act?.includes(id)) return "act"
    if (S.on?.includes(id) || S.flow?.includes(id)) return "on"
    return "dim"
  }
  const wst = (id: string): string => {
    if (isFan(id)) return fan ? "on flowing" : "gone"
    const s = st(id)
    return S?.flow?.includes(id) ? `${s} flowing` : s
  }
  const prog = S?.prog
  const [t0, t1] = [L.tl.pts[0], L.tl.pts[L.tl.pts.length - 1]]
  const pf = prog === undefined ? 0 : prog / (L.tl.pts.length - 1)
  let order = 0
  const delay = () => ({ animationDelay: `${0.15 + order++ * 0.09}s` })

  return (
    <svg className={`dg s${step}${S ? " focus" : ""}`} viewBox={`0 0 ${L.w} ${L.h}`} role="img"
      aria-label="從紙本檔案到資料平台:上層主流程八步,紙本檔案、掃描成文件、AI 資料萃取、辨識資料類型、載入 Profile、結構化分析、貼標、資料平台;下層 Profile 設計流程四步,通過後發布到 Profile 庫,供主流程第 4、5 步使用"
      preserveAspectRatio="xMidYMin meet">
      <defs>
        <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" className="grid-minor" /></pattern>
        <pattern id="grid5" width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="url(#grid)" /><path d="M50 0H0V50" className="grid-major" />
        </pattern>
        <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
          <path d="M1 1L9 5L1 9" className="arrhead" />
        </marker>
      </defs>
      <rect x={L.frame ? 22 : 0} y={L.frame ? 22 : 0} width={L.frame ? L.w - 44 : L.w} height={L.frame ? L.h - 44 : L.h} fill="url(#grid5)" />
      {L.frame && <Frame w={L.w} h={L.h} zx={8} zy={5} />}
      {L.title && <g className="node fixed" style={delay()}><TitleBlock r={L.title} /></g>}

      {/* 標題 */}
      <g className="node fixed" style={delay()}>
        <Txt x={L.hdrMain[0]} y={L.hdrMain[1]} c="t h">主流程</Txt>
        <Txt x={L.hdrMain[0] + 66} y={L.hdrMain[1]} c="t2">每份文件走一次</Txt>
      </g>
      <g className={`node ${st("hdrD")}`} style={delay()}>
        <Txt x={L.hdrDesign[0]} y={L.hdrDesign[1]} c="t h">Profile 設計流程</Txt>
        <Txt x={L.hdrDesign[0] + 136} y={L.hdrDesign[1]} c="t2">每種資料類型做一次</Txt>
      </g>

      {/* 時間軸 */}
      <g className="node fixed tl" style={delay()}>
        <line x1={t0[0]} y1={t0[1]} x2={t1[0]} y2={t1[1]} className="ink s3" />
        <line x1={t0[0]} y1={t0[1]} x2={t1[0]} y2={t1[1]} className={`prog${L.tl.vertical ? " v" : ""}`}
          style={{ transform: L.tl.vertical ? `scaleY(${pf})` : `scaleX(${pf})` }} />
        {L.tl.pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={3.2} className={`tdot${prog !== undefined && i <= prog ? " past" : ""}`} />
        ))}
      </g>

      {/* 主流程 */}
      {L.main.map((r, i) => {
        const s = st(`m${i}`)
        const warn = S?.warn && s === "act"
        return (
          <g key={i} className={`node ${s}${warn ? " warn" : ""}`} style={delay()}>
            <StepBox r={r} tag={String(i + 1).padStart(2, "0")} title={MAIN[i].title} sub={MAIN[i].sub} icon={MAIN[i].icon} horiz={L.horiz} />
            {warn && i === 3 && (
              <g className="qmark">
                <circle cx={r.x + r.w} cy={r.y} r={11} className="redfill" />
                <text x={r.x + r.w} y={r.y + 5} textAnchor="middle" className="qtxt">?</text>
              </g>
            )}
          </g>
        )
      })}

      {/* Profile 設計流程、Profile 庫、範例 */}
      {L.design.map((r, i) => (
        <g key={i} className={`node ${st(`d${i}`)}`} style={delay()}>
          <StepBox r={r} tag={DESIGN[i].tag} title={DESIGN[i].title} sub={DESIGN[i].sub} icon={DESIGN[i].icon} horiz={L.horiz} />
        </g>
      ))}
      <g className={`node ${st("lib")}`} style={delay()}><Library r={L.lib} chips={LIB_CHIPS} /></g>
      <g className={`node ${st("code")}`} style={delay()}><CodePanel r={L.code} small={L.horiz} /></g>

      {/* 問題:類型多、格式多 */}
      <g className={`layer ${fan ? "on" : "gone"}`}>
        <Txt x={L.typesLabel[0]} y={L.typesLabel[1]} c="t h">類型多</Txt>
        {L.docs.map((d, i) => (
          <g key={i} className="fdoc" style={{ animationDelay: `${i * 0.06}s` }}>
            <Doc x={d.x} y={d.y} w={L.doc.w} h={L.doc.h} label={d.label} kind={d.kind} small={L.doc.small} />
          </g>
        ))}
        <Txt x={L.formatsLabel[0]} y={L.formatsLabel[1]} c="t h">格式多</Txt>
        {L.chips.map((c) => <Chip key={c.text} {...c} />)}
      </g>

      {/* 接線 */}
      <g className="wires">
        {built.map((w, i) => {
          const dl = { animationDelay: `${2.2 + (i / built.length) * 1.6}s` }
          const labels = Array.isArray(w.label) ? w.label : w.label ? [w.label] : []
          return (
            <g key={w.id} className={`wire ${wst(w.id)}${w.kind === "dash" ? " dash" : ""}`}>
              <path d={w.d} className="base" pathLength={w.kind === "dash" ? undefined : 1} style={dl} markerEnd={w.arrow && (ready || isFan(w.id)) ? "url(#arr)" : undefined} />
              <path d={w.d} className="flow" />
              {labels.map((l) => <text key={l.text} x={l.x} y={l.y} className="m lab wl" textAnchor={l.anchor ?? "start"} style={dl}>{l.text}</text>)}
            </g>
          )
        })}
        {dots.map((d, i) => {
          const s = d.ph.map((id) => wst(id))
          const cls = s.some((x) => x.startsWith("on") || x.startsWith("act")) ? "" : s.every((x) => x === "gone") ? " gone" : " dim"
          return <circle key={i} cx={d.p[0]} cy={d.p[1]} r={2.6} className={`jdot${cls}`} style={{ animationDelay: "3.6s" }} />
        })}
      </g>

      {/* 標籤 */}
      {S?.pill && prog !== undefined && (
        <g key={`pill-${step}-${prog}`} className="pop"><Pill cx={L.pillAt(prog)[0]} cy={L.pillAt(prog)[1]} text={S.pill} /></g>
      )}
      {S?.noRule && <g key="norule" className="pop"><Pill cx={L.noRule[0]} cy={L.noRule[1]} text="沒有通用規則" cls="warn" /></g>}
      {S?.done && (
        <g key="done" className="pop">
          <circle cx={L.done.check[0]} cy={L.done.check[1]} r={12} className="ink s1 fw" />
          <path d={`M${L.done.check[0] - 5} ${L.done.check[1]}l4 4l7 -8`} className="ink s1 redline" />
          <Pill cx={L.done.pill[0]} cy={L.done.pill[1]} text="任務完成" />
        </g>
      )}
    </svg>
  )
}
