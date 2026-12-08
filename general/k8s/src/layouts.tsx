// 兩套版面:桌機是等角立體(地面座標,App 再投影),手機是正面平面的直向版面。元件與接線 id 共用。
import type { ReactNode } from "react"
import { Frame, TitleBlock } from "./base"
import { FBand, FCI, FCluster, FClients, FControlPlane, FGit, FIngress, FMonitor, FNode, FRegistry, FService } from "./flat"
import { IsoCI, IsoClients, IsoControlPlane, IsoDeck, IsoGit, IsoIngress, IsoLayer, IsoMonitor, IsoNode, IsoRegistry, IsoService, MON, NODE, pj } from "./iso"
import type { Ph, Proj, Wire } from "./wires"

export type Node = {
  id: string
  ph: Ph[]
  el: ReactNode
  /** 哪些流程點亮這個元件的小方塊;沒寫 = 跟 ph 一樣 */
  lit?: Ph[]
  /** 標題欄:永遠不淡化 */
  fixed?: boolean
  /** 外框容器:淡化時保留較多輪廓 */
  ctx?: boolean
  /** 等角版:under = 畫在所有接線底下(底板、底層);back = 後排元件,畫在 mid 接線之前 */
  under?: boolean
  back?: boolean
}
export type Layout = { w: number; h: number; nodes: Node[]; wires: Wire[]; frame?: ReactNode; proj?: Proj; seq: string[] }

const ALL: Ph[] = ["route", "scale", "heal", "deploy", "ops"]
const TRAFFIC: Ph[] = ["route", "scale"]
const CONTROL: Ph[] = ["scale", "heal", "deploy"]
const CP_PH: Ph[] = ["scale", "heal", "deploy", "ops"]

/** 每台 Node 的 6 個 Pod 位置:reg 平常就在、extra 擴充時才長出來、crash 會掛掉、respawn 自動補上、empty 空位 */
const PODS = [
  ["reg", "reg", "reg", "extra", "extra", "empty"],
  ["reg", "reg crash", "reg", "extra", "extra", "empty"],
  ["reg", "reg", "reg", "extra", "extra", "respawn"],
]
const SEQ = ["servers", "storage", "deck", "clients", "ingress", "service", "n1", "n2", "n3", "cp", "reg", "ci", "git", "monitor", "title"]

/* ---------- 桌機:等角 ---------- */

