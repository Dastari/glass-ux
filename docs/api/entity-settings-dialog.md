# EntitySettingsDialog

Every entity's Settings dialog (R12.6, glass-ux-components-plan §5.1): an `lg` dialog whose
header is the entity's identity tile with "Settings" and a data subtitle, an L3 tab rail,
and Cancel / Save. One form spans every tab, so Save sends one document.

- A tab with unsaved changes shows a neutral dot; after a refused save, tabs with errors
  show a danger dot, the dialog opens the first of them and focuses the field.
- Server errors (`SettingsSaveError.fieldErrors`) appear at their fields and clear as the
  field changes.
- Save is disabled until something changes, then confirms in place (R15.10). Changes to
  privileged fields (reassignment, credentials, routing) make it "Verify and save": a
  step-up first, then the save.
- A save refused because someone else saved first (SettingsConflictError) keeps the
  edits and says so beside Save, with Reload.
- Closing with unsaved changes asks first (R13.7). Cancel reverts and closes, or with
  `confirmOnCancel` asks first too.
- On phones it is a bottom sheet; the rail becomes chips, or a picker past six tabs.

`import { EntitySettingsDialog } from "glass-ux/entity-settings"`

[Live examples](https://dastari.github.io/glass-ux/components/entity-settings-dialog)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Overrides the dialog's default accessible name (`"<name> settings"` when `identity` is given). Useful for read-only detail dialogs or edit-only dialogs where "settings" does not fit. |
| confirmOnCancel | `boolean \| undefined` | false, true | no | false | Cancel asks before discarding unsaved changes, as closing does, instead of reverting at once. Default false: Cancel is an explicit discard. |
| defaultTab | `string \| undefined` | See type | no | — | Initially selected tab. |
| defaultTabLayout | `"form" \| "fill" \| "wide" \| undefined` | "form", "fill", "wide" | no | "wide" | Default layout applied to tabs that do not declare their own `layout`. `"wide"` (default) fills the pane width while keeping form row rhythm so `SettingRow` and `SwitchRow` controls align with the trailing edge in `size="xl"` dialogs; individual fields' `width` props still govern input length. Pass `"form"` to cap every tab at `--form-measure`. |
| dialogs | `ReactNode` | See type | no | — | Nested dialogs triggered by header actions or tabs (confirmation prompts, action modals). Rendered inside the dialog frame beside the unsaved-changes confirmation so they stay mounted across tab switches. |
| entityName | `string \| undefined` | See type | no | — | Names the entity in the discard question: "Discard changes to NST-C106?". |
| footerStart | `ReactNode` | See type | no | — | Tertiary footer actions on the left. |
| form | `EntitySettingsForm` | See type | yes | — | The form every tab edits: one `useAppForm` with the entity's Zod schema. |
| headerActions | `ReactNode` | See type | no | — | Controls in the header, before the close button, for a header without `identity`. |
| identity | `EntitySettingsIdentity<T> \| undefined` | See type | no | — | The entity's identity as the header: its tile, name, state, facts and ActionBar, beside the close button. At a narrow width it takes its compact tier, with the actions in one ⋯. It names the dialog ("NST-C106 settings") and replaces `media`, `title` and `subtitle`. While `loading` is true and neither `identity` nor `title`/`media`/`subtitle` is provided, the header renders `EntityIdentity.Skeleton` automatically so the frame keeps its final height. |
| loading | `boolean \| undefined` | false, true | no | false | The document is loading: every tab shows its skeleton and Save waits. |
| media | `ReactNode` | See type | no | — | The entity's identity tile: its glyph or photo with the state dot. |
| mode | `"edit" \| "create" \| undefined` | "edit", "create" | no | "edit" | `create` opens on a new record: the values given at open are the record, so Save reads "Create" and works as soon as the form is valid, unchanged or not, and every tab with fields shows its unsaved dot. Once created, the dialog edits the record. Default `edit`. |
| onOpenChange | `(open: boolean) => void` | See type | yes | — | Called with the next open state: `false` on Cancel (after the form resets) or on dismissal, which first asks to discard unsaved changes. Pair with `open`. |
| onReload | `((fields: readonly string[]) => Promise<void>) \| undefined` | See type | no | — | After a conflict (SettingsConflictError), reload the documents behind these fields: they take the server's values and lose their edits; every other edit stays. |
| onSaved | `(() => void) \| undefined` | See type | no | — | After a save is confirmed (the saved values are the new baseline). |
| onSaveError | `((error: unknown) => void) \| undefined` | See type | no | — | A save failed: the Save button shows ✕; put the reason in a toast here. |
| onTabChange | `((tab: string) => void) \| undefined` | See type | no | — | Called with the `value` of the tab the person selects. Pair with `tab` to control it; without `tab` the dialog tracks the tab itself. |
| onVerify | `(() => Promise<void>) \| undefined` | See type | no | — | The step-up: resolves once verified, throws if it was declined or failed. |
| open | `boolean` | false, true | yes | — | Controls whether the overlay is open. |
| presentation | `"auto" \| "framed" \| "fullscreen" \| undefined` | "auto", "framed", "fullscreen" | no | "auto" | Default auto selects a full viewport on a touch phone. Framed keeps the usual dialog or bottom sheet. |
| preview | `boolean \| undefined` | false, true | no | false | Render in the page flow, open and non-modal (gallery specimens). |
| privileged | `readonly string[] \| undefined` | See type | no | [] | Fields (names or prefixes) that need MFA to change (PrivilegedWrite). While the changes include one, Save reads "Verify and save" and runs `onVerify` first. Mark their labels with PrivilegedMark. Reads never need it. |
| saveDisabledReason | `string \| undefined` | See type | no | — | Why saving is unavailable, while keeping populated fields editable. Blocks submission and verification; does not imply loading. |
| size | `"lg" \| "xl" \| undefined` | "lg", "xl" | no | "lg" | The token-based size. Touch targets adapt to coarse pointers independently of the selected density. |
| subtitle | `ReactNode` | See type | no | — | Data only (R2.2): "NST-C106 · Northstar Studio". |
| tab | `string \| undefined` | See type | no | — | The open tab, when it lives in the URL (`?settings=snmp`). |
| tabs | `readonly EntitySettingsTab[]` | See type | yes | — | Tab definitions in display order. |
| title | `ReactNode` | See type | no | — | Default "Settings". |
