import { DB_LOGOS } from "../nodes"

/** 資料庫即時同步第 3 頁(導入後):支援的資料庫一排(CEO 確認支援即時同步的五種),放在終端卡上方 */
export function DbSupport() {
  return (
    <div className="dbs">
      <span className="dbs-logos">{DB_LOGOS.map(([n, src]) => <img key={n} src={src} alt={n} />)}</span>
      <span className="dbs-text">支援 PostgreSQL、MySQL、Oracle、Informix、MS SQL</span>
    </div>
  )
}
