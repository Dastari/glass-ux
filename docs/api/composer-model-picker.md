# ComposerModelPicker

Interactive multi-pane model, thinking-level and access-mode picker for AI composers.
Combines a left provider/favorites rail, a searchable keyboard-navigable model list with
optional shortcut hints, a secondary reasoning-effort pane and a footer mode selector.

`import { ComposerModelPicker } from "glass-ux/ai"`

[Live examples](https://dastari.github.io/glass-ux/components/composer-model-picker)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| accessMode | `string \| undefined` | See type | no | — | Active access mode id. |
| accessModes | `ComposerAccessMode[] \| undefined` | See type | no | [] | Optional execution / permission modes shown in the picker footer. |
| align | `"center" \| "start" \| "end" \| undefined` | "center", "start", "end" | no | "end" | Alignment of the popover relative to the trigger. |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| disabledReason | `string \| undefined` | See type | no | — | Disables opening the picker while keeping its name and reason. |
| effort | `string \| undefined` | See type | no | — | Currently selected reasoning / thinking effort id for the active model. |
| models | `ComposerModelOption[]` | See type | yes | — | Available models shown in the searchable list. |
| onAccessModeChange | `((modeId: string) => void) \| undefined` | See type | no | — | Called when the person changes the access mode. |
| onEffortChange | `((effortId: string) => void) \| undefined` | See type | no | — | Called when the person changes the active model's reasoning / thinking effort. |
| onOpenSettings | `(() => void) \| undefined` | See type | no | — | Optional AI settings button shown in the footer. |
| onToggleFavorite | `((modelId: string) => void) \| undefined` | See type | no | — | Called when the person stars or unstars a model. Supplying it shows star toggles on rows. |
| onValueChange | `(modelId: string, effortId?: string) => void` | See type | yes | — | Called when the person picks a model (and optionally its effort). |
| providers | `ComposerModelProvider[] \| undefined` | See type | no | [] | Optional provider groups shown as the left icon rail. |
| value | `string \| undefined` | See type | no | — | Currently selected model id. |