export function desktop(): Layout {
  const W = 1600, H = 900
  const nx = [340, 530, 720]
  const nodes: Node[] = [
    { id: "servers", ph: [], ctx: true, under: true, el: <IsoLayer z={-118} h={20} text="Servers · Cloud / On-Prem" kind="servers" px={600} to={812} /> },
    { id: "storage", ph: ["heal"], under: true, el: <IsoLayer z={-70} h={20} text="Persistent Storage" kind="storage" px={550} to={782} /> },
    { id: "deck", ph: ALL, lit: [], ctx: true, under: true, el: <IsoDeck /> },
    { id: "reg", ph: ["deploy"], back: true, el: <IsoRegistry /> },
    { id: "ci", ph: ["deploy"], back: true, el: <IsoCI /> },
    { id: "git", ph: ["deploy"], back: true, el: <IsoGit /> },
    { id: "cp", ph: CP_PH, lit: [], back: true, el: <IsoControlPlane /> },
    { id: "ingress", ph: TRAFFIC, el: <IsoIngress /> },
    { id: "service", ph: TRAFFIC, el: <IsoService /> },
    ...nx.map((x0, i): Node => ({ id: `n${i + 1}`, ph: ALL, el: <IsoNode x0={x0} n={i + 1} kinds={PODS[i]} i0={i * 3} k0={i * 2} /> })),
    { id: "monitor", ph: ["ops"], back: true, el: <IsoMonitor /> },
    { id: "clients", ph: TRAFFIC, el: <IsoClients /> },
    { id: "title", ph: [], fixed: true, el: <TitleBlock r={{ x: 1290, y: 790, w: 262, h: 80 }} name="KUBERNETES" sub="Architecture" /> },
  ]

  const front = NODE.y + NODE.d // 400:Node 前緣
  const back = NODE.y // 150:Node 後緣
  const tx = nx.map((x) => x + 80) // 流量從每台 Node 前緣中間進去
  const ox = nx.map((x) => x + 130) // 監控資料從前緣右邊出來
  const wires: Wire[] = [
    { id: "c-in", pts: [[95, 500], [95, 400]], ph: TRAFFIC, n: ["clients", "ingress"], arrow: true, label: { text: "HTTPS", x: 95, y: 462, dx: 10 } },
    { id: "in-svc", pts: [[150, 350], [190, 350]], ph: TRAFFIC, n: ["ingress", "service"] },
    { id: "svc-n3", pts: [[290, 350], [315, 350], [315, 430], [tx[2], 430], [tx[2], front]], ph: TRAFFIC, n: ["service", "n3"], arrow: true, label: { text: "LOAD BALANCE", x: 315, y: 430, dx: -10, dy: 16, anchor: "end" } },
    { id: "svc-n1", pts: [[tx[0], 430], [tx[0], front]], ph: TRAFFIC, n: ["service", "n1"], arrow: true },
    { id: "svc-n2", pts: [[tx[1], 430], [tx[1], front]], ph: TRAFFIC, n: ["service", "n2"], arrow: true },
    ...tx.map((x, i): Wire => ({ id: `cp-n${i + 1}`, pts: [[x, 98], [x, back]], z: NODE.h, layer: "mid", ph: CONTROL, n: ["cp", `n${i + 1}`], arrow: true })),
    { id: "ops-1", pts: [[ox[0], front], [ox[0], 456]], ph: ["ops"], n: ["n1", "monitor"] },
    { id: "ops-2", pts: [[ox[1], front], [ox[1], 456]], ph: ["ops"], n: ["n2", "monitor"] },
    { id: "ops-bus", pts: [[ox[2], front], [ox[2], 456], [12, 456], [12, MON.y + 48], [MON.x, MON.y + 48]], ph: ["ops"], n: ["n3", "monitor"], label: { text: "METRICS · LOGS", x: 12, y: 430, dx: -10, anchor: "end" } },
    { id: "git-ci", pts: [[700, -160], [630, -160]], ph: ["deploy"], n: ["git", "ci"], arrow: true, label: { text: "PUSH", x: 665, y: -160, dy: -9, anchor: "middle" } },
    { id: "ci-reg", pts: [[520, -160], [450, -160]], ph: ["deploy"], n: ["ci", "reg"], arrow: true, label: { text: "IMAGE", x: 485, y: -160, dy: -9, anchor: "middle" } },
    { id: "reg-cp", pts: [[395, -120], [395, 20]], ph: ["deploy"], n: ["reg", "cp"], label: { text: "DEPLOY", x: 395, y: -50, dx: 10 } },
  ]
  return { w: W, h: H, nodes, wires, proj: pj, seq: SEQ, frame: <Frame w={W} h={H} zx={8} zy={5} /> }
}

/* ---------- 手機:平面直向 ---------- */

