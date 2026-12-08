// 五個產業:架構與課程步驟都一樣,只換 App、服務名稱、爆量事件與數字。
// 畫面上一律用英文;中文只出現在右側說明。數字都是示意。
import { Landmark, ShoppingCart, Ticket, Building2, Gift, type LucideIcon } from "lucide-react"

export interface Industry {
  key: IndustryKey
  name: string // 卡片與頁首(英文)
  zh: string // 說明裡的稱呼
  icon: LucideIcon
  app: string // App 名稱(畫面上)
  services: [string, string, string, string, string] // 第 4 個(索引 3)是爆量的那一個
  hotId: string // 設定檔裡的名字,例如 fx
  event: string // 中文說明:發生了什麼事
  eventShort: string // 中文短句,給標題用
  tag: { k: string; v: string } // 畫面上的事件徽章
  surge: string // 爆量倍數(示意)
  peak: number // 尖峰時 hot 服務要幾份
  afterPeak: string // 縮回之後,資源拿去做什麼(中文)
  otherWork: string // 縮回後接手資源的其他工作(畫面上英文)
}

export type IndustryKey = "banking" | "ecommerce" | "ticketing" | "government" | "rewards"
export const HOT = 3

export const INDUSTRIES: Industry[] = [
  {
    key: "banking", name: "Banking", zh: "網路銀行", icon: Landmark, app: "Mobile Banking",
    services: ["Login", "Accounts", "Transfer", "FX", "Notify"], hotId: "fx",
    event: "美元兌台幣突然來到 1:20，所有人同時打開 App 搶著換匯", eventShort: "美元兌台幣 1:20",
    tag: { k: "USD/TWD", v: "1:20" }, surge: "×30", peak: 20,
    afterPeak: "匯率回穩後，FX 自動縮回 3 份，空出來的資源還給其他系統",
    otherWork: "Reports",
  },
  {
    key: "ecommerce", name: "E-commerce", zh: "電商平台", icon: ShoppingCart, app: "Online Store",
    services: ["Login", "Catalog", "Cart", "Checkout", "Payment"], hotId: "checkout",
    event: "雙 11 零點一到，幾十萬人同時按下結帳", eventShort: "雙 11 零點開搶",
    tag: { k: "11.11", v: "00:00" }, surge: "×40", peak: 20,
    afterPeak: "活動結束後，Checkout 自動縮回 3 份，空出來的資源還給其他系統",
    otherWork: "Analytics",
  },
  {
    key: "ticketing", name: "Ticketing", zh: "售票系統", icon: Ticket, app: "Ticketing",
    services: ["Login", "Events", "Seats", "Booking", "Payment"], hotId: "booking",
    event: "熱門演唱會晚上 8 點開賣，幾十萬人同時搶票", eventShort: "演唱會 20:00 開賣",
    tag: { k: "On sale", v: "20:00" }, surge: "×50", peak: 20,
    afterPeak: "門票賣完後，Booking 自動縮回 3 份，空出來的資源還給其他系統",
    otherWork: "Reports",
  },
  {
    key: "government", name: "Government", zh: "政府服務", icon: Building2, app: "Subsidy Portal",
    services: ["Login", "Eligibility", "Status", "Registration", "Notify"], hotId: "registration",
    event: "普發現金開放登記第一天，全國民眾同時上網登記", eventShort: "普發現金登記第一天",
    tag: { k: "Registration", v: "Day 1" }, surge: "×30", peak: 20,
    afterPeak: "登記潮過後，Registration 自動縮回 3 份，空出來的資源還給其他系統",
    otherWork: "Batch",
  },
  {
    key: "rewards", name: "Retail Rewards", zh: "會員點數 App", icon: Gift, app: "Rewards App",
    services: ["Login", "Points", "Receipts", "Lottery", "Notify"], hotId: "lottery",
    event: "統一發票開獎日，大家同時打開 App 對獎（例如 OPEN POINT 的發票兌獎）", eventShort: "發票開獎日",
    tag: { k: "Draw day", v: "Live" }, surge: "×40", peak: 20,
    afterPeak: "開獎日一過，Lottery 自動縮回 3 份。平常流量不高，空出來的硬體可以拿去跑其他應用，不必為了一年 6 次的開獎日養一整批機器",
    otherWork: "Promo",
  },
]

export const industryOf = (k: string | null | undefined): Industry | null => INDUSTRIES.find((i) => i.key === k) ?? null
