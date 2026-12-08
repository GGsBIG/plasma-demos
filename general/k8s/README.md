# 為什麼需要 Kubernetes

一頁 Kubernetes 架構圖,工程藍圖風格:白底、墨線、品牌紅只當流動強調色。不分產業。

- 桌機是等角(3D 線框)版,手機改用正面平面的直向版面,內容與流程相同。
- 底部按鈕手動切換:00 完整架構;01 請求怎麼進來、02 流量暴增自動擴充、03 掛了自動補回、04 新版上線不停機、05 統一監控與維運。
- 等角版的元件寫在地面座標(`src/iso.tsx`),接線畫在地面上、在方塊之前畫,方塊會自然蓋住被擋住的段落;
  Control Plane → Node 的連線離地 28,畫在後排元件與 Node 之間(`layer: "mid"`)。
- 版面在 `src/layouts.tsx`(`desktop()` 等角、`mobile()` 平面),Pod 的擴充、修復、滾動更新動畫在 `src/style.css`。

    npm install                  # 在 repo 根目錄跑一次
    npm run dev:k8s
