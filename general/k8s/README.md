# 為什麼需要 Kubernetes

「為什麼需要 Kubernetes」教學課程(React,6 章 21 課):Monolith → Microservices → Containers → Kubernetes → Platform → Getting started。開課先選產業(Banking、E-commerce、Ticketing、Government、Retail Rewards),整門課用同一個爆量事件當例子:第一次 Monolith 倒下,第二次 Kubernetes 自動擴充接住。畫面是簡化等角、全英文;右欄中文說明。產業在 `src/industries.ts`,課程在 `src/course.ts`(樣板),畫面在 `src/Scene.tsx`;網址 `#/產業/課/步`。不提 Plasma。

(這段原本在 repo 根目錄 README 的資料夾表格裡,重整時搬過來。)

    npm install                  # 在 repo 根目錄跑一次
    npm run dev:k8s
