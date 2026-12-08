# 為什麼需要 Kubernetes

Kubernetes 架構圖,平面工程藍圖風格:白底、墨線、品牌紅只當「正在發生的事」的強調色。不分產業。

底部按鈕手動切換六個場景,每個場景是一張獨立的圖:

- 00 完整架構:Cluster 全貌。
- 01 請求怎麼進來:Clients → Ingress → Service,輪流分給 6 個 Pod,每個 Pod 的請求數跟著加。
- 02 流量暴增,自動擴充:流量曲線往上衝,CPU 超過目標,Autoscaler 把 Pod 從 3 個加到 6 個,流量退了再縮回。
- 03 掛了自動補回:先是一個 Pod 掛掉,再來整台 Node 失聯;Controller 發現少了,Scheduler 在別台補回。
- 04 新版上線不停機:Git → CI/CD → Registry → API Server,Pod 一個接一個從 v1 換成 v2,Service 一直有回應。
- 05 統一監控與維運:各 Node 的 Agent 送出指標與日誌,儀表板、告警、通知值班。

場景定義在 `src/scenes.tsx`(每個場景一個桌機、一個手機版面,都是節拍 t 的函式),元件在 `src/parts.tsx`,
總覽用的精簡元件在 `src/flat.tsx`,接線(跳線、接點)在 `src/wires.ts`。

    npm install                  # 在 repo 根目錄跑一次
    npm run dev:k8s
