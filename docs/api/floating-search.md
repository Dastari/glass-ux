# FloatingSearch

A search that rests as one round button and opens into a field: beside the phone tab bar in
`TabBar.Dock`, or in any positioned box, whose width it opens across from its bottom edge.

The round button is the input itself, so one tap focuses it and brings up the keyboard. Open,
it stays above the on-screen keyboard. It stays open while it holds a query, with its Clear
button, and rests when it is left empty. Escape clears a query, then closes the empty field.
Value, naming and events are SearchField's; the text is at least 16px, so iOS does not zoom.

```tsx
<TabBar.Dock>
  <TabBar.Root aria-label="Main">…</TabBar.Root>
  <FloatingSearch aria-label="Search orders" value={query} onValueChange={setQuery} />
</TabBar.Dock>
```

`import { FloatingSearch } from "glass-ux/input"`

[Live examples](https://dastari.github.io/glass-ux/components/floating-search)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Accessible name when no visible label is present. |
| className | `string \| undefined` | See type | no | — | Layout only (width, grid placement). Applied to the control box. |
| invalid | `boolean \| undefined` | false, true | no | — | Invalid outside a Field (inside a Field, set `error` on the Field instead). |
| onClear | `(() => void) \| undefined` | See type | no | — | Called after the clear button or Escape empties the field. |
| onExpandedChange | `((expanded: boolean) => void) \| undefined` | See type | no | — | Called when the field opens (focus, or a query arriving) and when it rests as a button again. |
| ref | `Ref<HTMLInputElement> \| undefined` | See type | no | — | Receives the underlying element for focus or measurement. React 19 accepts ref as a normal prop. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | no | — | The content or component slots rendered inside the component. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The default value of the input. Use when uncontrolled. |
| disabled | `boolean \| undefined` | false, true | no | — | Disables interaction while retaining the component’s disabled appearance. |
| name | `string \| undefined` | See type | no | — | The component’s name or native form field name, as specified by its value type. |
| onValueChange | `((value: string, eventDetails: Input.ChangeEventDetails) => void) \| undefined` | See type | no | — | Callback fired when the `value` changes. Use when controlled. |
| placeholder | `string \| undefined` | See type | no | — | The prompt shown while the value is empty. It does not replace the field’s label. |
| readOnly | `boolean \| undefined` | false, true | no | — | Displays the current value without allowing edits. |
| required | `boolean \| undefined` | false, true | no | — | Marks the field as required; pair it with the corresponding schema validation. |
| style | `React.CSSProperties \| ((state: import("@base-ui/react").InputState) => React.CSSProperties \| undefined) \| undefined` | See type | no | — | Style applied to the element, or a function that returns a style object based on the component's state. |
| value | `string \| number \| readonly string[] \| undefined` | See type | no | — | The value of the input. Use when controlled. |

Also accepts the element’s standard HTML attributes and React DOM events.
