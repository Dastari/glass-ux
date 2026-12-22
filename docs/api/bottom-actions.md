# BottomActions

A phone screen's main action, floating above the end of its scroll container, and an ordinary
row of buttons on wider screens. Render it last in the scroll container's content. On a
phone it clears the safe areas, the TabBar and the on-screen keyboard, and focused fields
scroll clear of it.

```tsx
<BottomActions
  primary={<Button variant="primary" disabledReason={ready ? undefined : "Choose a driver first"}>Start delivery</Button>}
  secondary={<Button>Reassign</Button>}
/>
```

`import { BottomActions } from "glass-ux/shell"`

[Live examples](https://dastari.github.io/glass-ux/components/bottom-actions)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| layout | `"auto" \| "phone" \| undefined` | "auto", "phone" | no | "auto" | `auto` floats the bar on phones (below 48rem) and places it inline on wider screens. `phone` floats it at every width, for a phone-sized pane or preview. |
| primary | `ReactNode` | See type | yes | — | The screen's one main action, normally a primary Button. |
| reason | `ReactNode` | See type | no | — | Why the primary action is unavailable, shown above the buttons on phones and beside them on wider screens. By default it is the primary Button's own `disabledReason`, which assistive technology already reads with the button. Pass it here when `primary` is a component of your own, or `null` to leave it out. |
| secondary | `ReactNode` | See type | no | — | One or two supporting controls, before the primary action. |
| tabBar | `"replace" \| "above" \| undefined` | "replace", "above" | no | "above" | How it shares a phone with the AppShell's or AppFrame's `tabBar`. `above` sits over the TabBar. `replace` hides the TabBar while these actions are mounted, for a step in a task where changing section is not the next thing to do. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
