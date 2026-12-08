import { createRoot } from "react-dom/client"
import "./style.css"
import { App } from "./App"
import { initScene } from "./Scene"
import { setStory, type Story } from "./story"

export type { Story } from "./story"
// 自己組外框的 app(例如金融業兩篇)直接用場景;醫院只用 mountIsoStory
export { Scene, initScene, type Cam } from "./Scene"
export { setStory } from "./story"
export { BRAIN_NODES, BRAIN_LINES } from "./brainNet"
export type * from "./model"

/** 把情境內容放進引擎,畫到 #root。app 的 main.tsx:mountIsoStory(steps) */
export function mountIsoStory(story: Story, root: HTMLElement = document.getElementById("root")!) {
  setStory(story)
  initScene()
  createRoot(root).render(<App />)
}
