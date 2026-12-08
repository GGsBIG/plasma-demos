// 手機版:同樣的元件,畫成正面平面的工程圖。class 名稱跟等角版一樣,動畫規則共用。
import { Block, HelmGlyph, Txt, Window, vars, type R } from "./base"

const PW = 40, PH = 32

export function FPod({ x, y, kind, i = 0, k = 0 }: { x: number; y: number; kind: string; i?: number; k?: number }) {
  return (
    <g className={`pod ${kind}`} style={vars({ i, k })}>
      <rect x={x} y={y} width={PW} height={PH} className="ink s1 fw face" />
      <line x1={x + 5} x2={x + PW - 5} y1={y + 7} y2={y + 7} className="ink s3" />
      <text x={x + PW / 2} y={y + 23} className="m ver v1" textAnchor="middle">v1</text>
      <text x={x + PW / 2} y={y + 23} className="m ver v2" textAnchor="middle">v2</text>
      {kind.includes("crash") && <path d={`M${x + 10} ${y + 10}L${x + 30} ${y + 28}M${x + 30} ${y + 10}L${x + 10} ${y + 28}`} className="xmark" />}
    </g>
  )
}

export function FNode({ r, n, kinds, i0, k0 }: { r: R; n: number; kinds: string[]; i0: number; k0: number }) {
  let ri = i0, ei = k0
  const step = (r.w - 28) / 6
  const py = r.y + 29 + 16
  return (
    <Block r={r} title={`Node ${n}`}>
      {kinds.map((kd, s) => {
        const px = r.x + 14 + s * step + (step - PW) / 2
        const i = kd.includes("reg") ? ri++ : 0, k = kd === "extra" ? ei++ : 0
        return (
          <g key={s}>
            <rect x={px} y={py} width={PW} height={PH} className="ink s3 hid slot" />
            {kd !== "empty" && <FPod x={px} y={py} kind={kd} i={i} k={k} />}
          </g>
        )
      })}
    </Block>
  )
}

/** Control Plane:上排三格、下排兩格 */
export function FControlPlane({ r }: { r: R }) {
  const { x, y, w } = r
  const gx = 10, gap = 8
  const w3 = (w - 2 * gx - 2 * gap) / 3, w2 = (w - 2 * gx - gap) / 2
  const cells = [
    { name: "API Server", lit: "lit-deploy lit-ops", x: x + gx, y: y + 38, w: w3 },
    { name: "Scheduler", lit: "lit-heal lit-scale", x: x + gx + w3 + gap, y: y + 38, w: w3 },
    { name: "Controller", lit: "lit-heal lit-deploy", x: x + gx + 2 * (w3 + gap), y: y + 38, w: w3 },
    { name: "Autoscaler", lit: "lit-scale", x: x + gx, y: y + 82, w: w2 },
    { name: "Cluster State", lit: "lit-heal lit-deploy", x: x + gx + w2 + gap, y: y + 82, w: w2 },
  ]
  return (
    <Block r={r} title="Control Plane">
      {cells.map((c) => (
        <g key={c.name} className={`sub ${c.lit}`}>
          <rect x={c.x} y={c.y} width={c.w} height={36} className="ink s2 fw" />
          <rect x={c.x + 8} y={c.y + 14} width={6} height={6} className="mark" />
          <Txt x={c.x + 19} y={c.y + 22} c="t2">{c.name}</Txt>
        </g>
      ))}
    </Block>
  )
}

export function FGit({ r }: { r: R }) {
  const { x, y, w } = r, m = y + 50
  return (
    <Block r={r} title="Git Repo">
      <path d={`M${x + 14} ${m}H${x + w - 14}M${x + 30} ${m}L${x + 44} ${m - 10}H${x + w - 14}`} className="ink s2 glyph" />
      {[x + 14, x + 30, x + 66, x + w - 14].map((cx) => <circle key={cx} cx={cx} cy={m} r={2.6} className="ink s2 fw glyph" />)}
      <circle cx={x + 70} cy={m - 10} r={2.6} className="ink s2 fw glyph" />
    </Block>
  )
}

export function FCI({ r }: { r: R }) {
  const { x, y } = r
  return (
    <Block r={r} title="CI/CD">
      {[0, 1, 2].map((k) => <rect key={k} x={x + 14 + k * 30} y={y + 40} width={18} height={16} className="ink s2 fw glyph step" style={vars({ i: k })} />)}
      <path d={`M${x + 33} ${y + 48}h10M${x + 63} ${y + 48}h10`} className="ink s3" />
    </Block>
  )
}

