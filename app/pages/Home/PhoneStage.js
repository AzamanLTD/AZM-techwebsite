import gsap from "gsap/dist/gsap"

const CARD_RATIO = 480 / 286
const ease = gsap.parseEase("power2.inOut")

/**
 * The phone's version of the laptop's journey. The page itself scrolls and
 * settles on one section at a time (scroll snapping, so it feels like any
 * other page on the phone), and the card flies from its place in one section
 * to its place in the next as the finger moves.
 */
export default class PhoneStage {
  constructor({ sections, animations, onLeave }) {
    this.sections = sections
    this.animations = animations
    this.onLeave = onLeave
    this.index = 0
    this.lastY = -1
    this.card = document.querySelector("#card")
    this.slices = document.querySelector(".split__stage")
    this.sliced = false
    this.slots = sections.map(({ element }) => element.querySelector(".card-slot"))

    document.documentElement.classList.add("is-phone-stage")
    gsap.set(this.slices, { autoAlpha: 0 })
    // A keyboard and a page that snaps fight each other.
    document.addEventListener("focusin", (event) => this.typing(event.target.matches("input")))
    document.addEventListener("focusout", () => this.typing(false))
    this.measure()
  }

  typing(value) {
    document.documentElement.classList.toggle("is-typing", value)
  }

  measure() {
    const y = scrollY
    this.width = this.card.offsetWidth
    this.height = this.width / CARD_RATIO
    this.limit = document.documentElement.scrollHeight - innerHeight
    this.stops = this.sections.map(({ element }) => Math.min(element.offsetTop, this.limit))
    this.poses = this.slots.map((slot, i) => {
      const box = slot.getBoundingClientRect()
      return {
        x: box.left + box.width / 2,
        y: box.top + y - this.stops[i],
        scale: box.width / this.width,
        rotate: parseFloat(getComputedStyle(slot).getPropertyValue("--r")) || 0,
      }
    })
    this.lastY = -1
  }

  resize() {
    this.measure()
  }

  goto(index) {
    const top = this.stops[gsap.utils.clamp(0, this.stops.length - 1, index)]
    scrollTo({ top, behavior: "smooth" })
    return new Promise((resolve) => setTimeout(resolve, 900))
  }

  update() {
    const y = Math.max(0, scrollY)
    if (y === this.lastY) {
      this.rest(y)
      return
    }
    this.lastY = y

    let i = this.stops.length - 2
    while (i > 0 && y < this.stops[i]) i -= 1
    const span = Math.max(1, this.stops[i + 1] - this.stops[i])
    const t = gsap.utils.clamp(0, 1, (y - this.stops[i]) / span)
    const e = ease(t)
    const [a, b] = [this.poses[i], this.poses[i + 1]]
    const mix = (key) => a[key] + (b[key] - a[key]) * e
    // The last section can be taller than the screen. The card has landed by
    // then, so it moves along with the page.
    const past = Math.max(0, y - this.stops[this.stops.length - 1])
    // It tips as it flies, and lies flat where it lands.
    const tip = Math.sin(Math.PI * e)
    this.card.style.transform =
      `translate3d(${mix("x") - this.width / 2}px, ${mix("y") - past - this.height / 2}px, 0) perspective(900px) ` +
      `rotate(${mix("rotate")}deg) rotateY(${tip * 32}deg) rotateX(${tip * -14}deg) scale(${mix("scale") * (1 + tip * 0.06)})`

    const nearest = t < 0.5 ? i : i + 1
    if (nearest !== this.index) this.enter(nearest)
    if (this.sliced && Math.abs(y - this.stops[this.index]) > 6) this.join()
  }

  enter(index) {
    this.onLeave()
    this.animations[this.sections[this.index].name].pause()
    this.index = index
    if (this.sections[index].name !== "split") this.animations[this.sections[index].name].restart()
    else this.animations.split.pause(0)
    this.waiting = this.sections[index].name === "split"
  }

  // The page has stopped moving.
  rest(y) {
    if (!this.waiting || Math.abs(y - this.stops[this.index]) > 3) return
    this.waiting = false
    this.sliced = true
    gsap.set(this.slices, { autoAlpha: 1 })
    gsap.set(this.card, { autoAlpha: 0 })
    this.animations.split.restart()
  }

  join() {
    this.sliced = false
    gsap.set(this.card, { autoAlpha: 1 })
    gsap.to(this.slices, { autoAlpha: 0, duration: 0.18 })
    // Coming back to the same section takes it apart again.
    this.waiting = this.sections[this.index].name === "split"
  }
}
