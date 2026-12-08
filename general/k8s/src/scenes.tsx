// 六個場景。每個場景是一張獨立的平面工程圖,桌機 1600×900、手機寬 420。
// 畫面上的動態都由節拍 t 推出來(第幾拍 → 哪個 Pod 亮、CPU 多少、副本幾個、v1 還是 v2),所以數字會真的跟著變。
import type { ReactNode } from "react"
import { Block, Frame, TitleBlock, type R } from "./base"
import { FBand, FCI, FCluster, FClients, FControlPlane, FGit, FIngress, FMonitor, FNode, FRegistry, FService } from "./flat"
import {
  Agent, AlertsBox, ApiBox, AutoscalerBox, ChartWin, CIBox, ClientsBox, ControlPlaneBox, CpuStrip, DashboardWin, GitBox, HealthBox,
  IngressBox, Lit, LogsBox, MetricsBox, NodeBox, OkCounter, OnCallBox, Pod, RegistryBox, ServiceBox, Slot, StatusBox, type PodSt,
} from "./parts"
import type { Wire } from "./wires"

export type Node = { id: string; el: ReactNode; fixed?: boolean }
export type Layout = { w: number; h: number; nodes: Node[]; wires: Wire[]; frame?: ReactNode }
export type Scene = {
  k: string
  t: string
  /** 一輪幾拍(循環) */
  period: number
  /** 不動畫時(prefers-reduced-motion)停在哪一拍 */
  still: number
  d: (t: number) => Layout
  m: (t: number) => Layout
}

const W = 1600, H = 900
const desk = (nodes: Node[], wires: Wire[]): Layout => ({
  w: W, h: H, wires, frame: <Frame w={W} h={H} zx={8} zy={5} />,
  nodes: [...nodes, { id: "title", fixed: true, el: <TitleBlock r={{ x: 1290, y: 790, w: 262, h: 80 }} name="KUBERNETES" sub="Architecture" /> }],
})
const between = (t: number, a: number, b: number) => t >= a && t <= b

/* ======================================================================
   00 完整架構
   ====================================================================== */

const OV_PODS = [["reg", "reg", "empty", "empty", "empty", "empty"], ["reg", "reg", "empty", "empty", "empty", "empty"], ["reg", "empty", "empty", "empty", "empty", "empty"]]

