// 兩套座標:桌機橫向(主流程一排、下方是 Profile 設計與 Profile 庫),手機直向(由上往下)。
// 元件畫法在 parts.tsx,步驟與點亮規則在 App.tsx,這裡只放位置與接線。
import type { DocKind, IconKind, R } from "./parts"
import type { P, Wire } from "./wires"

export const MAIN: { title: string; sub: string[]; icon: IconKind }[] = [
  { title: "紙本檔案", sub: ["原始資料"], icon: "paper" },
  { title: "掃描成文件", sub: ["影像 ・ PDF"], icon: "scan" },
  { title: "AI 資料萃取", sub: ["Image ・ PDF ・ Text"], icon: "spark" },
  { title: "辨識資料類型", sub: ["選擇對應 Profile"], icon: "branch" },
  { title: "載入 Profile", sub: ["BAML ・ DSL & Rules"], icon: "braces" },
  { title: "結構化分析", sub: ["執行 BAML 函式", "輸出型別化資料"], icon: "grid" },
  { title: "貼標", sub: ["AI Agent ・ ETL", "第三方貼標工具"], icon: "tag" },
  { title: "資料平台", sub: ["落地"], icon: "db" },
]
export const DESIGN: { tag: string; title: string; sub: string[]; icon: IconKind }[] = [
  { tag: "A", title: "範本・測試資料", sub: ["每種類型取樣"], icon: "sample" },
  { tag: "B", title: "分析資料特徵", sub: ["人工 或 AI"], icon: "search" },
  { tag: "C", title: "生成 Profile", sub: ["BAML ・ DSL & Rules"], icon: "braces" },
  { tag: "D", title: "測試驗證", sub: ["用測試資料試跑"], icon: "check" },
]
export const LIB_CHIPS = ["發票", "合約", "病歷", "…"]
const DOC_NAMES = ["發票", "合約", "病歷", "報關單", "手寫表單", "證照", "公文", "財務報表", "保單", "收據", "申請書"]
const KINDS: DocKind[] = ["spec", "code", "dict"]
export const FORMATS = ["表格", "長文", "手寫", "格線", "印章", "多頁", "中英混排"]

export type Label = { x: number; y: number; text: string; anchor?: "start" | "middle" | "end" }
export type Layout = {
  w: number; h: number; horiz: boolean
  frame: boolean; title?: R
  hdrMain: P; hdrDesign: P
  main: R[]; design: R[]; lib: R; code: R
  /** 時間軸:每個主流程步驟在軸上的點;vertical = 手機版直的 */
  tl: { pts: P[]; vertical: boolean }
  /** 進度標籤放哪裡 */
  pillAt: (i: number) => P
  done: { pill: P; check: P }
  noRule: P
  docs: { x: number; y: number; label: string; kind: DocKind }[]
  doc: { w: number; h: number; small: boolean }
  typesLabel: P; formatsLabel: P
  chips: { x: number; y: number; w: number; text: string }[]
  wires: Wire[]
}

const cx = (r: R) => r.x + r.w / 2
const cy = (r: R) => r.y + r.h / 2

/* ========================= 桌機 ========================= */

