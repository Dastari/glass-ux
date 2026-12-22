# Toaster

The toast viewport: bottom-right on desktop, top on phones (R13.6). At most three are
visible; the stack fans out while hovered or focused and timers pause. F6 moves focus
into it. On phones it starts `--toast-offset-top` below the safe area: under the shell's top
bar by default. Set the token on `:root` for a header of another height, without the safe
area, which is added once. Mount once at the app root — extra instances stay inert.

`import { Toaster } from "glass-ux/toast"`

[Live examples](https://dastari.github.io/glass-ux/components/toaster)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
