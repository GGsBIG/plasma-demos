// 為什麼需要 Kubernetes:教學課程。章 → 課 → 步驟,每一步是一個舞台畫面(Look)加上右側的說明。
// 內容依觀看者選的產業代入(服務名稱、爆量事件、設定檔裡的名字)。主線:同一個爆量事件發生兩次——
// 第一次 Monolith 被打掛,第二次 Kubernetes 自動擴充接住。數字都是示意。
import { BASE, type Badge, type Look } from "./look"
import { HOT, type Industry } from "./industries"

export type Kind = "概念" | "問題" | "解法" | "對照"
export type Tone = "" | "ok" | "bad"
export type Stat = [label: string, value: string, tone: Tone]
export interface Code { file: string; lines: string[]; hl: number[] }
export interface Step {
  title: string
  kind: Kind
  body: string[] // 每段 1～2 句,**粗體** 是重點
  notice?: { tone: "tip" | "warn"; text: string }
  look: Look
  stats?: Stat[] // 沒給就沿用前一步
  code?: Code // 沒給就沿用前一步(反白清掉)
  ms?: number // 自動播放時停多久
}
export interface Lesson { title: string; steps: Step[] }
export interface Chapter { n: string; title: string; lessons: Lesson[] }

const b = (v: string, tone: Badge["tone"] = "", k = ""): Badge => ({ k, v, tone })
const c = (file: string, text: string, hl: number[] = []): Code => ({ file, lines: text.split("\n"), hl })

