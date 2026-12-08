import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  ArrowLeft, ArrowRight, ChevronDown, ChevronLeft, ChevronRight, FastForward, File, FileCheck, FileCode, Folder, FolderOpen, Gauge, Lightbulb,
  Menu, Moon, Pause, Play, RotateCcw, Sun, TriangleAlert, X,
} from "lucide-react"
import { buildCourse, flatten, type Chapter, type Flat, type Kind } from "./course"
import { INDUSTRIES, industryOf, type Industry, type IndustryKey } from "./industries"
import type { Look } from "./look"
import { Scene } from "./Scene"
import logo from "./assets/brobridge-logo.webp"

const HOME = { href: "../#k8s", label: "回到 Demo 首頁" }
const AUTO_MS = 9000

/* ---------- 每個人自己的瀏覽器設定(讀寫失敗就當沒有) ---------- */
const store = {
  get(k: string) { try { return localStorage.getItem(k) } catch { return null } },
  set(k: string, v: string) { try { localStorage.setItem(k, v) } catch { /* 無痕視窗等情況 */ } },
}
const SEEN_KEY = "k8s-course:seen"
const THEME_KEY = "k8s-course:theme"
const IND_KEY = "k8s-course:industry"

/* ---------- 網址:#/產業/課/步(課、步從 1 開始) ---------- */
function parseHash(): { ind: Industry | null; li: number; st: number } {
  const m = location.hash.match(/^#\/([a-z]+)(?:\/(\d+))?(?:\/(\d+))?/)
  const ind = industryOf(m?.[1]) ?? null
  return { ind, li: Number(m?.[2] ?? 1) - 1, st: Number(m?.[3] ?? 1) - 1 }
}

export function App() {
  const [ind, setInd] = useState<Industry | null>(() => parseHash().ind ?? (location.hash ? null : industryOf(store.get(IND_KEY))))
  const [theme, setTheme] = useState<"light" | "dark">(() => (store.get(THEME_KEY) === "dark" ? "dark" : "light"))
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    store.set(THEME_KEY, theme)
  }, [theme])
  const pick = (k: IndustryKey) => {
    store.set(IND_KEY, k)
    const i = industryOf(k)!
    const keep = ind ? parseHash() : { li: 0, st: 0 }
    history.replaceState(null, "", `#/${k}/${keep.li + 1}/${keep.st + 1}`)
    setInd(i)
  }
  return (
    <div className="app">
      <header className="top">
        <a href={HOME.href} target="_top" aria-label={HOME.label}><img src={logo} alt="Brobridge" className="top-logo" /></a>
        <span className="top-title">為什麼需要 Kubernetes</span>
        <div className="top-tools">
          {ind && <IndustryMenu cur={ind} onPick={pick} />}
          <button className="icon-btn" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))} aria-label={theme === "dark" ? "切換成淺色" : "切換成深色"}>
            {theme === "dark" ? <Sun className="i" /> : <Moon className="i" />}
          </button>
        </div>
      </header>
      {ind ? <Course key={ind.key} ind={ind} /> : <Picker onPick={pick} />}
    </div>
  )
}

