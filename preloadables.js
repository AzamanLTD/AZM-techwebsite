const preloadables = {}
preloadables.critical = [
  "images/azaman.webp",
  "images/blue.png",
  "images/aza.png",
  "images/azagreen.png",
]
preloadables.deferred = [
  "images/cape-bg.webp",
  "images/mockup.webp",
  "images/mall/nike-logo.webp",
  "images/mall/nike-up.webp",
  "images/mall/nike-left.webp",
  "images/mall/nike-right.webp",
  "images/mall/nike-down.webp",
  "images/mall/ikea-logo.webp",
  "images/mall/ikea-up.webp",
  "images/mall/ikea-left.webp",
  "images/mall/ikea-right.webp",
  "images/mall/ikea-down.webp",
  "images/mall/sephora-logo.webp",
  "images/mall/sephora-up.webp",
  "images/mall/sephora-left.webp",
  "images/mall/sephora-right.webp",
  "images/mall/sephora-down.webp",
]
preloadables.images = [...preloadables.critical, ...preloadables.deferred]
preloadables.videos = []
preloadables.textures = {}
preloadables.exports = {}

module.exports = preloadables
