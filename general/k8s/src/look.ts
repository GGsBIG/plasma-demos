// 舞台的畫面狀態(Look):每一步給一個,切換時場景自己動畫過去。
// 畫面上一律用英文;中文只在右側說明。

export type SceneKind = "mono" | "micro" | "compare" | "image" | "sprawl" | "k8s" | "gpu" | "road" | "versus"
export type Traffic = "off" | "normal" | "spike"

export interface Look {
  scene: SceneKind
  traffic: Traffic
  // ---- 01 Monolith ----
  mono: "normal" | "spike" | "down" | "clone" | "maint"
  // ---- 02 Microservices ----
  micro: "split" | "scale" | "fail" | "vms"
  // ---- 03 Containers ----
  compare: "both" | "os" | "boot"
  image: "layers" | "build" | "push"
  // ---- 04 Kubernetes ----
  cp: boolean // Control Plane
  replicas: number // hot 服務的份數
  from: number // 這一步開始時的份數(擴縮動畫用)
  others: boolean // 縮回後,其他工作接手空出來的資源
  crash: boolean
  nodeDown: boolean
  ver: "v1" | "roll" | "v2" | "back"
  svc: boolean // Service 入口
  pods: boolean // 節點上有沒有 Pod
  cicd: boolean
  ops: boolean
  // ---- 05 GPU ----
  gpu: "owned" | "pool" | "api"
  // ---- 06 Getting started ----
  road: number
  badge: Badge | null // 舞台左上角的狀態(每一步最多一個)
}

export interface Badge { k: string; v: string; tone: "" | "ok" | "warn" | "bad" }

export const BASE: Look = {
  scene: "mono", traffic: "off", mono: "normal", micro: "split", compare: "both", image: "layers",
  cp: true, replicas: 3, from: 3, others: false, crash: false, nodeDown: false, ver: "v1", svc: false, pods: true, cicd: false, ops: false,
  gpu: "owned", road: 0, badge: null,
}
