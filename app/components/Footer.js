import gsap from "gsap/dist/gsap"
import Component from "classes/Component"
import shareHover from "animations/@shareHover"

export default class Footer extends Component {
  constructor() {
    super({
      element: ".home__footer",
      elements: {
        clock: ".home__footer__time",
        footerLinks: "a.home__footer__share, a.home__footer__terms",
      },
    })
    this.animate = true
  }

  update() {
    if (this.animate === false) return
    this.animate = false
    this.elements.clock.innerText = new Date().toLocaleString("en-US", { hour: "numeric", minute: "numeric", hour12: false })
    gsap.delayedCall(5, () => {
      this.animate = true
    })
  }

  addEventListeners() {
    const links = this.elements.footerLinks

    if (!links) return

    ;(links.length !== undefined ? links : [links]).forEach((link) => {
      const line = link.querySelector(".home__footer__line")
      const hoverAnimation = shareHover(line)

      link.onmouseenter = () => hoverAnimation.play()
      link.onmouseleave = () => hoverAnimation.reverse()
    })
  }
}