const overview: Scene = {
  k: "all", t: "完整架構", period: 1, still: 0,
  d: () => {
    const nx = [330, 650, 970], cx = nx.map((x) => x + 150)
    return desk([
      { id: "servers", el: <FBand r={{ x: 800, y: 756, w: 480, h: 40 }} title="Servers · Cloud / On-Prem" kind="servers" /> },
      { id: "storage", el: <FBand r={{ x: 300, y: 756, w: 480, h: 40 }} title="Persistent Storage" kind="storage" /> },
      { id: "cluster", el: <FCluster r={{ x: 300, y: 190, w: 1000, h: 540 }} /> },
      { id: "git", el: <FGit r={{ x: 560, y: 60, w: 170, h: 80 }} /> },
      { id: "ci", el: <FCI r={{ x: 790, y: 60, w: 170, h: 80 }} /> },
      { id: "reg", el: <FRegistry r={{ x: 1020, y: 60, w: 170, h: 80 }} /> },
      { id: "cp", el: <FControlPlane r={{ x: 330, y: 214, w: 940, h: 126 }} /> },
      ...nx.map((x, i): Node => ({ id: `n${i + 1}`, el: <FNode r={{ x, y: 372, w: 300, h: 110 }} n={i + 1} kinds={OV_PODS[i]} i0={0} k0={0} /> })),
      { id: "clients", el: <FClients r={{ x: 60, y: 590, w: 180, h: 90 }} /> },
      { id: "ingress", el: <FIngress r={{ x: 330, y: 590, w: 200, h: 90 }} /> },
      { id: "service", el: <FService r={{ x: 560, y: 590, w: 200, h: 90 }} /> },
      { id: "monitor", el: <FMonitor r={{ x: 1340, y: 372, w: 220, h: 200 }} /> },
    ], [
      { id: "git-ci", pts: [[730, 100], [790, 100]], arrow: true, n: ["git", "ci"] },
      { id: "ci-reg", pts: [[960, 100], [1020, 100]], arrow: true, n: ["ci", "reg"] },
      { id: "reg-cp", pts: [[1105, 140], [1105, 214]], arrow: true, n: ["reg", "cp"], label: { text: "DEPLOY", x: 1113, y: 182 } },
      ...cx.map((x, i): Wire => ({ id: `cp-n${i + 1}`, pts: [[x, 340], [x, 372]], arrow: true, n: ["cp", `n${i + 1}`] })),
      { id: "c-in", pts: [[240, 635], [330, 635]], arrow: true, n: ["clients", "ingress"], label: { text: "HTTPS", x: 270, y: 626, anchor: "middle" } },
      { id: "in-svc", pts: [[530, 635], [560, 635]], arrow: true, n: ["ingress", "service"] },
      { id: "svc-n3", pts: [[760, 635], [870, 635], [870, 520], [cx[2], 520], [cx[2], 482]], arrow: true, n: ["service", "n3"] },
      { id: "svc-n1", pts: [[870, 520], [cx[0], 520], [cx[0], 482]], arrow: true, n: ["service", "n1"] },
      { id: "svc-n2", pts: [[cx[1], 520], [cx[1], 482]], arrow: true, n: ["service", "n2"] },
      { id: "ops", pts: [[600, 482], [600, 505], [1320, 505], [1320, 470], [1340, 470]], arrow: true, n: ["n1", "monitor"], label: { text: "METRICS · LOGS", x: 1316, y: 544, anchor: "end" } },
      { id: "ops-2", pts: [[920, 482], [920, 505]], n: ["n2", "monitor"] },
      { id: "ops-3", pts: [[1240, 482], [1240, 505]], n: ["n3", "monitor"] },
    ])
  },
  m: () => {
    const ny = [324, 436, 548]
    return {
      w: 420, h: 1150,
      nodes: [
        { id: "servers", el: <FBand r={{ x: 8, y: 1010, w: 404, h: 40 }} title="Servers · Cloud / On-Prem" kind="servers" /> },
        { id: "storage", el: <FBand r={{ x: 8, y: 960, w: 404, h: 40 }} title="Persistent Storage" kind="storage" /> },
        { id: "cluster", el: <FCluster r={{ x: 8, y: 148, w: 404, h: 662 }} /> },
        { id: "git", el: <FGit r={{ x: 20, y: 44, w: 112, h: 68 }} /> },
        { id: "ci", el: <FCI r={{ x: 154, y: 44, w: 112, h: 68 }} /> },
        { id: "reg", el: <FRegistry r={{ x: 288, y: 44, w: 112, h: 68 }} /> },
        { id: "cp", el: <FControlPlane r={{ x: 34, y: 176, w: 352, h: 126 }} /> },
        ...ny.map((y, i): Node => ({ id: `n${i + 1}`, el: <FNode r={{ x: 34, y, w: 352, h: 92 }} n={i + 1} kinds={OV_PODS[i]} i0={0} k0={0} /> })),
        { id: "service", el: <FService r={{ x: 34, y: 664, w: 168, h: 64 }} /> },
        { id: "ingress", el: <FIngress r={{ x: 218, y: 664, w: 168, h: 64 }} /> },
        { id: "monitor", el: <FMonitor r={{ x: 34, y: 836, w: 168, h: 104 }} /> },
        { id: "clients", el: <FClients r={{ x: 218, y: 836, w: 168, h: 70 }} /> },
        { id: "title", fixed: true, el: <TitleBlock r={{ x: 146, y: 1068, w: 266, h: 70 }} name="KUBERNETES" sub="Architecture" /> },
      ],
      wires: [
        { id: "git-ci", pts: [[132, 78], [154, 78]], arrow: true },
        { id: "ci-reg", pts: [[266, 78], [288, 78]], arrow: true },
        { id: "reg-cp", pts: [[344, 112], [344, 176]], arrow: true, label: { text: "DEPLOY", x: 352, y: 158 } },
        { id: "cp-n3", pts: [[34, 239], [25, 239], [25, ny[2] + 30], [34, ny[2] + 30]], arrow: true },
        { id: "cp-n1", pts: [[25, ny[0] + 30], [34, ny[0] + 30]], arrow: true },
        { id: "cp-n2", pts: [[25, ny[1] + 30], [34, ny[1] + 30]], arrow: true },
        { id: "c-in", pts: [[302, 836], [302, 728]], arrow: true, label: { text: "HTTPS", x: 310, y: 756 } },
        { id: "in-svc", pts: [[218, 696], [202, 696]], arrow: true },
        { id: "svc-n3", pts: [[34, 696], [16, 696], [16, ny[2] + 58], [34, ny[2] + 58]], arrow: true },
        { id: "svc-n1", pts: [[16, ny[0] + 58], [34, ny[0] + 58]], arrow: true },
        { id: "svc-n2", pts: [[16, ny[1] + 58], [34, ny[1] + 58]], arrow: true },
        { id: "ops-1", pts: [[386, ny[0] + 46], [398, ny[0] + 46]] },
        { id: "ops-2", pts: [[386, ny[1] + 46], [398, ny[1] + 46]] },
        { id: "ops-bus", pts: [[386, ny[2] + 46], [398, ny[2] + 46], [398, 780], [118, 780], [118, 836]], arrow: true, label: { text: "METRICS · LOGS", x: 210, y: 773, anchor: "middle" } },
      ],
    }
  },
}

/* ======================================================================
   01 請求怎麼進來:Service 輪流把請求分給每個 Pod
   ====================================================================== */

const EPS = ["10.1.1.11 · web-1", "10.1.1.12 · web-2", "10.1.2.21 · web-3", "10.1.2.22 · web-4", "10.1.3.31 · web-5", "10.1.3.32 · web-6"]
const BASE_REQ = [128, 123, 131, 125, 129, 122]
const routeState = (t: number) => {
  const active = t % 6
  const req = BASE_REQ.map((b, i) => b + Math.floor(t / 6) + (i <= active ? 1 : 0))
  return { active, req }
}
const routePods = (r: R, node: number, active: number, req: number[], pw: number, ph: number, gap: number) =>
  [0, 1].map((s) => {
    const i = node * 2 + s
    return <Pod key={i} x={r.x + gap + s * (pw + gap)} y={r.y + 50} w={pw} h={ph} name={`web-${i + 1}`} ver="v1" st={i === active ? "hit" : "run"} sub={`${req[i]} req`} />
  })

