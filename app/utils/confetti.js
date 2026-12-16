const colors = [
  "#1A74E8",
  "#17C9FB",
  "#0ED574",
  "#07F076",
  "#FFBC00",
  "#FFDA03",
  "#FF3A44",
  "#F79E1B",
  "#E22652",
  "#BD1B1E",
]

export default function launchMinimalConfetti(x, y) {
  const ratio = devicePixelRatio || 1
  const canvas = document.createElement("canvas")
  canvas.className = "home__waitlist__confetti"
  canvas.width = innerWidth * ratio
  canvas.height = innerHeight * ratio
  canvas.style.width = `${innerWidth}px`
  canvas.style.height = `${innerHeight}px`
  document.body.appendChild(canvas)

  const ctx = canvas.getContext("2d")
  const originX = x * ratio
  const originY = y * ratio
  const particles = Array.from({ length: 24 }, () => {
    const angle = Math.random() * Math.PI * 2
    const speed = (Math.random() * 2.2 + 1.4) * ratio
    return {
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.8 * ratio,
      w: (Math.random() * 2.5 + 1.5) * ratio,
      h: (Math.random() * 5 + 3) * ratio,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.15,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
      decay: 0.014 + Math.random() * 0.01,
    }
  })

  const gravity = 0.07 * ratio
  let frame

  const tick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    let alive = false

    particles.forEach((particle) => {
      if (particle.life <= 0) return
      alive = true
      particle.vy += gravity
      particle.x += particle.vx
      particle.y += particle.vy
      particle.vx *= 0.992
      particle.rot += particle.vr
      particle.life -= particle.decay

      ctx.save()
      ctx.globalAlpha = particle.life * 0.9
      ctx.translate(particle.x, particle.y)
      ctx.rotate(particle.rot)
      ctx.fillStyle = particle.color
      ctx.fillRect(-particle.w / 2, -particle.h / 2, particle.w, particle.h)
      ctx.restore()
    })

    if (alive) frame = requestAnimationFrame(tick)
    else canvas.remove()
  }

  tick()
}
