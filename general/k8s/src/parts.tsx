// 各流程場景的細節元件(平面工程圖)。狀態都由場景傳進來(數字、哪一列亮、Pod 的狀態),
// 這裡只負責畫;紅色只用在「正在發生的事」:進行中的小方塊、這一刻的那一列、新出現的東西。
import type { ReactNode } from "react"
import { Block, Txt, Window, type R } from "./base"

/** 包一層:on = 這個元件的小方塊轉紅 */
export const Lit = ({ on, children }: { on?: boolean; children: ReactNode }) => <g className={on ? "lit" : undefined}>{children}</g>

/* ---------- Pod ---------- */

export type PodSt = "run" | "hit" | "new" | "start" | "crash" | "gone"

/** 一個 Pod:上緣一條細線,左上名稱,中間版本,底下一行說明(例如請求數) */
export function Pod({ x, y, w, h, name, ver, st = "run", sub }: { x: number; y: number; w: number; h: number; name: string; ver?: string; st?: PodSt; sub?: string }) {
  if (st === "gone") return <Slot x={x} y={y} w={w} h={h} />
  const big = h >= 60
  return (
    <g className={`pod st-${st}`}>
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw face" />
      <line x1={x} x2={x + w} y1={y + 14} y2={y + 14} className="ink s3" />
      <Txt x={x + 6} y={y + 10} c="m">{name}</Txt>
      {ver && <Txt x={x + w / 2} y={y + (big ? h / 2 + 10 : h / 2 + 11)} c={big ? "t2 ver" : "m ver"} a="middle">{ver}</Txt>}
      {sub && <Txt x={x + w / 2} y={y + h - 9} c="m lab" a="middle">{sub}</Txt>}
      {st === "crash" && <path d={`M${x + w * 0.3} ${y + 22}L${x + w * 0.7} ${y + h - 8}M${x + w * 0.7} ${y + 22}L${x + w * 0.3} ${y + h - 8}`} className="xmark" />}
    </g>
  )
}

export function Slot({ x, y, w, h }: R) {
  return <rect x={x} y={y} width={w} height={h} className="ink s3 hid slot" />
}

/** Worker Node:down = 整台失聯(外框變虛線,標題旁出現 NOT READY) */
export function NodeBox({ r, n, down, lit, children }: { r: R; n: number; down?: boolean; lit?: boolean; children?: ReactNode }) {
  return (
    <g className={`nodebox${down ? " down" : ""}`}>
      <Lit on={lit || down}>
        <Block r={r} title={`Node ${n}`}>
          {down && <Txt x={r.x + r.w - 12} y={r.y + 19} c="m lab warn" a="end">NOT READY</Txt>}
          {children}
        </Block>
      </Lit>
    </g>
  )
}

/* ---------- 入口 ---------- */

const ICON = {
  browser: (x: number, y: number) => <><rect x={x} y={y} width={26} height={20} className="ink s2 fw" /><path d={`M${x} ${y + 5}h26M${x + 4} ${y + 11}h14M${x + 4} ${y + 15}h9`} className="ink s3" /></>,
  phone: (x: number, y: number) => <><rect x={x + 6} y={y - 3} width={14} height={25} rx={2} className="ink s2 fw" /><path d={`M${x + 10} ${y + 18}h6`} className="ink s3" /></>,
  term: (x: number, y: number) => <><rect x={x} y={y} width={26} height={20} className="ink s2 fw" /><path d={`M${x + 5} ${y + 7}l4 3l-4 3M${x + 12} ${y + 14}h7`} className="ink s3" /></>,
}

export function ClientsBox({ r, lit }: { r: R; lit?: boolean }) {
  const rows: [keyof typeof ICON, string][] = [["browser", "BROWSER"], ["phone", "MOBILE APP"], ["term", "API CLIENT"]]
  const rh = (r.h - 29 - 12) / 3
  return (
    <Lit on={lit}>
      <Window r={r} title="Clients">
        {rows.map(([ic, label], i) => {
          const cy = r.y + 29 + 6 + rh * i + rh / 2
          return <g key={label}>{ICON[ic](r.x + 16, cy - 10)}<Txt x={r.x + 56} y={cy + 4} c="m lab">{label}</Txt></g>
        })}
      </Window>
    </Lit>
  )
}

