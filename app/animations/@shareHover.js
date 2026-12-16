import gsap from "gsap/dist/gsap"

export default function shareHover(line) {
  const tl = gsap.timeline({ paused: true })

  tl.fromTo(line, { scaleX: 0, duration: 0.3 }, { scaleX: 1, duration: 0.3 })

  return tl
}
