# ComposerContextPicker

Multi-category searchable context picker for AI composers. Displays an optional entity-kind
rail, an auto-focused search box, checkable rows for adding and removing conversation context,
and a footer showing the active count with a one-click clear action.

`import { ComposerContextPicker } from "glass-ux/ai"`

[Live examples](https://dastari.github.io/glass-ux/components/composer-context-picker)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| align | `"center" \| "start" \| "end" \| undefined` | "center", "start", "end" | no | "start" | Alignment of the popover relative to the trigger. |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| context | `EntityRef[]` | See type | yes | — | Entities currently attached to the conversation. |
| disabledReason | `string \| undefined` | See type | no | — | Disables opening the picker while keeping its name and reason. |
| groups | `ComposerContextGroup[] \| undefined` | See type | no | — | Optional explicit category tabs for the left rail. Defaults to registered `EntityResolver.kinds` when 2+ kinds exist. |
| onContextChange | `(context: EntityRef[]) => void` | See type | yes | — | Called with the updated context list when an entity is added, removed or cleared. |
| onSearch | `((query: string, kind?: EntityKind) => EntityRef[] \| Promise<EntityRef[]>) \| undefined` | See type | no | — | Optional custom search provider (sync or async). Falls back to `EntityResolver.search`. |