const route: Scene = {
  k: "route", t: "請求怎麼進來", period: 6, still: 2,
  d: (t) => {
    const { active, req } = routeState(t)
    const ny = [90, 320, 550]
    return desk([
      { id: "clients", el: <ClientsBox r={{ x: 60, y: 300, w: 220, h: 260 }} lit /> },
      { id: "ingress", el: <IngressBox r={{ x: 380, y: 300, w: 280, h: 260 }} lit active={0} /> },
      { id: "service", el: <ServiceBox r={{ x: 760, y: 300, w: 260, h: 260 }} lit eps={EPS} active={active} /> },
      ...ny.map((y, k): Node => {
        const r = { x: 1120, y, w: 420, h: 200 }
        return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1} lit={Math.floor(active / 2) === k}>{routePods(r, k, active, req, 165, 120, 30)}</NodeBox> }
      }),
    ], [
      { id: "c-in", pts: [[280, 430], [380, 430]], flow: true, arrow: true, n: ["clients", "ingress"], label: { text: "HTTPS", x: 330, y: 420, anchor: "middle" } },
      { id: "in-svc", pts: [[660, 430], [760, 430]], flow: true, arrow: true, n: ["ingress", "service"], label: { text: "/ → web", x: 710, y: 420, anchor: "middle" } },
      { id: "svc-n2", pts: [[1020, 430], [1120, 430]], flow: true, arrow: true, n: ["service", "n2"] },
      { id: "svc-n1", pts: [[1070, 430], [1070, 190], [1120, 190]], flow: true, arrow: true, n: ["service", "n1"] },
      { id: "svc-n3", pts: [[1070, 430], [1070, 650], [1120, 650]], flow: true, arrow: true, n: ["service", "n3"] },
    ])
  },
  m: (t) => {
    const { active, req } = routeState(t)
    const ny = [720, 920, 1120]
    return {
      w: 420, h: 1320,
      nodes: [
        { id: "clients", el: <ClientsBox r={{ x: 20, y: 40, w: 380, h: 150 }} lit /> },
        { id: "ingress", el: <IngressBox r={{ x: 20, y: 230, w: 380, h: 180 }} lit active={0} /> },
        { id: "service", el: <ServiceBox r={{ x: 20, y: 450, w: 380, h: 230 }} lit eps={EPS} active={active} /> },
        ...ny.map((y, k): Node => {
          const r = { x: 20, y, w: 380, h: 170 }
          return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1} lit={Math.floor(active / 2) === k}>{routePods(r, k, active, req, 150, 100, 26)}</NodeBox> }
        }),
      ],
      wires: [
        { id: "c-in", pts: [[210, 190], [210, 230]], flow: true, arrow: true, label: { text: "HTTPS", x: 218, y: 214 } },
        { id: "in-svc", pts: [[210, 410], [210, 450]], flow: true, arrow: true, label: { text: "/ → web", x: 218, y: 434 } },
        { id: "svc-n3", pts: [[20, 565], [10, 565], [10, ny[2] + 85], [20, ny[2] + 85]], flow: true, arrow: true },
        { id: "svc-n1", pts: [[10, ny[0] + 85], [20, ny[0] + 85]], flow: true, arrow: true },
        { id: "svc-n2", pts: [[10, ny[1] + 85], [20, ny[1] + 85]], flow: true, arrow: true },
      ],
    }
  },
}

/* ======================================================================
   02 流量暴增,自動擴充:流量往上衝 → CPU 超過目標 → Autoscaler 把 Pod 從 3 個加到 6 個 → 流量退了再縮回
   ====================================================================== */

const RPS = [300, 300, 320, 310, 520, 780, 1050, 1240, 1260, 1250, 1270, 1240, 1260, 1230, 1250, 1240, 980, 700, 480, 330, 310, 300, 290, 300]
const REPLICAS = (t: number) => (t < 8 ? 3 : t === 8 ? 4 : t === 9 ? 5 : t <= 19 ? 6 : t === 20 ? 5 : t === 21 ? 4 : 3)
const APPEAR = [0, 0, 0, 8, 9, 10]
const scaleState = (tick: number) => {
  const t = tick % RPS.length
  const rps = RPS[t], replicas = REPLICAS(t)
  const cpu = Math.min(95, Math.round((rps * 0.28) / replicas))
  const desired = Math.max(3, Math.min(6, Math.ceil((rps * 0.28) / 60)))
  return { t, rps, replicas, cpu, desired, hot: rps > 900, scaling: desired !== replicas }
}
const scalePods = (r: R, node: number, s: ReturnType<typeof scaleState>, pw: number, ph: number, gap: number) =>
  [0, 1, 2].map((slot) => {
    const p = slot * 3 + node // 第 slot 排、第 node 台
    const x = r.x + gap + slot * (pw + gap - 2), y = r.y + 46
    if (slot === 2 || p >= s.replicas) return <Slot key={slot} x={x} y={y} w={pw} h={ph} />
    const st: PodSt = p >= 3 && s.t < APPEAR[p] + 3 ? "new" : "run"
    return <Pod key={`web-${p + 1}`} x={x} y={y} w={pw} h={ph} name={`web-${p + 1}`} ver="v1" st={st} />
  })
const nodeCpu = (s: ReturnType<typeof scaleState>, k: number) => Math.max(5, Math.min(97, s.cpu + [-3, 2, 1][k]))

