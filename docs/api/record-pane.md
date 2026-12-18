# RecordPane

A record beside its collection: a Panel with the record's title, where it sits in the current
order ("4 of 11") with previous and next, a scrolling body and a footer of actions. A view such
as "Awaiting sign-off" plus this pane is a triage queue: each action acts, then `advance` opens
the next record.

While focus is in the pane (and not in a field, menu or grid), J opens the next record, K the
previous one, Escape closes it, and each action's `shortcut` runs it. The keys stay in the pane,
so they never compete with the table's or the page's. Give the pane a bounded height.

`import { RecordPane } from "glass-ux/record-pane"`

[Live examples](https://dastari.github.io/glass-ux/components/record-pane)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| actions | `readonly RecordPaneAction[] \| undefined` | See type | no | [] | Footer buttons that act on the record, in order; the primary one last. |
| aria-label | `string \| undefined` | See type | no | — | Names the pane. Default: "Record". |
| children | `ReactNode` | See type | yes | — | The record's body. It scrolls between the header and the actions. |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| description | `ReactNode` | See type | no | — | A line under the title: its code, its place. |
| labels | `Partial<{ record: string; position: ({ position, total }: { position: string; total: string; }) => string; stepped: ({ position, total }: { position: string; total: string; }) => string; notInOrder: string; previous: string; next: string; expand: string; close: string; }> \| undefined` | See type | no | — | Replaces built-in wording. |
| locale | `string \| undefined` | See type | no | — | The locale of built-in wording and numbers. Default: the app's. |
| onClose | `(() => void) \| undefined` | See type | no | — | Closes the pane. Escape in the pane calls it too. Return focus to what opened the pane. |
| onExpand | `(() => void) \| undefined` | See type | no | — | Opens the record on its own page: shows an expand button. |
| presentation | `"auto" \| "framed" \| "fullscreen" \| undefined` | "auto", "framed", "fullscreen" | no | "auto" | Default auto selects a record spanning the phone screen. Beside a collection the pane stays framed. |
| ref | `Ref<HTMLElement> \| undefined` | See type | no | — | Moves focus into the pane when it opens or the host focuses it after a row opens it. |
| stepper | `RecordStepper \| undefined` | See type | no | — | Where the record sits in the collection's order, from `useRecordStepper`. Leave out for no position or stepping. |
| title | `ReactNode` | See type | yes | — | The record's name, as the pane's heading. |
