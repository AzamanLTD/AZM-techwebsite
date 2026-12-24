export default class Component {
  constructor({ element, elements }) {
    this.listeners = {}
    this.element = document.querySelector(element)
    this.elements = {}

    this.storeComponentAssets(this.elements, { ...elements })
    this.addEventListeners()
  }

  addEventListener(type, listener) {
    ;(this.listeners[type] = this.listeners[type] || []).push(listener)
  }

  dispatchEvent(event) {
    ;(this.listeners[event.type] || []).forEach((listener) => listener(event))
  }

  storeComponentAssets(collection, entries) {
    Object.entries(entries).forEach(([key, value]) => {
      if (value instanceof HTMLElement || value instanceof NodeList || Array.isArray(value)) {
        collection[key] = value
      } else {
        collection[key] = document.querySelectorAll(value)
        if (collection[key].length === 0) collection[key] = null
        else if (collection[key].length === 1) collection[key] = document.querySelector(value)
      }
    })
  }

  addEventListeners() {}
}