/* ---------- 開課前:選產業 ---------- */
function Picker({ onPick }: { onPick: (k: IndustryKey) => void }) {
  return (
    <main className="picker">
      <div className="picker-in">
        <p className="picker-k mono">COURSE · 6 CHAPTERS</p>
        <h1 className="picker-h">先選一個你熟悉的場景</h1>
        <p className="picker-lead">整門課會用這個場景當例子：同一個爆量事件，Monolith 怎麼倒下，Kubernetes 又怎麼接住。之後隨時可以在右上角切換。</p>
        <ul className="picker-grid">
          {INDUSTRIES.map((i) => (
            <li key={i.key}>
              <button className="ind-card" onClick={() => onPick(i.key)}>
                <span className="ind-ic"><i.icon className="i" /></span>
                <span className="ind-name">{i.name}</span>
                <span className="ind-app mono">{i.app}</span>
                <span className="ind-event">{i.eventShort}</span>
                <span className="ind-hot mono">{i.services[3]} {i.surge}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
function IndustryMenu({ cur, onPick }: { cur: Industry; onPick: (k: IndustryKey) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    window.addEventListener("pointerdown", close)
    return () => window.removeEventListener("pointerdown", close)
  }, [open])
  return (
    <div className="menu" ref={ref}>
      <button className="tool" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="listbox">
        <cur.icon className="i" /><span>{cur.name}</span><ChevronDown className="i" />
      </button>
      {open && (
        <ul className="menu-list" role="listbox">
          {INDUSTRIES.map((i) => (
            <li key={i.key}>
              <button role="option" aria-selected={i.key === cur.key} className={i.key === cur.key ? "on" : ""} onClick={() => { setOpen(false); onPick(i.key) }}>
                <i.icon className="i" /><span><b>{i.name}</b><em>{i.eventShort}</em></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------- 課程本體 ---------- */
function Course({ ind }: { ind: Industry }) {
  const course = useMemo(() => buildCourse(ind), [ind])
  const { lessons, flat, resolved } = useMemo(() => flatten(course), [course])
  const clamp = (n: number) => Math.max(0, Math.min(flat.length - 1, n))
  const fromHash = () => {
    const h = parseHash()
    const i = flat.findIndex((f) => f.li === h.li && f.st === h.st)
    return i >= 0 ? i : Math.max(0, flat.findIndex((f) => f.li === h.li))
  }
  const [idx, setIdx] = useState(fromHash)
  const stepOf = (i: number) => lessons[flat[i].li].lesson.steps[flat[i].st]
  const [look, setLook] = useState<Look | null>(() => stepOf(idx).look)
  const [paused, setPaused] = useState(false)
  const [auto, setAuto] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [seen, setSeen] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(store.get(SEEN_KEY) ?? "[]") as string[]) } catch { return new Set() }
  })
  const replayT = useRef(0)

  const f = flat[idx]
  const { lesson } = lessons[f.li]
  const step = lesson.steps[f.st]
  const chapter = course[f.ch]
  const extra = resolved[idx]
  const sid = (i: number) => `${flat[i].li}-${flat[i].st}`

  useEffect(() => {
    history.replaceState(null, "", `#/${ind.key}/${f.li + 1}/${f.st + 1}`)
    setSeen((s) => {
      const id = sid(idx)
      if (s.has(id)) return s
      const n = new Set(s).add(id)
      store.set(SEEN_KEY, JSON.stringify([...n]))
      return n
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, ind.key])

  const go = useCallback((n: number) => {
    const k = clamp(n)
    window.clearTimeout(replayT.current)
    setIdx(k)
    setLook(stepOf(k).look)
    setPaused(false)
    setDrawer(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flat])
  const replay = useCallback(() => {
    window.clearTimeout(replayT.current)
    setLook(null)
    setPaused(false)
    replayT.current = window.setTimeout(() => setLook(step.look), 350)
  }, [step])

  useEffect(() => {
    if (!auto || paused) return
    const t = window.setTimeout(() => (idx < flat.length - 1 ? go(idx + 1) : setAuto(false)), step.ms ?? AUTO_MS)
    return () => window.clearTimeout(t)
  }, [auto, paused, idx, go, step, flat.length])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(idx + 1)
      else if (e.key === "ArrowLeft") go(idx - 1)
      else if (e.key === " ") { e.preventDefault(); setPaused((p) => !p) }
      else if (e.key === "r" || e.key === "R") replay()
      else if (e.key === "Escape") setDrawer(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [idx, go, replay])

  const hidden = useHidden()
  const lite = useLite()
  const first = flat.findIndex((x) => x.li === f.li)
  const nextIdx = idx + 1 < flat.length ? idx + 1 : -1
  const nextLabel = nextIdx < 0 ? "" : flat[nextIdx].li !== f.li ? `下一課：${lessons[flat[nextIdx].li].lesson.title}` : lesson.steps[f.st + 1].title
  const lessonDone = (li: number) => flat.every((x, i) => x.li !== li || seen.has(sid(i)))

  return (
    <div className="body">
      <Outline course={course} flat={flat} cur={idx} done={lessonDone} onGo={go} open={drawer} onClose={() => setDrawer(false)} total={lessons.length} />

      <main className="center">
        <div className="lesson-head">
          <button className="icon-btn only-drawer" onClick={() => setDrawer(true)} aria-label="課程目錄"><Menu className="i" /></button>
          <h1 className="lesson-title" key={`t${f.li}`}>{lesson.title}</h1>
          <div className="lesson-meta">
            <span className="ch-badge mono">{chapter.n}</span>
            <span className="ch-name">{chapter.title}</span>
          </div>
        </div>
        <section className="stage-card">
          <div className="stage">
            {look && <Scene l={look} ind={ind} paused={paused || hidden} lite={lite} />}
          </div>
          <div className="stage-tools">
            <button className="icon-btn" onClick={replay} aria-label="重播"><RotateCcw className="i" /></button>
            <button className="icon-btn" onClick={() => setPaused((p) => !p)} aria-label={paused ? "繼續" : "暫停"}>{paused ? <Play className="i" /> : <Pause className="i" />}</button>
            <button className={`icon-btn${auto ? " on" : ""}`} onClick={() => setAuto((a) => !a)} aria-pressed={auto} aria-label="自動播放"><FastForward className="i" /></button>
          </div>
        </section>
        <StepBar steps={lesson.steps.map((s) => s.title)} cur={f.st} onGo={(k) => go(first + k)} onPrev={() => go(idx - 1)} onNext={() => go(idx + 1)} canPrev={idx > 0} canNext={nextIdx >= 0} />
      </main>

      <aside className="side">
        <section className="card step-card" key={idx}>
          <div className="step-top">
            <span className="step-n mono">STEP {f.st + 1} / {lesson.steps.length}</span>
            <span className={`kind kind-${KIND_CLS[step.kind]}`}>{step.kind}</span>
          </div>
          <h2 className="step-title">{step.title}</h2>
          <div className="step-body">{step.body.map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
          {step.notice && (
            <div className={`notice notice-${step.notice.tone}`}>
              <span className="notice-ic">{step.notice.tone === "warn" ? <TriangleAlert className="i" /> : <Lightbulb className="i" />}</span>
              <div><b>{step.notice.tone === "warn" ? "注意" : "提示"}</b><p>{step.notice.text}</p></div>
            </div>
          )}
          <div className="step-nav">
            <button className="btn" onClick={() => go(idx - 1)} disabled={idx === 0}><ArrowLeft className="i" /><span className="btn-text">上一步</span></button>
            {nextIdx >= 0 ? (
              <button className="btn primary" onClick={() => go(idx + 1)}><span>{nextLabel}</span><ArrowRight className="i" /></button>
            ) : (
              <button className="btn primary" onClick={() => go(0)}><span>從頭再看一次</span><RotateCcw className="i" /></button>
            )}
          </div>
        </section>

        <section className="card stats-card">
          <h3 className="card-h"><Gauge className="i" />Current state</h3>
          <ul className="stats">
            {extra.stats.map(([k, v, tone]) => (
              <li key={k} className={`stat ${tone}`}>
                <span className="stat-k">{k}</span>
                <span key={v} className="stat-v mono">{v}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card code-card">
          <h3 className="card-h"><FileCode className="i" />{extra.code.file}</h3>
          <pre className="code mono">
            {extra.code.lines.map((ln, i) => (
              <div key={`${extra.code.file}${i}`} className={`ln${extra.code.hl.includes(i) ? " hl" : ""}`}>
                <span className="ln-n">{i + 1}</span><span className="ln-t">{ln || " "}</span>
              </div>
            ))}
          </pre>
        </section>
      </aside>
    </div>
  )
}

const KIND_CLS: Record<Kind, string> = { 概念: "concept", 問題: "problem", 解法: "solution", 對照: "compare" }

/** **粗體** → <strong> */
function rich(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith("**") ? <strong key={i}>{s.slice(2, -2)}</strong> : s))
}

/* ---------- 左欄:課程目錄 ---------- */
function Outline({ course, flat, cur, done, onGo, open, onClose, total }: { course: Chapter[]; flat: Flat[]; cur: number; done: (li: number) => boolean; onGo: (i: number) => void; open: boolean; onClose: () => void; total: number }) {
  const curCh = flat[cur].ch
  const [openCh, setOpenCh] = useState<Set<number>>(() => new Set([curCh]))
  useEffect(() => setOpenCh((s) => (s.has(curCh) ? s : new Set(s).add(curCh))), [curCh])
  const doneCount = Array.from({ length: total }, (_, li) => done(li)).filter(Boolean).length
  let li = 0
  return (
    <>
      <div className={`scrim${open ? " on" : ""}`} onClick={onClose} />
      <nav className={`outline${open ? " open" : ""}`} aria-label="課程目錄">
        <div className="outline-head">
          <Folder className="i" /><b>Course</b><span className="mono">{total} lessons</span>
          <button className="icon-btn only-drawer" onClick={onClose} aria-label="關閉目錄"><X className="i" /></button>
        </div>
        <ul className="chapters">
          {course.map((ch, ci) => {
            const start = li
            li += ch.lessons.length
            const n = ch.lessons.filter((_, k) => done(start + k)).length
            const isOpen = openCh.has(ci)
            return (
              <li key={ch.n}>
                <button className={`chapter${ci === curCh ? " cur" : ""}`} aria-expanded={isOpen}
                  onClick={() => setOpenCh((s) => { const x = new Set(s); if (x.has(ci)) x.delete(ci); else x.add(ci); return x })}>
                  <ChevronRight className={`i chev${isOpen ? " open" : ""}`} />
                  {isOpen ? <FolderOpen className={`i fold${ci === curCh ? " red" : ""}`} /> : <Folder className={`i fold${ci === curCh ? " red" : ""}`} />}
                  <span className="ch-t">{ch.n}. {ch.title}</span>
                  <span className="ch-c mono">{n}/{ch.lessons.length}</span>
                </button>
                {isOpen && (
                  <ul className="lessons">
                    {ch.lessons.map((ls, k) => {
                      const L = start + k
                      const on = flat[cur].li === L
                      const Icon = done(L) ? FileCheck : File
                      return (
                        <li key={ls.title}>
                          <button className={`lesson${on ? " on" : ""}${done(L) ? " done" : ""}`} onClick={() => onGo(flat.findIndex((x) => x.li === L))} aria-current={on ? "page" : undefined}>
                            <Icon className="i" /><span>{ls.title}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
        <div className="progress">
          <b>Progress</b>
          <span className="bar"><i style={{ width: `${(doneCount / total) * 100}%` }} /></span>
          <span className="mono">{doneCount} / {total}</span>
        </div>
      </nav>
    </>
  )
}

/* ---------- 中欄下方:這一課的步驟 ---------- */
function StepBar({ steps, cur, onGo, onPrev, onNext, canPrev, canNext }: { steps: string[]; cur: number; onGo: (k: number) => void; onPrev: () => void; onNext: () => void; canPrev: boolean; canNext: boolean }) {
  return (
    <nav className="stepbar" aria-label="這一課的步驟">
      <div className="stepbar-head">
        <b className="mono">IN THIS LESSON</b>
        <span className="mono">STEP {cur + 1} / {steps.length}</span>
      </div>
      <div className="stepbar-row">
        <button className="icon-btn sm" onClick={onPrev} disabled={!canPrev} aria-label="上一步"><ChevronLeft className="i" /></button>
        <ol className="dots">
          {steps.map((t, k) => (
            <li key={t}>
              <button className={`sdot${k === cur ? " on" : k < cur ? " done" : ""}`} onClick={() => onGo(k)} aria-current={k === cur ? "step" : undefined}>
                <span className="sdot-n mono">{k + 1}</span>
                <span className="sdot-t">{t}</span>
              </button>
            </li>
          ))}
        </ol>
        <button className="icon-btn sm" onClick={onNext} disabled={!canNext} aria-label="下一步"><ChevronRight className="i" /></button>
      </div>
    </nav>
  )
}

/** 分頁切走、畫面捲出視窗時暫停所有動畫 */
function useHidden() {
  const [hidden, setHidden] = useState(() => document.hidden)
  useEffect(() => {
    let tab = document.hidden
    let off = false
    const sync = () => setHidden(tab || off)
    const onVis = () => { tab = document.hidden; sync() }
    document.addEventListener("visibilitychange", onVis)
    const io = new IntersectionObserver(([e]) => { off = !e.isIntersecting; sync() })
    io.observe(document.body)
    return () => { document.removeEventListener("visibilitychange", onVis); io.disconnect() }
  }, [])
  return hidden
}

/** 輕量模式:開場量 1 秒的畫面更新率,太低就減少動畫;系統設定「減少動態效果」也算 */
function useLite() {
  const [lite, setLite] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  useEffect(() => {
    let frames = 0
    let raf = 0
    let t0 = 0
    const tick = (t: number) => {
      if (!t0) t0 = t
      frames++
      if (t - t0 < 1000) raf = requestAnimationFrame(tick)
      else if ((frames * 1000) / (t - t0) < 45) setLite(true)
    }
    const start = window.setTimeout(() => (raf = requestAnimationFrame(tick)), 300)
    return () => { window.clearTimeout(start); cancelAnimationFrame(raf) }
  }, [])
  return lite
}