const scale: Scene = {
  k: "scale", t: "流量暴增，自動擴充", period: 24, still: 9,
  d: (tick) => {
    const s = scaleState(tick)
    const nx = [620, 940, 1260], cx = nx.map((x) => x + 145)
    return desk([
      { id: "chart", el: <ChartWin r={{ x: 60, y: 90, w: 520, h: 300 }} title="Requests / sec" vals={RPS} upto={s.t} max={1400} value={`${s.rps.toLocaleString("en-US")} rps`} lit={s.hot} /> },
      { id: "hpa", el: <AutoscalerBox r={{ x: 660, y: 90, w: 420, h: 300 }} cpu={s.cpu} target={60} replicas={s.replicas} desired={s.desired} lit={s.scaling} /> },
      { id: "clients", el: <ClientsBox r={{ x: 60, y: 520, w: 190, h: 170 }} lit={s.hot} /> },
      { id: "service", el: <ServiceBox r={{ x: 330, y: 520, w: 200, h: 170 }} eps={Array.from({ length: s.replicas }, (_, i) => `web-${i + 1}`)} note={`${s.replicas} endpoints`} /> },
      ...nx.map((x, k): Node => {
        const r = { x, y: 480, w: 290, h: 190 }
        return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1}>{scalePods(r, k, s, 72, 64, 20)}<CpuStrip x={x + 20} y={r.y + 150} w={250} cpu={nodeCpu(s, k)} /></NodeBox> }
      }),
    ], [
      { id: "c-svc", pts: [[250, 605], [330, 605]], flow: true, hot: s.hot, arrow: true, n: ["clients", "service"], label: { text: "HTTPS", x: 290, y: 595, anchor: "middle" } },
      { id: "svc-n3", pts: [[530, 605], [575, 605], [575, 710], [cx[2], 710], [cx[2], 670]], flow: true, hot: s.hot, arrow: true, n: ["service", "n3"] },
      { id: "svc-n1", pts: [[cx[0], 710], [cx[0], 670]], flow: true, hot: s.hot, arrow: true, n: ["service", "n1"] },
      { id: "svc-n2", pts: [[cx[1], 710], [cx[1], 670]], flow: true, hot: s.hot, arrow: true, n: ["service", "n2"] },
      { id: "scale-n3", pts: [[870, 390], [870, 440], [cx[2], 440], [cx[2], 480]], flow: s.scaling, arrow: true, n: ["hpa", "n3"], label: { text: "REPLICAS", x: 880, y: 428 } },
      { id: "scale-n1", pts: [[870, 440], [cx[0], 440], [cx[0], 480]], flow: s.scaling, arrow: true, n: ["hpa", "n1"] },
      { id: "scale-n2", pts: [[cx[1], 440], [cx[1], 480]], flow: s.scaling, arrow: true, n: ["hpa", "n2"] },
      { id: "metrics", pts: [[1500, 480], [1500, 240], [1080, 240]], flow: true, arrow: true, n: ["n3", "hpa"], label: { text: "CPU METRICS", x: 1290, y: 231, anchor: "middle" } },
    ])
  },
  m: (tick) => {
    const s = scaleState(tick)
    const ny = [740, 930, 1120]
    return {
      w: 420, h: 1320,
      nodes: [
        { id: "chart", el: <ChartWin r={{ x: 20, y: 40, w: 380, h: 220 }} title="Requests / sec" vals={RPS} upto={s.t} max={1400} value={`${s.rps.toLocaleString("en-US")} rps`} lit={s.hot} /> },
        { id: "hpa", el: <AutoscalerBox r={{ x: 20, y: 290, w: 380, h: 240 }} cpu={s.cpu} target={60} replicas={s.replicas} desired={s.desired} lit={s.scaling} /> },
        { id: "clients", el: <ClientsBox r={{ x: 20, y: 560, w: 180, h: 130 }} lit={s.hot} /> },
        { id: "service", el: <ServiceBox r={{ x: 220, y: 560, w: 180, h: 130 }} eps={[]} note={`${s.replicas} endpoints`} /> },
        ...ny.map((y, k): Node => {
          const r = { x: 20, y, w: 380, h: 170 }
          return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1}>{scalePods(r, k, s, 98, 62, 22)}<CpuStrip x={42} y={y + 130} w={336} cpu={nodeCpu(s, k)} /></NodeBox> }
        }),
      ],
      wires: [
        { id: "c-svc", pts: [[200, 625], [220, 625]], flow: true, hot: s.hot, arrow: true },
        { id: "svc-n3", pts: [[310, 690], [310, 712], [10, 712], [10, ny[2] + 85], [20, ny[2] + 85]], flow: true, hot: s.hot, arrow: true },
        { id: "svc-n1", pts: [[10, ny[0] + 85], [20, ny[0] + 85]], flow: true, hot: s.hot, arrow: true },
        { id: "svc-n2", pts: [[10, ny[1] + 85], [20, ny[1] + 85]], flow: true, hot: s.hot, arrow: true },
        { id: "scale-n3", pts: [[400, 410], [410, 410], [410, ny[2] + 85], [400, ny[2] + 85]], flow: s.scaling, arrow: true },
        { id: "scale-n1", pts: [[410, ny[0] + 85], [400, ny[0] + 85]], flow: s.scaling, arrow: true },
        { id: "scale-n2", pts: [[410, ny[1] + 85], [400, ny[1] + 85]], flow: s.scaling, arrow: true },
      ],
    }
  },
}

/* ======================================================================
   03 掛了自動補回:先是一個 Pod 掛掉,再來是整台 Node 失聯;Controller 發現少了,Scheduler 找地方補回
   ====================================================================== */

type PodSlot = { name: string; st: PodSt; app: "web" | "api" } | null
const HEAL_EVENTS: [number, string][] = [
  [3, "web-2      CrashLoopBackOff"],
  [4, "controller 2 < 3 → create web-4"],
  [5, "scheduler  web-4 → Node 3"],
  [6, "web-4      Running"],
  [10, "Node 1     NotReady"],
  [11, "controller 2 < 3 → create web-5"],
  [12, "scheduler  web-5 → Node 2"],
  [13, "web-5      Running · volume attached"],
]
const healState = (tick: number) => {
  const raw = tick % 22
  const t = raw >= 20 ? 0 : raw
  const fresh = (at: number): PodSt => (t === at ? "start" : t <= at + 1 ? "new" : "run")
  const n1Down = t >= 10
  const nodes: PodSlot[][] = [
    [{ name: "web-1", app: "web", st: n1Down ? (t <= 11 ? "crash" : "gone") : "run" }, { name: "api-1", app: "api", st: n1Down ? (t <= 11 ? "crash" : "gone") : "run" }, null, null],
    [{ name: "web-2", app: "web", st: t < 3 ? "run" : t < 6 ? "crash" : "gone" }, { name: "api-2", app: "api", st: "run" }, t >= 12 ? { name: "web-5", app: "web", st: fresh(12) } : null, null],
    [{ name: "web-3", app: "web", st: "run" }, t >= 5 ? { name: "web-4", app: "web", st: fresh(5) } : null, t >= 12 ? { name: "api-3", app: "api", st: fresh(12) } : null, null],
  ]
  const running = nodes.flat().filter((p) => p && p.app === "web" && (p.st === "run" || p.st === "new")).length
  const shown = HEAL_EVENTS.filter(([at]) => at <= t).map(([, e]) => e).slice(-4)
  return {
    t, nodes, running, n1Down,
    events: shown.length ? shown : ["web        3/3 Running"],
    ctl: t === 4 || t === 11, sch: t === 5 || t === 12, state: t === 3 || t === 10,
    toN3: between(t, 5, 6), toN2: between(t, 12, 13), watch: between(t, 3, 4) || between(t, 10, 11), vol: between(t, 13, 14),
  }
}
const healPods = (r: R, list: PodSlot[], pw: number, ph: number, gap: number, top: number) =>
  list.map((p, i) => {
    const x = r.x + gap + i * (pw + gap - 4), y = r.y + top
    return p ? <Pod key={p.name} x={x} y={y} w={pw} h={ph} name={p.name} ver={p.app} st={p.st} /> : <Slot key={i} x={x} y={y} w={pw} h={ph} />
  })

