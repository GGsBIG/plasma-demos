import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { ChevronLeft, ChevronRight, Moon, Pause, Play, RotateCcw, ShieldCheck, Sun, TriangleAlert } from "lucide-react"
import type { Side, StoryDef, StoryId } from "./types"
import type { Look } from "./model"
import { CDC } from "./cdc"
import { KB } from "./kb"
import { AI } from "./ai"
import { useStepClock } from "./clock"
import { GapBar } from "./parts/GapBar"
import { AnswerCard, TellerCard, MapCard, SqlCard, DeniedTerm, FieldCard, SyncCard } from "./parts/Cards"
import { UploadDialog, FILES } from "./parts/UploadDialog"
import { DbSupport } from "./parts/Overlays"
import { ChatPanel } from "./parts/ChatPanel"
import { FlowBar, RecordFlow } from "./parts/RecordFlow"
import { IsoStage, frameBounds, type Area, type Cam } from "./parts/IsoStage"
import { KnowledgeGraph, PAL_DARK, PAL_LIGHT, type Box } from "./kb/KnowledgeGraph"
import logo from "./assets/brobridge-logo.png"
import logoDark from "./assets/brobridge-logo-dark.png"

/* 金融業 v3 · 導入前／導入後切換版(CEO 2026-11-27:要 2026-11-19 以前醫院 demo 的風格)。
   一頁一個痛點;舞台右上角切換「導入前｜導入 Plasma 後」(按 P 也可以),旁邊是重播。
   左邊說明欄、下方一列「自動播放 · 兩篇切換 · 頁籤」;頁首右上角明暗切換。
   網址:#cdc/step=2、#kb/step=1/after */

export const STORIES: Record<StoryId, StoryDef> = { cdc: CDC, kb: KB, ai: AI }
const ALL_FILES = FILES.map((f) => f.id)
const HINT_KEY = "plasma-hint-done"
const THEME_KEY = "theme"
const SPLIT_KEY = "plasma-split" // 手機:使用者拉過的舞台高度(占螢幕高的比例)
const store = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* 無痕模式存不了 */ } },
}

function parseHash() {
  const m = location.hash.match(/^#?(cdc|kb|ai)(?:\/step=(\d+))?(\/after)?/)
  const story = (m?.[1] as StoryId) ?? "cdc"
  const n = STORIES[story].pages.length
  return { story, page: Math.max(0, Math.min(n - 1, (Number(m?.[2]) || 1) - 1)), after: !!m?.[3] }
}
const writeHash = (s: StoryId, p: number, after: boolean) => history.replaceState(null, "", `#${s}/step=${p + 1}${after ? "/after" : ""}`)

export function App() {
  const [pos, setPos] = useState(parseHash)
  const [theme, setTheme] = useState<"light" | "dark">(() => (document.documentElement.classList.contains("dark") ? "dark" : "light"))
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
    store.set(THEME_KEY, theme)
  }, [theme])
  const go = useCallback((story: StoryId, page: number, after = false) => {
    const k = Math.max(0, Math.min(STORIES[story].pages.length - 1, page))
    setPos({ story, page: k, after })
    writeHash(story, k, after)
  }, [])
  useEffect(() => {
    const on = () => setPos(parseHash())
    window.addEventListener("hashchange", on)
    return () => window.removeEventListener("hashchange", on)
  }, [])
  return <Story key={pos.story} def={STORIES[pos.story]} page={pos.page} after={pos.after} go={go} theme={theme} setTheme={setTheme} />
}

