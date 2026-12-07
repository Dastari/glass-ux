# TypingIndicator

Animated three-dot glass bubble indicating one or more people are composing a reply.
Honours reduced motion and `data-motion="still"`.

`import { TypingIndicator } from "glass-ux/messaging"`

[Live examples](https://dastari.github.io/glass-ux/components/typing-indicator)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| label | `string \| undefined` | See type | no | — | Optional custom status label overriding the localized default. |
| participants | `readonly MessagingParticipant[] \| undefined` | See type | no | [] | People currently typing. When empty, nothing renders unless `showWhenEmpty` is true. |
| showWhenEmpty | `boolean \| undefined` | false, true | no | false | Render the bare 3-dot bubble even when `participants` is empty. Default false. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
