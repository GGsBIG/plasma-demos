import { useEffect, useRef, useState } from "react"
import { Check, X } from "lucide-react"
import { LayerIcon } from "./Cards"
import { CAT_COLOR } from "../kb/graph"
import { plasmaTopViewport } from "../kb/stageGeo"

/* K2 上傳視窗:代表「在 Plasma 上傳文件」這個動作,不是產品實際畫面。
   觀眾自己按 Upload(手動時不按不前進);自動播放時示範游標代點;手機是從底部滑上的整頁面板。
   檔名不寫副檔名、不寫大小;拖曳區不打開系統的檔案選擇器。
   設計師(上傳動畫):進度條跑完、打勾之後,視窗淡出,每一份文件變成一張小卡,依序錯開、沿弧線飛進 Plasma 方塊;
   每落一張,Plasma 頂面泛一圈藍色漣漪、底光一階一階變亮(像在充電)。全部落完才交回 App(onUploaded)。 */

/** 上傳的時間軸(ms,從按下 Upload 起算) */
export const UPLOAD_T = { done: 1100, fly: 1350, stagger: 60, flight: 640 }
const FLY_END = (n: number) => UPLOAD_T.fly + Math.max(0, n - 1) * UPLOAD_T.stagger + UPLOAD_T.flight + 120

export interface UpFile { id: string; name: string; layer: "A" | "B"; kind: string; cat: string; locked?: boolean }

export const FILES: UpFile[] = [
  { id: "d_tbl", name: "存款系統_資料表說明", layer: "A", kind: "資料表", cat: "table" },
  { id: "d_dict", name: "資料字典", layer: "A", kind: "欄位定義", cat: "table" },
  { id: "d_code", name: "代碼對照表", layer: "A", kind: "代碼", cat: "code" },
  { id: "d_spec", name: "存款系統規格書", layer: "A", kind: "系統文件", cat: "table" },
  { id: "d_metric", name: "指標口徑說明", layer: "A", kind: "口徑", cat: "metric" },
  { id: "d_cardtbl", name: "信用卡系統_資料表說明", layer: "A", kind: "資料表", cat: "table" },
  { id: "d_dep", name: "存款作業手冊", layer: "B", kind: "作業手冊", cat: "manual" },
  { id: "d_card", name: "信用卡業務規章", layer: "B", kind: "規章", cat: "rule" },
  { id: "d_faq", name: "客服 FAQ", layer: "B", kind: "FAQ", cat: "manual" },
  { id: "d_aml", name: "洗錢防制作業要點", layer: "B", kind: "規章 · 限部門", cat: "rule", locked: true },
  { id: "d_branch", name: "分行作業規範", layer: "B", kind: "規章", cat: "rule" },
  { id: "d_complaint", name: "客訴處理手冊", layer: "B", kind: "作業手冊", cat: "manual" },
]

type Phase = "open" | "uploading" | "done" | "leaving"
interface Fly { id: string; name: string; layer: "A" | "B"; x: number; y: number; dx: number; dy: number; i: number }

interface Props {
  auto: boolean // 自動播放:示範游標代點
  instant: boolean // 減少動態效果
  narrow: boolean
  trigger: number // 講者按 → / Enter / 空白鍵:等於按 Upload
  target: { x: number; y: number } | null // Plasma 在舞台上的位置(視窗收進去)
  paused: boolean
  onUploaded: (ids: string[]) => void
  onCancel: () => void
}