export function IngressBox({ r, lit, active = 0 }: { r: R; lit?: boolean; active?: number }) {
  const rules: [string, string][] = [["/", "web"], ["/api", "api"], ["/static", "cdn"]]
  const top = r.y + 58, rh = Math.min(40, (r.h - 70) / 3)
  return (
    <Lit on={lit}>
      <Block r={r} title="Ingress">
        <Txt x={r.x + 14} y={r.y + 48} c="m lab">shop.example.com</Txt>
        {rules.map(([path, svc], i) => (
          <g key={path} className={`row${i === active ? " on" : ""}`}>
            <rect x={r.x + 12} y={top + i * rh} width={r.w - 24} height={rh - 8} className="ink s2 fw rowbox" />
            <Txt x={r.x + 22} y={top + i * rh + rh / 2} c="m lab">{path}</Txt>
            <path d={`M${r.x + r.w * 0.5} ${top + i * rh + rh / 2 - 4}h${r.w * 0.16}m-4 -3l4 3l-4 3`} className="ink s3" />
            <Txt x={r.x + r.w - 22} y={top + i * rh + rh / 2} c="m lab" a="end">{svc}</Txt>
          </g>
        ))}
      </Block>
    </Lit>
  )
}

export function ServiceBox({ r, lit, eps, active, note = "web · ClusterIP" }: { r: R; lit?: boolean; eps: string[]; active?: number; note?: string }) {
  const top = r.y + 58, rh = Math.min(26, (r.h - 66) / eps.length)
  return (
    <Lit on={lit}>
      <Block r={r} title="Service">
        <Txt x={r.x + 14} y={r.y + 48} c="m lab">{note}</Txt>
        {eps.map((ep, i) => (
          <g key={ep} className={`row${i === active ? " on" : ""}`}>
            <rect x={r.x + 12} y={top + i * rh} width={r.w - 24} height={rh - 6} className="ink s3 fw rowbox" />
            <circle cx={r.x + 22} cy={top + i * rh + (rh - 6) / 2} r={2.4} className="rowdot" />
            <Txt x={r.x + 32} y={top + i * rh + (rh - 6) / 2 + 3.5} c="m lab">{ep}</Txt>
          </g>
        ))}
      </Block>
    </Lit>
  )
}

/* ---------- Control Plane ---------- */

export type Cell = { name: string; lit?: boolean; note?: string; r: R }

export function ControlPlaneBox({ r, cells, lit }: { r: R; cells: Cell[]; lit?: boolean }) {
  return (
    <Lit on={lit}>
      <Block r={r} title="Control Plane">
        {cells.map((c) => (
          <Lit key={c.name} on={c.lit}>
            <rect x={c.r.x} y={c.r.y} width={c.r.w} height={c.r.h} className="ink s2 fw" />
            <rect x={c.r.x + 9} y={c.r.y + 11} width={7} height={7} className="mark" />
            <Txt x={c.r.x + 22} y={c.r.y + 19} c="t2">{c.name}</Txt>
            {c.note && <Txt x={c.r.x + 12} y={c.r.y + c.r.h - 12} c="m lab">{c.note}</Txt>}
          </Lit>
        ))}
      </Block>
    </Lit>
  )
}

/* ---------- 擴充 ---------- */

