import gsap from "gsap/dist/gsap"

// The five kinds of place in Azaman. The shop front changes from one to the
// next: its sign, its awning and the four things around it.
export const PLACES = [
  { sign: "Eat", goods: ["hamburger", "cup", "rice", "chicken"], awning: ["#E4483A", "#FBEEE5", "#DCCABE"] },
  { sign: "Shop", goods: ["handbag", "running_shoe", "t-shirt", "watch"], awning: ["#6B4DE6", "#F1EDFF", "#CFC6F2"] },
  { sign: "Stay", goods: ["bed", "hotel", "luggage", "key"], awning: ["#1F9C90", "#E6F6F3", "#BBDDD7"] },
  { sign: "Ride", goods: ["car", "bus", "map", "scooter"], awning: ["#2E9E57", "#E9F7ED", "#BFDFC9"] },
  { sign: "Fuel", goods: ["fuel", "drum", "suv", "receipt"], awning: ["#F2B01E", "#2B2B2B", "#141414"] },
]

const HOLD = 2.4

export default function switchMall() {
  const tiles = gsap.utils.toArray(".layer__mall__tile")
  const sign = document.querySelector(".layer__mall__sign")
  let place = 0
  let turn = null
  let playing = false

  // Each tile holds all five of its pictures, ready to show. A tile changes
  // picture at the moment it stands edge-on, so nobody sees it happen.
  const faces = tiles.map((tile, i) => [
    tile.querySelector("img"),
    ...PLACES.slice(1).map(({ goods }) => {
      const image = new Image()
      image.alt = ""
      image.decoding = "sync"
      image.src = `images/app/${goods[i]}.webp`
      return tile.appendChild(image)
    }),
  ])
  const ready = PLACES.map((_, index) =>
    Promise.all(faces.map((face) => face[index].decode?.().catch(() => {})))
  )

  const face = (tile, index) => faces[tile].forEach((image, i) => image.classList.toggle("is-shown", i === index))
  const awning = ({ awning: [topB, topW, bottomW] }) => ({ "--topB": topB, "--topW": topW, "--bottomW": bottomW })

  // Whatever was half turned stands straight again.
  const settle = () => {
    sign.textContent = PLACES[place].sign
    gsap.set(sign, { yPercent: 0, opacity: 1 })
    gsap.set(".layer", awning(PLACES[place]))
    gsap.set(tiles, { rotateY: 0, transformPerspective: 700 })
    tiles.forEach((_, i) => face(i, place))
  }

  const next = async () => {
    const to = (place + 1) % PLACES.length
    await ready[to]
    if (!playing || turn) return

    turn = gsap.timeline({
      delay: HOLD,
      onComplete: () => {
        turn = null
        next()
      },
    })
    turn
      .to(sign, { yPercent: -110, opacity: 0, duration: 0.3, ease: "power2.in" }, 0)
      .to(".layer", { ...awning(PLACES[to]), duration: 0.6, ease: "power2.inOut" }, 0)
      .call(() => (sign.textContent = PLACES[to].sign), null, 0.31)
      .fromTo(sign, { yPercent: 110 }, { yPercent: 0, opacity: 1, duration: 0.4, ease: "power3.out", immediateRender: false }, 0.32)
    tiles.forEach((tile, i) => {
      const at = i * 0.09
      turn
        .to(tile, { rotateY: 90, duration: 0.26, ease: "power2.in" }, at)
        .call(() => face(i, to), null, at + 0.26)
        .fromTo(tile, { rotateY: -90 }, { rotateY: 0, duration: 0.55, ease: "back.out(1.6)", immediateRender: false }, at + 0.261)
    })
    turn.call(() => (place = to), null, 0.6)
  }

  settle()
  return {
    play() {
      if (playing) return
      playing = true
      next()
    },
    pause() {
      if (!playing) return
      playing = false
      turn?.kill()
      turn = null
      settle()
    },
  }
}
