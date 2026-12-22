# ListGroup

An inset grouped list for a record's details, settings and links onward: rows on one rounded
surface, hairlines that start at each row's text, and presses that run edge to edge. It is a
list named by its header. Place it on the canvas, not inside a Panel.

`import { ListGroup } from "glass-ux/list-row"`

[Live examples](https://dastari.github.io/glass-ux/components/list-group)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | no | — | The rows, one list item each: `ListRow`, `SettingRow` and `FactList variant="rows"`, in any mix. Fragments and arrays are read through, so mapped and conditional rows work. |
| footer | `ReactNode` | See type | no | — | A note about the group, below it. It describes the list to assistive technology. |
| header | `ReactNode` | See type | no | — | Names the group, above it. Without one, pass `aria-label`. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
