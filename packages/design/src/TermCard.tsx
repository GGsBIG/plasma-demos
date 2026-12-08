import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { animate, motion, type Transition } from "motion/react"
import { useReduced } from "./hooks"
import { dur, ease, maxTypeMs as MAX_TYPE, stagger } from "./tokens"
import "./design.css"

export type TermTone = "fg" | "dim" | "red" | "ok"
/** 一段文字;要讓某幾個字變色(例如 SQL 方言差異 ROWNUM、TOP)就拆成多段 */
export type TermSeg = string | { text: string; tone?: TermTone }

export interface TermTable {
  head: string[]
  rows: (string | number)[][]
  /** 每欄對齊,預設數字靠右、其他靠左 */
  align?: ("l" | "r")[]
  /** 手機只留前幾欄(預設 2) */
  mobileCols?: number
}

export interface TermLine {
  /** cmd = 前面加提示符、逐字打出;out = 整行出現;comment = 灰色註解行(可放中文,不參與對齊) */
  kind?: "cmd" | "out" | "comment"
  /** 本文 */
  t?: TermSeg | TermSeg[]
  /** 行首時間戳(灰色) */
  ts?: string
  /** 行尾成功結果:true 只顯示 ✓,字串/數字顯示 ✓ 42 */
  ok?: string | number | true
  /** 行尾錯誤結果(紅色),例如 REJECTED */
  err?: string
  /** 整行顏色 */
  tone?: TermTone
  /** 結果表(英文代碼 + 數字;中文說明放面板,不放表格) */
  table?: TermTable
  /** 自訂內容(例如放 <Scramble>),整行出現,不打字 */
  content?: ReactNode
}

export interface TermCardProps {
  /** 卡片頂端的身分列,例如 agent@ai-team */
  prompt?: string
  /** cmd 行的提示符 */
  promptSymbol?: string
  lines: TermLine[]
  /** 行與行之間的間隔 */
  stepMs?: number
  /** 打字速度(每字) */
  charMs?: number
  /** 整張卡打字總時長上限;剩餘額度不夠打完一行,那行就整行直接出現 */
  maxTypeMs?: number
  /** 開始前等待(例如等積木落完 ≥ 600ms) */
  delayMs?: number
  /** 結果表逐列出現的間隔 */
  rowMs?: number
  /** 立即顯示全部(講者跳步、截圖用) */
  instant?: boolean
  /** false = 先不播(只保留卡片高度),改成 true 才開始 */
  play?: boolean
  /** 換一個值就從頭重播 */
  replayKey?: unknown
  /** alarm = 打完後底色閃紅一次 */
  tone?: "normal" | "alarm"
  /** 顯示紅色游標 */
  cursor?: boolean
  /** 先把所有行的位置排好再逐行顯示,卡片高度不會一直長(預設開) */
  reserve?: boolean
  onDone?: () => void
  className?: string
  style?: CSSProperties
}

type Seg = { text: string; tone?: TermTone }

function segs(t: TermLine["t"]): Seg[] {
  if (t == null) return []
  const arr = Array.isArray(t) ? t : [t]
  return arr.map((s) => (typeof s === "string" ? { text: s } : s))
}
const plain = (l: TermLine) => segs(l.t).map((s) => s.text).join("")

/** 位置:行 i 之前都已顯示完;行 i 打到第 c 個字(Infinity = 整行) */
interface Pos {
  i: number
  c: number
}

/**
 * 墨底、等寬字的終端卡。逐行播放:cmd 行逐字打出,其他行整行淡入;
 * instant 或 reduced-motion 時直接顯示全部。
 */
