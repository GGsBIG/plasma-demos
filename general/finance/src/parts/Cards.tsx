import { useState, type ReactNode } from "react"
import { DbSupport } from "./Overlays"
import { waitAt } from "../flow"
import { Scramble, TermCard } from "@plasma-demos/design"
import type { AnswerSpec, Cite, QA } from "../types"

/* 卡片槽裡的卡(桌機舞台右下、手機底部抽屜),同一步只放一張。時間都看這一步的時鐘 t(ms)。 */

/** 層的固定圖示(黑白版):B 層文件是實心黑底(一張紙三條白線)、A 層表格是空心黑框(2×3 小格);color 參數保留但不再上色 */
export function LayerIcon({ layer }: { layer: "A" | "B"; color?: string }) {
  return layer === "B" ? (
    <svg className="lay" viewBox="0 0 12 14" width="12" height="14" aria-label="文件"><rect x=".7" y=".7" width="10.6" height="12.6" rx="1.4" fill="var(--lay)" stroke="var(--lay)" strokeWidth="1.4" /><path d="M3 4.5h6M3 7h6M3 9.5h4" stroke="var(--lay-bg)" strokeWidth="1.2" /></svg>
  ) : (
    <svg className="lay" viewBox="0 0 14 12" width="14" height="12" aria-label="資料表"><rect x=".7" y=".7" width="12.6" height="10.6" rx="1.2" fill="var(--lay-bg)" stroke="var(--lay)" strokeWidth="1.4" /><path d="M5 .7v10.6M9 .7v10.6M.7 6h12.6" stroke="var(--lay)" strokeWidth="1.1" /></svg>
  )
}

/** 紅框紅字的戳章 DENIED */
export function Stamp({ small }: { small?: boolean }) {
  return <span className={`stamp${small ? " sm" : ""}`}>DENIED</span>
}

function CiteRow({ c, open, onToggle }: { c: Cite; open: boolean; onToggle?: () => void }) {
  return (
    <div className={`cite${c.tone ? ` ${c.tone}` : ""}`}>
      <span className="cite-k">{c.k}</span>
      <span className="cite-v">
        {c.layer && <LayerIcon layer={c.layer} />}
        {c.more && onToggle ? (
          <button className="cite-open" onClick={onToggle} aria-expanded={open}>{c.v}<span aria-hidden>{open ? " ▴" : " ▾"}</span></button>
        ) : (
          <span>{c.v}</span>
        )}
      </span>
      {c.more && open && (
        <span className="cite-more">{c.more.map((l) => <span key={l}>{l}</span>)}</span>
      )}
    </div>
  )
}

function QABlock({ qa, t, auto, onJump }: { qa: QA; t: number; auto: boolean; onJump?: () => void }) {
  const aAt = qa.aAt ?? qa.at + 500
  const citeAt = qa.citeAt ?? aAt + 600
  const [manual, setManual] = useState<boolean | null>(null)
  // 自動播放時,依據條出現後自動展開 1.2 秒再收合
  const autoOpen = auto && t >= citeAt + 400 && t < citeAt + 1600
  const open = manual ?? autoOpen
  return (
    <div className="qa">
      <p className="qa-row qa-q"><span className="qa-k">問</span><span>{qa.q}</span></p>
      {qa.tool && t >= qa.at + 300 && t < aAt && (
        <div className="qa-tool"><span>›</span> {qa.tool} <b>✓</b></div>
      )}
      {t >= aAt && (
        <p className="qa-row qa-a"><span className="qa-k">答</span>
          <span>
            {qa.big && <><Scramble className="qa-big" from={qa.big.replace(/\d/g, "0")} to={qa.big} charset="0-9" ms={500} /> <span className="qa-unit">{qa.a}</span> <sup className="note">示意</sup></>}
            {!qa.big && qa.a}
          </span>
        </p>
      )}
      {qa.cite && t >= citeAt && (
        <div className="cites">
          {qa.cite.map((c) => <CiteRow key={c.k + c.v} c={c} open={!!open && !!c.more} onToggle={c.more ? () => setManual(!open) : undefined} />)}
          {qa.note && <p className="cite-note">{qa.note}</p>}
          {qa.link && onJump && <button className="cite-link" onClick={onJump}>這份資料怎麼來的 →</button>}
        </div>
      )}
      {qa.stamp && t >= aAt + 200 && <div className="qa-stamp"><Stamp /></div>}
    </div>
  )
}

