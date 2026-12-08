import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// 開法(在 repo 根目錄):npx vite packages/design/playground
// 或:npm run playground -w @plasma-demos/design
// playground 會讀 ../src(照片已複製到 ./assets);根目錄 package.json 有 workspaces,
// Vite 預設就允許讀整個 repo,不用另設 server.fs.allow。
export default defineConfig({
  plugins: [react()],
  server: { port: 5190 },
})
