import Component from "classes/Component"
import launchMinimalConfetti from "utils/confetti"

const FORMSPREE_ENDPOINT = "https://formspree.io/f/mojokdbr"

export default class Waitlist extends Component {
  constructor() {
    super({
      element: ".home__waitlist__form",
      elements: {
        input: ".home__waitlist__input",
        button: ".home__waitlist__button",
        message: ".home__waitlist__message",
      },
    })
  }

  addEventListeners() {
    if (!this.element) return

    this.element.addEventListener("submit", async (event) => {
      event.preventDefault()

      const email = this.elements.input.value.trim()
      if (!email) return

      this.elements.button.disabled = true

      try {
        const response = await fetch(FORMSPREE_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ email, ...(this.element.dataset.phone && { phone: this.element.dataset.phone }) }),
        })

        if (!response.ok) throw new Error()

        this.elements.input.value = ""
        this.elements.message.textContent = "You're on the list."
        this.elements.message.hidden = false
        this.element.classList.add("is-success")

        const rect = this.element.getBoundingClientRect()
        launchMinimalConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2)
      } catch {
        this.elements.message.textContent = "Something went wrong. Try again."
        this.elements.message.hidden = false
      } finally {
        this.elements.button.disabled = false
      }
    })
  }
}