export function UploadDialog({ auto, instant, narrow, trigger, target, paused, onUploaded, onCancel }: Props) {
  const [checked, setChecked] = useState(() => new Set(FILES.map((f) => f.id)))
  const [phase, setPhase] = useState<Phase>("open")
  const [ready, setReady] = useState(instant)
  const [hint, setHint] = useState(false)
  const [cursor, setCursor] = useState<"" | "show" | "move" | "press">("")
  const [flash, setFlash] = useState(0)
  const [flies, setFlies] = useState<Fly[]>([])
  const [hit, setHit] = useState<{ x: number; y: number } | null>(null)
  const flyLayer = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const timers = useRef<number[]>([])
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, instant ? 0 : ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  useEffect(() => { later(1400, () => setReady(true)) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const upload = () => {
    if (phase !== "open" || checked.size === 0) return
    setHint(false)
    setPhase("uploading")
    const ids = FILES.filter((f) => checked.has(f.id)).map((f) => f.id)
    later(UPLOAD_T.done, () => setPhase("done"))
    later(UPLOAD_T.fly, () => { launch(ids); setPhase("leaving") })
    later(instant ? 0 : FLY_END(ids.length), () => onUploaded(ids))
  }
  // 文件飛進 Plasma:從清單每一列的位置出發(視窗座標)
  const launch = (ids: string[]) => {
    if (instant || !box.current) return
    const to = plasmaTopViewport() ?? (target && box.current.offsetParent ? { x: box.current.offsetParent.getBoundingClientRect().left + target.x, y: box.current.offsetParent.getBoundingClientRect().top + target.y } : null)
    if (!to) return
    const rows = box.current.querySelectorAll<HTMLElement>(".up-row")
    const out: Fly[] = []
    FILES.forEach((f, k) => {
      if (!ids.includes(f.id)) return
      const r = rows[k]?.getBoundingClientRect()
      if (!r) return
      // 手機的清單可能捲到看不見:從面板底部附近出發
      const y = Math.min(Math.max(r.top + r.height / 2, 40), window.innerHeight - 40)
      const x = r.left + Math.min(150, r.width * 0.4)
      out.push({ id: f.id, name: f.name, layer: f.layer, x, y, dx: to.x - x, dy: to.y - y, i: out.length })
    })
    setHit(to)
    setFlies(out)
  }
  useEffect(() => {
    const host = flyLayer.current
    if (!host || !flies.length || !hit) return
    const anims: Animation[] = []
    const hitEl = host.querySelector<HTMLElement>(".up-hit-glow")
    host.querySelectorAll<HTMLElement>(".up-fly").forEach((el, k) => {
      const f = flies[k]
      const side = (f.i % 2 ? 1 : -1) * (40 + (f.i % 4) * 18) // 弧線左右交錯
      const delay = f.i * UPLOAD_T.stagger
      anims.push(el.animate([
        { transform: "translate3d(0, 0, 0) scale(1)", opacity: 0, easing: "cubic-bezier(.2,.7,.3,1)" },
        { transform: "translate3d(0, -6px, 0) scale(1.04)", opacity: 1, offset: 0.12, easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: `translate3d(${f.dx * 0.5 + side}px, ${f.dy * 0.5 - 60}px, 0) scale(.72)`, opacity: 1, offset: 0.55, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: `translate3d(${f.dx}px, ${f.dy}px, 0) scale(.12)`, opacity: 0.2 },
      ], { duration: UPLOAD_T.flight, delay, fill: "both" }))
      // 落點:一圈等角漣漪
      const ring = document.createElement("i")
      ring.className = "up-hit"
      ring.style.left = `${hit.x}px`
      ring.style.top = `${hit.y}px`
      host.appendChild(ring)
      anims.push(ring.animate([{ transform: "scale(.25)", opacity: 0.95 }, { transform: "scale(1.5)", opacity: 0 }], { duration: 520, delay: delay + UPLOAD_T.flight - 40, easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" }))
    })
    // 底光:每落一張亮一階,最後一張落定後收掉
    if (hitEl) {
      const n = flies.length
      const steps: Keyframe[] = [{ opacity: 0, transform: "scale(.7)" }]
      flies.forEach((_, k) => steps.push({ opacity: 0.25 + (0.75 * (k + 1)) / n, transform: `scale(${0.8 + (0.4 * (k + 1)) / n})`, offset: (k * UPLOAD_T.stagger + UPLOAD_T.flight) / (FLY_END(n) - UPLOAD_T.fly) }))
      steps.push({ opacity: 1, transform: "scale(1.2)" })
      anims.push(hitEl.animate(steps, { duration: FLY_END(n) - UPLOAD_T.fly, easing: "linear", fill: "both" }))
    }
    return () => { anims.forEach((a) => a.cancel()); host.querySelectorAll(".up-hit").forEach((e) => e.remove()) }
  }, [flies, hit])
  // 暫停:飛行中的文件一起停
  useEffect(() => {
    flyLayer.current?.getAnimations({ subtree: true }).forEach((a) => (paused ? a.pause() : a.play()))
  }, [paused])

  const uploadRef = useRef(upload)
  uploadRef.current = upload

  // 講者鍵盤
  useEffect(() => { if (trigger > 0 && ready) uploadRef.current() }, [trigger, ready])
  // 手動:2.5 秒還沒按,按鈕外圈擴散提示
  useEffect(() => {
    if (!ready || auto || phase !== "open") return
    const id = window.setTimeout(() => setHint(true), 1100)
    return () => window.clearTimeout(id)
  }, [ready, auto, phase])
  // 自動播放:游標出現 → 移到 Upload → 按下(手機不出游標,改成按鈕閃兩下)
  useEffect(() => {
    if (!auto || phase !== "open" || paused) return
    const ts: number[] = []
    const at = (ms: number, f: () => void) => ts.push(window.setTimeout(f, instant ? 0 : ms))
    if (narrow) {
      at(1800, () => setHint(true))
      at(2900, () => uploadRef.current())
    } else {
      at(1800, () => setCursor("show"))
      at(1900, () => setCursor("move"))
      at(2700, () => setCursor("press"))
      at(2820, () => uploadRef.current())
      at(3200, () => setCursor(""))
    }
    return () => ts.forEach(clearTimeout)
  }, [auto, phase, narrow, instant, paused])

  const toggle = (id: string) => {
    if (phase !== "open") return
    setChecked((s) => {
      const n = new Set(s)
      if (n.has(id)) { if (n.size > 1) n.delete(id) } else n.add(id)
      return n
    })
  }

  // 文件飛出去的同時,視窗本身往下沉、淡出(不再整個縮進 Plasma)
  const leave: React.CSSProperties | undefined = phase === "leaving" ? { transform: narrow ? "translateY(40%)" : "translateY(14px) scale(.97)", opacity: 0, pointerEvents: "none" } : undefined
  // 游標的位置(相對視窗)
  let cur: React.CSSProperties | undefined
  if (cursor && box.current && btn.current) {
    const b = btn.current.getBoundingClientRect()
    const r = box.current.getBoundingClientRect()
    const end = { x: b.left - r.left + b.width * 0.6, y: b.top - r.top + b.height * 0.6 }
    const start = { x: r.width / 2, y: r.height / 2 }
    const p = cursor === "show" ? start : end
    cur = { transform: `translate(${p.x}px, ${p.y}px) scale(${cursor === "press" ? 0.9 : 1})` }
  }

  const n = checked.size
  return (
    <div className={`up-veil${phase === "leaving" ? " out" : ""}${instant ? " instant" : ""}`}>
      <div ref={box} className={`up${narrow ? " sheet" : ""}`} style={leave} role="dialog" aria-label="上傳文件到知識庫">
        <div className="up-bar">
          <span>Plasma · 知識庫</span>
          <button className="up-x" onClick={onCancel} aria-label="關閉"><X className="i" /></button>
        </div>
        <div className="up-head"><b>上傳文件到知識庫</b><span className="note">示意</span></div>
        {!narrow && (
          <button className={`up-drop${flash ? " flash" : ""}`} key={flash} onClick={() => setFlash((f) => f + 1)} tabIndex={-1}>
            拖曳檔案到這裡
          </button>
        )}
        <ul className="up-list">
          {FILES.map((f, i) => {
            const on = checked.has(f.id)
            const st = phase === "open" ? "" : phase === "uploading" ? "busy" : "ok"
            return (
              <li key={f.id} className={`up-row${on ? "" : " off"} ${on ? st : ""}`} style={{ animationDelay: `${0.3 + i * 0.05}s`, ["--d" as string]: `${i * 60}ms` }}>
                <button className="up-check" onClick={() => toggle(f.id)} aria-pressed={on} aria-label={`${f.name}${on ? " 已選" : " 未選"}`}>
                  {on && <Check className="i" />}
                </button>
                <LayerIcon layer={f.layer} color={CAT_COLOR[f.cat]} />
                <span className="up-name">{f.name}</span>
                <span className="up-kind">{f.kind}</span>
                <span className="up-prog">{on && phase !== "open" && <i />}{on && (phase === "done" || phase === "leaving") && <Check className="i ok" />}</span>
              </li>
            )
          })}
        </ul>
        <div className="up-foot">
          <span className="up-count">{phase === "done" || phase === "leaving" ? `${n} 份文件已上傳` : `已選 ${n} 份文件`}</span>
          <button className="up-cancel" onClick={onCancel}>取消</button>
          <button ref={btn} className={`up-go${hint ? " hint" : ""}${cursor === "press" ? " press" : ""}`} onClick={upload} disabled={!ready || phase !== "open"}>
            {phase === "open" ? "Upload" : phase === "uploading" ? "上傳中…" : "完成"}
          </button>
        </div>
        {cursor && phase === "open" && (
          <svg className="up-cursor" style={cur} viewBox="0 0 20 20" width="20" height="20" aria-hidden><path d="M2 1.5l14 8.2-6.2 1.3 3.6 6.6-2.6 1.4-3.6-6.6L2.6 17z" fill="#111" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" /></svg>
        )}
      </div>
      {flies.length > 0 && hit && (
        <div ref={flyLayer} className="up-flies" aria-hidden>
          <i className="up-hit-glow" style={{ left: hit.x, top: hit.y }} />
          {flies.map((f) => (
            <span key={f.id} className="up-fly" style={{ left: f.x, top: f.y }}>
              <LayerIcon layer={f.layer} /><b>{f.name}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
