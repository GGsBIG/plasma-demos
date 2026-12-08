import { useEffect, useState, type RefObject } from "react"
import { useReducedMotionConfig } from "motion/react"

/** 是否要減少動態效果。跟著系統的 prefers-reduced-motion,
 *  外層包 <MotionConfig reducedMotion="always"> 也能強制開啟(playground 用來測試)。 */
export function useReduced(): boolean {
  return !!useReducedMotionConfig()
}

/** 分頁切走,或元素整個捲出視窗時回傳 true;用來暫停持續動畫。
 *  沒給 ref 就只看分頁可見性。 */
export function useHidden(ref?: RefObject<Element | null>): boolean {
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden)
  useEffect(() => {
    let tab = document.hidden
    let off = false
    const sync = () => setHidden(tab || off)
    const onVis = () => {
      tab = document.hidden
      sync()
    }
    document.addEventListener("visibilitychange", onVis)
    const el = ref?.current
    let io: IntersectionObserver | undefined
    if (el && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([e]) => {
        off = !e.isIntersecting
        sync()
      })
      io.observe(el)
    }
    return () => {
      document.removeEventListener("visibilitychange", onVis)
      io?.disconnect()
    }
  }, [ref])
  return hidden
}

/** 窄螢幕(預設 < 768px,與 repo 的手機規矩一致) */
export function useNarrow(maxWidth = 767): boolean {
  const q = `(max-width: ${maxWidth}px)`
  const [n, setN] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setN(m.matches)
    on()
    m.addEventListener("change", on)
    return () => m.removeEventListener("change", on)
  }, [q])
  return n
}
