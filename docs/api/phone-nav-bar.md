# PhoneNavBar

A phone screen's navigation bar: back at the start, actions at the end, and a large title in
the content that gives way to a compact one as it scrolls off. Render it first inside the
screen's scroll container, and give padding to the content after it rather than to the
container, so the bar reaches its edges.

```tsx
<PhoneNavBar title="Orders" back={{ label: "Home", render: <Link to="/" /> }} />
<PhoneNavBar.Actions>
  <Button shape="circle" variant="glass" aria-label="New order" icon={<IconPlus />} />
</PhoneNavBar.Actions>
```

`import { PhoneNavBar } from "glass-ux/shell"`

[Live examples](https://dastari.github.io/glass-ux/components/phone-nav-bar)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| back | `PhoneNavBarBack \| undefined` | See type | no | — | The way back, naming the previous screen. Omit it on a top-level screen. |
| layout | `"auto" \| "phone" \| undefined` | "auto", "phone" | no | "auto" | `auto` shows the bar on phones (below 48rem). `phone` shows it at every width, for a phone-sized pane or preview. |
| title | `string` | See type | yes | — | The screen's title: the large heading, and the compact copy in the bar. |
| titleAs | `"h1" \| "h2" \| undefined` | "h1", "h2" | no | "h1" | The large title's element. Use `h2` for a screen inside a page that already has its `h1`. |
| wideTitle | `boolean \| undefined` | false, true | no | false | Keep the large title from 48rem up, where the bar itself is not shown. Leave it off when a TopBar breadcrumb or an EntityHeader already names the screen there. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |
| ref | `Ref<HTMLDivElement> \| undefined` | See type | no | — | Allows getting a ref to the component instance. Once the component unmounts, React will set `ref.current` to `null` (or call the ref with `null` if you passed a callback ref). |

Also accepts the element’s standard HTML attributes and React DOM events.
