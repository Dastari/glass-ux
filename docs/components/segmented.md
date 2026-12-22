# Segmented control

`glass-ux/segmented` · [Live component catalogue](https://dastari.github.io/glass-ux/)

the phone More sheet and the breadcrumb's trail, the design site's toolbar, setting rows
(R15.3), data-table filter editors and device and people list views.

Two to five mutually exclusive modes. A recessed glass track with a lit pill that slides to the
chosen segment.

```tsx
<Segmented
  aria-label="Module"
  size="sm"
  value={module}
  onValueChange={switchModule}
  options={[
    { value: "rmm", label: "RMM" },
    { value: "psa", label: "PSA" },
    { value: "chat", label: "CHAT" },
  ]}
/>
```

## Counts (R8.5)

Give an option a `count` for how many things the mode holds; never put the number in `label`.

```tsx
<Segmented
  aria-label="Queue"
  options={[
    { value: "open", label: "Open", count: 12 },
    { value: "waiting", label: "Waiting", count: 3 },
    { value: "closed", label: "Closed", count: 1204 },
  ]}
/>
```

- **Full form:** a count badge after the label, tinted with the chosen pill's tone on the chosen
  segment. Above 999 it reads 999+.
- **Icons form:** the solid overlay on the icon's corner. The segment's name and tooltip are the
  label and the count ("Open 12").
- **Menu form:** the button shows the chosen option's badge and names it ("Queue: Open 12");
  each menu row ends in the exact count, before the check.
- The count is part of the natural width, so a count that grows can fold the control.

## Collapse (R7)

The control measures the box it is given and shows the widest form that fits:

| Form (`data-form`) | When                                                              | What it shows                                                                                                                           |
| ------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `full`             | every label fits                                                  | every segment with its icon and label                                                                                                   |
| `icons`            | the labels do not fit, every option has an icon and the icons fit | the icons, each named by its label (name and tooltip)                                                                                   |
| `menu`             | nothing else fits                                                 | one button drawn as the chosen pill: its icon, label and a chevron ("RMM ▾"). Its menu lists the options with a check on the chosen one |

- **`collapse`** decides what happens when the options do not fit:
  - `"auto"` (default) is the ladder above;
  - `"menu"` always shows the menu, for a host that has already measured (the top bar on a
    phone);
  - `"none"` never collapses: the segments scroll sideways inside the track (the old
    behaviour).
- **`SegmentedCollapseContext`** lets a host set `collapse` for every control inside it
  (Segmented and SwatchPicker). The top bar provides `"menu"` around its module slot when it
  folds under 34rem. A `collapse` prop on the control wins.
- `block` controls fill their box and share it equally, so they never collapse. When a label
  does not fit its share (large text on a phone), the segments stack, one per row
  (`data-stacked`), and a label wider than the row wraps. Each is at least `--target-min` tall
  on touch, the pill slides vertically, and the Up and Down arrows move between them.
- `iconOnly` starts at icons and still folds to the menu when even the icons do not fit.

The measurement:

- the natural widths come from an off-screen row, so they are known in every form;
- the room is the parent's content width, or the control's own width when it overflows inside a
  flex row;
- a form that overflowed is not tried again until the parent grows past the room it failed in,
  so the control never flips back and forth.

`fitSegmented({ room, full, icons })` and `nextSegmentedForm(shown, …)` are the pure parts,
unit-tested in `segmented.test.ts`. They are the shared `fitForm` and `nextFitForm`
(`glass-ux/fit-form`) with the segmented control's forms; `useFitForm` runs the
measurement for Segmented and SwatchPicker alike.

In a toolbar, put the controls in a `fa-fit-row` and give each a fit class (`fa-fit-1` gives
way first): a row that lets its children overflow never squeezes them, so nothing folds. See
[Swatch picker → In a toolbar](swatch-picker.md#in-a-toolbar).

## Behaviour

- **The same API in every form.** `value`, `defaultValue` and `onValueChange` do not change.
  The group (`role="group"`) keeps its accessible name ("Module"). In the menu form the button
  is named with the group and the choice ("Module: RMM"), so the visible text is in the name.
- **Keyboard.** In full and icon forms, arrow keys move between segments and Space or Enter
  chooses. In the menu form, Enter, Space or ArrowDown opens the menu, arrows move, Enter
  chooses, and Esc closes it and returns focus to the button.
- **Touch.** The menu button keeps a `--target-min` touch target on coarse pointers without
  growing the track.
- **Tones.** `tone` tints the chosen pill, and the menu button with it.
- **Read-only.** `readOnly` shows a recorded answer at full contrast: the group becomes a
  read-only radio group (`aria-readonly`) whose chosen option is the one tab stop, and clicks,
  arrow keys and hover do nothing. In the menu form it shows the chosen option alone, with no
  menu. `disabled` is for answers that do not apply.

**Parts:** `Segmented`, `SegmentedCollapseContext`, `fitSegmented`, `nextSegmentedForm`,
`SegmentedOption`, `SegmentedForm`, `SegmentedCollapse`.
