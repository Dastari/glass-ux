# PaletteProvider

Hosts the command palette: a registry of commands contributed by whatever is mounted,
⌘K / Ctrl+K from anywhere to open it, and the registered commands' own shortcuts (a
single-character shortcut can be switched off for the application with `configureShortcuts`).
The palette shortcut also works while a focusable disabled button has focus, without
activating that button.
Mount once near the root; nested providers defer to the outer one. A host that searches
records on a server reads the query with `usePaletteQuery` and registers what it found with
`usePaletteCommands(commands, { matched: true })` (docs/components/command-palette.md).

`import { PaletteProvider } from "glass-ux/command-palette"`

[Live examples](https://dastari.github.io/glass-ux/components/palette-provider)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| children | `ReactNode` | See type | yes | — | The content or component slots rendered inside the component. |
| groupOrder | `readonly string[] \| undefined` | See type | no | DEFAULT_ORDER | Group order; "*" marks where unlisted groups go. Defaults to `DEFAULT_PALETTE_GROUP_ORDER`. |
| keymapId | `string \| undefined` | See type | no | — | The command's id in a `KeymapProvider`. When registered there, the provider runs it (and rebinding or unbinding it takes effect here); even when not yet registered, any keymap override for this id replaces `shortcut`. |
| shortcut | `string \| false \| undefined` | See type | no | "mod+k" | Keyboard shortcut that toggles the palette (default `"mod+k"`). Pass `false` to disable the built-in listener when the host binds the palette itself. |
