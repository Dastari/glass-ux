import type { ReactNode } from "react"
import { IconChevronDown } from "../../icons/generated/icons.js"
import { useMessages } from "../../lib/i18n/use-messages.js"
import { Button, ButtonGroup, type ButtonProps } from "../button/index.js"
import { Menu, type MenuPopupProps } from "../menu/index.js"
import { splitButtonMessages, type SplitButtonMessages } from "./messages.js"

export interface SplitButtonProps extends Omit<ButtonProps, "iconEnd" | "shape" | "block" | "className"> {
  /**
   * The menu's contents: `Menu.Item`, `Menu.CheckboxItem`, `Menu.RadioGroup`, `Menu.Separator`,
   * `Menu.Group` and `Menu.Submenu`. List alternatives to the main action, not the main action again.
   */
  menu: ReactNode
  /**
   * Accessible name (and tooltip) of the menu half. Defaults to "More options for {label}"
   * when `children` is text, otherwise "More options".
   */
  menuLabel?: string
  /** Alignment of the menu against the menu half. Defaults to `end`, so it opens under the chevron. */
  menuAlign?: MenuPopupProps["align"]
  /** Preferred side of the menu. Defaults to `bottom`. */
  menuSide?: MenuPopupProps["side"]
  /** Disable only the menu half; the main action stays available. */
  menuDisabled?: boolean
  /** Controlled open state of the menu. */
  open?: boolean
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** Class name for the joined group. */
  className?: string
  /** Class name for the main button. */
  buttonClassName?: string
  /** Override built-in wording. */
  labels?: Partial<SplitButtonMessages>
  /** Locale for built-in wording. */
  locale?: string
}

/**
 * A main action joined to a menu of alternatives: Send ▾ (Send later), Delete ▾ (Keep anyway),
 * Merge ▾ (Squash, Rebase). The left half runs the action; the chevron opens the menu.
 *
 * Both halves share `variant`, `size` and `disabled`. `status`, `icon`, `onClick` and the other
 * button props apply to the main half. Use a plain `Menu.Trigger` button when there is no main
 * action, only a menu.
 */
export function SplitButton({
  menu,
  menuLabel,
  menuAlign = "end",
  menuSide,
  menuDisabled = false,
  open,
  defaultOpen,
  onOpenChange,
  className,
  buttonClassName,
  labels,
  locale,
  variant = "secondary",
  size = "md",
  disabled,
  disabledReason,
  children,
  ...rest
}: SplitButtonProps) {
  const t = useMessages(splitButtonMessages, { labels, locale })
  const name = menuLabel ?? (typeof children === "string" || typeof children === "number" ? t.moreOptions(String(children)) : t.options)
  const allDisabled = Boolean(disabled || disabledReason)

  return (
    <ButtonGroup attached className={className} data-split="">
      <Button
        {...rest}
        variant={variant}
        size={size}
        disabled={disabled}
        disabledReason={disabledReason}
        className={buttonClassName}
      >
        {children}
      </Button>
      <Menu.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange ? (next) => onOpenChange(next) : undefined}>
        <Menu.Trigger
          disabled={allDisabled || menuDisabled}
          render={<Button variant={variant} size={size} icon={<IconChevronDown />} aria-label={name} className="fa-split-menu" />}
        />
        <Menu.Popup align={menuAlign} side={menuSide}>
          {menu}
        </Menu.Popup>
      </Menu.Root>
    </ButtonGroup>
  )
}
