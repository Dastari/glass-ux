# Compact compositions

These components compose the existing controls and theme tokens for common application patterns.
They do not own routing, domain queries, persistence or backend authorization.

| Pattern                               | Import                   | Use                                                                                                                                         |
| ------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Semantic dot, ring or pulse           | `glass-ux/tone-dot`      | `ToneDot` with a semantic `tone` and accessible `label`; omit the label when decorative. Use `StatusDot` for an endpoint connection status. |
| Small label/value list                | `glass-ux/fact-list`     | `FactList` renders a semantic `dl` without a tile around each fact. Use `DetailTile` for larger readings.                                   |
| Button appearance with link semantics | `glass-ux/button-link`   | `ButtonLink` keeps a native anchor and shares Button sizes and variants. Compose the router anchor through `render`.                        |
| Clickable compact row                 | `glass-ux/list-row`      | `ListRow` composes icon, title, metadata and trailing content, with a native button or supplied link. See [Grouped lists](#grouped-lists).  |
| Inset grouped list                    | `glass-ux/list-row`      | `ListGroup` puts `ListRow`, `SettingRow` and `FactList` rows on one rounded surface with hairlines, a header that names it and a footer.    |
| Time-stamped activity                 | `glass-ux/activity-feed` | `ActivityFeed` renders a feed with shared relative times and exact-time tooltips. `variant="timeline"` joins the markers with a rail; events take a `tone`, an avatar or icon marker, a `detail` under their line and one level of `children`; `order` sorts by time; selection (`selectedId`) makes it a one-stop listbox. See [ActivityFeed](activity-feed.md). |
| Meter in a data-table cell            | `glass-ux/meter-cell`    | `MeterCell` always keeps its reading and hides the bar in a narrow cell. Values stay numeric.                                               |
| Many identity chips                   | `glass-ux/chip-overflow` | `ChipOverflow` shows the first chips and a searchable overflow popover. Supply stable IDs and the identity renderer. `wrap={false}` keeps a table row to one line: chips end in an ellipsis and +N keeps its size. |

Each component has a dedicated example, usage and complete typed API page in the gallery
and in `docs/api/`. Compose their public props rather than overriding private class styles.
They follow the installed theme's spacing, density, type, borders and corner geometry.

`TruncatedText` accepts strings or React nodes and shows a tooltip only when measured text
is clipped. Standalone clipped text can receive keyboard focus; text inside a focusable
control adds no second tab stop. `RelativeTime` handles past and future dates on a shared
clock and exposes the exact date through Tooltip. `Field.warning` uses the existing reserved
message slot without marking a valid value invalid.

Use `formatCount` for counts and `localPage` only for collections you have loaded completely.
Never filter a single incomplete server page locally or label its length as a total. When
loading from a backend, map table state to the backend's accepted Where, OrderBy and page
contracts and retain source scalar units.

## Grouped lists

`ListGroup` is a list on one rounded surface. Its `header` names the list for assistive technology
and its `footer` describes it; without a header, pass `aria-label`. Place it on the canvas, not in a
Panel. Every child becomes a list item, and rows are at least `--target-min` tall.

```tsx
<ListGroup header="Documents" footer="Only the approved revision can be signed.">
  <ListRow title="Drawing" meta="Revision B" disclosure render={<Link to="/drawing" />} />
  <ListRow title="Status" trailing={<Badge>Approved</Badge>} />
  <SettingRow label="Notify reviewers" control={<Switch />} />
  <FactList variant="rows" facts={facts} />
</ListGroup>
```

- `disclosure` draws a chevron for a row that leads to another screen. It follows the reading direction.
- An anchor or router link in `render` keeps link semantics. Do not pass `nativeButton` with it.
- `wrap` lets the title and meta take more lines instead of truncating.
- Inside a group, a row with no `render`, event handler, `disabled` or submit type is static text with
  no tab stop. `interactive` overrides that either way. Outside a group a row stays a button.

## Swipe actions

A `ListRow` with `actions` has a ⋯ menu beside its own control. `swipeActions` names the ones a touch
swipe also reveals; `DataTable` takes the same prop, reading its rows' `actions`, for its card view.

```tsx
<ListRow
  title={order.name}
  onClick={() => open(order)}
  actions={{ set: orderActions, target: order, label: order.name }}
  swipeActions={{ start: ["done"], end: ["archive", "remove"] }}
/>
```

A swipe reveals buttons and never runs one, however far it goes. The revealed action then confirms,
runs and reports as it does from the menu, with the surface `"menu"`. One row is open at a time; a tap
elsewhere, scrolling or Escape closes it. A mouse does not swipe: the ⋯ menu serves mouse, keyboard
and assistive technology. Touches starting within 24px of the window's edge are left to the browser's
back and forward gestures.
