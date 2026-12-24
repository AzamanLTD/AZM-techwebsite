import gsap from "gsap/dist/gsap"
import { still } from "utils/motion"

gsap.config({ force3d: true })

// The bars slide apart, the lock changes behind them, and they close again.
function bars(change) {
  if (still()) return change(gsap.timeline())
  const timeline = gsap
    .timeline()
    .to(".pad-1, .pad-3", { yPercent: -65, duration: 0.6 }, 0)
    .to(".pad-2", { yPercent: 55, duration: 0.6 }, 0)
  change(timeline)
  return timeline
    .to(".pad-1, .pad-3", { yPercent: 0, duration: 0.6, delay: 0.1 }, "<")
    .to(".pad-2", { yPercent: 0, duration: 0.6, delay: 0.1 }, "<")
}

export function show(images) {
  return bars((timeline) => timeline.to(images, { opacity: 1, duration: 0.2, delay: 0.5 }, "<"))
}

export function hide(images) {
  return bars((timeline) => timeline.to(images, { opacity: 0, duration: 0.2, delay: 0.5 }, "<"))
}
