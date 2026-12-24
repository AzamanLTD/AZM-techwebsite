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
]
preloadables.images = [...preloadables.critical, ...preloadables.deferred]
preloadables.videos = []
preloadables.textures = {}
preloadables.exports = {}

module.exports = preloadables