/** 折線圖:淡線是整段,紅線畫到目前這一刻,末端一個點 */
export function ChartWin({ r, title, vals, upto, max, value, lit }: { r: R; title: string; vals: number[]; upto: number; max: number; value: string; lit?: boolean }) {
  const px = r.x + 18, pw = r.w - 36, py = r.y + 29 + 40, ph = r.h - 29 - 62
  const pt = (v: number, i: number): [number, number] => [px + (pw / (vals.length - 1)) * i, py + ph - (v / max) * ph]
  const all = vals.map(pt)
  const cur = all.slice(0, upto + 1)
  const grid = [0.25, 0.5, 0.75].map((k) => `M${px} ${py + ph * k}h${pw}`).join("")
  const end = cur[cur.length - 1]
  return (
    <Lit on={lit}>
      <Window r={r} title={title}>
        <Txt x={r.x + r.w - 16} y={r.y + 56} c="num" a="end">{value}</Txt>
        <path d={grid} className="ink s3 hid" />
        <path d={`M${px} ${py}V${py + ph}H${px + pw}`} className="ink s2" />
        <polyline points={all.map((p) => p.join(",")).join(" ")} className="ink s3" />
        <polyline points={cur.map((p) => p.join(",")).join(" ")} className="redline" />
        {end && <circle cx={end[0]} cy={end[1]} r={3.4} className="reddot" />}
      </Window>
    </Lit>
  )
}

export function AutoscalerBox({ r, cpu, target, replicas, desired, lit }: { r: R; cpu: number; target: number; replicas: number; desired: number; lit?: boolean }) {
  const bx = r.x + 16, bw = r.w - 32, by = r.y + 66
  const over = cpu > target
  return (
    <Lit on={lit}>
      <Block r={r} title="Autoscaler">
        <Txt x={bx} y={r.y + 54} c="m lab">CPU</Txt>
        <Txt x={bx + bw} y={r.y + 54} c={`m lab${over ? " warn" : ""}`} a="end">{`${cpu}%`}</Txt>
        <rect x={bx} y={by} width={bw} height={14} className="ink s2 fw" />
        <rect x={bx + 1} y={by + 1} width={Math.max(0, (bw - 2) * Math.min(1, cpu / 100))} height={12} className={`cpubar${over ? " over" : ""}`} />
        <path d={`M${bx + bw * (target / 100)} ${by - 5}v24`} className="ink s2 hid" />
        <Txt x={bx + bw * (target / 100)} y={by + 32} c="m lab" a="middle">{`TARGET ${target}%`}</Txt>
        <line x1={r.x} x2={r.x + r.w} y1={r.y + r.h - 70} y2={r.y + r.h - 70} className="ink s3" />
        <Txt x={bx} y={r.y + r.h - 46} c="m lab">REPLICAS</Txt>
        <Txt x={bx} y={r.y + r.h - 14} c="big">{String(replicas)}</Txt>
        {desired !== replicas && <Txt x={bx + 42} y={r.y + r.h - 18} c="t warn">{`→ ${desired}`}</Txt>}
      </Block>
    </Lit>
  )
}

/** Node 底部的 CPU 小長條 */
export function CpuStrip({ x, y, w, cpu }: { x: number; y: number; w: number; cpu: number }) {
  return (
    <>
      <Txt x={x} y={y + 8} c="m">CPU</Txt>
      <rect x={x + 30} y={y} width={w - 70} height={9} className="ink s3 fw" />
      <rect x={x + 30.5} y={y + 0.5} width={Math.max(0, (w - 71) * Math.min(1, cpu / 100))} height={8} className={`cpubar${cpu > 60 ? " over" : ""}`} />
      <Txt x={x + w} y={y + 8} c={`m${cpu > 60 ? " warn" : ""}`} a="end">{`${cpu}%`}</Txt>
    </>
  )
}

/* ---------- 自動修復 ---------- */