export function desktop(): Layout {
  const bw = 160, bh = 150, gap = 26, x0 = 69, y0 = 128
  const main = MAIN.map((_, i) => ({ x: x0 + i * (bw + gap), y: y0, w: bw, h: bh }))
  const design = DESIGN.map((_, i) => ({ x: main[i].x, y: 590, w: bw, h: 130 }))
  const lib: R = { x: 640, y: 378, w: 330, h: 100 }
  const code: R = { x: 1010, y: 378, w: 521, h: 330 }
  const tlY = 100
  const bot = y0 + bh
  const wires: Wire[] = []

  // 主流程:方塊之間的箭頭
  for (let i = 0; i < 7; i++) wires.push({ id: `a${i}`, pts: [[main[i].x + bw, cy(main[i])], [main[i + 1].x, cy(main[i])]], arrow: true })
  // Profile 設計流程
  for (let i = 0; i < 3; i++) wires.push({ id: ["dab", "dbc", "dcd"][i], pts: [[design[i].x + bw, cy(design[i])], [design[i + 1].x, cy(design[i])]], arrow: true })
  const dB = design[1], dD = design[3]
  wires.push({ id: "fail", kind: "dash", pts: [[cx(dD), dD.y + dD.h], [cx(dD), 752], [cx(dB), 752], [cx(dB), dB.y + dB.h]], arrow: true,
    label: { text: "不通過，修正後再測", x: (cx(dB) + cx(dD)) / 2, y: 774, anchor: "middle" } })
  wires.push({ id: "pub", pts: [[cx(dD), dD.y], [cx(dD), lib.y + lib.h]], arrow: true, label: { text: "通過後發布", x: cx(dD) + 9, y: 540 } })
  // Profile 庫 → 第 4、5 步
  wires.push({ id: "cmp", pts: [[760, lib.y], [760, bot]], arrow: true, label: { text: "比對類型", x: 768, y: 334 } })
  wires.push({ id: "load", pts: [[850, lib.y], [850, bot]], arrow: true, label: { text: "載入 BAML Profile", x: 858, y: 334 } })
  // 新類型:第 4 步 → 範本
  const nx = main[3].x + 22
  wires.push({ id: "new", kind: "dash", pts: [[nx, bot], [nx, 318], [cx(design[0]), 318], [cx(design[0]), design[0].y]], arrow: true,
    label: { text: "沒有對應 Profile 的新類型，收集範本後補上", x: cx(design[0]) + 12, y: 340 } })

  // 問題:各種文件匯到第 4 步
  const dw = 56, dh = 72
  const row1 = [230, 430, 630, 830, 1030, 1230], row2 = [330, 530, 730, 930, 1130]
  const docs = DOC_NAMES.map((label, i) => {
    const r2 = i >= row1.length
    const c = r2 ? row2[i - row1.length] : row1[i]
    return { x: c - dw / 2, y: r2 ? 548 : 392, label, kind: KINDS[i % 3] }
  })
  const busY = 340, trunkX = cx(main[3])
  docs.forEach((d, i) => wires.push({ id: `fan-${i}`, pts: [[d.x + dw / 2 + 2, d.y - 4], [d.x + dw / 2 + 2, busY]] }))
  // 匯流線從兩端往中間的第 4 步流
  wires.push({ id: "fan-busL", pts: [[row1[0] + 2, busY], [trunkX, busY]] })
  wires.push({ id: "fan-busR", pts: [[row1[row1.length - 1] + 2, busY], [trunkX, busY]] })
  wires.push({ id: "fan-trunk", pts: [[trunkX, busY], [trunkX, bot]], arrow: true })

  const chips = FORMATS.map((text, i) => ({ x: 380 + i * 92, y: 700, w: 80, text }))
  chips.push({ x: 380 + FORMATS.length * 92, y: 700, w: 44, text: "…" })

  return {
    w: 1600, h: 900, horiz: false, frame: true, title: { x: 1290, y: 790, w: 262, h: 80 },
    hdrMain: [x0, 66], hdrDesign: [x0 + 120, 566],
    main, design, lib, code,
    tl: { pts: main.map((r) => [cx(r), tlY] as P), vertical: false },
    pillAt: (i) => [cx(main[i]), tlY],
    done: { pill: [cx(main[7]), bot + 22], check: [main[7].x + bw, y0] },
    noRule: [trunkX, 309],
    docs, doc: { w: dw, h: dh, small: false },
    typesLabel: [72, 500], formatsLabel: [300, 719],
    chips, wires,
  }
}

/* ========================= 手機 ========================= */

