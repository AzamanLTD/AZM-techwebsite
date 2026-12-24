import gsap from "gsap/dist/gsap"

const CARD_RATIO = 480 / 286
const ease = gsap.parseEase("sine.inOut")
// Seconds the page and the card take to reach the next section once the finger
// lets go. The browser's own settling is much quicker and cannot be slowed.
const GLIDE = 2
// How firmly it is drawn there. The movement goes on at the finger's own speed
// and eases into place, so nothing jumps when the finger leaves.
const PULL = 3.2
// Milliseconds the page must be still before it counts as having come to rest.
const STILL = 140
// Smaller movements of a finger are a tap.
const TAP = 8

/**
 * The phone's version of the laptop's journey. The page follows the finger, and
 * when it lets go the page glides to a section: the next one after a swipe, or
 * back after a small nudge. One swipe moves one section. The card flies from
 * its place in one section to its place in the next along with the page.
 *
 * The glide is ours, not the browser's scroll snapping: Safari drops its
 * snapping when its bars slide away or when a section is taller than the
 * screen, and the card then hangs between two places.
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
    this.finger = null
    this.movedAt = 0
    this.target = 0
    this.slots = sections.map(({ element }) => element.querySelector(".card-slot"))

    document.documentElement.classList.add("is-phone-stage")
    gsap.set(this.slices, { autoAlpha: 0 })
    addEventListener("touchstart", (event) => this.press(event), { passive: true })
    addEventListener("touchmove", (event) => this.drag(event), { passive: false })
    addEventListener("touchend", (event) => this.release(event), { passive: true })
    addEventListener("touchcancel", (event) => this.release(event), { passive: true })
    // A keyboard moves the page itself; it settles again when the keyboard goes.
    document.addEventListener("focusin", (event) => this.typing(event.target.matches("input")))
    document.addEventListener("focusout", () => this.typing(false))
    this.measure()
  }

  // Where the page may come to rest. The last section can be taller than the
  // screen: then its end is one more place.
  rests() {
    const last = this.stops[this.stops.length - 1]
    return this.limit - last > 24 ? [...this.stops, this.limit] : [...this.stops.slice(0, -1), this.limit]
  }

  // The place beside this.target in a direction, or this.target at either end.
  beside(way) {
    const rests = this.rests()
    const at = rests.reduce((best, stop, i) => (Math.abs(stop - this.target) < Math.abs(rests[best] - this.target) ? i : best), 0)
    return rests[gsap.utils.clamp(0, rests.length - 1, at + way)]
  }

  press(event) {
    if (event.touches.length !== 1 || event.target.closest?.("input, .download__menu") || visualViewport?.scale > 1.01) {
      this.finger = null
      return
    }
    const { clientX: x, clientY: y } = event.touches[0]
    this.glide?.kill()
    this.finger = { x, y, from: scrollY, moving: false, trail: [{ y, at: event.timeStamp }] }
  }

  drag(event) {
    const { finger } = this
    if (!finger) return
    if (event.touches.length !== 1) {
      this.finger = null
      return
    }
    const { clientX: x, clientY: y } = event.touches[0]
    const down = y - finger.y
    if (!finger.moving) {
      if (Math.hypot(x - finger.x, down) < TAP) return
      // Pulling down at the very top belongs to the browser (reload), and so
      // does anything it is already scrolling.
      if (!event.cancelable || (down > 0 && scrollY <= 0)) {
        this.finger = null
        return
      }
      finger.moving = true
    }
    event.preventDefault()
    finger.trail = [...finger.trail.filter(({ at }) => event.timeStamp - at < 90), { y, at: event.timeStamp }]
    scrollTo(0, gsap.utils.clamp(this.beside(-1), this.beside(1), finger.from - down))
  }

  release(event) {
    const { finger } = this
    this.finger = null
    if (!finger) return
    if (!finger.moving) {
      // A tap while the page was gliding: let it finish.
      if (Math.abs(scrollY - this.target) > 2) this.glideTo(this.target)
      return
    }
    const { clientY: y } = event.changedTouches[0]
    const [first] = finger.trail
    const speed = (first.y - y) / Math.max(16, event.timeStamp - first.at)
    const moved = finger.y - y
    const flick = Math.abs(speed) > 0.25 && Math.sign(speed) === Math.sign(moved)
    this.glideTo(flick || Math.abs(moved) > innerHeight * 0.16 ? this.beside(Math.sign(moved)) : this.target, speed * 1000)
  }

  /** @param {number} speed pixels a second the page was already moving at */
  glideTo(top, speed = 0) {
    this.target = top
    this.glide?.kill()
    const gap = scrollY - top
    // Never faster than what still ends at the place without passing it.
    const start = gap === 0 ? 0 : gsap.utils.clamp(-PULL * Math.abs(gap), PULL * Math.abs(gap), speed)
    const left = (t) => (gap + (start + PULL * gap) * t) * Math.exp(-PULL * t)
    const rest = left(GLIDE)
    const clock = { t: 0 }
    this.glide = gsap.to(clock, {
      t: GLIDE,
      duration: GLIDE,
      ease: "none",
      onUpdate: () => scrollTo(0, top + left(clock.t) - (rest * clock.t) / GLIDE),
      onComplete: () => (this.movedAt = 0),
    })
    return this.glide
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
    return new Promise((resolve) => this.glideTo(top).then(resolve))
  }

  update() {
    const y = Math.max(0, scrollY)
    if (y === this.lastY) {
      this.rest(y)
      this.settle(y)
      return
    }
    this.lastY = y
    this.movedAt = performance.now()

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

  // Whatever else moved the page (a wheel, a keyboard, a screen reader, a link,
  // bars that came or went), it does not stay between two sections.
  settle(y) {
    if (this.finger || this.glide?.isActive() || performance.now() - this.movedAt < STILL) return
    if (document.documentElement.classList.contains("is-typing") || visualViewport?.scale > 1.01) return
    const near = (stops) => stops.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a))
    const nearest = near(this.rests())
    if (Math.abs(nearest - y) <= 2) {
      this.target = nearest
      return
    }
    // Go on the way it was going, unless it had barely left.
    const ahead = this.rests().filter((stop) => (stop - y) * (y - this.target) > 0)
    this.glideTo(ahead.length && Math.abs(y - this.target) > innerHeight * 0.12 ? near(ahead) : nearest)
  }

  join() {
    this.sliced = false
    gsap.set(this.card, { autoAlpha: 1 })
    gsap.to(this.slices, { autoAlpha: 0, duration: 0.18 })
    // Coming back to the same section takes it apart again.
    this.waiting = this.sections[this.index].name === "split"
  }
}
