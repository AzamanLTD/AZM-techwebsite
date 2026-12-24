const preloadables = {}
preloadables.critical = [
  "images/azaman.webp",
  "images/blue.webp",
  "images/aza.webp",
  "images/azagreen.webp",
]
preloadables.deferred = [
  "images/cape-bg.webp",
  "images/mockup.webp",
]
preloadables.images = [...preloadables.critical, ...preloadables.deferred]
preloadables.videos = []
preloadables.textures = {}
preloadables.exports = {}

module.exports = preloadables