export function mobile(): Layout {
  const W = 420, H = 1150
  const ny = [324, 436, 548]
  const nodes: Node[] = [
    { id: "servers", ph: [], ctx: true, el: <FBand r={{ x: 8, y: 1010, w: 404, h: 40 }} title="Servers · Cloud / On-Prem" kind="servers" /> },
    { id: "storage", ph: ["heal"], el: <FBand r={{ x: 8, y: 960, w: 404, h: 40 }} title="Persistent Storage" kind="storage" /> },
    { id: "deck", ph: ALL, lit: [], ctx: true, el: <FCluster r={{ x: 8, y: 148, w: 404, h: 662 }} /> },
    { id: "git", ph: ["deploy"], el: <FGit r={{ x: 20, y: 44, w: 112, h: 68 }} /> },
    { id: "ci", ph: ["deploy"], el: <FCI r={{ x: 154, y: 44, w: 112, h: 68 }} /> },
    { id: "reg", ph: ["deploy"], el: <FRegistry r={{ x: 288, y: 44, w: 112, h: 68 }} /> },
    { id: "cp", ph: CP_PH, lit: [], el: <FControlPlane r={{ x: 34, y: 176, w: 352, h: 126 }} /> },
    ...ny.map((y, i): Node => ({ id: `n${i + 1}`, ph: ALL, el: <FNode r={{ x: 34, y, w: 352, h: 92 }} n={i + 1} kinds={PODS[i]} i0={i * 3} k0={i * 2} /> })),
    { id: "service", ph: TRAFFIC, el: <FService r={{ x: 34, y: 664, w: 168, h: 64 }} /> },
    { id: "ingress", ph: TRAFFIC, el: <FIngress r={{ x: 218, y: 664, w: 168, h: 64 }} /> },
    { id: "monitor", ph: ["ops"], el: <FMonitor r={{ x: 34, y: 836, w: 168, h: 104 }} /> },
    { id: "clients", ph: TRAFFIC, el: <FClients r={{ x: 218, y: 836, w: 168, h: 70 }} /> },
    { id: "title", ph: [], fixed: true, el: <TitleBlock r={{ x: 146, y: 1068, w: 266, h: 70 }} name="KUBERNETES" sub="Architecture" /> },
  ]
  const wires: Wire[] = [
    { id: "git-ci", pts: [[132, 78], [154, 78]], ph: ["deploy"], n: ["git", "ci"], arrow: true },
    { id: "ci-reg", pts: [[266, 78], [288, 78]], ph: ["deploy"], n: ["ci", "reg"], arrow: true },
    { id: "reg-cp", pts: [[344, 112], [344, 176]], ph: ["deploy"], n: ["reg", "cp"], arrow: true, label: { text: "DEPLOY", x: 352, y: 158 } },
    { id: "cp-n3", pts: [[34, 239], [25, 239], [25, ny[2] + 30], [34, ny[2] + 30]], ph: CONTROL, n: ["cp", "n3"], arrow: true },
    { id: "cp-n1", pts: [[25, ny[0] + 30], [34, ny[0] + 30]], ph: CONTROL, n: ["cp", "n1"], arrow: true },
    { id: "cp-n2", pts: [[25, ny[1] + 30], [34, ny[1] + 30]], ph: CONTROL, n: ["cp", "n2"], arrow: true },
    { id: "c-in", pts: [[302, 836], [302, 728]], ph: TRAFFIC, n: ["clients", "ingress"], arrow: true, label: { text: "HTTPS", x: 310, y: 756 } },
    { id: "in-svc", pts: [[218, 696], [202, 696]], ph: TRAFFIC, n: ["ingress", "service"], arrow: true },
    { id: "svc-n3", pts: [[34, 696], [16, 696], [16, ny[2] + 58], [34, ny[2] + 58]], ph: TRAFFIC, n: ["service", "n3"], arrow: true },
    { id: "svc-n1", pts: [[16, ny[0] + 58], [34, ny[0] + 58]], ph: TRAFFIC, n: ["service", "n1"], arrow: true },
    { id: "svc-n2", pts: [[16, ny[1] + 58], [34, ny[1] + 58]], ph: TRAFFIC, n: ["service", "n2"], arrow: true },
    { id: "ops-1", pts: [[386, ny[0] + 46], [398, ny[0] + 46]], ph: ["ops"], n: ["n1", "monitor"] },
    { id: "ops-2", pts: [[386, ny[1] + 46], [398, ny[1] + 46]], ph: ["ops"], n: ["n2", "monitor"] },
    { id: "ops-bus", pts: [[386, ny[2] + 46], [398, ny[2] + 46], [398, 780], [118, 780], [118, 836]], ph: ["ops"], n: ["n3", "monitor"], arrow: true, label: { text: "METRICS · LOGS", x: 210, y: 773, anchor: "middle" } },
  ]
  return { w: W, h: H, nodes, wires, seq: SEQ }
}
