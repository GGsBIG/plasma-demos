import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ArrowUp, BookOpen, ChevronDown, Database, Sparkles } from "lucide-react"
import type { ChatSpec, ChatTurn } from "../types"

/* AI Agent 對話框(AI 問答導入後,放在左邊說明欄):現代 AI 對話介面的樣子,但不寫任何產品名。
   全部由步驟時鐘 t 決定(暫停、重播、減少動態效果都跟著時鐘走);二次確認時 App 讓時鐘停在 spec.hold,
   觀眾點快速回覆(或 Enter)才繼續,自動播放時 autoPickMs 後代點第一個。 */

const TYPE_MS = 75 // 輸入列打字速度(每字)
const CPS = 32 // 回覆串流速度(每秒字數)

interface Props {
  spec: ChatSpec
  t: number
  choice: number | null // 觀眾選的快速回覆(還沒選 = null)
  onPick: (i: number) => void
  auto: boolean
  paused: boolean
  narrow: boolean
}

export function ChatPanel({ spec, t, choice, onPick, auto, paused, narrow }: Props) {
  const done = !Number.isFinite(t) // 減少動態效果:直接顯示最終對話
  const pick = choice ?? (done ? 0 : null)
  const turns: ChatTurn[] = [...spec.pre, ...(pick == null ? [] : spec.post(pick))]
  const held = pick == null && t >= spec.hold
  const confirmTurn = spec.pre[spec.pre.length - 1]
  const quickAt = Math.min(spec.hold, confirmTurn.reply ? confirmTurn.reply.at + (confirmTurn.reply.text.length / CPS) * 1000 + 100 : spec.hold)

  // 自動播放:停在二次確認時,先讓第一個鈕亮一下再代點
  const [press, setPress] = useState(false)
  useEffect(() => {
    setPress(false)
    if (!held || !auto || paused) return
    const a = window.setTimeout(() => setPress(true), Math.max(0, spec.autoPickMs - 260))
    const b = window.setTimeout(() => onPick(0), spec.autoPickMs)
    return () => { window.clearTimeout(a); window.clearTimeout(b) }
  }, [held, auto, paused, spec.autoPickMs, onPick])

  // 思考步驟:思考中預設展開,想完收起來;觀眾點了就照觀眾的
  const [open, setOpen] = useState<Record<number, boolean>>({})

  // 輸入列:正在打的那一句
  let draft = ""
  let sending = false
  for (const tn of turns) {
    if (tn.typeAt == null || t < tn.typeAt || t >= tn.sendAt) continue
    draft = tn.q.slice(0, Math.min(tn.q.length, Math.floor((t - tn.typeAt) / TYPE_MS) + 1))
    sending = t >= tn.sendAt - 180
  }

  // 新訊息自動捲到底
  const log = useRef<HTMLDivElement>(null)
  const shown = turns.filter((tn) => t >= tn.sendAt).length
  const lastReply = turns.reduce((n, tn) => n + (tn.reply && t >= tn.reply.at ? Math.min(tn.reply.text.length, Math.floor(((t - tn.reply.at) / 1000) * CPS)) : 0), 0)
  const stepsShown = turns.reduce((n, tn) => n + (tn.think ? tn.think.steps.filter((s) => t >= s.at).length + (t >= tn.think.done ? 1 : 0) : 0), 0)
  const cites = turns.filter((tn) => tn.reply?.citeAt != null && t >= tn.reply.citeAt).length
  const tail = (held || (pick != null && t >= quickAt) ? 1 : 0) + (spec.closing && t >= spec.closing.at ? 1 + stream(spec.closing.text, t - spec.closing.at).length : 0)
  useLayoutEffect(() => {
    const el = log.current
    if (el) el.scrollTop = el.scrollHeight
  }, [shown, lastReply, stepsShown, cites, tail, t >= quickAt, open])

  return (
    <section className={`chat${narrow ? " m" : ""}`} aria-label="AI Agent 對話">
      <header className="chat-hd">
        <span className="chat-av" aria-hidden><Sparkles className="i" /></span>
        <span className="chat-id"><b>AI Agent</b><small>透過 MCP 連上 Plasma</small></span>
        <span className="chat-live" aria-hidden><i />已連線</span>
      </header>
      <div className="chat-log" ref={log} aria-live="polite">
        {turns.map((tn, i) => {
          if (t < tn.sendAt) return null
          const isConfirm = tn === confirmTurn
          return (
            <div key={`${i}${tn.q}`} className="chat-turn">
              <div className="msg u"><p>{tn.q}</p></div>
              {tn.think && t >= tn.think.at && <Think think={tn.think} t={t} open={open[i]} onToggle={() => setOpen((o) => ({ ...o, [i]: !(o[i] ?? t < tn.think!.done) }))} />}
              {tn.reply && t >= tn.reply.at && <Reply turn={tn} t={t} />}
              {isConfirm && t >= quickAt && pick == null && (
                <div className="chat-quick" role="group" aria-label="快速回覆">
                  {spec.options.map((o, k) => (
                    <button key={o} className={k === 0 && press ? "press" : ""} onClick={() => onPick(k)} style={{ animationDelay: `${k * 70}ms` }}>
                      {o}{k === 0 && !narrow && <kbd>Enter</kbd>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
        {spec.closing && t >= spec.closing.at && (
          <div className="msg a"><span className="chat-av sm" aria-hidden><Sparkles className="i" /></span><div className="msg-body"><p>{stream(spec.closing.text, t - spec.closing.at)}</p></div></div>
        )}
      </div>
      <div className={`chat-in${draft ? " typing" : ""}`}>
        <span className="chat-field">
          {draft ? <>{draft}<i className="chat-caret" /></> : <span className="chat-ph">{held ? "選一個，或直接輸入…" : "問 Plasma 上的資料…"}</span>}
        </span>
        <button className={`chat-send${draft ? " on" : ""}${sending ? " press" : ""}`} tabIndex={-1} aria-label="送出"><ArrowUp className="i" /></button>
      </div>
    </section>
  )
}

const stream = (text: string, dt: number) => text.slice(0, Math.max(0, Math.floor((dt / 1000) * CPS)))

function Think({ think, t, open, onToggle }: { think: NonNullable<ChatTurn["think"]>; t: number; open: boolean | undefined; onToggle: () => void }) {
  const thinking = t < think.done
  const isOpen = open ?? thinking
  const steps = think.steps.filter((s) => t >= s.at)
  const sec = Math.max(1, Math.round((think.done - think.at) / 1000))
  return (
    <div className={`think${thinking ? " busy" : ""}`}>
      <button className="think-hd" onClick={onToggle} aria-expanded={isOpen}>
        {thinking ? <span className="think-shine">思考中</span> : <span>已思考 {sec} 秒</span>}
        <ChevronDown className={`i${isOpen ? " up" : ""}`} />
      </button>
      {isOpen && (
        <ol className="think-steps">
          {steps.map((s, k) => {
            const cur = thinking && k === steps.length - 1
            return <li key={s.text} className={cur ? "cur" : ""}><i aria-hidden />{s.text}</li>
          })}
        </ol>
      )}
    </div>
  )
}

function Reply({ turn, t }: { turn: ChatTurn; t: number }) {
  const r = turn.reply!
  const text = stream(r.text, t - r.at)
  const full = text.length >= r.text.length
  const lines = text.split("\n")
  return (
    <div className="msg a">
      <span className="chat-av sm" aria-hidden><Sparkles className="i" /></span>
      <div className="msg-body">
        <p>
          {lines.map((l, k) => <span key={k} className="ln">{l}</span>)}
          {r.big && full && <span className="msg-big"><b className="mono">{r.big}</b>{r.unit}<sup className="note">示意</sup></span>}
          {!full && <i className="chat-caret" />}
        </p>
        {r.cite && r.citeAt != null && t >= r.citeAt && (
          <ul className="msg-cite">
            <li className="msg-cite-k">依據</li>
            {r.cite.map((c, k) => (
              <li key={c.text} style={{ animationDelay: `${k * 90}ms` }}>
                {c.kind === "kb" ? <BookOpen className="i" /> : <Database className="i" />}
                <span><em>{c.kind === "kb" ? "知識庫" : "唯讀查詢"}</em>{c.text.replace(/^唯讀查詢 /, "")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