export function StatusBox({ r, desired, running, events, lit }: { r: R; desired: number; running: number; events: string[]; lit?: boolean }) {
  const half = r.w / 2
  const ey = r.y + 132
  return (
    <Lit on={lit}>
      <Block r={r} title="Deployment · web">
        <Txt x={r.x + 16} y={r.y + 54} c="m lab">DESIRED</Txt>
        <Txt x={r.x + 16} y={r.y + 100} c="big">{String(desired)}</Txt>
        <line x1={r.x + half} x2={r.x + half} y1={r.y + 38} y2={r.y + 110} className="ink s3" />
        <Txt x={r.x + half + 16} y={r.y + 54} c="m lab">RUNNING</Txt>
        <Txt x={r.x + half + 16} y={r.y + 100} c={`big${running < desired ? " warn" : ""}`}>{`${running}/${desired}`}</Txt>
        <line x1={r.x} x2={r.x + r.w} y1={r.y + 116} y2={r.y + 116} className="ink s3" />
        {events.map((e, i) => (
          <g key={e} className={`ev${i === events.length - 1 ? " last" : ""}`}>
            <Txt x={r.x + 16} y={ey + i * 20} c="m lab">{e}</Txt>
          </g>
        ))}
      </Block>
    </Lit>
  )
}

export function HealthBox({ r, nodes, lit }: { r: R; nodes: boolean[]; lit?: boolean }) {
  const rh = (r.h - 29 - 16) / nodes.length
  return (
    <Lit on={lit}>
      <Block r={r} title="Node Health">
        {nodes.map((ok, i) => {
          const cy = r.y + 29 + 8 + rh * i + rh / 2
          return (
            <g key={i} className={ok ? "hb ok" : "hb bad"}>
              <Txt x={r.x + 16} y={cy + 5} c="t2">{`Node ${i + 1}`}</Txt>
              {[0, 1, 2].map((k) => <circle key={k} cx={r.x + r.w * 0.45 + k * 14} cy={cy} r={3} className="beat" style={{ animationDelay: `${k * 0.25}s` }} />)}
              <Txt x={r.x + r.w - 16} y={cy + 4} c={`m lab${ok ? "" : " warn"}`} a="end">{ok ? "READY" : "NOT READY"}</Txt>
            </g>
          )
        })}
      </Block>
    </Lit>
  )
}

/* ---------- 滾動更新 ---------- */

export function GitBox({ r, commits, lit }: { r: R; commits: { msg: string; isNew?: boolean }[]; lit?: boolean }) {
  const top = r.y + 52, rh = Math.min(30, (r.h - 64) / commits.length)
  return (
    <Lit on={lit}>
      <Block r={r} title="Git Repo">
        <path d={`M${r.x + 22} ${top - 6}V${top + rh * (commits.length - 1) + 6}`} className="ink s2" />
        {commits.map((c, i) => (
          <g key={c.msg} className={`row${c.isNew ? " on" : ""}`}>
            <circle cx={r.x + 22} cy={top + i * rh} r={4} className="ink s2 fw rowbox" />
            <Txt x={r.x + 36} y={top + i * rh + 3.5} c="m lab">{c.msg}</Txt>
          </g>
        ))}
      </Block>
    </Lit>
  )
}

export function CIBox({ r, step, lit }: { r: R; step: number; lit?: boolean }) {
  const names = ["BUILD", "TEST", "PUSH"]
  const sw = (r.w - 32 - 2 * 18) / 3, sy = r.y + 62, sh = r.h - 92
  return (
    <Lit on={lit}>
      <Block r={r} title="CI/CD">
        {names.map((n, i) => {
          const sx = r.x + 16 + i * (sw + 18)
          const st = i < step ? "done" : i === step ? "on" : "todo"
          return (
            <g key={n} className={`row step-${st}${st === "on" ? " on" : ""}`}>
              <rect x={sx} y={sy} width={sw} height={sh} className="ink s2 fw rowbox" />
              <Txt x={sx + sw / 2} y={sy + sh / 2 - 2} c="m lab" a="middle">{n}</Txt>
              {st === "done" && <path d={`M${sx + sw / 2 - 6} ${sy + sh / 2 + 10}l4 4l8 -9`} className="ink s2" />}
              {i < 2 && <path d={`M${sx + sw + 3} ${sy + sh / 2}h12m-4 -3l4 3l-4 3`} className="ink s3" />}
            </g>
          )
        })}
      </Block>
    </Lit>
  )
}

