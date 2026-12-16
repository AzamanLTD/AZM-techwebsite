import gsap from "gsap/dist/gsap"
import Component from "classes/Component"
import preloaded from "animations/@preloader"

export default class Preloader extends Component {
  constructor() {
    super({
      element: ".preloader",
      elements: {
        loader: ".preloader__loader",
        logo: ".preloader figure",
      },
    })
    this.length = 0
    this.limit = 100
    this.assets = preloadables
    this.total =
      this.assets.critical.length +
      Object.values(this.assets.textures).length +
      Object.values(this.assets.exports).length
    this.create()
  }

  create() {
    this.assets.critical.forEach((src) => this.loadImage(src, true))
    this.assets.deferred.forEach((src) => this.loadImage(src, false))
  }

  loadImage(src, blocking) {
    const image = new Image()
    image.onload = () => blocking && this.onAssetLoaded()
    image.onerror = () => blocking && this.onAssetLoaded()
    image.src = src
  }

  onAssetLoaded() {
    this.length += 1
    const percentage = Math.round((this.length / this.total) * this.limit)
    gsap.to(this.elements.loader, {
      scaleX: percentage / 100,
      duration: 0.25,
      ease: "power2",
      overwrite: true,
    })
    if (percentage === this.limit) this.onCompleted()
  }

  onCompleted() {
    preloaded(this.elements.loader, this.elements.logo, this.destroy.bind(this), () => {
      this.dispatchEvent({ type: "preloaded" })
    })
  }

  destroy() {
    this.element.parentElement.removeChild(this.element)
  }
}