const heal: Scene = {
  k: "heal", t: "掛了自動補回", period: 22, still: 12,
  d: (tick) => {
    const s = healState(tick)
    const nx = [60, 560, 1060]
    return desk([
      { id: "status", el: <StatusBox r={{ x: 60, y: 90, w: 420, h: 330 }} desired={3} running={s.running} events={s.events} lit={s.running < 3} /> },
      { id: "cp", el: <ControlPlaneBox r={{ x: 540, y: 90, w: 600, h: 330 }} lit={s.ctl || s.sch || s.state} cells={[
        { name: "Controller", lit: s.ctl, note: "WATCH · COMPARE · ACT", r: { x: 560, y: 134, w: 270, h: 120 } },
        { name: "Scheduler", lit: s.sch, note: "PICK A NODE", r: { x: 850, y: 134, w: 270, h: 120 } },
        { name: "Cluster State", lit: s.state, note: `web  desired 3 · running ${s.running}`, r: { x: 560, y: 274, w: 560, h: 124 } },
      ]} /> },
      { id: "health", el: <HealthBox r={{ x: 1200, y: 90, w: 340, h: 330 }} nodes={[!s.n1Down, true, true]} lit={s.n1Down} /> },
      ...nx.map((x, k): Node => {
        const r = { x, y: 480, w: 460, h: 230 }
        return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1} down={k === 0 && s.n1Down} lit={(k === 2 && s.toN3) || (k === 1 && s.toN2)}>{healPods(r, s.nodes[k], 96, 84, 20, 62)}</NodeBox> }
      }),
      { id: "storage", el: <Lit on={s.vol}><FBand r={{ x: 60, y: 740, w: 1210, h: 40 }} title="Persistent Storage" kind="storage" /></Lit> },
    ], [
      { id: "watch", pts: [[480, 336], [560, 336]], flow: s.watch, arrow: true, n: ["status", "cp"], label: { text: "WATCH", x: 520, y: 327, anchor: "middle" } },
      { id: "hb-bus", pts: [[290, 452], [1370, 452], [1370, 420]], flow: true, arrow: true, n: ["health"], label: { text: "HEARTBEAT", x: 1378, y: 442 } },
      { id: "hb-1", pts: [[290, 480], [290, 452]], flow: !s.n1Down, n: ["n1", "health"] },
      { id: "hb-2", pts: [[790, 480], [790, 452]], flow: true, n: ["n2", "health"] },
      { id: "hb-3", pts: [[1290, 480], [1290, 452]], flow: true, n: ["n3", "health"] },
      { id: "sch-n2", pts: [[985, 420], [985, 466], [860, 466], [860, 480]], flow: s.toN2 || s.toN3, arrow: true, n: ["cp", "n2"] },
      { id: "sch-n3", pts: [[985, 466], [1170, 466], [1170, 480]], flow: s.toN3, arrow: true, n: ["cp", "n3"], label: { text: "SCHEDULE", x: 993, y: 441 } },
    ])
  },
  m: (tick) => {
    const s = healState(tick)
    const ny = [800, 1000, 1200]
    return {
      w: 420, h: 1470,
      nodes: [
        { id: "status", el: <StatusBox r={{ x: 20, y: 40, w: 380, h: 240 }} desired={3} running={s.running} events={s.events} lit={s.running < 3} /> },
        { id: "cp", el: <ControlPlaneBox r={{ x: 20, y: 320, w: 380, h: 250 }} lit={s.ctl || s.sch || s.state} cells={[
          { name: "Controller", lit: s.ctl, note: "WATCH · ACT", r: { x: 30, y: 362, w: 175, h: 90 } },
          { name: "Scheduler", lit: s.sch, note: "PICK A NODE", r: { x: 215, y: 362, w: 175, h: 90 } },
          { name: "Cluster State", lit: s.state, note: `web  desired 3 · running ${s.running}`, r: { x: 30, y: 462, w: 360, h: 92 } },
        ]} /> },
        { id: "health", el: <HealthBox r={{ x: 20, y: 600, w: 380, h: 170 }} nodes={[!s.n1Down, true, true]} lit={s.n1Down} /> },
        ...ny.map((y, k): Node => {
          const r = { x: 20, y, w: 380, h: 170 }
          return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1} down={k === 0 && s.n1Down} lit={(k === 2 && s.toN3) || (k === 1 && s.toN2)}>{healPods(r, s.nodes[k], 80, 70, 16, 62)}</NodeBox> }
        }),
        { id: "storage", el: <Lit on={s.vol}><FBand r={{ x: 20, y: 1400, w: 380, h: 40 }} title="Persistent Storage" kind="storage" /></Lit> },
      ],
      wires: [
        { id: "watch", pts: [[210, 280], [210, 320]], flow: s.watch, arrow: true, label: { text: "WATCH", x: 218, y: 304 } },
        { id: "hb-bus", pts: [[10, ny[2] + 85], [10, 685], [20, 685]], flow: true, arrow: true },
        { id: "hb-1", pts: [[20, ny[0] + 85], [10, ny[0] + 85]], flow: !s.n1Down },
        { id: "hb-2", pts: [[20, ny[1] + 85], [10, ny[1] + 85]], flow: true },
        { id: "sch-n3", pts: [[400, 445], [410, 445], [410, ny[2] + 85], [400, ny[2] + 85]], flow: s.toN3 || s.toN2, arrow: true },
        { id: "sch-n2", pts: [[410, ny[1] + 85], [400, ny[1] + 85]], flow: s.toN2, arrow: true },
      ],
    }
  },
}

