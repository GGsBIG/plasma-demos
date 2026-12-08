import { NODE_SCALE, PLASMA_LIFT } from "../parts/Iso"

/* 從舞台 DOM 讀出積木的位置(設計師的動畫用,不需要 App 多傳 prop)。
   讀的是鏡頭與積木的「目標值」(inline style),鏡頭還在轉場時也拿到落定後的位置。 */

const num = (s: string | undefined) => (s ? parseFloat(s) : 0)

export interface Geo {
  s: number
  /** 積木在舞台上的像素位置(底座頂面中心) */
  node: (kind: string) => { x: number; y: number; lx: number; ly: number; el: HTMLElement } | null
}

export function stageGeo(iso: Element | null | undefined): Geo | null {
  const cam = iso?.querySelector<HTMLElement>(".iso-cam")
  if (!iso || !cam) return null
  const m = cam.style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/)
  if (!m) return null
  const tx = num(m[1]), ty = num(m[2]), s = num(m[3])
  return {
    s,
    node: (kind) => {
      const el = iso.querySelector<HTMLElement>(`.inode.k-${kind}`)
      const t = el?.style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/)
      if (!el || !t) return null
      const lx = num(t[1]), ly = num(t[2])
      return { x: tx + lx * s, y: ty + ly * s, lx, ly, el }
    },
  }
}

/** Plasma 方塊頂面中心(舞台像素) */
export function plasmaTop(g: Geo) {
  const p = g.node("plasma")
  return p ? { x: p.x, y: p.y - PLASMA_LIFT * NODE_SCALE * g.s } : null
}

/** Plasma 方塊頂面中心(視窗座標),上傳視窗的文件飛過去用 */
export function plasmaTopViewport(): { x: number; y: number } | null {
  const iso = document.querySelector(".stage .iso")
  const g = stageGeo(iso)
  if (!iso || !g) return null
  const p = plasmaTop(g)
  if (!p) return null
  const r = iso.getBoundingClientRect()
  return { x: r.left + p.x, y: r.top + p.y }
}