export function mobile(): Layout {
  const x0 = 52, bw = 352, bh = 78, step = 102, y0 = 64
  const main = MAIN.map((_, i) => ({ x: x0, y: y0 + i * step, w: bw, h: bh }))
  const dy0 = 950, dstep = 92, dh = 70
  const design = DESIGN.map((_, i) => ({ x: x0, y: dy0 + i * dstep, w: bw, h: dh }))
  const dD = design[3], dB = design[1]
  const lib: R = { x: x0, y: dD.y + dh + 64, w: bw, h: 96 }
  const code: R = { x: 12, y: lib.y + lib.h + 34, w: 396, h: 300 }
  const wires: Wire[] = []

  for (let i = 0; i < 7; i++) wires.push({ id: `a${i}`, pts: [[228, main[i].y + bh], [228, main[i + 1].y]], arrow: true })
  for (let i = 0; i < 3; i++) wires.push({ id: ["dab", "dbc", "dcd"][i], pts: [[228, design[i].y + dh], [228, design[i + 1].y]], arrow: true })
  const fy = dD.y + dh + 22
  wires.push({ id: "fail", kind: "dash", pts: [[110, dD.y + dh], [110, fy], [36, fy], [36, cy(dB)], [x0, cy(dB)]], arrow: true,
    label: { text: "不通過，修正後再測", x: 118, y: fy + 4 } })
  wires.push({ id: "pub", pts: [[300, dD.y + dh], [300, lib.y]], arrow: true, label: { text: "通過後發布", x: 308, y: lib.y - 18 } })
  wires.push({ id: "cmp", pts: [[x0 + bw, lib.y + 44], [410, lib.y + 44], [410, cy(main[3])], [x0 + bw, cy(main[3])]], arrow: true,
    label: { text: "比對類型", x: 398, y: main[3].y + bh + 17, anchor: "end" } })
  wires.push({ id: "load", pts: [[x0 + bw, lib.y + 70], [416, lib.y + 70], [416, cy(main[4])], [x0 + bw, cy(main[4])]], arrow: true,
    label: { text: "載入 BAML Profile", x: 398, y: main[4].y + bh + 17, anchor: "end" } })
  wires.push({ id: "new", kind: "dash", pts: [[x0, cy(main[3]) + 14], [12, cy(main[3]) + 14], [12, cy(design[0])], [x0, cy(design[0])]], arrow: true,
    label: [{ text: "沒有對應 Profile 的新類型，", x: 22, y: main[7].y + bh + 30 }, { text: "收集範本後補上", x: 22, y: main[7].y + bh + 46 }] })

  // 問題:三排文件,每排一條匯流線接到右側通道,再往上接到第 4 步
  const dw = 44, dH = 56
  const cols = [70, 160, 250, 340]
  const rowsY = [960, 1080, 1200]
  const docs = DOC_NAMES.map((label, i) => ({ x: cols[i % 4] - dw / 2, y: rowsY[Math.floor(i / 4)], label, kind: KINDS[i % 3] }))
  const trunkX = 412
  rowsY.forEach((ry, r) => {
    const n = r < 2 ? 4 : 3
    const by = ry - 18
    wires.push({ id: `fan-bus${r}`, pts: [[cols[0] + 2, by], [trunkX, by]] })
    for (let k = 0; k < n; k++) wires.push({ id: `fan-${r * 4 + k}`, pts: [[cols[k] + 2, ry - 4], [cols[k] + 2, by]] })
  })
  wires.push({ id: "fan-trunk", pts: [[trunkX, rowsY[2] - 18], [trunkX, cy(main[3])], [x0 + bw, cy(main[3])]], arrow: true })

  const chips = FORMATS.map((text, i) => ({ x: 20 + (i % 4) * 98, y: 1362 + Math.floor(i / 4) * 38, w: 88, text }))
  chips.push({ x: 20 + 3 * 98, y: 1362 + 38, w: 44, text: "…" })

  return {
    w: 420, h: code.y + code.h + 24, horiz: true, frame: false,
    hdrMain: [16, 34], hdrDesign: [16, dy0 - 18],
    main, design, lib, code,
    tl: { pts: main.map((r) => [30, cy(r)] as P), vertical: true },
    pillAt: (i) => [main[i].x + bw - 64, main[i].y],
    done: { pill: [cx(main[7]) + 80, main[7].y + bh], check: [main[7].x + bw, main[7].y] },
    noRule: [300, 900],
    docs, doc: { w: dw, h: dH, small: true },
    typesLabel: [16, 912], formatsLabel: [16, 1346],
    chips, wires,
  }
}