/* ======================================================================
   04 新版上線不停機:Git → CI/CD → Registry → API Server,Pod 一個接一個從 v1 換成 v2,Service 一直有回應
   ====================================================================== */

const deployState = (tick: number) => {
  const raw = tick % 26
  const t = raw >= 24 ? -1 : raw
  const step = t < 1 ? -1 : t >= 4 ? 3 : t - 1
  const v2 = t >= 5
  const pods = Array.from({ length: 6 }, (_, k) => {
    const at = 6 + 2 * k
    if (t < at) return { ver: "v1", st: "run" as PodSt, sub: "READY" }
    if (t === at) return { ver: "v2", st: "start" as PodSt, sub: "STARTING" }
    return { ver: "v2", st: (t === at + 1 ? "new" : "run") as PodSt, sub: "READY" }
  })
  const done = pods.filter((p) => p.ver === "v2" && p.st !== "start").length
  return {
    t, step, v2, pods, done,
    commitNew: t >= 0, gitLit: between(t, 0, 1), ciLit: between(t, 1, 3), regLit: between(t, 4, 5), apiLit: between(t, 5, 17),
    f1: between(t, 0, 1), f2: between(t, 3, 4), f3: between(t, 4, 5), roll: between(t, 6, 17),
    ok: 12480 + tick * 37,
  }
}
const COMMITS = (isNew: boolean) => [
  { msg: "e91a feat: checkout v2", isNew },
  { msg: "b4c2 fix: cart total" },
  { msg: "7d10 chore: bump deps" },
]
const deployPods = (r: R, node: number, s: ReturnType<typeof deployState>, pw: number, ph: number, gap: number) =>
  [0, 1].map((slot) => {
    const k = node * 2 + slot, p = s.pods[k]
    return <Pod key={`${k}-${p.ver}`} x={r.x + gap + slot * (pw + gap)} y={r.y + 56} w={pw} h={ph} name={`web-${k + 1}`} ver={p.ver} st={p.st} sub={p.sub} />
  })
const ServiceOk = ({ r, ok }: { r: R; ok: number }) => (
  <Block r={r} title="Service">
    <OkCounter x={r.x + 16} y={r.y + 56} ok={ok} err={0} />
  </Block>
)

