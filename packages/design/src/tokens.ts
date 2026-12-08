/** 動效時長與曲線,對應 docs/team/design-direction.md §3.4。
 *  JS 端(motion、計時器)用這裡的數字;CSS 端用 tokens.css 的同名變數。 */
export const dur = {
  /** hover、按下:「我點到了」 */
  micro: 160,
  /** chip 數值變化、面板換段:「這個數字變了」 */
  state: 320,
  /** 卡片、標籤出現 */
  enter: 600,
  /** reduced-motion 時的過場淡入 */
  reduced: 120,
} as const

/** 標準曲線 cubic-bezier(.2,.7,.2,1) */
export const ease: [number, number, number, number] = [0.2, 0.7, 0.2, 1]
export const easeCss = "cubic-bezier(.2,.7,.2,1)"

export const stagger = {
  /** 逐字(標題 reveal、終端打字)24–32ms/字 */
  char: 28,
  /** 終端輸出逐行、清單 120ms/行 */
  item: 120,
} as const

/** 終端打字的總時長上限;超過就整行直接出現 */
export const maxTypeMs = 1600

export const color = {
  ink: "#211e1b",
  red: "#b42622",
  stagePaper: "#f5f0e7",
  stageCard: "#fbf8f2",
  muted: "#6b6359",
  termBg: "#1d1b18",
  termFg: "#efe6d6",
  termDim: "#8a8072",
  ok: "#2f7d4f",
} as const

/** 等寬字體。JetBrains Mono 之後再自架,先用系統等寬字 fallback */
export const monoFont = `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`

/** ASCII 字元集(只放半形),§3.3 */
export const charset = {
  /** 背景點陣,由疏到密 */
  field: " .·:-=+*#",
  bar: "░▒▓█",
  box: "┌─┐│└┘├┤",
  spinner: "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏",
} as const