export function TermCard({
  prompt,
  promptSymbol = "›",
  lines,
  stepMs = 400,
  charMs = stagger.char,
  maxTypeMs = MAX_TYPE,
  delayMs = 0,
  rowMs = stagger.item,
  instant = false,
  play = true,
  replayKey,
  tone = "normal",
  cursor = true,
  reserve = true,
  onDone,
  className,
  style,
}: TermCardProps) {
  const reduced = useReduced()
  const all = instant || reduced
  const n = lines.length
  const [pos, setPos] = useState<Pos>(() => (all ? { i: n, c: 0 } : { i: -1, c: 0 }))
  const flashRef = useRef<HTMLDivElement>(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  // 內容有變就重播;內容用文字當 key,呼叫端每次 render 給新陣列也不會重來
  const linesKey = lines.map((l) => `${l.kind ?? ""}|${l.ts ?? ""}|${plain(l)}|${l.ok ?? ""}|${l.err ?? ""}|${l.table ? JSON.stringify(l.table.rows) : ""}`).join("\n")
  const linesRef = useRef(lines)
  linesRef.current = lines

  useEffect(() => {
    const ls = linesRef.current
    if (all) {
      setPos({ i: ls.length, c: 0 })
      doneRef.current?.()
      return
    }
    if (!play) {
      setPos({ i: -1, c: 0 })
      return
    }
    let cancelled = false
    const timers: number[] = []
    const wait = (ms: number) => new Promise<void>((r) => timers.push(window.setTimeout(r, ms)))
    ;(async () => {
      setPos({ i: -1, c: 0 })
      await wait(delayMs)
      let budget = maxTypeMs
      for (let i = 0; i < ls.length; i++) {
        if (cancelled) return
        const l = ls[i]
        const len = plain(l).length
        if ((l.kind ?? "out") === "cmd" && len * charMs <= budget) {
          budget -= len * charMs
          for (let c = 0; c <= len; c++) {
            setPos({ i, c })
            await wait(charMs)
            if (cancelled) return
          }
        }
        setPos({ i, c: Infinity })
        const extra = l.table ? l.table.rows.length * rowMs : 0
        if (i < ls.length - 1) await wait(stepMs + extra)
        else if (extra) await wait(extra)
      }
      if (cancelled) return
      setPos({ i: ls.length, c: 0 })
      doneRef.current?.()
    })()
    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
    }
  }, [linesKey, all, play, replayKey, delayMs, stepMs, charMs, maxTypeMs, rowMs])

  const done = pos.i >= n

  // alarm:打完後底色閃紅一次(opacity 0 → .25 → 0,400ms)
  useEffect(() => {
    if (!done || tone !== "alarm" || reduced || !flashRef.current) return
    const a = animate(flashRef.current, { opacity: [0, 0.25, 0] }, { duration: 0.4, ease: "easeOut" })
    return () => a.stop()
  }, [done, tone, reduced, replayKey])

  const enter: Transition | undefined = all
    ? undefined
    : { duration: (reduced ? dur.reduced : dur.state) / 1000, ease }
  const cursorAt = done ? n - 1 : pos.i

  return (
    <div
      className={["pd-term", reduced ? "pd-reduced" : "", tone === "alarm" ? "pd-term-alarm" : "", className].filter(Boolean).join(" ")}
      style={style}
      role="log"
      aria-label={prompt}
    >
      <div ref={flashRef} className="pd-term-flash" aria-hidden="true" />
      {prompt != null && (
        <div className="pd-term-head">
          <span>{prompt}</span>
          {cursor && pos.i < 0 && <Cursor />}
        </div>
      )}
      <div className="pd-term-body">
        {lines.map((l, i) => {
          const visible = i < pos.i || (i === pos.i && (pos.c > 0 || pos.c === Infinity)) || done
          if (!visible && !reserve) return null
          const full = i < pos.i || done || pos.c === Infinity
          const typing = i === pos.i && !full
          const kind = l.kind ?? "out"
          // 打字中的行:打過的字照常顯示,沒打到的字透明佔位,換行位置不會跳
          const shownChars = full ? Infinity : typing ? pos.c : 0
          const isCmd = kind === "cmd"
          return (
            <motion.div
              key={i}
              className={`pd-term-line pd-k-${kind}${l.tone ? ` pd-t-${l.tone}` : ""}`}
              initial={enter ? { opacity: 0, y: 4 } : false}
              animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: isCmd ? 0 : 4 }}
              transition={isCmd ? { duration: 0 } : enter}
              aria-hidden={!visible}
            >
              <div className="pd-term-row">
                {l.ts && <span className="pd-term-ts">{l.ts}</span>}
                {isCmd && <span className="pd-term-ps">{promptSymbol}</span>}
                <span className="pd-term-text">
                  {l.content != null ? l.content : <Typed segs={segs(l.t)} upto={shownChars} />}
                  {cursor && cursorAt === i && (typing || done) && !l.table && <Cursor />}
                </span>
                {(l.ok != null || l.err) && (
                  // 行尾結果用 CSS transition 淡入(背景分頁時 motion 的動畫可能停在半路,CSS 一定會收尾)
                  <span
                    className={`pd-term-res ${l.err ? "pd-t-red" : "pd-term-ok"}${full && visible ? " pd-on" : ""}${enter ? "" : " pd-instant"}`}
                  >
                    {l.err ?? (l.ok === true ? "✓" : `✓ ${l.ok}`)}
                  </span>
                )}
              </div>
              {l.table && <Table table={l.table} show={full && visible} enter={enter} rowMs={rowMs} />}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

function Typed({ segs, upto }: { segs: Seg[]; upto: number }) {
  let left = upto
  return (
    <>
      {segs.map((s, k) => {
        const cls = s.tone ? `pd-t-${s.tone}` : undefined
        if (left >= s.text.length) {
          left -= s.text.length
          return <span key={k} className={cls}>{s.text}</span>
        }
        const a = s.text.slice(0, Math.max(0, left))
        const b = s.text.slice(Math.max(0, left))
        left = 0
        return (
          <span key={k} className={cls}>
            {a}
            <span className="pd-ghost">{b}</span>
          </span>
        )
      })}
    </>
  )
}

function Cursor() {
  return <span className="pd-cursor" aria-hidden="true">▌</span>
}

function Table({
  table,
  show,
  enter,
  rowMs,
}: {
  table: TermTable
  show: boolean
  enter: Transition | undefined
  rowMs: number
}) {
  const keep = table.mobileCols ?? 2
  const isNum = (v: string | number) => typeof v === "number" || /^[\d,.\s%+-]+$/.test(v)
  const al = (c: number) => table.align?.[c] ?? (table.rows.every((r) => isNum(r[c] ?? "")) ? "r" : "l")
  const fmt = (v: string | number) => (typeof v === "number" ? v.toLocaleString("en-US") : v)
  const hide = (c: number) => (c >= keep ? " pd-col-m-hide" : "")
  return (
    <table className="pd-term-table">
      <thead>
        <tr>
          {table.head.map((h, c) => (
            <th key={c} className={`pd-a-${al(c)}${hide(c)}`}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((r, k) => (
          <motion.tr
            key={k}
            initial={enter ? { opacity: 0 } : false}
            animate={{ opacity: show ? 1 : 0 }}
            transition={enter ? { ...enter, delay: show ? (k * rowMs) / 1000 : 0 } : undefined}
          >
            {r.map((v, c) => (
              <td key={c} className={`pd-a-${al(c)}${hide(c)}`}>{fmt(v)}</td>
            ))}
          </motion.tr>
        ))}
      </tbody>
    </table>
  )
}
