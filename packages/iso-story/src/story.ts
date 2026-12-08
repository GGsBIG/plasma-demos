import type { Look, NodeDef, Step } from "./model"

// 目前這個 app 的情境內容(由 mountIsoStory 放進來)。
// App.tsx、Scene.tsx 以前直接 import "./steps",現在改讀這裡;ES module 的 export let 會跟著更新。

/** 一個情境的全部內容:app 的 steps.ts 照這個形狀 export,整包傳給 mountIsoStory */
export interface Story {
  TITLE: string // 左上角標題
  HOME_KEY: string // logo 回 Demo 首頁的 #錨點(首頁會停在這個情境)
  CHIP_KEYS: string[] // 上方數字晶片的名稱,對應 Look.chips
  NODES: Record<string, NodeDef>
  STEPS: Step[]
  EMPTY: Look // 重播用:第一步之前的空場景
}

export let TITLE = ""
export let HOME_KEY = ""
export let CHIP_KEYS: string[] = []
export let NODES: Record<string, NodeDef> = {}
export let STEPS: Step[] = []
export let EMPTY: Look = { put: {}, links: [], chips: [] }

export function setStory(s: Story) {
  ;({ TITLE, HOME_KEY, CHIP_KEYS, NODES, STEPS, EMPTY } = s)
}
