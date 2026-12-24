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

const source = (name) => `images/app/${name}.webp`

export default function switchMall() {
  const goods = gsap.utils.toArray(".layer__mall img")
  const sign = document.querySelector(".layer__mall__sign")
  const timeline = gsap.timeline({ paused: true, repeat: -1 })

  // Pictures are fetched when the shop is first seen, not with the page.
  timeline.eventCallback("onStart", () =>
    PLACES.slice(1).forEach((place) => place.goods.forEach((name) => (new Image().src = source(name))))
  )

  const show = (place) => {
    sign.textContent = place.sign
    goods.forEach((image, i) => (image.src = source(place.goods[i])))
  }

  PLACES.forEach((_, index) => {
    const next = PLACES[(index + 1) % PLACES.length]
    const [topB, topW, bottomW] = next.awning
    timeline
      .to(sign, { yPercent: -120, opacity: 0, duration: 0.4, ease: "power3.in" }, "+=2.6")
      .to(goods, { rotateY: -90, duration: 0.45, ease: "power3.in", stagger: 0.07 }, "<")
      .to(".layer", { "--topB": topB, "--topW": topW, "--bottomW": bottomW, duration: 0.5, ease: "power3.inOut" }, "<0.2")
      .call(show, [next])
      .set(sign, { yPercent: 120 })
      .to(goods, { rotateY: 0, duration: 0.6, ease: "back.out(1.7)", stagger: 0.07 })
      .to(sign, { yPercent: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, "<0.1")
  })
  return timeline
}