export function RegistryBox({ r, tags, lit }: { r: R; tags: { tag: string; isNew?: boolean }[]; lit?: boolean }) {
  const lx = r.x + 16, ly = r.y + 48
  return (
    <Lit on={lit}>
      <Block r={r} title="Registry">
        {[2, 1, 0].map((k) => <rect key={k} x={lx + k * 5} y={ly + k * 9} width={56} height={14} className="ink s2 fw" />)}
        {tags.map((t, i) => (
          <g key={t.tag} className={`row tagrow${t.isNew ? " on" : ""}`}>
            <path d={`M${lx + 92} ${ly + i * 26}h10l6 7l-6 7h-10z`} className="ink s2 fw rowbox" />
            <Txt x={lx + 118} y={ly + i * 26 + 11} c="m lab">{t.tag}</Txt>
          </g>
        ))}
      </Block>
    </Lit>
  )
}

export function ApiBox({ r, image, isNew, done, total, lit }: { r: R; image: string; isNew?: boolean; done: number; total: number; lit?: boolean }) {
  const sx = r.x + 16, sw = (r.w - 32 - (total - 1) * 6) / total, sy = r.y + r.h - 40
  return (
    <Lit on={lit}>
      <Block r={r} title="API Server">
        <Txt x={sx} y={r.y + 52} c="m lab">Deployment · web</Txt>
        <g className={`row${isNew ? " on" : ""}`}>
          <Txt x={sx} y={r.y + 74} c="t2 imgline">{`image: ${image}`}</Txt>
        </g>
        <Txt x={sx} y={sy - 10} c="m lab">ROLLOUT</Txt>
        <Txt x={r.x + r.w - 16} y={sy - 10} c={`m lab${done > 0 && done < total ? " warn" : ""}`} a="end">{`v2 ${done}/${total}`}</Txt>
        {Array.from({ length: total }, (_, i) => <rect key={i} x={sx + i * (sw + 6)} y={sy} width={sw} height={14} className={`ink s2 seg${i < done ? " full" : ""}`} />)}
      </Block>
    </Lit>
  )
}

/** Service 的「沒有中斷」計數 */
export function OkCounter({ x, y, ok, err }: { x: number; y: number; ok: number; err: number }) {
  return (
    <>
      <Txt x={x} y={y} c="m lab">200 OK</Txt>
      <Txt x={x} y={y + 22} c="t2">{ok.toLocaleString("en-US")}</Txt>
      <Txt x={x + 110} y={y} c="m lab">ERRORS</Txt>
      <Txt x={x + 110} y={y + 22} c="t2">{String(err)}</Txt>
    </>
  )
}

/* ---------- 維運 ---------- */

export function Agent({ x, y, w, h, lit }: R & { lit?: boolean }) {
  return (
    <g className={`agent${lit ? " on" : ""}`}>
      <rect x={x} y={y} width={w} height={h} className="ink s2 fw rowbox" />
      <Txt x={x + w / 2} y={y + 16} c="m" a="middle">AGENT</Txt>
      {[0, 1, 2].map((k) => <path key={k} d={`M${x + 10} ${y + 28 + k * 9}h${w - 20 - k * 8}`} className="ink s3" />)}
    </g>
  )
}

const spark = (x: number, y: number, w: number, h: number, vals: number[]) =>
  vals.map((v, i) => `${x + (w / (vals.length - 1)) * i},${y + h - v * h}`).join(" ")

export function MetricsBox({ r, series, lit }: { r: R; series: { name: string; vals: number[]; hot?: boolean }[]; lit?: boolean }) {
  const top = r.y + 44, rh = (r.h - 54) / series.length
  return (
    <Lit on={lit}>
      <Block r={r} title="Metrics">
        {series.map((s, i) => (
          <g key={s.name}>
            <Txt x={r.x + 14} y={top + i * rh + 12} c="m lab">{s.name}</Txt>
            <polyline points={spark(r.x + 14, top + i * rh + 18, r.w - 28, rh - 30, s.vals)} className={s.hot ? "redline" : "ink s2"} />
          </g>
        ))}
      </Block>
    </Lit>
  )
}

