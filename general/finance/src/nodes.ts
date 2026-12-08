import oracleLogo from "@plasma-demos/iso-story/assets/db/oracle.svg"
import pgLogo from "@plasma-demos/iso-story/assets/db/postgresql.svg"
import mssqlLogo from "@plasma-demos/iso-story/assets/db/mssql.svg"
import mysqlLogo from "@plasma-demos/iso-story/assets/db/mysql.svg"
import ibmLogo from "@plasma-demos/iso-story/assets/db/ibm.svg"
import type { NodeDef } from "./model"

export const DB_LOGOS: [string, string][] = [["PostgreSQL", pgLogo], ["MySQL", mysqlLogo], ["Oracle", oracleLogo], ["Informix", ibmLogo], ["MS SQL", mssqlLogo]]

// 兩篇共用的積木。警示帳戶系統不標資料庫品牌
export const NODES: Record<string, NodeDef> = {
  core: { kind: "bigdb", label: "存放款核心" },
  ods: { kind: "db", label: "ODS" },
  alert: { kind: "db", label: "警示帳戶系統" },
  teller: { kind: "person", label: "臨櫃" },
  coreTeam: { kind: "person", label: "核心組" },
  card: { kind: "app", label: "信用卡" },
  sec: { kind: "app", label: "證券" },
  fraud: { kind: "app", label: "集團防詐" },
  dw: { kind: "app", label: "資料倉儲" },
  plasma: { kind: "plasma", label: "" },
  rpt: { kind: "app", label: "月底報表" },
  depdb: { kind: "db", label: "存款系統 · Oracle" },
  carddb: { kind: "db", label: "信用卡系統 · SQL Server" },
  custdb: { kind: "db", label: "客戶主檔 · PostgreSQL" },
  analyst: { kind: "person", label: "資訊部人員" },
  datateam: { kind: "person", label: "資料團隊" },
  agent: { kind: "app", label: "AI Agent" },
  audit: { kind: "app", label: "稽核查詢" },
  dash: { kind: "app", label: "主管儀表板" },
  replica: { kind: "serving", label: "即時副本" },
  kb: { kind: "kb", label: "", variant: "stack" }, // 只用在 AI 問答:疊在 Plasma 上
  shelf: { kind: "file", label: "共用磁碟・公文系統" },
  dict: { kind: "app", label: "過期的資料字典", variant: "doc" },
  aml: { kind: "app", label: "洗錢防制作業要點", variant: "doc" },
  cs: { kind: "person", label: "客服" },
  u1: { kind: "person", label: "數金部" },
  u2: { kind: "person", label: "報表單位" },
  u3: { kind: "person", label: "AI 部門" },
  ai: { kind: "app", label: "AI 助理" },
  senior: { kind: "person", label: "資深同仁" },
  clerk: { kind: "person", label: "分行行員" },
  lead: { kind: "person", label: "數金部主管" },
  mgr: { kind: "person", label: "分行主管" },
}
