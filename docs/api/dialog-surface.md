# DialogSurface

Backdrop + viewport + glass popup, for every modal surface (Dialog, AlertDialog,
Sheet, the command palette). Internal; consumers use Dialog.Popup.

`import { DialogSurface } from "glass-ux/dialog"`

[Live examples](https://dastari.github.io/glass-ux/components/dialog-surface)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| aria-label | `string \| undefined` | See type | no | — | Accessible name when a visible label does not name the control. |
| children | `ReactNode` | See type | no | — | The content or component slots rendered inside the component. |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| edge | `"bottom" \| "left" \| "right" \| undefined` | "bottom", "left", "right" | no | "right" | `side` mode only: the edge the panel slides in from (Sheet's `side`). |
| finalFocus | `boolean \| RefObject<HTMLElement \| null> \| ((closeType: import("@base-ui/utils/useEnhancedClickHandler").InteractionType) => boolean \| HTMLElement \| null \| void) \| undefined` | See type | no | — | The element or behaviour to focus when the overlay closes. |
| initialFocus | `boolean \| RefObject<HTMLElement \| null> \| ((openType: import("@base-ui/utils/useEnhancedClickHandler").InteractionType) => boolean \| HTMLElement \| null \| void) \| undefined` | See type | no | — | The element or behaviour to focus when the overlay opens. By default a keyboard open focuses the first control outside the header close button (or the popup), and a touch open focuses the popup. |
| kind | `DialogKind \| undefined` | "dialog", "alert", "palette", "side", "settings" | no | "dialog" | `settings` fixes the height so switching sections never resizes the dialog. |
| mode | `DialogMode` | "dialog", "side", "sheet" | yes | — | Active display or interaction mode. |
| presentation | `"auto" \| "framed" \| "fullscreen" \| undefined` | "auto", "framed", "fullscreen" | no | "framed" | Auto selects a full viewport on a touch phone. Default framed keeps the usual dialog or bottom sheet. |
| sheet | `SideSurfaceOptions \| undefined` | See type | no | — | `side` mode only: Sheet's scrim, handle and state attributes. |
| size | `DialogSize \| undefined` | "full", "sm", "md", "lg", "xl" | no | "md" | sm 400 · md 560 · lg 760 · xl 1040 · full. Ignored by phone sheets (full width). |