export function AnswerCard({ spec, t, auto, narrow, onJump }: { spec: AnswerSpec; t: number; auto: boolean; narrow: boolean; onJump?: () => void }) {
  const shown = spec.qa.filter((q) => t >= q.at)
  // 手機一次只顯示一則
  const list = narrow ? shown.slice(-1) : shown
  return (
    <div className="fcard answer">
      <p className={`fcard-who ${spec.role}`}><i />{spec.who}</p>
      {list.map((q) => <QABlock key={q.q} qa={q} t={t} auto={auto} onJump={onJump} />)}
    </div>
  )
}

/** K6 欄位卡片:代碼解開、值域、陷阱、出處,接著定義衝突 → 人工裁定 */
export function FieldCard({ t, narrow }: { t: number; narrow?: boolean }) {
  // 手機:衝突出現時收起上半部,抽屜不用捲
  return (
    <div className="fcard field">
      {t >= 600 && (
        <div className="fd-head">
          <LayerIcon layer="A" />
          <Scramble className="fd-code" from="QX7R_K2" to="ACCT_TP" charset="A-Z0-9" ms={500} scrambleSteps={3} />
          {t >= 1300 && <span className="fd-name">帳戶類型</span>}
        </div>
      )}
      {t >= 1600 && !(narrow && t >= 3500) && (
        <dl className="fd-rows">
          <dt>值域</dt>
          <dd><span className="mono">D</span> 數位帳戶<br />{t >= 1720 && <><span className="mono">B</span> 臨櫃帳戶</>}</dd>
          {t >= 2100 && <><dt>陷阱</dt><dd className="trap">D 裡面也有測試戶，要加 <span className="mono">IS_TEST＝N</span> 排除</dd></>}
          {t >= 2400 && <><dt>依據</dt><dd><LayerIcon layer="A" /> 資料字典 <span className="mono">ACCT_TP＝D</span>（已確認）</dd></>}
        </dl>
      )}
      {t >= 3500 && (
        <div className="fd-conflict">
          <p className="fd-sub"><LayerIcon layer="A" /> 有效客戶</p>
          <p className="fd-warn">⚠ 定義衝突，先不算：指標口徑說明 ／ 存款系統規格書</p>
          {t >= 4300 && <p className="fd-ok"><span className="seal">已確認</span>人工裁定 · 數金部</p>}
        </div>
      )}
    </div>
  )
}

/** C4:想從 Plasma 改來源資料 → 被擋下(一眼看懂版) */
export function DeniedTerm({ rev, top }: { rev: number; top?: ReactNode }) {
  return (
    <div className="term-wrap">
      {top}
      <div className="term-box">
      <span className="note corner">示意</span>
      <TermCard
        prompt="ops@plasma"
        replayKey={rev}
        delayMs={1300}
        stepMs={350}
        charMs={20}
        tone="alarm"
        lines={[
          { kind: "cmd", t: "UPDATE 警示帳戶 SET 警示 = '取消'" },
          { kind: "out", content: <span className="term-deny">denied：來源只能讀，改不了</span> },
          { kind: "comment", t: "# Plasma 只會讀；寫入、修改、刪除，執行前就擋下" },
        ]}
      />
      </div>
    </div>
  )
}

/** C5:導入後的說明卡:核心 → Plasma(唯讀、即時同步),查詢改讀副本,最後列出支援的資料庫 */
export function SyncCard({ t }: { t: number }) {
  return (
    <div className="fcard sync">
      <p className="fcard-who"><i />Plasma CDC</p>
      <dl className="relief">
        <dt>核心</dt><dd>異動即時同步到 Plasma，負載降低</dd>
        {t >= 900 && <><dt>查詢</dt><dd>報表、資料倉儲、稽核、儀表板改讀 Plasma 的副本</dd></>}
        {t >= 1600 && <><dt>櫃台</dt><dd className="good">核心不再被查詢塞住，交易恢復正常</dd></>}
      </dl>
      {t >= 2300 && <div className="sync-dbs"><DbSupport /></div>}
    </div>
  )
}

/** 導入前:櫃台畫面,一筆存款要等越來越久 */
export function TellerCard({ t }: { t: number }) {
  const w = waitAt(t, false)
  return (
    <div className="fcard teller">
      <p className="fcard-who"><i />櫃台 · 臨櫃存款</p>
      <p className="tl-row"><span className="tl-spin" aria-hidden />交易處理中… <b className="mono">{w} 秒</b><sup className="note">示意</sup></p>
      {w >= 4 && <p className="tl-bad">核心被查詢塞住，櫃台跟著卡</p>}
      {w >= 7 && <p className="tl-q">後面還有客戶在排隊</p>}
    </div>
  )
}

