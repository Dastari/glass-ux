# ViewTabs

Saved views as a tab strip, each with its live count, and one menu after the strip that saves,
saves as a new view, resets or deletes the open view. An exception view (`attention`) shows a
tone dot while it matches anything, so the views that need someone are the first row of the
screen. An edited view shows the unsaved dot on its tab and on the menu button.

Tabs that do not fit move into the strip's More menu, keeping their dots. The strip selects
views only: draw the open view's rows in a panel below it, with `useSavedViews` holding the
views and their edits.

`import { ViewTabs } from "glass-ux/view-tabs"`

[Live examples](https://dastari.github.io/glass-ux/components/view-tabs)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string` | See type | yes | — | Names the tab list. |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| end | `ReactNode` | See type | no | — | Controls after the menu on the same line, such as a lens switch. |
| labels | `Partial<{ needsAttention: string; options: (view: string) => string; optionsEdited: (view: string) => string; saveChanges: (view: string) => string; saveAsNew: string; reset: (view: string) => string; remove: (view: string) => string; saveTitle: string; name: string; nameRequired: string; cancel: string; save: string; }> \| undefined` | See type | no | — | Replaces built-in wording. |
| locale | `string \| undefined` | See type | no | — | The locale of built-in wording. Default: the app's. |
| onRemove | `((id: string) => void) \| undefined` | See type | no | — | Deletes a view. Without it the menu offers no Delete. |
| onReset | `(() => void) \| undefined` | See type | no | — | Drops the open view's edits. Without it the menu offers no Reset. |
| onSave | `(() => void) \| undefined` | See type | no | — | Saves the open view's edits. Without it the menu offers no Save changes. |
| onSaveAs | `((label: string) => void) \| undefined` | See type | no | — | Saves the open view's query as a new view with this name. Without it the menu offers no Save as. |
| onSelectedIdChange | `(id: string) => void` | See type | yes | — | Called when the person opens another view. |
| selectedId | `string` | See type | yes | — | The open view's id. |
| views | `readonly ViewTabsView[]` | See type | yes | — | The views, in order. |
