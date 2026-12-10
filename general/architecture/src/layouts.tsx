// 兩套版面:桌機橫向(來源 → 平台 → 取用端),手機直向(由上往下)。元件畫法共用 parts.tsx,這裡只放座標與接線。
import type { ReactNode } from "react"
import {
  AiAssistant, Atomic, BiApps, Blueprint, Catalog, Cylinder, Doc, Engine, Frame, Governance, Iceberg, K8sBand, Knowledge,
  OtherWorkspaces, Port, S3Band, Scheduler, SqlPlayground, TitleBlock, Txt, Views, WorkspaceStack, type R,
} from "./parts"
import type { Ph, Wire } from "./wires"

/** fixed = 不屬於任何流程、永遠不淡化(標題欄);ctx = 外框容器,淡化得少一點 */
export type Node = { id: string; ph: Ph[]; el: ReactNode; fixed?: boolean; ctx?: boolean }
export type Layout = { w: number; h: number; nodes: Node[]; wires: Wire[]; frame?: ReactNode }

const DBS = ["Oracle", "SQL Server", "PostgreSQL", "MySQL / MariaDB", "Informix", "Db2 for i"]
const DB_ID = ["oracle", "mssql", "pg", "mysql", "informix", "db2i"].map((k) => `db-${k}`)
/** Db2 for i 只能唯讀查詢,不接 CDC */
const HAS_CDC = [true, true, true, true, true, false]
const DOCS: { label: string; kind: "spec" | "dict" | "code" }[] = [
  { label: "Spec", kind: "spec" }, { label: "Dictionary", kind: "dict" }, { label: "Code Table", kind: "code" },
]

function Platform({ r, tag }: { r: R; tag: [number, number] }) {
  const { x, y, w, h } = r
  return (
    <>
      <rect x={x} y={y} width={w} height={h} className="ink s1 fw" />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} className="ink s3" />
      <rect x={tag[0]} y={tag[1]} width={92} height={18} className="ink s1 fw" />
      <rect x={tag[0] + 6} y={tag[1] + 6} width={6} height={6} className="redfill" />
      <Txt x={tag[0] + 18} y={tag[1] + 13} c="tag">PLASMA</Txt>
    </>
  )
}

const portAt = (cx: number, cy: number, vertical: boolean): R =>
  vertical ? { x: cx - 12, y: cy - 18, w: 24, h: 36 } : { x: cx - 18, y: cy - 8, w: 36, h: 16 }

/* ========================= 桌機 ========================= */

