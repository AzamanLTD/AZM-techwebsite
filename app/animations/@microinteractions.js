import gsap from "gsap/dist/gsap"

// The cape moves in the wind. A laptop bends the drawing itself; a phone sways
// it, which costs far less battery.
export function capeFlap(phone) {
  if (phone) {
    return gsap.fromTo(
      ".layer__super svg, .home__super__illustration > svg",
      { skewX: -1.6, scaleX: 0.985 },
      { skewX: 1.6, scaleX: 1.015, transformOrigin: "50% 0%", duration: 1.9, repeat: -1, yoyo: true, ease: "sine.inOut", paused: true }
    )
  }
  return gsap.to("feTurbulence", {
    duration: 3,
    repeat: -1,
    yoyo: true,
    ease: "none",
    paused: true,
    attr: {
      baseFrequency: 0.005,
    },
  })
}

// Whose turn it is goes round the group.
export function susuTurns() {
  const faces = gsap.utils.toArray(".super__face")
  let at = 0
  const mark = () => {
    faces.forEach((face, i) => face.classList.toggle("is-turn", i === at))
    at = (at + 1) % faces.length
  }
  mark()
  return gsap.timeline({ paused: true, repeat: -1 }).call(mark, null, 1.8).to({}, { duration: 0.001 })
}
