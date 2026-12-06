# Composer

Where the person writes. The text grows from one row to ten, then scrolls. Attachments
(image thumbnails and file chips) and context sit above it; paste and drag-and-drop attach
files straight into the box. The toolbar holds Attach, the multi-category Context picker,
either an interactive multi-pane Model & Thinking-level picker (`models` + `onModelChange`)
or the read-only workspace model summary (`model`), dictation, and the send circle (which
turns into Stop while a run is active).

Material   the surface's (useCardMaterial): floating over a conversation it is
           glass-overlay, so the transcript scrolling behind it never shows through.

Keys   Enter sends · Shift+Enter new line · ↑ in an empty composer edits the last prompt ·
       Esc stops the run or closes a menu · / opens commands · @ mentions an entity ·
       model shortcuts switch models directly.
Width  container-aware down to the docked pane: labels drop to icons, compact controls adapt.

`import { Composer } from "glass-ux/ai"`

[Live examples](https://dastari.github.io/glass-ux/components/composer)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| accept | `string \| undefined` | See type | no | — | Accepted file types for Attach, paste and drag-and-drop (same syntax as `<input accept>`). |
| accessMode | `string \| undefined` | See type | no | — | Currently active access mode id. |
| accessModes | `ComposerAccessMode[] \| undefined` | See type | no | — | Execution / permission modes shown in the model picker's footer (e.g. "Full access", "Plan"). |
| aria-label | `string \| undefined` | See type | no | — | Accessible name when a visible label does not name the control. |
| attachmentLayout | `"card" \| "auto" \| "chip" \| undefined` | "card", "auto", "chip" | no | "auto" | How attachments render above the text: `"auto"` (default) shows square thumbnail cards for image previews and chips for files; `"card"` or `"chip"` forces one form. |
| attachments | `AiAttachment[] \| undefined` | See type | no | [] | Attachments selected for the message. |
| autoFocus | `boolean \| undefined` | false, true | no | false | Focus the text on mount. |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| commands | `SlashCommand[] \| undefined` | See type | no | [] | Available slash commands and their typed arguments. |
| context | `EntityRef[] \| undefined` | See type | no | [] | The conversation's scope and references, as chips above the text. |
| contextGroups | `ComposerContextGroup[] \| undefined` | See type | no | — | Optional explicit category tabs for the context picker's left rail. Defaults to registered `EntityResolver.kinds`. |
| defaultValue | `string \| undefined` | See type | no | "" | The initial value when using the component without controlling its state. |
| dictationPreview | `number \| undefined` | See type | no | — | Gallery: show the dictation state with this input level (0–1). |
| disabledReason | `string \| undefined` | See type | no | — | Why nothing can be sent (budget used, provider unavailable). Keeps the box, disables it. |
| maxRows | `number \| undefined` | See type | no | 10 | Rows before the composer scrolls. |
| minRows | `number \| undefined` | See type | no | 1 | Rows shown when empty (the landing composer uses 2). |
| model | `ComposerModel \| undefined` | See type | no | — | The workspace's read-only model summary (used when `models` is not supplied). |
| modelDisabledReason | `string \| null \| undefined` | See type | no | — | Why the model picker is disabled, independent of `disabledReason` (e.g. a conversation whose model is locked on the server while sending stays enabled). Defaults to `disabledReason` when omitted; pass `null` or `""` to keep model selection interactive while `disabledReason` is set. |
| modelProviders | `ComposerModelProvider[] \| undefined` | See type | no | — | Optional provider groups shown on the model picker's left rail. |
| models | `ComposerModelOption[] \| undefined` | See type | no | — | Selectable models for the interactive multi-pane model & thinking-level picker. |
| onAccessModeChange | `((modeId: string) => void) \| undefined` | See type | no | — | Called when the person changes the access mode. |
| onAttach | `((files: File[]) => void) \| undefined` | See type | no | — | Called with the files chosen in the file picker, pasted from the clipboard or dropped on the composer (filtered by `accept`). Supplying it shows the Attach button and enables paste/drop. |
| onContextChange | `((context: EntityRef[]) => void) \| undefined` | See type | no | — | Called with the whole new context list when an entity is added (an |
| onEditLast | `(() => void) \| undefined` | See type | no | — | ↑ in an empty composer edits the last prompt. |
| onEffortChange | `((effortId: string) => void) \| undefined` | See type | no | — | Called when the person changes the active model's reasoning / thinking effort. |
| onModelChange | `((modelId: string, effortId?: string) => void) \| undefined` | See type | no | — | Called when the person selects a model (and optionally its reasoning effort). |
| onOpenSettings | `(() => void) \| undefined` | See type | no | — | Called from the AI settings button in the model popover; the button is shown only when this is supplied. |
| onPreviewAttachment | `((attachment: AiAttachment) => void) \| undefined` | See type | no | — | Called when the person clicks an attachment thumbnail or chip to preview it. |
| onRemoveAttachment | `((id: string) => void) \| undefined` | See type | no | — | Called with the attachment `id` when the person removes its chip or thumbnail; the remove button is shown only when this is supplied. |
| onSearchContext | `((query: string, kind?: EntityKind) => EntityRef[] \| Promise<EntityRef[]>) \| undefined` | See type | no | — | Optional custom search provider (sync or async) for the context picker. Falls back to `EntityResolver.search`. |
| onSend | `((text: string) => void \| Promise<void>) \| undefined` | See type | no | — | Called with the trimmed text (may be `""` when sending attachments alone). Resolving clears the composer; rejecting keeps the draft, so report the failure in this callback. |
| onStop | `(() => void) \| undefined` | See type | no | — | Called when the person stops a running response: the Stop button or Esc while `run` is `running` or `stopping` and no menu is open. |
| onToggleFavoriteModel | `((modelId: string) => void) \| undefined` | See type | no | — | Called when the person stars or unstars a model in Favorites. |
| onValueChange | `((value: string) => void) \| undefined` | See type | no | — | Called with the full text on every edit, pick from a menu, dictation and the clear after a send (`""`). Pair with `value` to control it. |
| placeholder | `string \| undefined` | See type | no | — | The prompt shown while the value is empty. It does not replace the field’s label. |
| run | `RunState \| undefined` | "idle", "running", "sending", "stopping" | no | "idle" | Operation invoked by the component. |
| selectedEffort | `string \| undefined` | See type | no | — | Selected reasoning / thinking effort id for the active model. |
| selectedModel | `string \| undefined` | See type | no | — | Selected model id (controlled) when using `models`. |
| size | `"md" \| "lg" \| undefined` | "md", "lg" | no | "md" | md: conversations and panes · lg: the landing hero (bigger send circle). |
| status | `ReactNode` | See type | no | — | The conversation's status line (AiStatusStrip), the last row inside the composer. |
| toolbarEnd | `ReactNode` | See type | no | — | Extra controls placed on the trailing side of the toolbar, before the model picker and dictation. |
| toolbarStart | `ReactNode` | See type | no | — | Extra controls placed at the leading end of the toolbar, after Context. |
| value | `string \| undefined` | See type | no | — | The controlled value. Keep it in application state and update it in the change callback. |