export function desktop(): Layout {
  const nodes: Node[] = []
  const wires: Wire[] = []

  // 資料來源
  DBS.forEach((name, i) => {
    const y = 92 + i * 104
    nodes.push({ id: DB_ID[i], ph: HAS_CDC[i] ? ["connect", "cdc"] : ["connect"], el: <Cylinder x={70} y={y} w={120} h={66} label={name} /> })
  })
  DOCS.forEach((d, i) => nodes.push({ id: `doc-${i}`, ph: ["docs"], el: <Doc x={52 + i * 96} y={760} w={62} h={80} label={d.label} kind={d.kind} /> }))

  // 平台
  nodes.push({ id: "platform", ph: [], ctx: true, el: <Platform r={{ x: 400, y: 70, w: 800, h: 730 }} tag={[400, 52]} /> })
  nodes.push({ id: "ws", ph: ["connect", "cdc", "ask", "share"], ctx: true, el: <WorkspaceStack r={{ x: 430, y: 118, w: 500, h: 320 }} off={10} /> })
  nodes.push({ id: "views", ph: ["connect", "cdc", "ask", "share"], el: <Views r={{ x: 442, y: 150, w: 313, h: 132 }} /> })
  nodes.push({ id: "sql", ph: ["connect", "share"], el: <SqlPlayground r={{ x: 768, y: 150, w: 150, h: 132 }} /> })
  nodes.push({ id: "blueprint", ph: ["share"], el: <Blueprint r={{ x: 442, y: 294, w: 150, h: 132 }} /> })
  nodes.push({ id: "atomic", ph: ["share"], el: <Atomic r={{ x: 605, y: 294, w: 150, h: 132 }} /> })
  nodes.push({ id: "sched", ph: ["share"], el: <Scheduler r={{ x: 768, y: 294, w: 150, h: 132 }} /> })
  nodes.push({ id: "engine", ph: ["connect", "cdc", "ask"], el: <Engine r={{ x: 430, y: 476, w: 500, h: 144 }} cols={5} /> })
  nodes.push({ id: "iceberg", ph: ["cdc", "ask"], el: <Iceberg r={{ x: 430, y: 650, w: 500, h: 130 }} /> })
  nodes.push({ id: "kb", ph: ["docs", "ask"], el: <Knowledge r={{ x: 970, y: 120, w: 190, h: 210 }} /> })
  nodes.push({ id: "catalog", ph: ["share"], el: <Catalog r={{ x: 970, y: 358, w: 190, h: 142 }} /> })
  nodes.push({ id: "gov", ph: ["share"], el: <Governance r={{ x: 970, y: 574, w: 190, h: 100 }} /> })
  nodes.push({ id: "p-mcp", ph: ["ask"], el: <Port {...{ x: 1188, y: 176, w: 24, h: 74 }} /> })
  nodes.push({ id: "p-product", ph: ["share"], el: <Port {...portAt(1200, 430, true)} /> })
  nodes.push({ id: "p-access", ph: ["share"], el: <Port {...portAt(1200, 545, true)} /> })
  nodes.push({ id: "p-export", ph: ["share"], el: <Port {...portAt(1200, 720, true)} /> })

  // 取用端
  nodes.push({ id: "ai", ph: ["ask"], el: <AiAssistant r={{ x: 1300, y: 120, w: 240, h: 152 }} /> })
  nodes.push({ id: "other", ph: ["share"], el: <OtherWorkspaces r={{ x: 1300, y: 382, w: 240, h: 96 }} /> })
  nodes.push({ id: "bi", ph: ["share"], el: <BiApps r={{ x: 1300, y: 497, w: 240, h: 96 }} /> })
  nodes.push({ id: "target", ph: ["share"], el: <Cylinder x={1360} y={686} w={120} h={68} label="Target Database" /> })

  // 底座
  nodes.push({ id: "k8s", ph: [], el: <K8sBand r={{ x: 400, y: 818, w: 392, h: 50 }} nodes={3} /> })
  nodes.push({ id: "s3", ph: ["cdc"], el: <S3Band r={{ x: 808, y: 818, w: 392, h: 50 }} buckets={3} /> })
  nodes.push({ id: "title", ph: [], fixed: true, el: <TitleBlock r={{ x: 1290, y: 790, w: 262, h: 80 }} /> })

  // ---- 接線 ----
  // 唯讀連線:每個資料庫接到匯流排,匯流排進查詢引擎
  DBS.forEach((_, i) => {
    const y = 92 + i * 104 + 26
    if (i === 0) wires.push({ id: "conn-up", pts: [[190, y], [290, y], [290, 230], [430, 230]], ph: ["connect"], n: [DB_ID[0], "ws"], arrow: true, label: { text: "READ-ONLY", x: 284, y: 112, anchor: "end" } })
    else if (i === 5) wires.push({ id: "conn-down", pts: [[190, y], [290, y], [290, 230]], ph: ["connect"], n: [DB_ID[5], "ws"] })
    else wires.push({ id: `conn-${i}`, pts: [[190, y], [290, y]], ph: ["connect"], n: [DB_ID[i], "ws"] })
  })
  // CDC:雙線,進 Iceberg
  DBS.forEach((_, i) => {
    if (!HAS_CDC[i]) return
    const y = 92 + i * 104 + 44
    if (i === 0) wires.push({ id: "cdc-up", kind: "cdc", pts: [[190, y], [330, y], [330, 380], [430, 380]], ph: ["cdc"], n: [DB_ID[0], "ws"], arrow: true, label: { text: "BATCH / CDC", x: 284, y: 131, anchor: "end" } })
    else if (i === 4) wires.push({ id: "cdc-down", kind: "cdc", pts: [[190, y], [330, y], [330, 380]], ph: ["cdc"], n: [DB_ID[4], "ws"] })
    else wires.push({ id: `cdc-${i}`, kind: "cdc", pts: [[190, y], [330, y]], ph: ["cdc"], n: [DB_ID[i], "ws"] })
  })
  // 文件 → 知識庫
  wires.push({ id: "docs", pts: [[83, 754], [83, 740], [355, 740], [355, 40], [1065, 40], [1065, 120]], ph: ["docs"], n: ["doc-0", "kb"], arrow: true })
  wires.push({ id: "docs-1", pts: [[179, 754], [179, 740]], ph: ["docs"], n: ["doc-1", "kb"] })
  wires.push({ id: "docs-2", pts: [[275, 754], [275, 740]], ph: ["docs"], n: ["doc-2", "kb"] })
  // AI 提問:方向一律從 AI 往內,回程由動畫反轉
  wires.push({ id: "ai-mcp", pts: [[1300, 196], [1212, 196]], ph: ["ask"], n: ["ai", "p-mcp"], label: { text: "MCP", x: 1256, y: 189, anchor: "middle" } })
  wires.push({ id: "mcp-views", pts: [[1188, 196], [1176, 196], [1176, 84], [600, 84], [600, 118]], ph: ["ask"], n: ["p-mcp", "ws", "views"] })
  wires.push({ id: "mcp-kb", pts: [[1188, 230], [1160, 230]], ph: ["ask"], n: ["p-mcp", "kb"] })
  wires.push({ id: "views-engine", pts: [[600, 438], [600, 476]], ph: ["connect", "cdc", "ask"], n: ["views", "engine"] })
  wires.push({ id: "engine-ice", pts: [[680, 620], [680, 650]], ph: ["cdc", "ask"], n: ["engine", "iceberg"] })
  // 發布與取用
  wires.push({ id: "views-catalog", pts: [[930, 400], [970, 400]], ph: ["share"], n: ["views", "catalog"], arrow: true })
  wires.push({ id: "catalog-port", pts: [[1160, 430], [1188, 430]], ph: ["share"], n: ["catalog", "p-product"] })
  wires.push({ id: "port-other", pts: [[1212, 430], [1300, 430]], ph: ["share"], n: ["p-product", "other"], arrow: true, label: [{ text: "DATA", x: 1256, y: 423, anchor: "middle" }, { text: "PRODUCT", x: 1256, y: 444, anchor: "middle" }] })
  wires.push({ id: "ws-access", pts: [[930, 344], [1176, 344], [1176, 545], [1188, 545]], ph: ["share"], n: ["ws", "views", "p-access"] })
  wires.push({ id: "access-bi", pts: [[1212, 545], [1300, 545]], ph: ["share"], n: ["p-access", "bi"], arrow: true, label: [{ text: "API KEY", x: 1256, y: 538, anchor: "middle" }, { text: "SIGNED URL", x: 1256, y: 559, anchor: "middle" }] })
  wires.push({ id: "ws-export", pts: [[930, 425], [950, 425], [950, 720], [1188, 720]], ph: ["share"], n: ["ws", "blueprint", "p-export"] })
  wires.push({ id: "export-target", pts: [[1212, 720], [1360, 720]], ph: ["share"], n: ["p-export", "target"], arrow: true, label: { text: "EXPORT JOB", x: 1256, y: 713, anchor: "middle" } })
  wires.push({ id: "ice-s3", pts: [[880, 780], [880, 818]], ph: ["cdc"], n: ["iceberg", "s3"] })

  return {
    w: 1600, h: 900, nodes, wires,
    frame: <Frame w={1600} h={900} zx={8} zy={5} />,
  }
}

