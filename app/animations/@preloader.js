import gsap from "gsap/dist/gsap"
import Flip from "gsap/dist/Flip"
import SplitType from "split-type"

gsap.registerPlugin(Flip)

export default function preloaded(loader, logo, destroy, onReady) {
  gsap.fromTo(
    loader,
    { clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" },
    {
      clipPath: "polygon(100% 0, 100% 0, 100% 100%, 100% 100%)",
      duration: 0.4,
      ease: "power2",
      delay: 0.25,
      onComplete: () => {
        const state = Flip.getState(logo)
        logo.classList.add("leave")
        Flip.from(state, {
          duration: 0.75,
          ease: "power1.inOut",
          absolute: true,
          onComplete: () => {
            gsap.set(logo, { clearProps: "transform,width,height" })
            destroy()
          },
        })
        gsap.to(".home__hero__navDrop", {
          width: "30.1rem",
          delay: 0.75,
          onComplete: () =>
            gsap.to(".home__hero__navDrop", {
              color: "#1D1D1D",
            }),
        })
        new SplitType(".home__text__heading")
        gsap.fromTo(
          ".home__text__heading .char",
          {
            yPercent: 100,
            clipPath: "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)",
          },
          {
            yPercent: 0,
            clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
            delay: 0.35,
            ease: "back.out(1.4)",
            stagger: { amount: 0.5 },
          }
        )
        gsap.fromTo(
          ".home__text__body",
          {
            opacity: 0,
          },
          { opacity: 1, delay: 0.65 }
        )
        gsap.from(".home__hero__cards figure, #card", {
          opacity: 0,
          y: innerWidth < 768 ? "1rem" : "8rem",
          rotate: innerWidth < 768 ? "" : Math.PI * (Math.random() - 0.5),
          opacity: innerWidth < 768 ? 0.3 : 0.8,
          delay: 0.35,
          duration: innerWidth < 768 ? 1.2 : 0.75,
          ease: "power2",
          stagger: { amount: 0.2 },
          onComplete: () => {
            window.preloaded = true
            document.querySelectorAll(".home__hero__cards figure").forEach((el) => el.classList.add("leave"))
            onReady?.()
          },
        })
      },
    }
  )
}
