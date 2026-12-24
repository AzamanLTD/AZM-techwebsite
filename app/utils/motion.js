// People who ask their device for less motion get the same page, standing still.
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches

export const isPhone = () => innerWidth < 768
