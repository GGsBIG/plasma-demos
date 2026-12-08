import { StrictMode, useEffect, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { MotionConfig } from "motion/react"
import {
  AsciiField,
  Scramble,
  TermCard,
  maskFromImage,
  maskFromText,
  type AsciiMask,
  type MaskPreset,
  type TermLine,
} from "../src"
import "../src/tokens.css"
import "./playground.css"
import bridgeDesktop from "./assets/bridge-desktop-1280.webp"
import bridgeMobile from "./assets/bridge-mobile-640.webp"

/* 圖片遮罩示範:一張去背 SVG(Plasma 圓環),用 alpha 當濃度 */
const ringSvg =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80">
      <circle cx="60" cy="40" r="30" fill="none" stroke="#000" stroke-width="12"/>
      <circle cx="60" cy="40" r="11" fill="#000" fill-opacity=".55"/>
    </svg>`,
  )

type ShapeKey = MaskPreset | "text" | "image" | "none"
const SHAPES: { key: ShapeKey; label: string }[] = [
  { key: "hospital", label: "醫院(5 圓柱)" },
  { key: "finance", label: "金融(金庫)" },
  { key: "k8s", label: "K8s(Pod 群)" },
  { key: "text", label: "文字 PLASMA" },
  { key: "image", label: "圖片遮罩" },
  { key: "none", label: "無輪廓" },
]

function FieldDemo() {
  const [key, setKey] = useState<ShapeKey>("hospital")
  const [auto, setAuto] = useState(true)
  const [paused, setPaused] = useState(false)
  const [img, setImg] = useState<AsciiMask | null>(null)
  const [text] = useState(() => maskFromText("PLASMA"))

  useEffect(() => {
    maskFromImage(ringSvg, { w: 120, h: 80 }).then(setImg)
  }, [])

  // 模擬入口頁的主標輪播:每 3.2 秒換一則
  useEffect(() => {
    if (!auto) return
    const order: ShapeKey[] = ["hospital", "finance", "k8s", "text", "image"]
    const id = window.setInterval(() => setKey((k) => order[(order.indexOf(k) + 1) % order.length]), 3200)
    return () => window.clearInterval(id)
  }, [auto])

  const shape = key === "none" ? null : key === "text" ? text : key === "image" ? img : key

  return (
    <Section
      title="AsciiField"
      note="單一 canvas、每列一次 fillText、≤ 24fps;換輪廓 600ms 逐格溶解。分頁切走或捲出畫面就停。"
    >
      <div className="pg-hero">
        <picture>
          <source media="(max-width: 767px)" srcSet={bridgeMobile} />
          <img src={bridgeDesktop} alt="" />
        </picture>
        <AsciiField className="pg-field" shape={shape} density={0.55} paused={paused} />
        <div className="pg-hero-copy">
          <p className="pg-eyebrow pd-mono">plasma://{key}</p>
          <h2>既有系統<br />不需遷移</h2>
        </div>
      </div>
      <div className="pg-controls">
        {SHAPES.map((s) => (
          <Btn key={s.key} on={key === s.key} onClick={() => { setAuto(false); setKey(s.key) }}>
            {s.label}
          </Btn>
        ))}
        <span className="pg-sep" />
        <Btn on={auto} onClick={() => setAuto((a) => !a)}>自動輪播</Btn>
        <Btn on={paused} onClick={() => setPaused((p) => !p)}>暫停(lite)</Btn>
      </div>
      <div className="pg-paper-field">
        <AsciiField shape="hospital" density={0.9} base={0.3} color="#211e1b" box={{ x: 0.05, y: 0.08, w: 0.9, h: 0.84 }} mobileBox={{ x: 0.04, y: 0.08, w: 0.92, h: 0.84 }} />
      </div>
      <p className="pg-caption">同一元件畫在奶油紙上(墨色、只有醫院輪廓)。</p>
    </Section>
  )
}

const MCP: TermLine[] = [
  { kind: "cmd", t: "list_tables", ok: 42 },
  { kind: "cmd", t: "describe_columns ADM", ok: 18 },
  {
    kind: "cmd",
    t: "query billing_by_dept",
    ok: true,
    table: {
      head: ["dept", "amount", "visits"],
      rows: [
        ["CARD", 12480300, 1820],
        ["ONC", 9112050, 1204],
        ["ORTH", 6031400, 988],
      ],
    },
  },
]

const DIALECTS: TermLine[] = [
  { kind: "comment", t: "# 同一個問題,四種方言" },
  { kind: "out", t: ["oracle  SELECT * FROM adm WHERE ", { text: "ROWNUM", tone: "red" }, " <= 10"] },
  { kind: "out", t: ["mssql   SELECT ", { text: "TOP 10", tone: "red" }, " * FROM adm"] },
  { kind: "out", t: ["mysql   SELECT * FROM adm ", { text: "LIMIT 10", tone: "red" }] },
  { kind: "out", t: ["db2     SELECT * FROM adm ", { text: "FETCH FIRST 10 ROWS ONLY", tone: "red" }] },
]

const AUDIT: TermLine[] = [
  { ts: "14:02:11", t: "ai-team  SELECT adm_mst", ok: "ok" },
  { ts: "14:02:19", t: "ai-team  SELECT bil_dtl", ok: "ok" },
  { ts: "14:03:05", t: "ai-team  DELETE adm_mst", err: "REJECTED", tone: "red" },
]

function TermDemo() {
  const [replay, setReplay] = useState(0)
  const [instant, setInstant] = useState(false)
  const [readonly, setReadonly] = useState(false)

  const del: TermLine[] = [
    { kind: "cmd", t: "DELETE FROM ADM_MST WHERE adm_dt < DATE '2020-01-01'" },
    ...(readonly ? [{ kind: "out" as const, t: "ERROR  permission denied (read-only via Plasma)", tone: "red" as const }] : []),
  ]

  return (
    <Section
      title="TermCard"
      note="cmd 行逐字打(28ms/字),其他行整行淡入(320ms),行距 400ms;整張卡打字上限 1.6 秒,超過的行整行出現。"
    >
      <div className="pg-controls">
        <Btn onClick={() => { setInstant(false); setReplay((r) => r + 1) }}>重播</Btn>
        <Btn on={instant} onClick={() => setInstant((v) => !v)}>立即顯示全部</Btn>
      </div>
      <div className="pg-grid">
        <Card label="第 18 步:MCP 工具呼叫 + 結果表(手機只留 2 欄)">
          <TermCard prompt="agent@ai-team" lines={MCP} replayKey={replay} instant={instant} delayMs={300} />
        </Card>
        <Card label="第 13/14 步:同一個指令,前後結果不同">
          <TermCard
            prompt="ai@hospital"
            lines={del}
            tone={readonly ? "normal" : "alarm"}
            replayKey={`${replay}-${readonly}`}
            instant={instant}
          />
          <div className="pg-controls pg-controls-tight">
            <Btn on={!readonly} onClick={() => setReadonly(false)}>13 誤下 DELETE</Btn>
            <Btn on={readonly} onClick={() => setReadonly(true)}>14 唯讀</Btn>
          </div>
        </Card>
        <Card label="第 4 步:SQL 方言(差異部分紅字)">
          <TermCard prompt="plasma> dialects" lines={DIALECTS} replayKey={replay} instant={instant} stepMs={240} />
        </Card>
        <Card label="金融第 14 步:稽核 log 樣式">
          <TermCard prompt="audit.log" lines={AUDIT} replayKey={replay} instant={instant} stepMs={300} />
        </Card>
      </div>
    </Section>
  )
}

const IDS = [
  ["A123456789", "A12****789"],
  ["F223344556", "F22****556"],
  ["0912345678", "0912***678"],
]
const FIELDS = [
  ["NRS_NAME", "護理師姓名"],
  ["DEPT_C", "科別代碼"],
  ["ADM_DT", "住院日期"],
]

function ScrambleDemo() {
  const [replay, setReplay] = useState(0)
  const [masked, setMasked] = useState(true)
  return (
    <Section title="Scramble" note="半形:不同的字先打亂 3 輪,再由左到右逐碼定格(≤ 600ms)。含中文:半形亂碼 320ms 後與中文交叉淡換。">
      <div className="pg-controls">
        <Btn onClick={() => setReplay((r) => r + 1)}>重播</Btn>
        <Btn on={masked} onClick={() => setMasked((m) => !m)}>{masked ? "遮罩中 → 還原" : "還原 → 遮罩"}</Btn>
      </div>
      <div className="pg-grid">
        <Card label="金融第 8–9 步:身分證遮罩">
          <table className="pg-table">
            <tbody>
              {IDS.map(([raw, mask], i) => (
                <tr key={raw}>
                  <th>{["客戶 A", "客戶 B", "手機"][i]}</th>
                  <td>
                    <Scramble
                      from={masked ? raw : mask}
                      to={masked ? mask : raw}
                      charset="0-9A-Z"
                      delayMs={i * 120}
                      replayKey={replay}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card label="秀傳:欄位代碼 → 中文欄名">
          <table className="pg-table">
            <tbody>
              {FIELDS.map(([code, zh], i) => (
                <tr key={code}>
                  <th className="pd-mono">{code}</th>
                  <td>
                    <Scramble from={code} to={zh} ms={640} charset="A-Z_" delayMs={i * 160} replayKey={replay} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </Section>
  )
}

function App() {
  const [rm, setRm] = useState(false)
  return (
    <MotionConfig reducedMotion={rm ? "always" : "user"}>
      <header className="pg-head">
        <div>
          <p className="pg-eyebrow pd-mono">@plasma-demos/design</p>
          <h1>動效元件 playground</h1>
        </div>
        <Btn on={rm} onClick={() => setRm((v) => !v)}>模擬 reduced-motion</Btn>
      </header>
      <main className="pg-main" key={rm ? "rm" : "full"}>
        <FieldDemo />
        <TermDemo />
        <ScrambleDemo />
      </main>
    </MotionConfig>
  )
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="pg-section">
      <h2 className="pg-title pd-mono">{`<${title}>`}</h2>
      <p className="pg-note">{note}</p>
      {children}
    </section>
  )
}

function Card({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="pg-card">
      <p className="pg-caption">{label}</p>
      {children}
    </div>
  )
}

function Btn({ on, onClick, children }: { on?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={on ? "pg-btn on" : "pg-btn"} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
