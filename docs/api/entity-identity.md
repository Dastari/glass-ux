# EntityIdentity

Present a host-defined entity with its glyph or avatar, readable name and supporting metadata.

`import { EntityIdentity } from "glass-ux/entity"`

[Live examples](https://dastari.github.io/glass-ux/components/entity-identity)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| actions | `ActionSet<T> \| undefined` | See type | no | — | The entity's actions (R12): ActionBar in the header, ⋯ in compact and row, right-click everywhere. |
| avatar | `ReactNode` | See type | no | — | An unframed avatar element (such as `ContextAvatar`) rendered in the icon slot across every tier without `.fa-tile-icon`'s border or fill frame. Beats `image` and `icon`; beaten by `portrait`. |
| count | `EntityCount \| undefined` | See type | no | — | Item count shown by the component. |
| facts | `ReactNode \| readonly string[]` | See type | no | — | Data only (R2.2): model · firmware · IP. An array joins with " · ". |
| fill | `boolean \| undefined` | false, true | no | — | `auto` only: the identity fills a box with a definite height, so height takes part. |
| heading | `EntityHeading \| undefined` | "h1", "h2", "h3", "h4", "p" | no | — | Header and compact title element. Default: h1 for the header, h2 for compact. |
| href | `string \| undefined` | See type | no | — | Where the identity opens. Click and Enter follow it; `onOpen` intercepts plain clicks. |
| icon | `ReactNode` | See type | no | — | The glyph (an icon without a size). Rows and chips always draw the glyph. |
| image | `ReactNode` | See type | no | — | An illustration or image (`<img alt="">`) for the header, compact and icon tiers. |
| kind | `string \| undefined` | See type | no | — | Singular noun for accessible names: "Printer" → "Printer HP-LJ-M480, Printing". |
| maxActions | `number \| undefined` | See type | no | — | Most header buttons (ActionBar maxButtons). |
| metric | `ReactNode` | See type | no | — | One live value for the header (a Metric). Its box is reserved, so updates never shift. |
| name | `string` | See type | yes | — | The entity's name: accessible names, tooltips, menus ("Actions for NST-C106"). |
| onOpen | `(() => void) \| undefined` | See type | no | — | Called with no arguments when the person opens the identity. With `href`, it intercepts plain left clicks (modified clicks follow the link); without it, the title or row becomes a button. |
| onRemove | `(() => void) \| undefined` | See type | no | — | Chip only: adds a ✕ that removes it. It keeps its link, `onOpen`, actions and preview; the ✕ opens none of them. |
| portrait | `EntityPortrait \| undefined` | See type | no | — | A person in the icon slot at every tier, with the glyph as a corner mark. Beats `image`. |
| preview | `boolean \| undefined` | false, true | no | — | Chip only: open the preview card on hover and focus (default true). |
| secondary | `ReactNode` | See type | no | — | A row's second line. Defaults to the facts. |
| size | `EntitySize \| undefined` | "inline", "sm", "md", "lg" | no | — | Chip and row. Chip: `inline` (default) sits in a prose line box (20px), `sm` suits rows and the composer (24px). Row: `sm` (default) draws a 20px glyph or portrait beside the name and second line; `md` a 32px one, and `lg` a 40px one with larger text, for lane headings and people lists with photos. A tier draws a size it lacks as its `sm`. |
| slots | `EntitySlots \| undefined` | See type | no | — | Overrides for named content slots. |
| state | `EntityState \| undefined` | See type | no | — | Controlled view state, including loading, empty and error states. |
| tabs | `ReactNode` | See type | no | — | L2 tabs, header only. |
| tags | `readonly (string \| EntityTag)[] \| undefined` | See type | no | — | Labels on the title line before the state badge, such as the device's type ("Router"): header and compact tiers, drawn as badges in the state's size and gap. A string is a neutral badge. Rows and chips leave them out. |
| target | `T \| undefined` | See type | no | — | The entity the actions run against. |
| tier | `EntityTierProp \| undefined` | "header", "icon", "row", "auto", "compact", "chip" | no | "auto" | A tier, or `auto` (default) to let the container decide on both axes (see tier.ts). |
| title | `ReactNode` | See type | no | — | Rendered instead of the name (search highlights). The name stays the accessible text. |
| wrap | `number \| boolean \| undefined` | See type | no | — | Header, compact and row: let the name take more than one line. `true` wraps it in full, a number is the most lines before it is cut, and `false` keeps one line. A name with no spaces breaks rather than overflows. The state and the ⋯ menu stay on the first line. Default: one line, except in a header under 30rem, where the name wraps in full. A row or compact identity that wraps and is very narrow for its text size gives up its glyph or tile first and keeps the state dot. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |

Also accepts the element’s standard HTML attributes and React DOM events.
