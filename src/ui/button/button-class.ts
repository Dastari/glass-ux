import type { ButtonVariant } from "./button.js"

/** Internal: a button's classes, shared by Button and ButtonLink. The glass variant is glass-chrome itself, so it matches the TabBar in every material. */
export const buttonClass = (variant: ButtonVariant) =>
  variant === "glass" ? "fa-btn fa-pressable fa-lit glass-chrome" : "fa-btn fa-pressable fa-lit"