export function FRegistry({ r }: { r: R }) {
  const { x, y } = r
  return (
    <Block r={r} title="Registry">
      {[2, 1, 0].map((k) => <rect key={k} x={x + 16 + k * 5} y={y + 36 + k * 8} width={60} height={12} className={`ink s2 fw layer l${2 - k}`} />)}
    </Block>
  )
}

export function FIngress({ r }: { r: R }) {
  const { x, y } = r
  return (
    <Block r={r} title="Ingress">
      <path d={`M${x + 16} ${y + 38}l10 8l-10 8M${x + 32} ${y + 38}l10 8l-10 8`} className="ink s2 glyph" />
    </Block>
  )
}

export function FService({ r }: { r: R }) {
  const { x, y } = r, cy = y + 46
  return (
    <Block r={r} title="Service">
      <path d={`M${x + 20} ${cy}L${x + 56} ${cy - 10}M${x + 20} ${cy}H${x + 56}M${x + 20} ${cy}L${x + 56} ${cy + 10}`} className="ink s3 glyph" />
      <circle cx={x + 20} cy={cy} r={3.2} className="ink s2 fw glyph" />
      {[-10, 0, 10].map((d) => <circle key={d} cx={x + 56} cy={cy + d} r={2.6} className="ink s2 fw glyph" />)}
    </Block>
  )
}

export function FClients({ r }: { r: R }) {
  const { x, y } = r
  return (
    <Block r={r} title="Clients">
      {[0, 1, 2].map((k) => (
        <g key={k}>
          <rect x={x + 14 + k * 30} y={y + 38} width={22} height={k === 1 ? 20 : 16} className="ink s2 fw" />
          <path d={`M${x + 18 + k * 30} ${y + 44}h12M${x + 18 + k * 30} ${y + 49}h8`} className="ink s3" />
        </g>
      ))}
    </Block>
  )
}

export function FMonitor({ r }: { r: R }) {
  const { x, y, w, h } = r
  const cx = x + 12, cw = w - 24, cy = y + 38, ch = 34
  const vals = [0.35, 0.55, 0.42, 0.7, 0.5, 0.82, 0.62]
  const pts = vals.map((v, i) => `${cx + (cw / 6) * i},${cy + ch - v * ch}`).join(" ")
  return (
    <Window r={r} title="Monitoring">
      <path d={`M${cx} ${cy}V${cy + ch}H${cx + cw}`} className="ink s3" />
      <polyline points={pts} className="ink s2 chart" pathLength={1} />
      {[0.8, 0.55, 0.7].map((k, i) => (
        <line key={i} x1={cx} x2={cx + cw * k} y1={cy + ch + 10 + i * 7} y2={cy + ch + 10 + i * 7} className="ink s3 logl" pathLength={1} style={vars({ i })} />
      ))}
      <path d={`M${x + w - 20} ${y + h - 10}l6 -11l6 11z`} className="ink s2 fw alert" />
    </Window>
  )
}

export function FCluster({ r }: { r: R }) {
  const { x, y, w, h } = r
  const c: [number, number] = [x + 24, y - 14]
  const hept = (rr: number) => Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 - Math.PI / 2
    return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr] as [number, number]
  })
  return (
    <>
      <rect x={x} y={y} width={w} height={h} className="ink s1" />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} className="ink s3 hid" />
      <HelmGlyph c={c} outer={hept(10)} inner={hept(3.4)} />
      <rect x={x + 42} y={y - 23} width={7} height={7} className="mark" />
      <Txt x={x + 55} y={y - 14}>Kubernetes Cluster</Txt>
    </>
  )
}

export function FBand({ r, title, kind }: { r: R; title: string; kind: "storage" | "servers" }) {
  const { x, y, w, h } = r
  const detail = kind === "storage"
    ? Array.from({ length: 4 }, (_, i) => `M${x + w - 132 + i * 30} ${y + h / 2}h20`).join("")
    : Array.from({ length: 14 }, (_, i) => `M${x + w - 148 + i * 10} ${y + 8}v${h - 16}`).join("")
  return (
    <>
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <rect x={x + 10} y={y + h / 2 - 5} width={7} height={7} className="mark" />
      <Txt x={x + 24} y={y + h / 2 + 5}>{title}</Txt>
      <path d={detail} className="ink s3" />
    </>
  )
}