const deploy: Scene = {
  k: "deploy", t: "新版上線不停機", period: 26, still: 12,
  d: (tick) => {
    const s = deployState(tick)
    const nx = [600, 930, 1260], cx = nx.map((x) => x + 150)
    return desk([
      { id: "git", el: <GitBox r={{ x: 60, y: 90, w: 280, h: 200 }} commits={COMMITS(s.gitLit)} lit={s.gitLit} /> },
      { id: "ci", el: <CIBox r={{ x: 400, y: 90, w: 320, h: 200 }} step={s.step} lit={s.ciLit} /> },
      { id: "reg", el: <RegistryBox r={{ x: 780, y: 90, w: 300, h: 200 }} tags={[{ tag: "web:v1" }, ...(s.t >= 4 ? [{ tag: "web:v2", isNew: s.regLit }] : [])]} lit={s.regLit} /> },
      { id: "api", el: <ApiBox r={{ x: 1140, y: 90, w: 400, h: 200 }} image={s.v2 ? "web:v2" : "web:v1"} isNew={between(s.t, 5, 6)} done={s.done} total={6} lit={s.apiLit} /> },
      { id: "clients", el: <ClientsBox r={{ x: 60, y: 490, w: 190, h: 170 }} /> },
      { id: "service", el: <ServiceOk r={{ x: 320, y: 490, w: 220, h: 170 }} ok={s.ok} /> },
      ...nx.map((x, k): Node => {
        const r = { x, y: 450, w: 300, h: 230 }
        return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1} lit={s.pods.slice(k * 2, k * 2 + 2).some((p) => p.st === "start")}>{deployPods(r, k, s, 115, 110, 23)}</NodeBox> }
      }),
    ], [
      { id: "git-ci", pts: [[340, 190], [400, 190]], flow: s.f1, arrow: true, n: ["git", "ci"], label: { text: "PUSH", x: 370, y: 181, anchor: "middle" } },
      { id: "ci-reg", pts: [[720, 190], [780, 190]], flow: s.f2, arrow: true, n: ["ci", "reg"], label: { text: "IMAGE", x: 750, y: 181, anchor: "middle" } },
      { id: "reg-api", pts: [[1080, 190], [1140, 190]], flow: s.f3, arrow: true, n: ["reg", "api"], label: { text: "web:v2", x: 1110, y: 181, anchor: "middle" } },
      { id: "api-n3", pts: [[1340, 290], [1340, 400], [cx[2], 400], [cx[2], 450]], flow: s.roll, arrow: true, n: ["api", "n3"], label: { text: "ROLLING UPDATE", x: 1334, y: 391, anchor: "end" } },
      { id: "api-n1", pts: [[1340, 400], [cx[0], 400], [cx[0], 450]], flow: s.roll, arrow: true, n: ["api", "n1"] },
      { id: "api-n2", pts: [[cx[1], 400], [cx[1], 450]], flow: s.roll, arrow: true, n: ["api", "n2"] },
      { id: "c-svc", pts: [[250, 575], [320, 575]], flow: true, arrow: true, n: ["clients", "service"], label: { text: "HTTPS", x: 285, y: 566, anchor: "middle" } },
      { id: "svc-n3", pts: [[540, 575], [565, 575], [565, 720], [cx[2], 720], [cx[2], 680]], flow: true, arrow: true, n: ["service", "n3"] },
      { id: "svc-n1", pts: [[cx[0], 720], [cx[0], 680]], flow: true, arrow: true, n: ["service", "n1"] },
      { id: "svc-n2", pts: [[cx[1], 720], [cx[1], 680]], flow: true, arrow: true, n: ["service", "n2"] },
    ])
  },
  m: (tick) => {
    const s = deployState(tick)
    const ny = [610, 810, 1010]
    return {
      w: 420, h: 1220,
      nodes: [
        { id: "git", el: <GitBox r={{ x: 20, y: 40, w: 185, h: 170 }} commits={COMMITS(s.gitLit)} lit={s.gitLit} /> },
        { id: "ci", el: <CIBox r={{ x: 215, y: 40, w: 185, h: 170 }} step={s.step} lit={s.ciLit} /> },
        { id: "reg", el: <RegistryBox r={{ x: 20, y: 240, w: 185, h: 170 }} tags={[{ tag: "web:v1" }, ...(s.t >= 4 ? [{ tag: "web:v2", isNew: s.regLit }] : [])]} lit={s.regLit} /> },
        { id: "api", el: <ApiBox r={{ x: 215, y: 240, w: 185, h: 170 }} image={s.v2 ? "web:v2" : "web:v1"} isNew={between(s.t, 5, 6)} done={s.done} total={6} lit={s.apiLit} /> },
        { id: "clients", el: <ClientsBox r={{ x: 20, y: 440, w: 185, h: 130 }} /> },
        { id: "service", el: <ServiceOk r={{ x: 215, y: 440, w: 185, h: 130 }} ok={s.ok} /> },
        ...ny.map((y, k): Node => {
          const r = { x: 20, y, w: 380, h: 180 }
          return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1} lit={s.pods.slice(k * 2, k * 2 + 2).some((p) => p.st === "start")}>{deployPods(r, k, s, 150, 100, 26)}</NodeBox> }
        }),
      ],
      wires: [
        { id: "git-ci", pts: [[205, 125], [215, 125]], flow: s.f1, arrow: true },
        { id: "ci-reg", pts: [[307, 210], [307, 225], [112, 225], [112, 240]], flow: s.f2, arrow: true },
        { id: "reg-api", pts: [[205, 325], [215, 325]], flow: s.f3, arrow: true },
        { id: "api-n3", pts: [[400, 325], [410, 325], [410, ny[2] + 90], [400, ny[2] + 90]], flow: s.roll, arrow: true },
        { id: "api-n1", pts: [[410, ny[0] + 90], [400, ny[0] + 90]], flow: s.roll, arrow: true },
        { id: "api-n2", pts: [[410, ny[1] + 90], [400, ny[1] + 90]], flow: s.roll, arrow: true },
        { id: "c-svc", pts: [[205, 505], [215, 505]], flow: true, arrow: true },
        { id: "svc-n3", pts: [[307, 570], [307, 590], [10, 590], [10, ny[2] + 90], [20, ny[2] + 90]], flow: true, arrow: true },
        { id: "svc-n1", pts: [[10, ny[0] + 90], [20, ny[0] + 90]], flow: true, arrow: true },
        { id: "svc-n2", pts: [[10, ny[1] + 90], [20, ny[1] + 90]], flow: true, arrow: true },
      ],
    }
  },
}

/* ======================================================================
   05 統一監控與維運:每台 Node 的 Agent 把指標與日誌送出 → Monitoring 儀表板 → 超過門檻發出告警、通知值班
   ====================================================================== */

const LOG_POOL = [
  "GET  /api/cart      200  18ms",
  "GET  /             200  9ms",
  "POST /api/order     201  42ms",
  "GET  /static/app.js 200  3ms",
  "GET  /api/item/88   200  21ms",
  "POST /api/login     200  35ms",
]
const opsState = (tick: number) => {
  const t = tick % 16
  const alert = between(t, 10, 13)
  const win = (k: number, amp: number, base: number) => Array.from({ length: 12 }, (_, i) => base + amp * Math.sin((tick + i) * 0.8 + k))
  const cpu2 = win(1, 0.12, 0.42).map((v, i) => (alert && i >= 12 - (t - 9) ? 0.9 + 0.04 * Math.sin(i) : v))
  const logs = Array.from({ length: 6 }, (_, i) => {
    const n = tick + i
    const warn = alert && i === 5
    const sec = String(n % 60).padStart(2, "0")
    return { text: warn ? `12:04:${sec}  WARN  node-2 cpu 91%` : `12:04:${sec}  ${LOG_POOL[n % LOG_POOL.length]}`, warn }
  })
  return { t, alert, notify: between(t, 11, 13), cpu2, mem: win(2, 0.06, 0.6), req: win(0, 0.15, 0.5), logs, cpuNow: alert ? 91 : 42 + Math.round(10 * Math.sin(tick * 0.8)) }
}
const opsPods = (r: R, k: number, pw: number, ph: number, gap: number, top: number) =>
  [0, 1, 2].map((i) => <Pod key={i} x={r.x + gap + i * (pw + gap - 6)} y={r.y + top} w={pw} h={ph} name={["web", "api", "cdn"][i] + `-${k + 1}`} ver="v1" />)

