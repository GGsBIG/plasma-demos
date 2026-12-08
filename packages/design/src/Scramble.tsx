import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { motion } from "motion/react"
import { useReduced } from "./hooks"
import { dur, ease } from "./tokens"
import "./design.css"

export interface ScrambleProps {
  /** 起始文字(半形) */
  from: string
  /** 最終文字。含中文等全形字時改用「半形亂碼 → 交叉淡換」,中文不進格子 */
  to: string
  /** 整段變化時間 */
  ms?: number
  /** 亂碼用的字元,可用範圍寫法,例如 "0-9A-Z";只放半形 */
  charset?: string
  /** 開始前等待 */
  delayMs?: number
  /** 打亂幾輪後才開始一碼一碼定格(§4.3:120ms × 3) */
  scrambleSteps?: number
  /** false = 停在 from;改成 true 才開始 */
  play?: boolean
  /** 換一個值就重播 */
  replayKey?: unknown
  /** 預設用等寬字,避免亂碼時寬度跳動 */
  mono?: boolean
  onDone?: () => void
  className?: string
  style?: CSSProperties
}

const HALF = /^[\x20-\x7e]*$/

/**
 * 文字解密效果。
 * - 都是半形:不同的字先一起打亂幾輪,再由左到右逐碼定格,例如 A123456789 → A12****789。
 * - 目標含中文:先顯示同長度的半形亂碼,再跟中文交叉淡換(兩個元素疊在一起,不逐字替換)。
 * reduced-motion 時直接顯示 to。
 */
export function Scramble({
  from,
  to,
  ms = dur.enter,
  charset = "0-9A-Z",
  delayMs = 0,
  scrambleSteps = 3,
  play = true,
  replayKey,
  mono = true,
  onDone,
  className,
  style,
}: ScrambleProps) {
  const reduced = useReduced()
  const textRef = useRef<HTMLSpanElement>(null)
  const swap = !HALF.test(to) || !HALF.test(from)
  const [phase, setPhase] = useState<"idle" | "run" | "done">(reduced ? "done" : "idle")
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  const chars = expand(charset)
  const charsKey = chars.join("")

  // 起點畫面要在第一次繪製前就放好,避免閃一下空白
  useLayoutEffect(() => {
    const el = textRef.current
    if (!el) return
    if (swap) el.textContent = HALF.test(from) ? from : ""
    else el.textContent = reduced ? to : from
  }, [from, to, swap, reduced])

  useEffect(() => {
    const el = textRef.current
    if (!el) return
    if (reduced) {
      if (!swap) el.textContent = to
      setPhase("done")
      return
    }
    if (!play) {
      if (!swap) el.textContent = from
      setPhase("idle")
      return
    }
    const pool = charsKey.split("")
    const rnd = () => pool[(Math.random() * pool.length) | 0] ?? "#"
    let raf = 0
    let t0 = 0
    let lastTick = -1
    let shown = ""
    const set = (s: string) => {
      if (s !== shown) el.textContent = shown = s
    }

    if (swap) {
      // 亂碼長度:半形照字數,全形算兩格
      const width = HALF.test(from) ? from.length : visualWidth(from || to)
      const scrambleMs = ms * 0.5
      const tick = 50
      const loop = (now: number) => {
        if (!t0) t0 = now
        const e = now - t0 - delayMs
        if (e < 0) {
          raf = requestAnimationFrame(loop)
          return
        }
        const k = Math.floor(e / tick)
        if (k !== lastTick) {
          lastTick = k
          set(Array.from({ length: width }, rnd).join(""))
        }
        if (e >= scrambleMs) {
          setPhase("done")
          window.setTimeout(() => doneRef.current?.(), ms - scrambleMs)
          return
        }
        raf = requestAnimationFrame(loop)
      }
      setPhase("run")
      set(HALF.test(from) ? from : "")
      raf = requestAnimationFrame(loop)
      return () => cancelAnimationFrame(raf)
    }

    const L = Math.max(from.length, to.length)
    const diff: number[] = []
    for (let i = 0; i < L; i++) if (from[i] !== to[i]) diff.push(i)
    if (!diff.length) {
      set(to)
      setPhase("done")
      return
    }
    const settleEach = Math.min(60, (ms * 0.4) / diff.length)
    const scrambleMs = Math.max(0, ms - settleEach * diff.length)
    const tick = Math.max(40, scrambleMs / Math.max(1, scrambleSteps))
    const cur = Array.from({ length: L }, (_, i) => from[i] ?? "")
    const loop = (now: number) => {
      if (!t0) t0 = now
      const e = now - t0 - delayMs
      if (e < 0) {
        raf = requestAnimationFrame(loop)
        return
      }
      if (e >= ms) {
        set(to)
        setPhase("done")
        doneRef.current?.()
        return
      }
      const settled = e < scrambleMs ? 0 : Math.floor((e - scrambleMs) / settleEach) + 1
      const k = e < scrambleMs ? Math.floor(e / tick) : 1000 + Math.floor((e - scrambleMs) / Math.min(settleEach, 60))
      if (k !== lastTick) {
        lastTick = k
        diff.forEach((pos, j) => {
          cur[pos] = j < settled ? (to[pos] ?? "") : rnd()
        })
        set(cur.join(""))
      }
      raf = requestAnimationFrame(loop)
    }
    setPhase("run")
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [from, to, ms, charsKey, delayMs, scrambleSteps, play, replayKey, reduced, swap])

  const cls = ["pd-scramble", mono ? "pd-mono" : "", className].filter(Boolean).join(" ")

  if (!swap) {
    return (
      <span className={cls} style={style} aria-label={to} role="text">
        <span ref={textRef} aria-hidden="true" />
      </span>
    )
  }

  const t = { duration: (reduced ? dur.reduced : ms * 0.5) / 1000, ease }
  const showTo = phase === "done"
  return (
    <span className={`${cls} pd-scramble-swap`} style={style} aria-label={to} role="text">
      <motion.span
        ref={textRef}
        aria-hidden="true"
        className="pd-mono"
        initial={false}
        animate={{ opacity: showTo ? 0 : 1 }}
        transition={t}
      />
      <motion.span aria-hidden="true" className="pd-scramble-to" initial={false} animate={{ opacity: showTo ? 1 : 0 }} transition={t}>
        {to}
      </motion.span>
    </span>
  )
}

/** "0-9A-Z" → ["0",...,"9","A",...,"Z"];只保留半形可見字元 */
function expand(spec: string): string[] {
  const out: string[] = []
  for (let i = 0; i < spec.length; i++) {
    const a = spec[i]
    if (spec[i + 1] === "-" && i + 2 < spec.length) {
      const b = spec[i + 2]
      for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c++) out.push(String.fromCharCode(c))
      i += 2
    } else out.push(a)
  }
  return out.filter((c) => /[\x21-\x7e]/.test(c))
}

function visualWidth(s: string) {
  let w = 0
  for (const ch of s) w += HALF.test(ch) ? 1 : 2
  return w
}
