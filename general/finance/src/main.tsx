import { createRoot } from "react-dom/client"
import { App } from "./App"
import "./finance.css"

// 平面黑白版:舞台不再用 iso-story 的等角場景(只借用它的大腦座標與資料庫圖示)
createRoot(document.getElementById("root")!).render(<App />)
