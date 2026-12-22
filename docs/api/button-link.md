# ButtonLink

A button-styled link with native navigation and open-in-new-tab behaviour.

`import { ButtonLink } from "glass-ux/button-link"`

[Live examples](https://dastari.github.io/glass-ux/components/button-link)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Defines a string value that labels the current element. |
| block | `boolean \| undefined` | false, true | no | false | Stretch to the container width. |
| children | `string \| number \| bigint \| ReactElement<unknown, string \| import("react").JSXElementConstructor<any>> \| Iterable<ReactNode> \| import("react").ReactPortal \| Promise<string \| number \| bigint \| boolean \| import("react").ReactPortal \| ReactElement<unknown, string \| import("react").JSXElementConstructor<any>> \| Iterable<ReactNode> \| null \| undefined> \| undefined` | See type | no | — | The content or component slots rendered inside the component. |
| icon | `ReactNode \| (ReactNode & ReactElement<unknown, string \| import("react").JSXElementConstructor<any>>)` | See type | no | — | Leading icon, automatically sized. |
| iconEnd | `ReactNode` | See type | no | — | Trailing icon, automatically sized. |
| render | `ReactElement<Record<string, unknown>, string \| import("react").JSXElementConstructor<any>> \| undefined` | See type | no | — | Router-owned anchor. Routing props, styles, ref and event handlers are preserved. |
| shape | `"circle" \| "default" \| undefined` | "circle", "default" | no | "default" | `circle` rounds the ends fully: a circle for an icon link, a pill with a label. Default: the control radius. |
| size | `ButtonSize \| undefined` | "xs", "sm", "md", "lg" | no | "md" | Shared control height and insets. Default: md. |
| variant | `ButtonVariant \| undefined` | "success", "warning", "danger", "glass", "primary", "secondary", "ghost", "soft", "danger-soft", "success-soft", "warning-soft" | no | "secondary" | Shared Button appearance. Default: secondary. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLAnchorElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