const ops: Scene = {
  k: "ops", t: "統一監控與維運", period: 16, still: 11,
  d: (tick) => {
    const s = opsState(tick)
    const ny = [90, 320, 550]
    return desk([
      ...ny.map((y, k): Node => {
        const r = { x: 60, y, w: 420, h: 200 }
        return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1} lit={k === 1 && s.alert}>{opsPods(r, k, 88, 64, 22, 52)}<Agent x={r.x + 320} y={r.y + 50} w={80} h={100} /><CpuStrip x={r.x + 20} y={r.y + 160} w={280} cpu={k === 1 ? s.cpuNow : 38 + k * 6} /></NodeBox> }
      }),
      { id: "metrics", el: <MetricsBox r={{ x: 580, y: 90, w: 300, h: 280 }} series={[{ name: "CPU", vals: s.cpu2, hot: s.alert }, { name: "MEMORY", vals: s.mem }, { name: "REQUESTS", vals: s.req }]} lit /> },
      { id: "logs", el: <LogsBox r={{ x: 580, y: 410, w: 300, h: 340 }} lines={s.logs} lit /> },
      { id: "dash", el: <DashboardWin r={{ x: 960, y: 90, w: 580, h: 500 }} lit panels={[
        { name: "CPU", vals: s.cpu2, hot: s.alert, value: `${s.cpuNow}%` },
        { name: "MEMORY", vals: s.mem, value: "61%" },
        { name: "REQUESTS", vals: s.req, value: "1.2k/s" },
      ]} logs={s.logs.slice(1)} /> },
      { id: "alerts", el: <AlertsBox r={{ x: 960, y: 620, w: 300, h: 150 }} on={s.alert} /> },
      { id: "oncall", el: <OnCallBox r={{ x: 1290, y: 620, w: 250, h: 150 }} on={s.notify} /> },
    ], [
      { id: "agents", pts: [[460, 190], [530, 190], [530, 650], [460, 650]], flow: true, n: ["n1", "n3", "metrics", "logs"] },
      { id: "agent-2", pts: [[460, 420], [530, 420]], flow: true, n: ["n2", "metrics", "logs"] },
      { id: "to-metrics", pts: [[530, 230], [580, 230]], flow: true, arrow: true, n: ["metrics"] },
      { id: "to-logs", pts: [[530, 580], [580, 580]], flow: true, arrow: true, n: ["logs"] },
      { id: "m-dash", pts: [[880, 230], [960, 230]], flow: true, arrow: true, n: ["metrics", "dash"] },
      { id: "l-dash", pts: [[880, 520], [960, 520]], flow: true, arrow: true, n: ["logs", "dash"] },
      { id: "rules", pts: [[730, 370], [730, 390], [920, 390], [920, 695], [960, 695]], flow: s.alert, arrow: true, n: ["metrics", "alerts"], label: { text: "RULES", x: 912, y: 382, anchor: "end" } },
      { id: "notify", pts: [[1260, 695], [1290, 695]], flow: s.notify, arrow: true, n: ["alerts", "oncall"] },
    ])
  },
  m: (tick) => {
    const s = opsState(tick)
    const ny = [40, 240, 440]
    return {
      w: 420, h: 1450,
      nodes: [
        ...ny.map((y, k): Node => {
          const r = { x: 20, y, w: 380, h: 180 }
          return { id: `n${k + 1}`, el: <NodeBox r={r} n={k + 1} lit={k === 1 && s.alert}>{opsPods(r, k, 80, 60, 16, 50)}<Agent x={r.x + 296} y={r.y + 46} w={72} h={100} /><CpuStrip x={r.x + 16} y={r.y + 146} w={262} cpu={k === 1 ? s.cpuNow : 38 + k * 6} /></NodeBox> }
        }),
        { id: "metrics", el: <MetricsBox r={{ x: 20, y: 670, w: 185, h: 200 }} series={[{ name: "CPU", vals: s.cpu2, hot: s.alert }, { name: "MEMORY", vals: s.mem }, { name: "REQUESTS", vals: s.req }]} lit /> },
        { id: "logs", el: <LogsBox r={{ x: 215, y: 670, w: 185, h: 200 }} lines={s.logs.map((l) => ({ ...l, text: l.text.slice(10).replace(/\s+/g, " ") }))} lit /> },
        { id: "dash", el: <DashboardWin r={{ x: 20, y: 910, w: 380, h: 330 }} lit panels={[
          { name: "CPU", vals: s.cpu2, hot: s.alert, value: `${s.cpuNow}%` },
          { name: "MEM", vals: s.mem, value: "61%" },
          { name: "REQ", vals: s.req, value: "1.2k/s" },
        ]} logs={s.logs.slice(3).map((l) => ({ ...l, text: l.text.replace(/\s+/g, " ") }))} /> },
        { id: "alerts", el: <AlertsBox r={{ x: 20, y: 1280, w: 185, h: 140 }} on={s.alert} /> },
        { id: "oncall", el: <OnCallBox r={{ x: 215, y: 1280, w: 185, h: 140 }} on={s.notify} /> },
      ],
      wires: [
        { id: "agents", pts: [[388, ny[0] + 96], [404, ny[0] + 96], [404, 640], [112, 640], [112, 670]], flow: true, arrow: true, label: { text: "METRICS · LOGS", x: 210, y: 632, anchor: "middle" } },
        { id: "agent-2", pts: [[388, ny[1] + 96], [404, ny[1] + 96]], flow: true },
        { id: "agent-3", pts: [[388, ny[2] + 96], [404, ny[2] + 96]], flow: true },
        { id: "to-logs", pts: [[307, 640], [307, 670]], flow: true, arrow: true },
        { id: "m-dash", pts: [[112, 870], [112, 910]], flow: true, arrow: true },
        { id: "l-dash", pts: [[307, 870], [307, 910]], flow: true, arrow: true },
        { id: "rules", pts: [[112, 1240], [112, 1280]], flow: s.alert, arrow: true },
        { id: "notify", pts: [[205, 1350], [215, 1350]], flow: s.notify, arrow: true },
      ],
    }
  },
}

export const SCENES: Scene[] = [overview, route, scale, heal, deploy, ops]