/* ========================= 手機 ========================= */

export function mobile(): Layout {
  const nodes: Node[] = []
  const wires: Wire[] = []

  DBS.forEach((name, i) => {
    const y = 40 + i * 66
    nodes.push({ id: DB_ID[i], ph: HAS_CDC[i] ? ["connect", "cdc"] : ["connect"], el: <Cylinder x={22} y={y} w={78} h={46} label={name.replace(" / ", "/")} /> })
  })
  DOCS.forEach((d, i) => nodes.push({ id: `doc-${i}`, ph: ["docs"], el: <Doc x={268} y={50 + i * 110} w={56} h={66} label={d.label} kind={d.kind} /> }))

  nodes.push({ id: "platform", ph: [], ctx: true, el: <Platform r={{ x: 6, y: 488, w: 408, h: 1252 }} tag={[200, 470]} /> })
  nodes.push({ id: "ws", ph: ["connect", "cdc", "ask", "share"], ctx: true, el: <WorkspaceStack r={{ x: 44, y: 528, w: 312, h: 384 }} off={8} /> })
  nodes.push({ id: "views", ph: ["connect", "cdc", "ask", "share"], el: <Views r={{ x: 54, y: 562, w: 292, h: 118 }} /> })
  nodes.push({ id: "sql", ph: ["connect", "share"], el: <SqlPlayground r={{ x: 54, y: 690, w: 141, h: 100 }} /> })
  nodes.push({ id: "blueprint", ph: ["share"], el: <Blueprint r={{ x: 205, y: 690, w: 141, h: 100 }} /> })
  nodes.push({ id: "atomic", ph: ["share"], el: <Atomic r={{ x: 54, y: 800, w: 141, h: 100 }} /> })
  nodes.push({ id: "sched", ph: ["share"], el: <Scheduler r={{ x: 205, y: 800, w: 141, h: 100 }} /> })
  nodes.push({ id: "engine", ph: ["connect", "cdc", "ask"], el: <Engine r={{ x: 44, y: 944, w: 328, h: 130 }} cols={4} /> })
  nodes.push({ id: "iceberg", ph: ["cdc", "ask"], el: <Iceberg r={{ x: 44, y: 1106, w: 328, h: 130 }} /> })
  nodes.push({ id: "gov", ph: ["share"], el: <Governance r={{ x: 44, y: 1266, w: 328, h: 96 }} /> })
  nodes.push({ id: "kb", ph: ["docs", "ask"], el: <Knowledge r={{ x: 44, y: 1404, w: 328, h: 140 }} /> })
  nodes.push({ id: "catalog", ph: ["share"], el: <Catalog r={{ x: 44, y: 1572, w: 328, h: 122 }} /> })
  nodes.push({ id: "p-mcp", ph: ["ask"], el: <Port {...portAt(90, 1740, false)} /> })
  nodes.push({ id: "p-product", ph: ["share"], el: <Port {...portAt(170, 1740, false)} /> })
  nodes.push({ id: "p-access", ph: ["share"], el: <Port {...portAt(250, 1740, false)} /> })
  nodes.push({ id: "p-export", ph: ["share"], el: <Port {...portAt(330, 1740, false)} /> })

  nodes.push({ id: "ai", ph: ["ask"], el: <AiAssistant r={{ x: 16, y: 1790, w: 188, h: 134 }} /> })
  nodes.push({ id: "other", ph: ["share"], el: <OtherWorkspaces r={{ x: 216, y: 1790, w: 188, h: 134 }} /> })
  nodes.push({ id: "bi", ph: ["share"], el: <BiApps r={{ x: 16, y: 1946, w: 188, h: 110 }} /> })
  nodes.push({ id: "target", ph: ["share"], el: <Cylinder x={255} y={1958} w={110} h={66} label="Target Database" /> })

  nodes.push({ id: "k8s", ph: [], el: <K8sBand r={{ x: 6, y: 2096, w: 408, h: 50 }} nodes={3} /> })
  nodes.push({ id: "s3", ph: ["cdc"], el: <S3Band r={{ x: 6, y: 2158, w: 408, h: 54 }} buckets={4} /> })

  DBS.forEach((_, i) => {
    const y = 40 + i * 66 + 18
    if (i === 0) wires.push({ id: "conn-trunk", pts: [[100, y], [140, y], [140, 452], [14, 452], [14, 600], [44, 600]], ph: ["connect"], n: [DB_ID[0], "ws"], arrow: true, label: { text: "READ-ONLY", x: 78, y: 446, anchor: "middle" } })
    else wires.push({ id: `conn-${i}`, pts: [[100, y], [140, y]], ph: ["connect"], n: [DB_ID[i], "ws"] })
  })
  DBS.forEach((_, i) => {
    if (!HAS_CDC[i]) return
    const y = 40 + i * 66 + 32
    if (i === 0) wires.push({ id: "cdc-trunk", kind: "cdc", pts: [[100, y], [160, y], [160, 462], [24, 462], [24, 760], [44, 760]], ph: ["cdc"], n: [DB_ID[0], "ws"], arrow: true, label: { text: "BATCH / CDC", x: 172, y: 458, anchor: "start" } })
    else wires.push({ id: `cdc-${i}`, kind: "cdc", pts: [[100, y], [160, y]], ph: ["cdc"], n: [DB_ID[i], "ws"] })
  })
  wires.push({ id: "docs", pts: [[324, 80], [382, 80], [382, 1440], [372, 1440]], ph: ["docs"], n: ["doc-0", "kb"], arrow: true })
  wires.push({ id: "docs-1", pts: [[324, 190], [382, 190]], ph: ["docs"], n: ["doc-1", "kb"] })
  wires.push({ id: "docs-2", pts: [[324, 300], [382, 300]], ph: ["docs"], n: ["doc-2", "kb"] })

  wires.push({ id: "ai-mcp", pts: [[90, 1790], [90, 1748]], ph: ["ask"], n: ["ai", "p-mcp"], label: { text: "MCP", x: 96, y: 1773, anchor: "start" } })
  wires.push({ id: "mcp-views", pts: [[90, 1732], [90, 1704], [390, 1704], [390, 620], [356, 620]], ph: ["ask"], n: ["p-mcp", "ws", "views"] })
  wires.push({ id: "mcp-kb", pts: [[390, 1500], [372, 1500]], ph: ["ask"], n: ["p-mcp", "kb"] })
  wires.push({ id: "views-engine", pts: [[200, 912], [200, 944]], ph: ["connect", "cdc", "ask"], n: ["views", "engine"] })
  wires.push({ id: "engine-ice", pts: [[200, 1074], [200, 1106]], ph: ["cdc", "ask"], n: ["engine", "iceberg"] })

  wires.push({ id: "views-catalog", pts: [[44, 640], [35, 640], [35, 1630], [44, 1630]], ph: ["share"], n: ["views", "catalog"], arrow: true })
  wires.push({ id: "catalog-port", pts: [[170, 1694], [170, 1732]], ph: ["share"], n: ["catalog", "p-product"] })
  wires.push({ id: "port-other", pts: [[170, 1748], [170, 1760], [300, 1760], [300, 1790]], ph: ["share"], n: ["p-product", "other"], arrow: true, label: { text: "DATA PRODUCT", x: 176, y: 1776, anchor: "start" } })
  wires.push({ id: "ws-access", pts: [[356, 860], [398, 860], [398, 1712], [250, 1712], [250, 1732]], ph: ["share"], n: ["ws", "views", "p-access"] })
  wires.push({ id: "access-bi", pts: [[250, 1748], [250, 1786], [210, 1786], [210, 2000], [204, 2000]], ph: ["share"], n: ["p-access", "bi"], arrow: true })
  wires.push({ id: "ws-export", pts: [[356, 884], [406, 884], [406, 1720], [330, 1720], [330, 1732]], ph: ["share"], n: ["ws", "blueprint", "p-export"] })
  wires.push({ id: "export-target", pts: [[330, 1748], [330, 1762], [410, 1762], [410, 1990], [365, 1990]], ph: ["share"], n: ["p-export", "target"], arrow: true, label: { text: "EXPORT JOB", x: 338, y: 1758, anchor: "start" } })

  return { w: 420, h: 2224, nodes, wires }
}