/** 企業知識庫 · 導入前:手動對欄位,一直來回確認 */
export function MapCard({ t }: { t: number }) {
  const n = Math.min(5, 1 + Math.floor(t / 2200))
  return (
    <div className="fcard map">
      <p className="fcard-who"><i />對欄位 · 第 {n} 次確認</p>
      <table className="map-t">
        <tbody>
          <tr><td>存款系統</td><td className="mono">ACCT_TP</td><td className="q">D 是數位帳戶？</td></tr>
          {t >= 900 && <tr><td>信用卡系統</td><td className="mono">CUST_NO</td><td className="q">還是 HOLDER_ID？</td></tr>}
          {t >= 1700 && <tr><td>客戶主檔</td><td className="mono">ID_NO</td><td className="q">大小寫不一樣串不起來</td></tr>}
        </tbody>
      </table>
      {t >= 2600 && <p className="map-bad">三個單位拉出來：<span className="mono">1,302 ／ 1,247 ／ 1,198</span>，再拉一次</p>}
    </div>
  )
}

/** 企業知識庫 · 導入後:終端機配色的 SQL,逐字打出來;打完後用紅框標出跨了哪幾個資料庫 */
type Tok = [string, "kw" | "id" | "db" | "str" | "op" | "cm" | "fn"]
const SQL_LINES: { toks: Tok[]; n?: number }[] = [
  { toks: [["-- 一句 ANSI SQL，跨 3 個資料庫查詢", "cm"]] },
  { toks: [["SELECT ", "kw"], ["COUNT", "fn"], ["(", "op"], ["DISTINCT ", "kw"], ["c.cust_id", "id"], [")", "op"]] },
  { toks: [["FROM  ", "kw"], ["deposit.acct", "db"], [" a", "id"]], n: 0 },
  { toks: [["JOIN  ", "kw"], ["customer.cust", "db"], [" c ", "id"], ["ON ", "kw"], ["a.cust_id = c.cust_id", "id"]], n: 1 },
  { toks: [["JOIN  ", "kw"], ["card.card", "db"], [" k ", "id"], ["ON ", "kw"], ["k.holder_id = c.cust_id", "id"]], n: 2 },
  { toks: [["WHERE ", "kw"], ["a.acct_tp = ", "id"], ["'D'", "str"], [" AND ", "kw"], ["a.is_test = ", "id"], ["'N'", "str"], [";", "op"]] },
]
const SQL_DBS = ["存款系統 · Oracle", "客戶主檔 · PostgreSQL", "信用卡系統 · SQL Server"]
const SQL_START = 300
const SQL_CHAR = 16
const SQL_LEN = SQL_LINES.reduce((n, l) => n + l.toks.reduce((m, [x]) => m + [...x].length, 0) + 1, 0)
export const SQL_DONE = SQL_START + SQL_LEN * SQL_CHAR

export function SqlCard({ t }: { t: number }) {
  let left = Math.max(0, Math.floor((t - SQL_START) / SQL_CHAR))
  const done = t >= SQL_DONE
  const marked = t >= SQL_DONE + 300
  return (
    <div className="fcard sqlc">
      <p className="fcard-who"><i />Plasma · 統一 ANSI SQL 跨資料庫<sup className="note">語法示意</sup></p>
      <div className="term" role="img" aria-label="一句 ANSI SQL 同時查詢存款系統、客戶主檔、信用卡系統三個資料庫">
        <div className="term-bar"><span /><span /><span /><b>plasma › sql</b></div>
        <pre className="term-code mono">
          {SQL_LINES.map((l, li) => {
            if (left <= 0 && li > 0) return null
            const line = l.toks.map(([text, cls], ti) => {
              const ch = [...text]
              const show = ch.slice(0, Math.max(0, left)).join("")
              left -= ch.length
              if (!show) return null
              const tok = <span key={ti} className={`tk-${cls}`}>{show}</span>
              return cls === "db" && l.n !== undefined ? <span key={ti} className={`tk-box${marked ? " on" : ""}`} style={{ animationDelay: `${l.n * 120}ms` }}>{tok}{marked && <i className="tk-n">{l.n + 1}</i>}</span> : tok
            })
            left -= 1
            return <div key={li} className="term-line">{line}{!done && left <= 0 && left > -2 && <span className="term-cur" />}</div>
          })}
          {done && <div className="term-line tk-out">→ 312 rows · 3 databases</div>}
        </pre>
      </div>
      {marked && (
        <ol className="sql-dbs">
          {SQL_DBS.map((d, i) => <li key={d} style={{ animationDelay: `${i * 120}ms` }}><i>{i + 1}</i>{d}</li>)}
        </ol>
      )}
      {t >= SQL_DONE + 900 && <p className="sql-res"><b className="mono">312</b> 戶 <sup className="note">示意</sup><span>三個資料庫，一次拿到</span></p>}
    </div>
  )
}