function Story({ def, page, after, go, theme, setTheme }: { def: StoryDef; page: number; after: boolean; go: (s: StoryId, p: number, after?: boolean) => void; theme: "light" | "dark"; setTheme: (t: "light" | "dark") => void }) {
  const pages = def.pages
  const pg = pages[page]
  const side: Side = after ? pg.after : pg.before
  const [paused, setPaused] = useState(false)
  const [auto, setAuto] = useState(false)
  const [rev, setRev] = useState(0)
  const narrow = useNarrow()
  const hidden = useHidden()
  const reduced = useReduced()
  const [hintDone, setHintDone] = useState(() => store.get(HINT_KEY) === "1")
  // 上傳關卡:切到這一頁的導入後,先跳出上傳視窗;按下 Upload 才長出知識庫與大腦
  const [uploaded, setUploaded] = useState<string[] | null>(null)
  const [dialog, setDialog] = useState(false)
  const [trigger, setTrigger] = useState(0)
  const waiting = side.gate === "upload" && !uploaded

  // 換頁或切換導入前後:時鐘從頭;到了上傳關卡就打開視窗
  const key = `${page}|${after}`
  const prevKey = useRef("")
  useEffect(() => {
    if (prevKey.current === key) return
    prevKey.current = key
    setRev((r) => r + 1)
    if (side.gate === "upload") { setUploaded(null); setDialog(true); setTrigger(0) }
    else setDialog(false)
    if (after && !hintDone) { setHintDone(true); store.set(HINT_KEY, "1") }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  // 對話框的二次確認:還沒選快速回覆,時鐘就停在 chat.hold(跟上傳關卡一樣等觀眾)
  const [pick, setPick] = useState<{ rev: number; i: number } | null>(null)
  const choice = pick && pick.rev === rev ? pick.i : null
  const chat = side.chat
  const t = useStepClock(rev, paused || hidden || waiting, chat && choice == null ? chat.hold : (side.end ?? 3000), reduced)
  const held = !!chat && !waiting && choice == null && Number.isFinite(t) && t >= chat.hold
  const onPick = useCallback((i: number) => setPick({ rev, i }), [rev])
  const tNow = useRef(0)
  tNow.current = t
  const look: Look = useMemo(() => {
    let l = side.look
    for (const x of side.later ?? []) if (t >= x.at) l = x.look
    return l
  }, [side, t])
  const card = side.card2 && t >= side.card2.at ? side.card2.card : side.card

  const toggle = useCallback((v?: boolean) => go(def.id, page, v ?? !after), [go, def.id, page, after])
  const goPage = useCallback((n: number) => { if (n >= 0 && n < pages.length) go(def.id, n, false) }, [go, def.id, pages.length])
  const replay = useCallback(() => {
    setRev((r) => r + 1)
    setPaused(false)
    if (side.gate === "upload") { setUploaded(null); setDialog(true) }
  }, [side])

  // 自動播放:導入前 → 導入後 → 下一頁;上傳關卡由示範游標代按
  useEffect(() => {
    if (!auto || paused || waiting || held) return
    let ms = side.ms ?? (after ? Math.max(7000, (side.end ?? 0) + 3000) : 6500)
    // 有對話框的一面:時鐘在二次確認停過,剩下的時間依目前時鐘算(減少動態效果時直接停 8 秒讓人讀)
    if (side.chat) ms = Number.isFinite(tNow.current) ? Math.max(1500, ms - tNow.current) : 8000
    const id = window.setTimeout(() => {
      if (!after) toggle(true)
      else if (page < pages.length - 1) goPage(page + 1)
      else setAuto(false)
    }, ms)
    return () => window.clearTimeout(id)
  }, [auto, paused, waiting, held, after, page, pages.length, side, toggle, goPage])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (waiting && dialog && (e.key === "Enter" || e.key === " " || e.key === "ArrowRight")) { e.preventDefault(); setTrigger((k) => k + 1); return }
      if (held && chat) {
        const n = Number(e.key)
        if (n >= 1 && n <= chat.options.length) { e.preventDefault(); onPick(n - 1); return }
        // 焦點在按鈕上時讓按鈕自己處理 Enter(觀眾可能 Tab 到第二個選項)
        if ((e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) || e.key === "ArrowRight") { e.preventDefault(); onPick(0); return }
      }
      if (e.key === "ArrowRight") goPage(page + 1)
      else if (e.key === "ArrowLeft") goPage(page - 1)
      else if (e.key === "p" || e.key === "P") toggle()
      else if (e.key === "r" || e.key === "R") replay()
      else if (e.key === " ") { e.preventDefault(); setAuto((a) => !a) }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [page, goPage, toggle, replay, waiting, dialog, held, chat, onPick])

  // ---------- 舞台版面 ----------
  const stageRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const stage = useSize(stageRef)
  const cardOnStage = !!card && !narrow
  const cardSize = useSize(cardRef, cardOnStage)
  const cardW = Math.round(Math.min(430, stage.w * 0.42))
  const top = narrow ? 52 : 76 // 右上角切換鈕
  // 手機:舞台高度剛好放得下這一頁(導入前、後取聯集)的物件,寬度貼齊左右邊界;多的高度留給下方文字區
  // 每一面各自貼齊左右邊界時需要的高度,取兩面較高的那個(切換導入前後舞台高度不變)
  // 手機:中間的拉桿可以上下拖,自由調整舞台與文字區的大小;拉過就記住(比例),每一頁都套用
  const [split, setSplit] = useState<number | null>(() => { const v = Number(store.get(SPLIT_KEY)); return v > 0 ? v : null })
  const [dragging, setDragging] = useState(false)
  const onSplitDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    const top0 = stageRef.current?.getBoundingClientRect().top ?? 0
    const vh = window.innerHeight
    setDragging(true)
    const move = (ev: PointerEvent) => {
      const h = Math.max(160, Math.min(vh - top0 - 140, ev.clientY - top0))
      setSplit(h / vh)
    }
    const up = () => {
      setDragging(false)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      setSplit((v) => { if (v) store.set(SPLIT_KEY, v.toFixed(3)); return v })
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
  }
  const resetSplit = () => { setSplit(null); store.set(SPLIT_KEY, "") }
  const autoH = useMemo(() => {
    if (!narrow || !stage.w) return 0
    let want = 0
    for (const sd of [pg.before, pg.after]) {
      const b = frameBounds([sd.look, ...(sd.later ?? []).map((x) => x.look)], true)
      const s = Math.min((stage.w - 40) / (b.x1 - b.x0), 0.62)
      want = Math.max(want, Math.ceil(top + (b.y1 - b.y0) * s + 22))
    }
    return Math.min(want, Math.round(window.innerHeight * 0.55))
  }, [narrow, stage.w, pg, top])
  const stageH = narrow && split ? Math.round(split * window.innerHeight) : autoH
  const gapH = side.flow?.bar ? (narrow ? 0 : 62) : side.gap ? (side.gap === "compare" ? 84 : narrow ? 66 : 82) : 0
  const rightPad = !narrow && (side.card || side.card2) ? cardW + 28 : 0 // 晚出現的卡也先留位置,鏡頭才不會中途跳
  let region: Box | null = null
  const SIDE = 20 // 手機:舞台左右邊界跟下方文字區一樣,物件與文字左右對齊
  const BOTTOM = narrow ? 22 : 24
  let area: Area = { x: narrow ? SIDE : 20, y: top + gapH, w: Math.max(80, stage.w - rightPad - (narrow ? SIDE * 2 : 40)), h: Math.max(80, stage.h - top - gapH - BOTTOM) }
  const graph = side.graph
  if (graph?.bg && stage.w) {
    // 大腦鋪在舞台背景,位置在 over() 裡依 Plasma 與知識庫算;這裡先給整塊舞台
    region = { x: 12, y: top + gapH, w: stage.w - rightPad - 24, h: Math.max(120, stage.h - top - gapH - 16) }
  } else if (graph && stage.w) {
    const gh = Math.max(150, (stage.h - top) * (narrow ? 0.55 : 0.6))
    region = { x: 12, y: top - (narrow ? 8 : 20), w: stage.w - rightPad - 24, h: gh }
    area = { ...area, y: region.y + gh, h: Math.max(60, stage.h - region.y - gh - (narrow ? 22 : 8)) }
  }
  const toward = region && cardOnStage ? { x: stage.w - cardW - 20, y: stage.h - Math.min(cardSize.h, 260) } : null
  const include = useMemo(() => new Set(uploaded ?? ALL_FILES), [uploaded])
  const pal = theme === "dark" ? PAL_DARK : PAL_LIGHT
  const [plasmaPx, setPlasmaPx] = useState<{ x: number; y: number } | null>(null)
  const regionBase = region
  const over = (cam: Cam) => {
    const pn = cam.node("plasma")
    if (pn && (!plasmaPx || Math.abs(plasmaPx.x - pn.x) > 1 || Math.abs(plasmaPx.y - pn.y) > 1)) queueMicrotask(() => setPlasmaPx({ x: pn.x, y: pn.y }))
    if (!regionBase || waiting) return null
    const kbn = cam.node("kb")
    const tn = graph?.tie ? cam.node(graph.tie) : null
    if (!kbn) return null
    let region: Box = regionBase
    if (graph!.bg && pn) {
      // 大腦鋪在 Plasma 與知識庫的背後:以兩者為中心,AI Agent 與提問的人留在大腦外面
      // 大腦不能大到蓋住源頭的資料庫、AI Agent 等其他積木:半寬取到最近的其他積木為止,手機再縮小
      let half = Math.min(pn.x - 8, cam.w - pn.x - 8)
      for (const id of Object.keys(look.put)) {
        if (id === "plasma" || id === "kb") continue
        const o = cam.node(id)
        if (o) half = Math.min(half, Math.abs(o.x - pn.x) - (narrow ? 8 : 60))
      }
      const w = Math.max(80, Math.min(half * 2, (pn.bottom - kbn.top) * (narrow ? 2.4 : 2.9)))
      const h = w * 0.66
      const cy = (kbn.top + pn.bottom) / 2
      region = { x: pn.x - w / 2, y: cy - h / 2, w, h }
    }
    const kg = <KnowledgeGraph spec={graph!} t={t} rev={rev} region={region} origin={{ x: kbn.x, y: kbn.top }} include={include} mobile={narrow} instant={reduced} paused={paused || hidden} dim={graph!.mode === "brain"} toward={toward} tie={tn ? { x: tn.x, y: tn.top } : null} pal={pal} />
    return graph!.bg ? <div className="kg-back">{kg}</div> : kg
  }
  // 上傳之前,知識庫還沒長出來:舞台只放 Plasma
  const frameLooks = useMemo(() => [side.look, ...(side.later ?? []).map((x) => x.look)], [side])
  const shown: Look = waiting ? { put: { plasma: look.put.plasma }, edges: [] } : look

  const cardEl = card && (
    <>
      {card.type === "answer" && <AnswerCard key={card.who + card.qa[0].q} spec={card} t={t} auto={auto} narrow={narrow} onJump={() => go("cdc", 0, true)} />}
      {card.type === "field" && <FieldCard t={t} narrow={narrow} />}
      {card.type === "term" && <DeniedTerm rev={rev} top={<DbSupport />} />}
      {card.type === "sync" && <SyncCard t={t} />}
      {card.type === "teller" && <TellerCard t={t} />}
      {card.type === "map" && <MapCard t={t} />}
      {card.type === "sql" && <SqlCard t={t} />}
    </>
  )
  const n2 = (k: number) => String(k).padStart(2, "0")
  // 大腦成形後:說明欄條列淡出(450ms),對話框從下方彈出
  const chatOn = !!chat && !waiting && t >= chat.at
  const chatIn = chatOn && t >= chat.at + 450
  const hint = !after && !hintDone && !auto

  const uploadEl = side.gate === "upload" && dialog && !uploaded && (
    <UploadDialog key={rev} auto={auto} instant={reduced} narrow={narrow} trigger={trigger} paused={paused} target={narrow ? null : plasmaPx}
      onUploaded={(ids) => { setUploaded(ids); setDialog(false); setRev((r) => r + 1) }} onCancel={() => setDialog(false)} />
  )

  return (
    <div className={`app${narrow ? " m" : ""}`}>
      <header className="hd">
        <a href="../#finance" target="_top" aria-label="回到 Plasma Demo 首頁" className="hd-logo">
          <img src={logo} alt="Brobridge" className="only-light" />
          <img src={logoDark} alt="Brobridge" className="only-dark" />
        </a>
        {!narrow && <span className="hd-title">Plasma 金融業</span>}
        <div className="hd-right">
          {pages.length > 1 && <span className="hd-count mono">{n2(page + 1)} / {n2(pages.length)}</span>}
          {!narrow && <span className="hd-help">{pages.length > 1 && "← → 換頁，"}P 切換導入前後，空白鍵自動播放</span>}
          {narrow && (
            <button className="icon-btn" onClick={() => setAuto((a) => !a)} aria-label={auto ? "停止自動播放" : "自動播放"}>{auto ? <Pause className="i" /> : <Play className="i" />}</button>
          )}
          <button className="icon-btn" onClick={() => setTheme(theme === "light" ? "dark" : "light")} aria-label={theme === "light" ? "切換為深色模式" : "切換為淺色模式"}>
            {theme === "light" ? <Sun className="i" /> : <Moon className="i" />}
          </button>
        </div>
      </header>
      <div className="progress" aria-hidden>
        {pages.map((p, i) => <span key={p.id} className={i < page ? "done" : i === page ? (after ? "done" : "half") : ""} />)}
      </div>

      <main className="main">
        <aside className={`narr${chat ? " has-chat" : ""}${chatOn ? " chat-on" : ""}`} key={`${page}${after}`}>
          <h1 className="narr-title">{side.title ?? pg.title}</h1>
          <hr />
          <span className={`narr-tag ${after ? "after" : "before"}`}>{after ? "導入 Plasma 後" : "導入前"}</span>
          {narrow && side.flow?.bar && <div className="narr-bar"><FlowBar bar={side.flow.bar} t={t} /></div>}
          {!chatIn && (
            <ul className={`narr-list${chatOn ? " out" : ""}`}>
              {side.bullets.map((b, i) => <li key={b} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>{b}</li>)}
            </ul>
          )}
          {chat && chatIn && <ChatPanel key={rev} spec={chat} t={t} choice={choice} onPick={onPick} auto={auto} paused={paused || hidden} narrow={narrow} />}
          {narrow && card && <div className="narr-card">{cardEl}</div>}
        </aside>

        {narrow && (
          <div className={`split${dragging ? " on" : ""}`} role="separator" aria-orientation="horizontal" aria-label="拖曳調整上下區塊大小,點兩下恢復預設" onPointerDown={onSplitDown} onDoubleClick={resetSplit}>
            <i />
          </div>
        )}
        <section className={`stage${dragging ? " dragging" : ""}`} ref={stageRef} style={stageH ? { height: stageH } : undefined}>
          {stage.w > 0 && <IsoStage look={shown} frame={waiting ? undefined : frameLooks} area={area} w={stage.w} h={stage.h} narrow={narrow} paused={paused || hidden} grow={side.graph?.mode === "grow" ? "kb" : undefined} over={over} inCam={side.flow ? (c) => <RecordFlow spec={side.flow!} t={t} cam={c} narrow={narrow} paused={paused || hidden} /> : undefined} />}
          <div className="stage-tools">
            <button className="round-btn" onClick={replay} aria-label="重播這一頁" title="重播這一頁（R）"><RotateCcw key={rev} className="i spin-once" /></button>
            <div className={`toggle${hint ? " hint" : ""}`} role="group" aria-label="切換導入 Plasma 前後">
              <button className={`tg before${!after ? " on" : ""}`} onClick={() => toggle(false)} aria-pressed={!after}><TriangleAlert className="i" />導入前</button>
              <button className={`tg after${after ? " on" : ""}`} onClick={() => toggle(true)} aria-pressed={after}><ShieldCheck className="i" />導入 Plasma 後</button>
              {hint && <span className="toggle-hint">點這裡看導入 Plasma 後<span>或按 P</span></span>}
            </div>
          </div>
          {side.flow?.bar && !narrow && (
            <div className="gap-slot" style={{ top }}>
              <FlowBar bar={side.flow.bar} t={t} />
            </div>
          )}
          {side.gap && (
            <div className="gap-slot" style={{ top }}>
              <GapBar mode={side.gap} t={t} instant={reduced} narrow={narrow} />
            </div>
          )}
          {cardOnStage && (
            <div ref={cardRef} key={`${page}${after}${card === side.card ? "" : "2"}`} className="card-slot" style={{ width: cardW }}>{cardEl}</div>
          )}
          {!narrow && uploadEl}
          {waiting && !dialog && (
            <button className="reopen" onClick={() => setDialog(true)} style={plasmaPx ? { left: plasmaPx.x, top: plasmaPx.y - 150 } : undefined}>上傳文件</button>
          )}
          {waiting && dialog === false && null}
          <span className="demo-note">數字皆為示意</span>
        </section>
      </main>
      {narrow && uploadEl && <div className="up-host">{uploadEl}</div>}

      <footer className="bar">
        {!narrow && (
          <button className={`auto-btn${auto ? " on" : ""}`} onClick={() => setAuto((a) => !a)}>
            {auto ? <Pause className="i" /> : <Play className="i" />}{auto ? "暫停播放" : "自動播放"}
          </button>
        )}
        <div className="bar-pill">
          <div className="stories" role="tablist" aria-label="情境">
            {Object.values(STORIES).map((d) => (
              <button key={d.id} role="tab" aria-selected={d.id === def.id} className={`story${d.id === def.id ? " on" : ""}`} onClick={() => d.id !== def.id && go(d.id, 0)}>{d.name}</button>
            ))}
          </div>
          {pages.length > 1 && <>
          <span className="bar-sep" />
          <button className="nav" onClick={() => goPage(page - 1)} disabled={page === 0} aria-label="上一頁"><ChevronLeft className="i" /></button>
          <div className="tabs">
            {pages.map((p, i) => (
              <button key={p.id} className={`tab${i === page ? " on" : ""}`} onClick={() => goPage(i)} aria-current={i === page ? "page" : undefined}>
                <span className="tab-n">{i + 1}</span><span className="tab-t">{p.short}</span>
              </button>
            ))}
          </div>
          <button className="nav" onClick={() => goPage(page + 1)} disabled={page === pages.length - 1} aria-label="下一頁"><ChevronRight className="i" /></button>
          </>}
        </div>
      </footer>
    </div>
  )
}

function useSize(ref: RefObject<HTMLElement | null>, on = true) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el || !on) return
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, on])
  return size
}
function useMedia(q: string) {
  const [n, setN] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setN(m.matches)
    m.addEventListener("change", on)
    return () => m.removeEventListener("change", on)
  }, [q])
  return n
}
const useNarrow = () => useMedia("(max-width: 760px)")
const useReduced = () => useMedia("(prefers-reduced-motion: reduce)")
function useHidden() {
  const [hidden, setHidden] = useState(() => document.hidden)
  useEffect(() => {
    const on = () => setHidden(document.hidden)
    document.addEventListener("visibilitychange", on)
    return () => document.removeEventListener("visibilitychange", on)
  }, [])
  return hidden
}
