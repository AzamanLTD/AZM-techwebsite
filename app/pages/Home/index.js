import Page from "classes/Page"
import gsap from "gsap/dist/gsap"
import { ScrollTrigger } from "gsap/dist/ScrollTrigger"
import { ScrollToPlugin } from "gsap/dist/ScrollToPlugin"
import { Observer } from "gsap/dist/Observer"
import createSections from "animations/@sections"
import switchMall from "animations/@switchmall"
import { capeFlap, susuTurns } from "animations/@microinteractions"
import { isPhone, still } from "utils/motion"
import LaptopStage from "./LaptopStage"
import PhoneStage from "./PhoneStage"

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, Observer)

export default class Home extends Page {
  constructor() {
    super({ element: ".home", id: "home", elements: {} })
  }

  /** Life Cycle */
  create() {
    super.create()
    this.phone = isPhone()
    this.still = still()
    this.sections = [...document.querySelectorAll("[data-section]")].map((element) => ({
      name: element.dataset.section,
      element,
    }))
    document.documentElement.style.overflow = "visible"
    this.placeLayers()

    const loops = this.still ? {} : { mall: switchMall(), cape: capeFlap(this.phone), susu: susuTurns() }
    if (this.still) document.querySelector(".super__face")?.classList.add("is-turn")
    const onLeave = () => {
      Object.values(loops).forEach((loop) => loop.pause())
    }

    // On a phone the page without motion is an ordinary page: every section
    // keeps its own picture of the card and nothing is hidden.
    if (!(this.phone && this.still)) {
      const animations = createSections({ phone: this.phone, loops })
      const Stage = this.phone ? PhoneStage : LaptopStage
      this.stage = new Stage({ sections: this.sections, animations, onLeave, still: this.still })
    }

    this.watchChat()
    window.addEventListener("azaman:waitlist", (event) => this.toWaitlist(event.detail))
    document.fonts?.ready.then(() => this.reCalculate())
  }

  // Shop awning and cape lie over the card, so they live outside their
  // sections. This keeps them above the right one.
  placeLayers() {
    const layer = document.querySelector(".layer")
    this.sections.forEach(({ name, element }) => layer.style.setProperty(`--${name}Top`, `${element.offsetTop}px`))
  }

  // Dots and sound waves only move while someone can see them.
  watchChat() {
    const chat = document.querySelector(".chat__stage")
    if (!chat || this.still) return
    new IntersectionObserver(([entry]) => chat.classList.toggle("is-on", entry.isIntersecting), { threshold: 0.3 }).observe(chat)
  }

  async toWaitlist(store) {
    const input = document.querySelector(".home__waitlist__input")
    if (!input) return
    if (this.stage) await this.stage.goto(0)
    else scrollTo(0, 0)
    input.form.dataset.phone = store === "ios" ? "iOS" : "Android"
    input.placeholder = store === "ios" ? "Email me when iOS is ready" : "Email me when Android is ready"
    input.focus({ preventScroll: true })
  }

  update() {
    this.stage?.update?.()
  }

  reCalculate() {
    // The two layouts are two different stages; turning a tablet starts over.
    if (this.phone !== undefined && this.phone !== isPhone()) {
      location.reload()
      return
    }
    if (!this.sections) return
    this.placeLayers()
    this.stage?.resize()
  }
}