export function buildCourse(ind: Industry): Chapter[] {
  const hot = ind.services[HOT]
  const id = ind.hotId
  const app = ind.app
  const L = (o: Partial<Look>): Look => ({ ...BASE, ...o })

  /* ---------- 右下:目前的狀態(英文標籤,數字示意) ---------- */
  const S = (v: string[], t: Tone[]): Stat[] => ["Response time", "Error rate", `${hot} instances`, "Time to scale", "Utilization"].map((k, i) => [k, v[i], t[i]])
  const CALM = S(["180 ms", "0.1%", "1 (whole app)", "days–weeks", "15–25%"], ["", "", "", "bad", "bad"])
  const SPIKE = S(["9.8 s", "37%", "1 (whole app)", "days–weeks", "100%"], ["bad", "bad", "bad", "bad", "bad"])
  const MICRO = S(["190 ms", "0.1%", "3 VMs", "minutes", "20–30%"], ["", "", "ok", "", "bad"])
  const CTR = S(["180 ms", "0.1%", "3 containers", "seconds", "50–60%"], ["", "", "ok", "ok", "ok"])
  const MESS = S(["180 ms", "2.4%", "manual", "a person on call", "uneven"], ["", "bad", "bad", "bad", "bad"])
  const K8S = S(["180 ms", "0.1%", "3 pods", "seconds", "60–70%"], ["", "", "ok", "ok", "ok"])
  const K8S_PEAK = S(["210 ms", "0.2%", `${ind.peak} pods`, "seconds", "70%"], ["ok", "ok", "ok", "ok", "ok"])

  /* ---------- 右下:對應的設定檔 ---------- */
  const TREE = `${app.toLowerCase().replace(/ /g, "-")}/     # one codebase
├─ ${ind.services[0].toLowerCase()}/
├─ ${ind.services[1].toLowerCase()}/
├─ ${ind.services[2].toLowerCase()}/
├─ ${id}/
├─ ${ind.services[4].toLowerCase()}/
└─ app.war          # one package, one deploy`
  const RELEASE = `# Release plan — Saturday 02:00
1. Announce downtime
2. Stop the whole app
3. Deploy app.war (all 5 modules)
4. Regression-test everything
5. Something broke? Roll back all of it`
  const SERVICES = `services:
  ${ind.services[0].toLowerCase()}:  { replicas: 1 }
  ${ind.services[1].toLowerCase()}:  { replicas: 1 }
  ${ind.services[2].toLowerCase()}:  { replicas: 1 }
  ${id}:  { replicas: 3 }    # scale only this one
  ${ind.services[4].toLowerCase()}:  { replicas: 1 }`
  const DOCKERFILE = `FROM eclipse-temurin:21-jre     # base image
WORKDIR /app
COPY libs/ ./libs/              # dependencies
COPY ${id}.jar .                 # ${hot} code
EXPOSE 8080
CMD ["java", "-jar", "${id}.jar"]`
  const DOCKER = `docker build -t registry.local/${id}:1.0 .
docker push  registry.local/${id}:1.0

# any host, same image, starts in seconds
docker run -d registry.local/${id}:1.0`
  const DEPLOY = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${id}
spec:
  replicas: 3                  # desired state
  template:
    spec:
      containers:
      - name: ${id}
        image: registry.local/${id}:1.0
        resources:
          requests: { cpu: 500m, memory: 512Mi }
        livenessProbe:
          httpGet: { path: /health, port: 8080 }`
  const HPA = `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ${id}
spec:
  scaleTargetRef: { kind: Deployment, name: ${id} }
  minReplicas: 3
  maxReplicas: ${ind.peak}
  metrics:
  - type: Resource
    resource:
      name: cpu
      target: { type: Utilization, averageUtilization: 70 }`
  const ROLLOUT = `kubectl set image deploy/${id} ${id}=registry.local/${id}:2.0
kubectl rollout status deploy/${id}

# something wrong? one command back
kubectl rollout undo deploy/${id}`
  const SERVICE = `apiVersion: v1
kind: Service
metadata:
  name: ${id}-svc         # stable name
spec:
  selector: { app: ${id} } # every ${hot} pod
  ports:
  - port: 80
    targetPort: 8080`
  const CI = `stages: [test, build, deploy]
test:
  script: mvn test
build:
  script:
  - docker build -t registry.local/${id}:$CI_COMMIT_SHA .
  - docker push registry.local/${id}:$CI_COMMIT_SHA
deploy:
  script:
  - kubectl set image deploy/${id} ${id}=registry.local/${id}:$CI_COMMIT_SHA`
  const OPS = `kubectl top pods -A          # resource usage
kubectl logs deploy/${id}      # logs
kubectl get events -A        # what happened
---
kind: RoleBinding            # who can change what
subjects: [{ kind: Group, name: ${id}-team }]`
  const GPU = `resources:
  limits:
    nvidia.com/gpu: 1           # one GPU from the pool
# or a slice of one (MIG)
    nvidia.com/mig-1g.10gb: 1`
  const PLAN = `01 Assess    inventory apps, measure today
02 Pilot     containerize 1–2 apps
03 Platform  cluster, CI/CD, monitoring
04 Expand    migrate in waves
05 Optimize  cost, performance, security`

  return [
    {
      n: "01", title: "Monolith",
      lessons: [
        { title: "一個 App，一個程式", steps: [
          { title: `${app} 長這樣`, kind: "概念", look: L({ scene: "mono", traffic: "normal" }), stats: CALM, code: c("project", TREE),
            body: [`一個典型的${ind.zh}：${ind.services.join("、")}，五個功能**全部寫在同一個程式**、跑在同一台 VM 上。`, "由下往上：Infrastructure、Hypervisor、Guest OS、Bins / Libs，最上面才是 App。這就是 **Monolith（單體式架構）**。"],
            notice: { tone: "tip", text: "Monolith 本身沒有錯，系統小的時候最簡單。問題是流量和團隊變大以後才浮現。" } },
          { title: "平常的日子", kind: "概念", look: L({ scene: "mono", traffic: "normal", badge: b("CPU 22%", "", "Normal day") }), code: c("project", TREE, [1, 2, 3, 4, 5]),
            body: ["平常流量不大，CPU 只用了兩成左右。", "為了撐住尖峰，這台 VM 平常大部分資源都**閒著**。"] },
        ] },
        { title: `${ind.eventShort}`, steps: [
          { title: "事件發生", kind: "問題", look: L({ scene: "mono", traffic: "spike", mono: "spike", badge: b(ind.tag.v, "warn", ind.tag.k) }), stats: SPIKE,
            body: [`${ind.event}。`, `**${hot}** 的請求瞬間暴增 ${ind.surge}，其他功能還是平常的量。`] },
          { title: "整個 App 一起倒下", kind: "問題", look: L({ scene: "mono", traffic: "spike", mono: "down", badge: b("503", "bad", "Service Unavailable") }),
            body: [`${hot} 把 CPU 和記憶體吃光。但它跟其他功能是**同一個程式**，所以 ${ind.services[0]}、${ind.services[2]} 也跟著逾時。`, "使用者看到的是：整個 App 都打不開。"],
            notice: { tone: "warn", text: `出問題的只是 ${hot} 一個功能，倒下的卻是整個系統。` } },
        ] },
        { title: "擴充來不及", steps: [
          { title: "只能整台 VM 複製", kind: "問題", look: L({ scene: "mono", mono: "clone", badge: b("2–4 weeks", "bad", "Lead time") }),
            body: [`想加開 ${hot}？程式拆不開，只能把**整台 VM 複製**好幾份，連用不到的功能也一起複製。`, "申請、安裝、設定、上線，常常要好幾週。等機器準備好，人潮早就過了。"] },
        ] },
        { title: "改一行，整包上線", steps: [
          { title: "修一個小地方，也要停機", kind: "問題", look: L({ scene: "mono", mono: "maint", badge: b("Sat 02:00", "warn", "Downtime") }), code: c("release-plan.md", RELEASE, [0, 1, 2, 3]),
            body: [`事後要修 ${hot} 的一行程式。但五個功能綁在一起，只能**整包重新部署、全部重測**。`, "怕影響客人，只好排在週六半夜停機上線。"] },
        ] },
      ],
    },
    {
      n: "02", title: "Microservices",
      lessons: [
        { title: "拆成獨立服務", steps: [
          { title: "依業務拆開", kind: "解法", look: L({ scene: "micro", micro: "split", traffic: "normal" }), stats: MICRO, code: c("services.yaml", SERVICES),
            body: ["**Microservices** 的做法：依照業務，把一個大程式拆成幾個**獨立的服務**。", "每個服務可以各自開發、各自部署，彼此透過 API 溝通。"] },
        ] },
        { title: "只擴需要的那一個", steps: [
          { title: `只加開 ${hot}`, kind: "解法", look: L({ scene: "micro", micro: "scale", traffic: "spike", badge: b(`${hot} ×3`, "ok", "Scaled") }), code: c("services.yaml", SERVICES, [4]),
            body: [`同樣的${ind.eventShort}，這次**只加開 ${hot}**，其他服務維持原樣。`, "資源花在真正需要的地方。"] },
        ] },
        { title: "故障隔離", steps: [
          { title: `${hot} 掛了，其他照常`, kind: "解法", look: L({ scene: "micro", micro: "fail", traffic: "normal", badge: b("200 OK", "ok", ind.services[0]) }),
            body: [`就算 ${hot} 真的撐不住，${ind.services[0]}、${ind.services[1]}、${ind.services[2]} 跑在不同的程式裡，**照常運作**。`, "一個服務出問題，不會拖垮整個系統。"] },
        ] },
        { title: "新問題：VM 太重", steps: [
          { title: "一個服務一台 VM", kind: "問題", look: L({ scene: "micro", micro: "vms", traffic: "spike", badge: b("3–5 min", "warn", "VM boot") }),
            body: ["服務拆開了，但每個服務還是各跑在一台 VM 上，每台都背著**一整套 Guest OS**。", `尖峰來時要加開 ${hot}，得先開一台新 VM，開機就要好幾分鐘，資源也浪費在一套又一套的作業系統上。`],
            notice: { tone: "tip", text: "下一章：Containers。保留服務的獨立性，但不用每個都背一套作業系統。" } },
        ] },
      ],
    },
    {
      n: "03", title: "Containers",
      lessons: [
        { title: "Machine Virtualization vs Containers", steps: [
          { title: "兩種架構並排", kind: "對照", look: L({ scene: "compare", compare: "both" }), stats: CTR, code: c("Dockerfile", DOCKERFILE),
            body: ["左邊是 **VM**：每個服務底下都有自己的 Guest OS，由 Hypervisor 管理。", "右邊是 **Containers**：所有服務共用同一個 Operating System，中間只多一層 Container Engine。"] },
          { title: "少掉的那一層", kind: "對照", look: L({ scene: "compare", compare: "os", badge: b("3 → 0", "ok", "Guest OS") }),
            body: ["3 個服務，VM 要跑 **3 套 Guest OS**；Containers 一套都不用。", "每個 Container 只裝服務本身和它需要的 Bins / Libs，所以又小又輕，同一台主機放得下更多。"] },
          { title: "啟動：minutes → seconds", kind: "對照", look: L({ scene: "compare", compare: "boot", badge: b("seconds", "ok", "Container start") }),
            body: ["VM 要先把整個作業系統開機，要好幾分鐘。", "Container 不用開機，直接啟動服務，**幾秒鐘**就能接客。"] },
        ] },
        { title: "Container Image", steps: [
          { title: "Dockerfile：一層一層疊", kind: "概念", look: L({ scene: "image", image: "layers" }), code: c("Dockerfile", DOCKERFILE, [0, 2, 3]),
            body: [`用一個 **Dockerfile** 寫清楚：從哪個 Base image 開始、裝哪些 Dependencies、放進 ${hot} 的程式。`] },
          { title: "Build 成 Image", kind: "概念", look: L({ scene: "image", image: "build" }), code: c("terminal", DOCKER, [0]),
            body: [`Build 之後得到一個 **Image**（例如 ${id}:1.0）：服務和它需要的一切封裝在一起，還有版本號。`],
            notice: { tone: "tip", text: "Image 像安裝光碟；從它跑起來的那一份，才叫 Container。" } },
          { title: "Push 到 Registry", kind: "概念", look: L({ scene: "image", image: "push" }), code: c("terminal", DOCKER, [1, 4]),
            body: ["Image 推到公司內部的 **Registry**。", "開發、測試、正式環境，任何一台主機要跑，都拉**同一份**，不會再出現「測試環境明明是好的」。"] },
        ] },
        { title: "新問題：誰來管？", steps: [
          { title: "Container 多到管不動", kind: "問題", look: L({ scene: "sprawl", badge: b("40+", "warn", "Containers") }), stats: MESS,
            body: ["服務一多、每個服務又好幾份，Container 很快就幾十、幾百個。", "掛了**誰來重啟**？新的要**放哪一台**？流量來了**誰來加開**？有的主機塞爆、有的閒著。"],
            notice: { tone: "tip", text: "下一章：Kubernetes。把這些事交給系統自動處理。" } },
        ] },
      ],
    },
    {
      n: "04", title: "Kubernetes",
      lessons: [
        { title: "Cluster", steps: [
          { title: "Control Plane + Nodes", kind: "概念", look: L({ scene: "k8s", pods: false }), stats: K8S, code: c("deployment.yaml", DEPLOY),
            body: ["**Kubernetes** 把一群主機組成一個 **Cluster**。每台主機叫做 **Node**，可以是實體機，也可以是 VM。", "**Control Plane** 是調度中心：決定 Container 放哪裡，並隨時盯著每一份的狀況。"] },
          { title: "Desired State", kind: "概念", look: L({ scene: "k8s", traffic: "normal", badge: b("3 / 3", "ok", `${id} replicas`) }), code: c("deployment.yaml", DEPLOY, [5, 10]),
            body: [`你不用寫「怎麼做」，只要宣告**想要的結果**：${hot}，用這個 Image，跑 3 份。`, "Kubernetes 會把它們分散到不同的 Node，並且**一直比對**：實際跑幾份？跟期望一樣嗎？不一樣就自動補到一樣。"],
            notice: { tone: "tip", text: "在 Kubernetes 裡，跑起來的 Container 叫做 Pod。" } },
        ] },
        { title: `${ind.eventShort}，再來一次`, steps: [
          { title: "同一個事件，自動擴充", kind: "解法", look: L({ scene: "k8s", traffic: "spike", replicas: ind.peak, from: 3, badge: b(`3 → ${ind.peak}`, "ok", `${hot} pods`) }), stats: K8S_PEAK, code: c("hpa.yaml", HPA, [6, 7, 12]), ms: 10000,
            body: [`${ind.event}。這次 **HPA（自動擴縮）**看到 CPU 超過 70%，幾秒內把 ${hot} 從 **3 份擴到 ${ind.peak} 份**。`, `不用申請 VM、不用半夜叫人，${ind.services[0]} 和其他服務完全不受影響。`] },
          { title: "人潮散了，自動縮回", kind: "解法", look: L({ scene: "k8s", traffic: "normal", replicas: 3, from: ind.peak, others: true, badge: b(ind.otherWork, "ok", "Freed capacity →") }), stats: K8S,
            body: [`${ind.afterPeak}。`, "硬體不必為了尖峰那一天養一整批，平常就能拿去跑其他工作。"] },
        ] },
        { title: "Self-healing", steps: [
          { title: "Pod 掛了，自動補", kind: "解法", look: L({ scene: "k8s", traffic: "normal", crash: true, badge: b("3 / 3", "ok", `${id} replicas`) }), code: c("deployment.yaml", DEPLOY, [13, 14]),
            body: [`凌晨 3 點，一份 ${hot} 的 Pod 掛了。**Health check** 發現之後，Kubernetes 自動在別的 Node 補一份。`, "工程師繼續睡，隔天看紀錄就好。"] },
          { title: "整台 Node 掛了也一樣", kind: "解法", look: L({ scene: "k8s", traffic: "normal", nodeDown: true, badge: b("Rescheduled", "ok", "Node 3") }),
            body: ["就算**整台 Node 故障**，上面的 Pod 也會自動搬到其他 Node 重新啟動。", "故障恢復從「人工處理、數十分鐘」變成**自動**。"] },
        ] },
        { title: "Rolling update", steps: [
          { title: "新版一份一份換", kind: "解法", look: L({ scene: "k8s", traffic: "normal", ver: "roll", badge: b("v1 → v2", "ok", hot) }), code: c("terminal", ROLLOUT, [0, 1]), ms: 10000,
            body: [`${hot} 要上新版時，Kubernetes **一次換一份**：新版啟動、確認健康，再關掉一份舊版。`, "整個過程一直有 Pod 在接客，**不用停機**，上班時間就能上線。"] },
          { title: "有問題，一個指令退回", kind: "解法", look: L({ scene: "k8s", traffic: "normal", ver: "back", badge: b("v2 → v1", "warn", "Rollback") }), code: c("terminal", ROLLOUT, [4]), ms: 10000,
            body: ["新版有問題？**一個指令**就退回上一版，一樣一份一份換回來。"],
            notice: { tone: "tip", text: "上線不再可怕，就能更常、更小步地上線。" } },
        ] },
        { title: "Service", steps: [
          { title: "固定入口，平均分流", kind: "概念", look: L({ scene: "k8s", traffic: "spike", svc: true, badge: b(`${id}-svc`, "", "Service") }), code: c("service.yaml", SERVICE, [3, 5]),
            body: ["Pod 會被補、被搬、被加開，位址一直在變。", `**Service** 提供一個固定的名字（${id}-svc），把流量**平均分給**每一份 ${hot}。加開的自動分到流量，掛掉的就不再分給它。`] },
        ] },
      ],
    },
    {
      n: "05", title: "Platform",
      lessons: [
        { title: "CI/CD", steps: [
          { title: "Merge 之後自動上線", kind: "解法", look: L({ scene: "k8s", cicd: true, traffic: "normal", badge: b("minutes", "ok", "Release") }), code: c(".gitlab-ci.yml", CI, [5, 6, 9]),
            body: ["程式 merge 之後，**CI/CD** 自動跑：Test → Build Image → Push 到 Registry → 通知 Kubernetes 換版。", "上線從「半夜停機、數小時」變成**幾分鐘**，而且每次都一樣。"] },
        ] },
        { title: "統一維運", steps: [
          { title: "Metrics、Logs、RBAC 一套搞定", kind: "解法", look: L({ scene: "k8s", ops: true, traffic: "normal", badge: b("10 → 1", "ok", "Ops toolchains") }), code: c("ops", OPS),
            body: ["每個系統都用**同一套方式**看資源用量、查 Logs、管權限（RBAC）。", "系統越來越多，維運人力不必跟著一直加。"] },
        ] },
        { title: "GPU Pool", steps: [
          { title: "AI 專案：GPU 各自佔著", kind: "問題", look: L({ scene: "gpu", gpu: "owned", badge: b("2 of 4 idle", "warn", "GPU") }), code: c("pod.yaml", GPU),
            body: ["一個 AI 專案一台 GPU 伺服器，**長期佔著**。", "閒置的 GPU 別的專案借不到；驅動、CUDA 版本每台還不一樣。"] },
          { title: "變成 Pool，大家共用", kind: "解法", look: L({ scene: "gpu", gpu: "pool", badge: b("0 idle", "ok", "GPU") }), code: c("pod.yaml", GPU, [2, 4]),
            body: ["Kubernetes 把所有 GPU 變成**一個 Pool**，一張還能切成多份（MIG），依配額分給各專案。"] },
          { title: "模型變成 API", kind: "解法", look: L({ scene: "gpu", gpu: "api", traffic: "normal", badge: b("auto-scaled", "ok", "Model API") }),
            body: ["模型部署成 **API**，跟其他服務一樣依流量自動擴縮。"] },
        ] },
      ],
    },
    {
      n: "06", title: "Getting started",
      lessons: [
        { title: "分階段導入", steps: [
          { title: "Assess", kind: "解法", look: L({ scene: "road", road: 1 }), stats: K8S, code: c("roadmap", PLAN, [0]),
            body: ["先盤點：哪些應用最常遇到尖峰？上線要多久？故障恢復要多久？"] },
          { title: "Pilot", kind: "解法", look: L({ scene: "road", road: 2 }), code: c("roadmap", PLAN, [1]),
            body: [`不用一次全搬。先挑 **1～2 個**最常爆量的服務試點，例如 ${hot}。`],
            notice: { tone: "tip", text: "既有系統不必一開始就全部拆成 Microservices。先把最痛的那一塊拆出來、容器化，就能拿到大部分好處。" } },
          { title: "Platform → Expand → Optimize", kind: "解法", look: L({ scene: "road", road: 5 }), code: c("roadmap", PLAN, [2, 3, 4]),
            body: ["試點成功後建好平台（Cluster、CI/CD、監控），其他應用分批遷移，再持續調整成本與效能。"] },
        ] },
        { title: "回顧", steps: [
          { title: "Before vs After", kind: "對照", look: L({ scene: "versus", badge: b(ind.tag.v, "", ind.tag.k) }), stats: K8S_PEAK, code: c("roadmap", PLAN),
            body: [`**Before**：Monolith 跑在一台 VM 上。${hot} 爆量，整個 ${app} 一起倒下，擴充要好幾週。`, `**After**：${hot} 是獨立的 Container，Kubernetes 幾秒內擴到 ${ind.peak} 份；人潮散了自動縮回，資源拿去做別的事。`] },
        ] },
      ],
    },
  ]
}

/* ================= 攤平:方便上一步 / 下一步 ================= */
export interface Flat { ch: number; le: number; st: number; li: number } // li = 全課程的第幾課
export function flatten(course: Chapter[]) {
  const lessons = course.flatMap((ch, ci) => ch.lessons.map((lesson, le) => ({ ch: ci, le, lesson })))
  const flat: Flat[] = lessons.flatMap((x, li) => x.lesson.steps.map((_, st) => ({ ch: x.ch, le: x.le, st, li })))
  let stats: Stat[] = []
  let code: Code = { file: "", lines: [], hl: [] }
  const resolved = flat.map((f) => {
    const s = lessons[f.li].lesson.steps[f.st]
    stats = s.stats ?? stats
    code = s.code ? s.code : { ...code, hl: [] }
    return { stats, code }
  })
  return { lessons, flat, resolved }
}

export const EMPTY: Look = { ...BASE, scene: "mono", pods: false }
