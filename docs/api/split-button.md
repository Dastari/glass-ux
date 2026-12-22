# SplitButton

A main action joined to a menu of alternatives: Send ▾ (Send later), Delete ▾ (Keep anyway),
Merge ▾ (Squash, Rebase). The left half runs the action; the chevron opens the menu.

Both halves share `variant`, `size` and `disabled`. `status`, `icon`, `onClick` and the other
button props apply to the main half. Use a plain `Menu.Trigger` button when there is no main
action, only a menu.

`import { SplitButton } from "glass-ux/split-button"`

[Live examples](https://dastari.github.io/glass-ux/components/split-button)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| buttonClassName | `string \| undefined` | See type | no | — | Class name for the main button. |
| className | `string \| undefined` | See type | no | — | Class name for the joined group. |
| defaultOpen | `boolean \| undefined` | false, true | no | — | Initial open state when uncontrolled. |
| disabledReason | `string \| undefined` | See type | no | — | Why the button is disabled (R12.3). Keeps the button focusable (aria-disabled) so the reason is reachable by hover, focus and screen readers. |
| errorLabel | `ReactNode` | See type | no | — | Label shown after a failed action. Use onError to explain the failure. |
| icon | `ReactNode` | See type | no | — | Leading icon. Pass an icon element without a size; the button sizes it. |
| labels | `Partial<{ moreOptions: (action: string) => string; options: string; }> \| undefined` | See type | no | — | Override built-in wording. |
| locale | `string \| undefined` | See type | no | — | Locale for built-in wording. |
| menu | `ReactNode` | See type | yes | — | The menu's contents: `Menu.Item`, `Menu.CheckboxItem`, `Menu.RadioGroup`, `Menu.Separator`, `Menu.Group` and `Menu.Submenu`. List alternatives to the main action, not the main action again. |
| menuAlign | `import("@base-ui/react/internals/useAnchorPositioning").Align \| undefined` | "center", "start", "end" | no | "end" | Alignment of the menu against the menu half. Defaults to `end`, so it opens under the chevron. |
| menuDisabled | `boolean \| undefined` | false, true | no | false | Disable only the menu half; the main action stays available. |
| menuLabel | `string \| undefined` | See type | no | — | Accessible name (and tooltip) of the menu half. Defaults to "More options for {label}" when `children` is text, otherwise "More options". |
| menuSide | `import("@base-ui/react/internals/useAnchorPositioning").Side \| undefined` | "top", "bottom", "left", "right", "inline-end", "inline-start" | no | — | Preferred side of the menu. Defaults to `bottom`. |
| onOpenChange | `((open: boolean) => void) \| undefined` | See type | no | — | Called when the menu opens or closes. |
| open | `boolean \| undefined` | false, true | no | — | Controlled open state of the menu. |
| pendingLabel | `ReactNode` | See type | no | — | Label shown while the asynchronous action runs. Its width is reserved with the other feedback labels. |
| shortcut | `string \| undefined` | See type | no | — | Keyboard shortcut shown in the tooltip, e.g. "mod+k". |
| size | `ButtonSize \| undefined` | "xs", "sm", "md", "lg" | no | "md" | The token-based size. Touch targets adapt to coarse pointers independently of the selected density. |
| status | `ButtonStatus \| undefined` | "success", "idle", "pending", "error" | no | — | Opt in to in-place feedback. The button reserves the width of its widest face, so moving between idle → pending → success/error never moves anything around it. |
| statusAnnouncement | `false \| { success?: ReactNode; error?: ReactNode; } \| undefined` | See type | no | — | Polite screen-reader announcement made when `status` settles from `pending` to `success` or `error`. Defaults to `successLabel`/`errorLabel`, then "Done"/"Failed". Pass `false` when the host announces the outcome itself. While `status` is set the visually hidden live region stays mounted beside the button and adds no geometry. |
| successLabel | `ReactNode` | See type | no | — | Label shown after a successful action before returning to the resting state. |
| tooltip | `ReactNode` | See type | no | — | Tooltip content. Icon-only buttons always get a tooltip (R20.7): this prop overrides the default, which is the button's aria-label. Pass `false` only when a visible label sits right next to the button. |
| variant | `ButtonVariant \| undefined` | "success", "warning", "danger", "glass", "primary", "secondary", "ghost", "soft", "danger-soft", "success-soft", "warning-soft" | no | "secondary" | The named visual variant. It is rendered as a data attribute and styled through shared tokens. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | no | — | The content or component slots rendered inside the component. |
| disabled | `boolean \| undefined` | false, true | no | — | Disables interaction while retaining the component’s disabled appearance. |
| focusableWhenDisabled | `boolean \| undefined` | false, true | no | — | Whether the button should be focusable when disabled. |
| name | `string \| undefined` | See type | no | — | The component’s name or native form field name, as specified by its value type. |
| nativeButton | `boolean \| undefined` | false, true | no | — | Whether the component renders a native `<button>` element when replacing it via the `render` prop. Set to `false` if the rendered element is not a button (for example, `<div>`). |
| ref | `Ref<HTMLElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |
| render | `React.ReactElement<unknown, string \| React.JSXElementConstructor<any>> \| ComponentRenderFn<HTMLProps, import("@base-ui/react").ButtonState> \| undefined` | See type | no | — | Allows you to replace the component's HTML element with a different tag, or compose it with another component.  Accepts a `ReactElement` or a function that returns the element to render. |
| style | `React.CSSProperties \| ((state: import("@base-ui/react").ButtonState) => React.CSSProperties \| undefined) \| undefined` | See type | no | — | Style applied to the element, or a function that returns a style object based on the component's state. |
| value | `string \| number \| readonly string[] \| undefined` | See type | no | — | The controlled value. Keep it in application state and update it in the change callback. |

Also accepts the element’s standard HTML attributes and React DOM events.