export function LogsBox({ r, lines, lit }: { r: R; lines: { text: string; warn?: boolean }[]; lit?: boolean }) {
  return (
    <Lit on={lit}>
      <Block r={r} title="Logs">
        {lines.map((l, i) => (
          <Txt key={`${i}-${l.text}`} x={r.x + 14} y={r.y + 52 + i * 19} c={`m lab${l.warn ? " warn" : ""}`}>{l.text}</Txt>
        ))}
      </Block>
    </Lit>
  )
}

export function DashboardWin({ r, panels, logs, lit }: { r: R; panels: { name: string; vals: number[]; hot?: boolean; value: string }[]; logs: { text: string; warn?: boolean }[]; lit?: boolean }) {
  const pad = 14, gap = 12
  const pw = (r.w - 2 * pad - (panels.length - 1) * gap) / panels.length
  const ph = (r.h - 29 - 3 * pad) * 0.56
  const ly = r.y + 29 + 2 * pad + ph
  return (
    <Lit on={lit}>
      <Window r={r} title="Monitoring">
        {panels.map((p, i) => {
          const x = r.x + pad + i * (pw + gap), y = r.y + 29 + pad
          return (
            <g key={p.name}>
              <rect x={x} y={y} width={pw} height={ph} className="ink s2 fw" />
              <Txt x={x + 10} y={y + 18} c="m lab">{p.name}</Txt>
              <Txt x={x + pw - 10} y={y + 20} c={`t2${p.hot ? " warn" : ""}`} a="end">{p.value}</Txt>
              <path d={`M${x + 10} ${y + ph - 14}h${pw - 20}`} className="ink s3" />
              <polyline points={spark(x + 10, y + 34, pw - 20, ph - 52, p.vals)} className={p.hot ? "redline" : "ink s2"} />
            </g>
          )
        })}
        <rect x={r.x + pad} y={ly} width={r.w - 2 * pad} height={r.y + r.h - pad - ly} className="ink s2 fw" />
        {logs.map((l, i) => (
          <Txt key={`${i}-${l.text}`} x={r.x + pad + 12} y={ly + 22 + i * 19} c={`m lab${l.warn ? " warn" : ""}`}>{l.text}</Txt>
        ))}
      </Window>
    </Lit>
  )
}

export function AlertsBox({ r, on, lit }: { r: R; on: boolean; lit?: boolean }) {
  return (
    <Lit on={lit || on}>
      <Block r={r} title="Alerts">
        <g className={`row${on ? " on" : ""}`}>
          <path d={`M${r.x + 16} ${r.y + 72}l10 -18l10 18z`} className="ink s2 fw rowbox alert" />
          <Txt x={r.x + 44} y={r.y + 62} c={`m lab${on ? " warn" : ""}`}>{on ? "CPU > 80%  ·  Node 2" : "ALL CLEAR"}</Txt>
          <Txt x={r.x + 44} y={r.y + 80} c="m lab">{on ? "FIRING · high" : "0 firing"}</Txt>
        </g>
      </Block>
    </Lit>
  )
}

export function OnCallBox({ r, on, lit }: { r: R; on: boolean; lit?: boolean }) {
  const px = r.x + 18, py = r.y + 42
  return (
    <Lit on={lit || on}>
      <Window r={r} title="On-call">
        <rect x={px} y={py} width={30} height={r.h - 29 - 26} rx={4} className="ink s2 fw" />
        <path d={`M${px + 10} ${py + r.h - 29 - 32}h10`} className="ink s3" />
        {on && (
          <g className="notify">
            <rect x={px + 44} y={py + 4} width={r.w - 80} height={34} className="ink s2 fw rowbox" />
            <Txt x={px + 54} y={py + 25} c="m lab warn">ALERT · Node 2</Txt>
          </g>
        )}
      </Window>
    </Lit>
  )
}
