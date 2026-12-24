import gsap from "gsap/dist/gsap"
import Component from "classes/Component"
import * as lock from "../animations/@lockclick"

export default class Lock extends Component {
  constructor() {
    super({
      element: ".home__lock__button",
      elements: {
        images: ".card__lock svg:nth-of-type(1), .home__locked__cards svg:nth-of-type(1)",
      },
    })
    this.busy = false
    this.locked = false
  }

  onClick() {
    if (this.busy) return
    this.busy = true
    this.locked = !this.locked
    this.locked ? lock.show(this.elements.images) : lock.hide(this.elements.images)
    this.element.innerText = this.locked ? "Unlock Card" : "Lock Card"
    this.element.setAttribute("aria-pressed", String(this.locked))
    gsap.delayedCall(0.5, () => {
      this.busy = false
    })
  }

  addEventListeners() {
    if (this.element) this.element.onclick = () => this.onClick()
  }
}
