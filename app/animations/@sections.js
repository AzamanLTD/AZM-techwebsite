import gsap from "gsap/dist/gsap"

// What each section does when the card arrives. `wait` is how long the card
// needs to land; `loops` are the parts that keep moving while it is in view.
export default function createSections({ phone, loops }) {
  const wait = phone ? 0.05 : 1
  const timeline = () => gsap.timeline({ paused: true })

  const text = (name) => {
    const tl = timeline()
    // A laptop brings the words in by moving the page. A phone moves less, so
    // they rise into place.
    if (phone) {
      tl.fromTo(
        `[data-section="${name}"] > h2, [data-section="${name}"] > p, [data-section="${name}"] > button, [data-section="${name}"] > .home__download`,
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.08, ease: "power3.out" },
        0
      )
    }
    return tl
  }

  return {
    hero: timeline(),

    mall: text("mall")
      .fromTo(".home__mall__illustration svg:nth-of-type(1)", { opacity: 0, scaleY: 0.85 }, { opacity: phone ? 0 : 1, scaleY: 1, duration: 0.5 }, wait + 0.1)
      .fromTo(".layer__mall > svg", { opacity: 0, scaleY: 0.2, transformOrigin: "50% 0%" }, { opacity: 1, scaleY: 1, duration: 0.55, ease: "back.out(2)" }, wait + 0.2)
      .fromTo(".layer__mall__sign", { opacity: 0, yPercent: 60 }, { opacity: 1, yPercent: 0, duration: 0.4 }, wait + 0.35)
      .fromTo(
        ".layer__mall img",
        { opacity: 0, scale: 0.4, rotateY: 0 },
        { opacity: 1, scale: 1, duration: 0.55, stagger: 0.09, ease: "back.out(1.9)", onComplete: () => loops.mall?.play() },
        wait + 0.35
      ),

    chat: text("chat")
      .fromTo(
        ".chat__row",
        { opacity: 0, scale: 0.6, y: 26 },
        { opacity: 1, scale: 1, y: 0, duration: 0.5, stagger: 0.32, ease: "back.out(1.7)" },
        wait
      )
      .fromTo(".chat__heart", { scale: 0 }, { scale: 1, duration: 0.45, ease: "back.out(3)" }, wait + 1.1),

    split: text("split")
      .fromTo(
        ".split__share",
        { xPercent: 0, rotate: 0, y: 0 },
        {
          xPercent: (i) => (i - 1.5) * 13,
          rotate: (i) => (i - 1.5) * 3.2,
          y: (i) => (Math.abs(i - 1.5) > 1 ? "0.8rem" : 0),
          duration: 0.75,
          ease: "back.out(1.5)",
        },
        wait + (phone ? 0.15 : 0.35)
      )
      .fromTo(
        ".split__person",
        { opacity: 0, scale: 0.3, yPercent: 60 },
        { opacity: 1, scale: 1, yPercent: 0, duration: 0.5, stagger: 0.1, ease: "back.out(2)" },
        "<0.25"
      )
      .fromTo(".split__tick", { scale: 0 }, { scale: 1, duration: 0.4, stagger: 0.35, ease: "back.out(3)" }, ">0.1"),

    super: text("super")
      .fromTo(".layer__super, .home__super__illustration > svg", { scaleY: phone ? 0.55 : 1, transformOrigin: "50% 0%" }, { scaleY: 1, duration: 0.7, ease: "back.out(1.6)" }, wait * 0.5)
      .fromTo(
        ".super__ring",
        { rotate: 230 },
        { rotate: 0, duration: 1, ease: "power3.inOut", onComplete: () => [loops.cape, loops.susu].forEach((loop) => loop?.play()) },
        wait * 0.85
      )
      .fromTo(".super__face", { rotate: -230 }, { rotate: 0, duration: 1, ease: "power3.inOut" }, "<")
      .fromTo(".super__face", { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.15 }, "<"),

    lock: text("lock"),

    footer: text("footer"),
  }
}
