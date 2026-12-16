import gsap from "gsap/dist/gsap"
import Component from "classes/Component"
import * as lock from "../animations/@lockclick"
const rive = require("@rive-app/canvas")

export default class Lock extends Component {
  constructor() {
    super({
      element: ".home__lock__button",
      elements: {
        cards: ".card svg",
        images: ".card__lock svg",
        cardMobile: ".home__lock__cards svg",
        imagesMobile: ".home__locked__cards svg",
      },
    })
    this.animate = true
    this.locked = false
    this.rive = null
    this.riveReady = false
    window.__Lock = this
    this.reCalculate()
    this.observeRive()
  }

  observeRive() {
    const canvas = document.getElementById("rive")
    const section = canvas?.closest(".home__lock")
    if (!canvas || !section) return

    this.riveObserver = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return
        this.riveObserver.disconnect()
        this.initRive(canvas)
      },
      { rootMargin: "240px" }
    )
    this.riveObserver.observe(section)
  }

  initRive(canvas) {
    if (this.rive) return

    this.rive = new rive.Rive({
      src: "lock.riv",
      layout: new rive.Layout({
        fit: rive.Fit.Contain,
        alignment: rive.Alignment.Center,
      }),
      canvas,
      autoplay: true,
      stateMachines: "tl",
      onLoad: () => {
        const stateMachineInputs = this.rive.stateMachineInputs("tl")
        window.lockCard = stateMachineInputs[0]
        lockCard.value = false
        this.riveReady = true
        if (this.pendingClick) {
          this.pendingClick = false
          this.onClick()
        }
      },
    })
  }

  reCalculate() {
    this.isMobile = innerWidth < 768
  }

  onClick() {
    if (this.animate === false) return

    if (!this.riveReady) {
      const canvas = document.getElementById("rive")
      if (canvas) {
        this.pendingClick = true
        this.initRive(canvas)
      }
      return
    }

    this.animate = false
    const card = Card.current
    const cards = this.elements.cards
    const images = this.elements.images
    const cardMobile = this.elements.cardMobile
    const imagesMobile = this.elements.imagesMobile
    if (this.locked === true) {
      this.isMobile
        ? lock.hideMobile(card, cards, images, cardMobile, imagesMobile)
        : lock.hide(card, cards, images, cardMobile, imagesMobile)
      this.locked = false
      this.element.innerText = "Lock Card"
    } else {
      this.isMobile
        ? lock.showMobile(card, cards, images, cardMobile, imagesMobile)
        : lock.show(card, cards, images, cardMobile, imagesMobile)
      this.locked = true
      this.element.innerText = "Unlock Card"
    }
    gsap.delayedCall(0.5, () => {
      this.animate = true
    })
  }

  addEventListeners() {
    this.element.onclick = () => this.onClick()
  }
}
