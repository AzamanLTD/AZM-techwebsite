import gsap from "gsap/dist/gsap"
import { still } from "utils/motion"

const phoneKind = () =>
  /android/i.test(navigator.userAgent) ? "android" : /iphone|ipad|ipod/i.test(navigator.userAgent) ? "ios" : null

/** "Download Azaman": one button, one choice per kind of phone. */
export default class Download {
  constructor() {
    this.menus = [...document.querySelectorAll("[data-download]")].map((root) => this.create(root))
    document.addEventListener("pointerdown", (event) => {
      this.menus.forEach((menu) => !menu.root.contains(event.target) && menu.set(false))
    })
    window.addEventListener("scroll", () => this.closeAll(), { passive: true })
  }

  closeAll() {
    this.menus.forEach((menu) => menu.set(false))
  }

  create(root) {
    const button = root.querySelector(".download__button")
    const panel = root.querySelector(".download__menu")
    const choices = [...panel.querySelectorAll(".download__choice")]
    let open = false

    // The person's own kind of phone comes first.
    const own = choices.find((choice) => choice.dataset.store === phoneKind())
    if (own) {
      panel.prepend(own)
      choices.sort((a, b) => (b === own) - (a === own))
    }

    const speed = () => (still() ? 0 : 1)
    const set = (value) => {
      if (value === open) return
      open = value
      button.setAttribute("aria-expanded", String(open))
      root.classList.toggle("is-open", open)
      gsap.killTweensOf([panel, choices])
      if (open) {
        gsap.set(panel, { visibility: "visible" })
        gsap.fromTo(panel, { opacity: 0, y: -10, scale: 0.94 }, { opacity: 1, y: 0, scale: 1, duration: 0.32 * speed(), ease: "back.out(1.6)" })
        gsap.fromTo(choices, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3 * speed(), stagger: 0.06 * speed(), delay: 0.05 * speed(), ease: "power2.out" })
      } else {
        gsap.to(panel, {
          opacity: 0,
          y: -6,
          scale: 0.97,
          duration: 0.16 * speed(),
          ease: "power2.in",
          onComplete: () => gsap.set(panel, { visibility: "hidden" }),
        })
      }
    }

    button.addEventListener("click", () => set(!open))
    root.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && open) {
        set(false)
        button.focus()
        return
      }
      if (!open || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return
      event.preventDefault()
      event.stopPropagation()
      const at = choices.indexOf(document.activeElement)
      const step = event.key === "ArrowDown" ? 1 : -1
      choices[at === -1 ? 0 : (at + step + choices.length) % choices.length].focus()
    })
    root.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !root.contains(event.relatedTarget)) set(false)
    })
    choices.forEach((choice) =>
      choice.addEventListener("click", () => {
        set(false)
        if (choice.hasAttribute("data-waitlist")) window.dispatchEvent(new CustomEvent("azaman:waitlist", { detail: choice.dataset.store }))
      })
    )
    return { root, set }
  }
}
