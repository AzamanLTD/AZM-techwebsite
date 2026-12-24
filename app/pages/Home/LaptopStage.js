import gsap from "gsap/dist/gsap"
import { ScrollTrigger } from "gsap/dist/ScrollTrigger"
import { points } from "animations/@cardscroll"

// How far past its top each section comes to rest, in rem.
const REST = { mall: -2.6, chat: -2.6, split: -2.6, super: 3.6, lock: 33.8 }

/** One turn of the wheel moves one section, and the card travels there. */
export default class LaptopStage {
  constructor({ sections, animations, onLeave, still }) {
    this.sections = sections
    this.animations = animations
    this.onLeave = onLeave
    this.still = still
    this.index = 0
    this.moving = false
    this.slices = document.querySelector(".split__stage")
    gsap.set(this.slices, { autoAlpha: 0 })

    this.observer = ScrollTrigger.observe({
      target: window,
      type: "wheel,touch,pointer",
      wheelSpeed: -1,
      onDown: () => this.step(-1),
      onUp: () => this.step(1),
      tolerance: 10,
      preventDefault: true,
      ignore: ".download__menu, input",
    })
    this.onKey = (event) => {
      if (event.target.closest?.("input, .is-open")) return
      if (event.key === " " && event.target.closest?.("button, a")) return
      const direction = { ArrowDown: 1, PageDown: 1, " ": 1, ArrowUp: -1, PageUp: -1 }[event.key]
      if (direction) {
        event.preventDefault()
        this.step(direction)
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault()
        this.goto(event.key === "Home" ? 0 : this.sections.length - 1)
      }
    }
    window.addEventListener("keydown", this.onKey)
    // Tab moves the journey too, instead of the browser jumping past the card.
    document.addEventListener("focusin", (event) => {
      const index = this.sections.findIndex(({ element }) => element.contains(event.target))
      if (index !== -1 && index !== this.index) this.goto(index)
    })
    scrollTo(0, 0)
  }

  measure() {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
    const limit = document.documentElement.scrollHeight - innerHeight
    this.stops = this.sections.map(({ name, element }) =>
      name === "hero" ? 0 : name === "footer" ? limit : Math.min(limit, element.offsetTop + REST[name] * rem)
    )
  }

  resize() {
    this.measure()
    scrollTo(0, this.stops[this.index])
  }

  step(direction) {
    this.goto(this.index + direction)
  }

  goto(index) {
    const next = gsap.utils.clamp(0, this.sections.length - 1, index)
    if (this.moving || !window.preloaded) return Promise.resolve()
    this.measure()
    if (next === this.index) {
      // The browser may have scrolled by itself, for example to a found word.
      if (Math.abs(scrollY - this.stops[next]) > 2) scrollTo({ top: this.stops[next], behavior: this.still ? "auto" : "smooth" })
      return Promise.resolve()
    }
    this.moving = true
    const from = this.sections[this.index].name
    const to = this.sections[next].name
    this.index = next

    this.onLeave()
    if (from === "split") {
      gsap.set("#card", { autoAlpha: 1 })
      gsap.to(this.slices, { autoAlpha: 0, duration: 0.25 })
    }
    this.animations[from].reverse()
    document.documentElement.classList.toggle("is-folded", to === "super")

    const speed = this.still ? 0 : 1
    return new Promise((resolve) => {
      gsap
        .timeline({
          onComplete: () => {
            gsap.delayedCall(0.35 * speed, () => {
              this.moving = false
              resolve()
            })
          },
        })
        .to(window, { scrollTo: { y: this.stops[next], autoKill: false }, ease: "power4.inOut", duration: 1.8 * speed }, 0)
        .to("#card", { ...points[to], ease: "power1.inOut", duration: (to === "footer" ? 1.5 : 1) * speed }, 0)
        .call(() => (this.still ? this.animations[to].progress(1) : this.animations[to].restart()), null, 0)
        .call(() => this.land(to), null, 1.02 * speed)
    })
  }

  // The card becomes its own four shares once it is lying still.
  land(name) {
    if (name !== "split") return
    gsap.set(this.slices, { autoAlpha: 1 })
    gsap.set("#card", { autoAlpha: 0 })
  }
}
