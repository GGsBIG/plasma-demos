import { useEffect, useRef, useState } from "react"

/** 一步裡的時鐘(ms):換步(rev 變)從 0 開始,暫停時停住,到 end 之後就不再走(靜止就睡)。
 *  instant(減少動態效果、輕量模式)時直接跳到最後。 */
export function useStepClock(rev: number, paused: boolean, end: number, instant: boolean) {
  const [t, setT] = useState(instant ? Infinity : 0)
  const tRef = useRef(0)
  useEffect(() => {
    tRef.current = instant ? Infinity : 0
    setT(tRef.current)
  }, [rev, instant])
  useEffect(() => {
    if (instant || paused) return
    if (tRef.current >= end) return
    let last = performance.now()
    const id = window.setInterval(() => {
      if (document.hidden) { last = performance.now(); return }
      const now = performance.now()
      tRef.current += now - last
      last = now
      setT(tRef.current)
      if (tRef.current >= end) window.clearInterval(id)
    }, 100)
    return () => window.clearInterval(id)
  }, [rev, paused, end, instant])
  return t
}

/** 數值跟隨用的彈簧(k 100、c 18、m 1;H5),落定後停止 */
export function useSpring(target: number, instant = false) {
  const [v, setV] = useState(target)
  const st = useRef({ x: target, v: 0 })
  useEffect(() => {
    if (instant) { st.current = { x: target, v: 0 }; setV(target); return }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000)
      last = now
      const s = st.current
      const a = -100 * (s.x - target) - 18 * s.v
      s.v += a * dt
      s.x += s.v * dt
      setV(s.x)
      if (Math.abs(s.x - target) < 0.001 && Math.abs(s.v) < 0.01) { s.x = target; setV(target); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, instant])
  return v
}
