import { useSpring } from "../clock"

/* 詐騙空窗時間條(CDC 主視覺):09:00 → 隔天 09:00 的 24 小時。
   full:09:12 銀行設警示 → 隔天 06:00 批次完成,整段紅;shrink:等同步卡出現後用彈簧縮成一小格;
   short:已縮好;compare:導入前後兩條並排(成果頁,不播動畫)。 */

const H24 = 24
const pct = (h: number) => `${(h / H24) * 100}%`
const FROM = 12 / 60 // 09:12
const TO_BATCH = 21 // 06:00
const TO_LIVE = FROM + 0.45 // 一小格(示意:畫成看得到的最小寬度)

export function GapBar({ mode, t, instant, narrow }: { mode: "full" | "shrink" | "short" | "compare"; t: number; instant: boolean; narrow: boolean }) {
  // full:紅條從 09:12 用彈簧長到 06:00;shrink:1500ms 後縮回
  const grown = mode === "full" ? t >= 800 : true
  const short = mode === "short" || (mode === "shrink" && t >= 1500)
  const target = short ? TO_LIVE - FROM : grown ? TO_BATCH - FROM : 0
  const len = useSpring(target, instant)
  const ticks = narrow ? [0, 15, 24] : [0, 3, 9, 15, 21, 24]
  const label = (h: number) => `${String((9 + h) % 24).padStart(2, "0")}:00`
  if (mode === "compare") {
    return (
      <div className="gap compare">
        <Row lenH={TO_BATCH - FROM} tag="導入前" end="06:00 才知道" ticks={ticks} label={label} />
        <Row lenH={TO_LIVE - FROM} tag="導入後" end="即時" ticks={ticks} label={label} live />
      </div>
    )
  }
  return (
    <div className="gap">
      <div className="gap-axis">
        {ticks.map((h) => <span key={h} className="gap-tick mono" style={{ left: pct(h) }}>{label(h)}</span>)}
      </div>
      <div className="gap-track">
        <span className="gap-mark" style={{ left: pct(FROM) }}>▼ 09:12 銀行臨櫃設警示</span>
        {!short && t >= 1700 && <span className="gap-mark end" style={{ left: pct(TO_BATCH) }}>▼ 06:00 批次完成</span>}
        <i className="gap-bar" style={{ left: pct(FROM), width: pct(Math.max(0, len)) }} />
        {short && <span className="gap-live" style={{ left: `calc(${pct(TO_LIVE)} + 8px)` }}>即時</span>}
      </div>
      {mode === "full" && t >= 1900 && !narrow && <p className="gap-say">這段時間，同集團的信用卡、證券還不知道</p>}
    </div>
  )
}

function Row({ lenH, tag, end, ticks, label, live }: { lenH: number; tag: string; end: string; ticks: number[]; label: (h: number) => string; live?: boolean }) {
  return (
    <div className="gap-row">
      <span className={`gap-tag${live ? " live" : ""}`}>{tag}</span>
      <div className="gap-track">
        {ticks.map((h) => <span key={h} className="gap-grid" style={{ left: pct(h) }} />)}
        <i className="gap-bar" style={{ left: pct(FROM), width: pct(lenH) }} />
        <span className="gap-live" style={{ left: `calc(${pct(FROM + lenH)} + 8px)` }}>{end}</span>
      </div>
    </div>
  )
}
