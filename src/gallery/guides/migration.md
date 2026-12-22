# Migration

Upgrade steps between releases. Each section lists the changes that need code edits first,
then behaviour changes to review. The [changelog](../CHANGELOG.md) lists everything else.

## 0.20.5 → 0.20.6

No code edits are required. If you added CSS to flip directional icons or
reverse CompareSlider clipping in RTL regions, remove those overrides and
let the components follow the nearest `dir` attribute.

## 0.20.4 → 0.20.5

No code edits are required. On narrow screens, check fixed-height layouts
around entity headers, field messages and block Segmented controls. They can
now grow to keep text readable. Use `wrap={false}` on EntityIdentity or
`messageLines={1}` on Field where a single line is essential.

Set `--toast-offset-top` for custom fixed headers. Floating glass in Flat,
a black dark canvas and synchronising the browser theme colour are opt-in.

## 0.20.3 → 0.20.4

No code edits are required. Applications sharing a TanStack Router instance with
Glass UX should align their `@tanstack/react-router` dependency with 1.171.0.

## 0.20.2 → 0.20.3

No code edits are required. Review full-width screens on touch phones. Use
`presentation="framed"` to keep a frame or sheet, or `sheetPresentation="framed"`
for managed Workspace windows. See the [layout contract](layout-contract.md).
DataTable keeps its standard toolbar unless you set `toolbarMode="compact"`.

## 0.20.1 → 0.20.2

No code edits are needed. Markdown remains the default for RichTextInput and RichTextField.
For HTML drafts, set `format="html"` and supply your application's `sanitizeHtml` policy for
untrusted content. If you upload inline images, use `onDeclinedFiles` to receive the other
files from a mixed paste or drop. Fully declined events still bubble to the outer handler.

## 0.20.0 → 0.20.1

No code edits are needed. Review:

- `AppShell` accepts `drawerSurface?: "surface" | "canvas"` (default `"surface"`) and
  `SectionDrawer.Root` accepts `surface?: "surface" | "canvas"` (inheriting from `AppShell` when
  omitted) to render the docked desktop drawer directly on the canvas with a soft leading divider
  and no trailing border (#68).

## 0.19.29 → 0.20.0

No code edits are needed. Review:

- New `glass-ux/messaging` entry providing `MessengerLayout`, `ConversationList`,
  `ConversationListSkeleton`, `MessageHeader`, `MessageList`, `MessageListSkeleton`,
  `MessageBubble`, `MessageComposer`, `MessageDetails`, `TypingIndicator`, and burst clustering
  helpers (`clusterMessages`, `isEmojiOnly`), with full 11-language i18n and a new `Messaging`
  page template.

## 0.19.28 → 0.19.29

No code edits are needed. Review:

- `DateTimeInput` with `width="short"` now sizes to its date, time, optional time-zone
  abbreviation and trigger button so paired start/end range pickers fit on one line without
  clipping or dead space (#67).

## 0.19.27 → 0.19.28

No code edits are needed. Review:

- New standalone entries `glass-ux/milestone-track` (`MilestoneTrack`, `MilestoneTrackSkeleton`)
  and `glass-ux/action-tile` (`ActionTile`, `ActionTileSkeleton`).
- Additive extensions on existing entries: `ActivityFeed` `variant="strip"` + `heading`,
  `HeroMetric` / `HeroMetricSkeleton` from `glass-ux/metric`, `DetailTile` `layout="value-first"`,
  `Tabs.List` / `TabNav` `variant="pill"`, and `FreshnessChip` from `glass-ux/badge`.

## 0.19.26 → 0.19.27

No code edits are needed. Review:

- `ComposerModelOption` accepts `disabledReason?: string` and `ComposerModelEffort` accepts
  `disabled?: boolean` and `disabledReason?: string`, rendering standard Glass UX disabled
  tooltips on hover/focus (#66).
- `Composer` adds `modelDisabledReason?: string | null` (defaulting to `disabledReason` when
  omitted, or pass `null` / `""` to keep the model picker interactive while `disabledReason` is
  set).

## 0.19.25 → 0.19.26

No code edits are needed. Review:

- `EntitySettingsDialog` tabs now default to `defaultTabLayout="wide"` (filling the pane width
  while keeping `.fa-form-stack` row rhythm and section spacing) so `SettingRow` and `SwitchRow`
  controls align with the trailing edge of `size="xl"` dialogs (#65). Pass
  `defaultTabLayout="form"` on the dialog or `layout: "form"` on a tab to keep the `40rem`
  `--form-measure` cap. `SettingsDialog` adds a matching `defaultSectionLayout` prop.
- `Composer` now renders image attachments with `previewUrl` as square thumbnail cards by
  default (`attachmentLayout="auto"`; pass `attachmentLayout="chip"` to keep compact chips),
  supports clipboard paste and drag-and-drop when `onAttach` is supplied, upgrades the Context
  popover to `ComposerContextPicker`, and adds optional interactive model/effort/access-mode
  picking via `models` + `onModelChange` (`ComposerModelPicker`).

## 0.19.24 → 0.19.25

No code edits are needed. Review:

- Flat Light mode now uses an achromatic Neutral Recessed surface ladder across every palette:
  recessed neutral sidebar/chrome (`oklch(0.962 0 0)`), neutral off-white canvas (`oklch(0.986 0 0)`,
  still overridable via `--canvas-flat-light`), neutral inset wells (`oklch(0.965 0 0)`), and pure
  white panels, drawers, cards and overlays (`oklch(1 0 0)`).
- Achromatic `canvasTint` values (such as `#ffffff` or greys) now resolve to `--neutral-h: 0` and
  `--neutral-c: 0`, and surface/canvas neutral tokens scale their chroma from `--neutral-c` so Dark
  mode stays neutral charcoal instead of tinting brown.

## 0.19.23 → 0.19.24

No code edits are needed. Review:

- `Scheduler` timeline `slotAffordance` now defaults to `"corner"` (showing a compact floating `+`
  button on occupied cells without adding row height); pass `slotAffordance="overlay"` or
  `slotAffordance="strip"` to force either alternative. Continuous month timelines add a sticky
  month super-header above the day row.
- Public APIs added for #58 (`CountBadge` `label`/`icon`/`success`/`warning`, `IconPicker`
  `disabled`, `Meter` `thresholds`, `EntityIdentity` `avatar`, `ImageInput` `aspectRatio`,
  `EntitySettingsTab` / `SettingsSection` / `VerticalTabs.Panel` `layout`, `TopologyCanvas` &
  `RelationshipCanvas` edge `style` + `controlsInset`, `SparklineCell` `collapseSparkline` &
  `MeterCell` `collapseTrack`, `ConversationLog` `actionsRef` / `scrollAnchorKey`, and `Surface`
  `interactive` / `selected`) replace consumer `.fa-*` overrides.

## 0.19.22 → 0.19.23

No code edits are needed. Review:

- Rotated `DataTable` headers now use an angled parallelogram hover/hit lane and group their drag
  grip and menu trigger into a compact `.fa-dt-th-tools` pill shown only on the hovered or focused
  column; browser tests clicking a rotated header button should target the angled lane (e.g. near
  the column's base) rather than the un-skewed bounding-box centre.
- `DataColumnSpec` adds optional `resizable?: boolean` and `reorderable?: boolean` (default `true`).

## 0.19.21 → 0.19.22

No code edits are needed. Review:

- `Workspace` adds optional `dockPosition` / `defaultDockPosition` / `onDockPositionChange`
  (`"bottom" | "top" | "left" | "right" | "floating"`), `dockReserveSpace`, and `maxColumns`, and
  adds `window.tile` (`Ctrl+Alt+T`), `window.next` (`Ctrl+Alt+]`) and `window.previous`
  (`Ctrl+Alt+[`) to `WORKSPACE_SHORTCUT_IDS`. Existing `Workspace` usage keeps a bottom dock that
  hides when empty; unmanaged docks now include a move handle and context menu for repositioning.
- `ManagedWindow` now includes a Tile / Float control button in `WindowFrame.Controls` (after Full
  screen, before Minimise) and a `Snap` submenu in the title-bar context menu; dock items without a
  custom `renderDockItem` wrapper gain a built-in window context menu.
- `DataTable` adds opt-in `headerRotate`, `columnGroups`, `hiddenColumns` /
  `onHiddenColumnsChange`, `footerRows`, and column `group`, `footer`, `headerIcon`,
  `headerDescription`, `renderHeader` and `onHeaderClick` options.

## 0.19.20 → 0.19.21

No code edits are needed. Review:

- `Workspace` now registers its four built-in window shortcuts (`WORKSPACE_SHORTCUT_IDS`: `window.snapLeft`, `window.snapRight`, `window.maximise`, `window.restoreOrMinimise`) with an enclosing `KeymapProvider`, so they appear in `ShortcutHelpDialog` and follow user rebindings. Pass `shortcuts={false}` on `Workspace` if your application binds those keys itself.
- `PaletteProvider` accepts `keymapId` and `shortcut` (`false` to disable its built-in `mod+k` listener), and `DataTable` `search` accepts `keymapId` and `shortcut` (`false` to disable `/` and hide the keycap).
- `EntitySettingsDialog` renders `EntityIdentity.Skeleton` in its header while `loading` is true and none of `identity`, `title`, `media` or `subtitle` are passed; it also adds `dialogs` and `"aria-label"`.

## 0.19.19 → 0.19.20

No code edits are needed. Existing applications keep `glassVariant: "classic"` and `cornerShape: "round"` by default. Review:

- To enable Liquid Glass optics or squircle corners site-wide, pass `glassVariant` (`"optical"`, `"bezel"`, `"hybrid"` or `"snell"`) and/or `cornerShape: "squircle"` in `configureAppearance({ defaults })`.
- `AppearanceSettings` adds a `Glass optics` row to the `style` section (overridden in Flat alongside `Blur`) and a `Corner shape` row to the `shape` section. Tests counting `"Not used in Flat."` notes in a panel that includes `style` now see one additional row.

## 0.19.18 → 0.19.19

No code edits are needed. Review:

- The Scheduler's slot highlight now clears when an event is added or removed, as well as when the
  shown days change; in the timeline it sits under the row's events. A popover anchored to
  `details.element` while your events change (a live feed) loses its highlight then: call
  `details.clearSelection()` when it closes, and keep the slot's dates in your own state.
- A host that removed `data-show` from `.fa-sch-tl-selection` by hand can call
  `details.clearSelection()` instead.
- Hosts that recoloured events by re-pointing chart tokens or selecting on `[data-tone]` can pass
  `color` and `fill: "solid"`; hosts that read timeline cells from `.fa-sch-tl-day`,
  `.fa-sch-tl-lanes` or `--_first` can use `cellActions`.
- An application frame built from `TopBar` and `SidebarProvider` by hand can use `AppFrame`.

## 0.19.17 → 0.19.18

No code edits are needed. A host that read the palette's query from `input` events bubbling out of
`PaletteProvider` can use `usePaletteQuery()` instead and drop its wrapper elements.

## 0.19.16 → 0.19.17

No code edits are needed in applications. Review:

- A Meter (and MeterCell) past its warning or danger threshold adds the level to its spoken
  reading: `aria-valuetext` "212 GB of 256 GB" becomes "212 GB of 256 GB, high" ("very high" past
  danger). Tests that match it need the new text.
- Buttons, Links and ButtonLinks inside DataTable cells now take the row's tab index (0 in the
  focused row, -1 in the others). If you set `tabIndex={-1}` on cell controls to keep them out of
  the Tab order, remove it: without it keyboard users reach them by Tab from the row.
- Badge text in the accent and status tones is slightly darker in light mode and lighter in dark.

## 0.19.15 → 0.19.16

No code edits are needed.

## 0.19.14 → 0.19.15

No code edits are needed in applications. Tests that find these controls by role and name need the
new names (WCAG 2.5.3):

| Control | Was named | Now named | Moved to the description |
| --- | --- | --- | --- |
| DataTable group header | "Endpoints, 117 devices" | "Endpoints 117 Dell ×40 · HP ×39" (label, count, detail) | "Endpoints, 117 devices" |
| SessionNav row drawn by `renderSession` | the session's title | the content you draw | as before |
| TimerChip | "Timer on ticket #4821, running for 0:42" | "0:42 · #4821" | the sentence |

ContextAvatar initials have no text any more; read `data-initials` on `.fa-context-avatar-initials`.
A `renderSession` row must show the session's title as text. A column `cell` returning a string now
renders inside `.fa-dt-text`; an empty string still renders nothing.

## 0.19.13 → 0.19.14

No code edits are needed. In light mode with the Flat style the canvas is a neutral off-white
(`oklch(0.98 0 0)`) rather than the palette's tinted near-white, so `canvasTint` no longer tints it;
check screenshots or colour assertions taken against it. To keep another colour, set
`--canvas-flat-light` (and `--canvas-flat-dark` for dark mode) on `:root` or on your palette.

## 0.19.12 → 0.19.13

No code edits are needed. A test that finds a TopologyCanvas node by `describeNode`'s sentence
("Computer 10.13.4.77, Offline") finds it by its label and detail line instead; the sentence is the
node's description.

## 0.19.11 → 0.19.12

No code edits are needed in applications. Tests that find these controls by role and name need the
new names (WCAG 2.5.3: a name holds the text the control shows):

| Control | Was named | Now named | Moved to the description |
| --- | --- | --- | --- |
| AccountButton | "Account: Avery Quinn, 3 unread notifications" | "Avery Quinn avery.quinn@orbit.example" (name, then email when shown) | "Account: Avery Quinn, 3 unread notifications" |
| Scheduler event (week, day, month, agenda) | "Pump check, Wednesday 28 October, 9:00 am to 10:30 am, Pump house" | its visible title and time, in the order shown ("Pump check 9:00 – 10:30 am") | the full sentence, then the edit hint |
| Scheduler day column head, day strip, timeline day head | "Monday 23 November" | "Mon 23" (what it shows) | "Monday 23 November" |
| SessionNav row | "Title, Northstar Studio, waiting for you" | title, organisation code, state, time | organisation's full name, "unread" |
| Tool activity row | "List printers, done" / "Ran 4 tools, 1 failed" | "List printers" / "Ran 4 tools · 1 failed" | the status |
| EntityIdentity row that opens | "Organisation Northstar Studio, Active" | its name and second line | "Organisation, Active" |
| EntityChip | "Endpoint NST-C106, online, 2.1" | "Endpoint NST-C106, 2.1, online" (status last) | – |
| JsonTree branch | "config: object, 4 keys" | "config: 4 keys, object" | – |
| JsonTree "Show more" row | "Show more of config" | its button's text ("Show 40 more of 1,284") | – |
| RelationshipCanvas card | the whole card was the option, "Post" | the header is the option, "Post 5" | the rows and links, as before |

Behaviour to review:

- Avatar initials and overlay CountBadges (`overlay`) have no text content any more: CSS draws them from
  `data-initials` and `data-count`. A test that reads their text reads those attributes instead.
- RelationshipCanvas: `[role="option"]` is the card's header inside `[data-card-id]`; move a card or read
  its position on the `[data-card-id]` element.
- If you name a StatusBar item (or any control) with an `aria-label` that drops its visible text, say what
  it does with `aria-description` instead, so speech input still reaches it by what it shows.
- A Kbd hint inside your own control that says its shortcut with `aria-keyshortcuts` can take `drawn`.

## 0.19.10 → 0.19.11

No code edits are needed.

Behaviour to review:

- If you put a number in a label to show a count (a Segmented option's `label: "Open 12"`, a menu
  row's text, an option's `detail`, an Accordion item's `meta`), move it to the new `count` prop. It
  is drawn as a badge or as trailing figures to suit the component, in locale digits, and stays in
  the accessible name.
- Menu rows with both a shortcut and a trailing note now keep them together at the trailing edge.
- A collapsed Segmented menu reserves the check's slot on every row, so its rows' labels move to
  line up with the chosen one.

## 0.19.9 → 0.19.10

No code edits are needed.

Behaviour to review:

- TanStack Virtual 3.14.26 sizes a virtualised scroller from its `clientWidth` and `clientHeight`
  instead of its offset sizes. jsdom tests of DataTable, Tree, TreeSelect, TransferList, FileDialog or
  VirtualList that stub `offsetHeight` and `offsetWidth` render no rows until they stub `clientHeight`
  and `clientWidth` too. Browsers are unaffected.
- With react-hook-form 7.92 or later, a form that calls `reset()` inside `onSubmit` never sets
  `isSubmitSuccessful`. Reset in an effect once the submission succeeds, with
  `keepIsSubmitSuccessful: true`, as the [React Hook Form guide](components/form-rhf.md) shows.

## 0.19.8 → 0.19.9

No code edits are needed.

Behaviour to review:

- The icon rail's list has `--focus-reach` of padding at its sides. In a rail with a width of its own
  (the shell's) nothing moves; a rail with none is now 8 px wider than its items.
- The primary (bare) window's scroll body has `--focus-reach` of padding at its sides, taken back with a
  negative margin, so its content stays where it was. If you added inline padding or room for rings
  there yourself, remove it.
- The section drawer's title, a compact Notice's text, a DetailTile's value and detail, and
  StatusBar's end values clip with `overflow: clip` instead of `hidden`.

## 0.19.7 → 0.19.8

No code edits are needed.

Behaviour to review:

- ImageInput and ImageField draw a rectangular thumbnail with `object-fit: contain`: an image that is
  not the tile's shape shows whole, on the tile's fill, instead of filling the tile cropped. If you
  covered the tile yourself, remove that override; a round thumbnail is unchanged.
- MoneyInput holds its amount internally when uncontrolled, as before, and now also when `currencies`
  changes the currency. A controlled MoneyInput with `currencies` needs `currency` and
  `onCurrencyChange` to follow a person's choice.

## 0.19.6 → 0.19.7

No code edits are needed.

Behaviour to review:

- A DataTable inside your own DragDropProvider now joins it instead of starting its own, so a Draggable
  in a cell reaches your zones. The table's column drags then pass through your provider too: their ids
  are `<table zone>:<column id>`, their types `column:<table zone>` (or `pinned-column:…`), and their
  `data` is the column id. A monitor or zone that takes any type should ignore those types.
- Bound text fields (TextField, TextareaField, EmailField and the other text fields) show a `null` or
  `undefined` value as empty without a warning, and clearing such a field hands back the same `null` or
  `undefined` rather than `""`. If you replaced `null` with `""` before passing values in, you can stop.
- Rail: an entry in More is placed out of the flow with `!important`, so your own `position` or
  `visibility` on `.fa-shell-rail-entry` no longer keeps it in the column. Separators drawn with
  margins or a `::before` on entries can move to `Rail.Separator`.
- A touch long press that lifts something to drag it no longer also opens a context menu around it.

## 0.19.5 → 0.19.6

No code edits are needed.

Behaviour to review:

- A dialog header with `identity` now aligns its items to the top and moves the close button down to the
  identity's action line. If you nudged `.fa-dialog-close` into place yourself, remove that override.
- The settings pane no longer extends 4 px below its box. Remove any override that hid content running
  over the footer.

## 0.19.4 → 0.19.5

No code edits are needed.

Behaviour to review:

- Hover-in is now instant on DataTable rows and row actions, notification rows and tools, and list items
  (`.fa-item`); leaving still eases. A test that waited for a hover transition to finish no longer needs to.
- Tests run against a documentation site built with the docs kit: demo blocks far from the view skip
  rendering once a person scrolls, but not under automation unless `localStorage["docs-kit.far-blocks"]`
  is `"on"`.

## 0.19.3 → 0.19.4

No code edits are needed.

Behaviour to review:

- `configureAppearance({ glassRendering })` still works, as the site-wide default. Move it to
  `defaults: { glassRendering }`, or to `locked: { glassRendering }` if people must not change it.
- If you kept blur under your own storage key and configured it before first paint, drop that code. Use
  `useAppearance().update({ glassRendering })`, or the style group in `AppearanceSettings`. The boot
  script now restores the choice, and Reset includes it.
- `exportAppearance(...).theme.glassRendering` is no longer set. Read `theme.defaults.glassRendering`.
  Themes you already committed with a top-level `glassRendering` still configure and import.
- `appearanceConfig().glassRendering` is the site-wide default, or the locked value. For what a person
  sees, read `useAppearance().appearance.glassRendering`.

New props:

- `Appearance.glassRendering`, and the Blur row in `AppearanceSettings`'s `"style"` section.

## 0.19.2 → 0.19.3

No code edits are needed.

Behaviour to review:

- A `Slider` in a `SettingRow` control now takes 14rem. Remove overrides such as
  `.fa-appearance-slider { width: 14rem }`. A slider given its own width keeps it.
- `AppearanceSettings` in Flat shows Material, Background and Animation as fixed, with "Not used in
  Flat". Pass `flat="hide"` to leave them out instead.

New props:

- `AppearanceSettings.flat`, and `"style"` in `AppearanceSection`. If you added your own Style row above
  the panel, you can use the section instead.

## 0.19.1 → 0.19.2

No code edits are needed.

Behaviour to review:

- On touch screens, text in inputs, textareas, selects and editable regions is at least 16 px. Remove any
  override added to stop iPhone Safari zooming (such as `input { font-size: max(16px, …) }`). An element
  whose own font size is larger than its parent's can carry `data-own-font-size` and set its own floor.
- `RadioCard` titles wrap. Cards in a horizontal grid can differ in height when one title is longer; remove
  any override that made titles wrap.
- `PhoneInput.ref` is the number input. Replace a focus selector that skips `[aria-hidden='true']` with
  `autoFocus` or the ref.
- Remove overrides that enlarged `.fa-phone-country` or a pressable `.fa-level-gauge` on touch screens: their
  hit areas now reach 44 px without the controls growing.

New props:

- `RadioCard.size`, `SignaturePad.maxHeight` and `SignatureField.maxHeight`, and standard input attributes on
  `PhoneInput`, `PhoneField` and `MobileField` (`PhoneInputAttributes`).

## 0.19.0 → 0.19.1

No code edits are needed.

Behaviour to review:

- `AddressField`, `AddressInput`: a position alone no longer opens the address parts. If a screen relied on
  that to show the map, pass an address part or have the person press Enter manually.
- `PinMap`: a drag, click or nudge no longer recentres the map or raises its zoom. It now zooms with the wheel
  at the cursor. Remove any override added for where the pin lands, and any wait or retry around it.
- `DataTable`: below 36rem the sort menu joins the columns menu, whose accessible name becomes "Sort, columns
  and density" when it holds sorting. Below 30rem Filters is icon-only, keeping "Filters" as its name. If you
  pass `cardSort={false}` only because of the overlap, remove it.

New props:

- `EntitySettingsDialog.identity`, in place of a hidden title with the identity in `media`: pass the
  identity's props and drop `media`, `title`, `subtitle` and `entityName`. `EntitySettingsDialog.headerActions`
  for a header without one, and `Dialog.Header.identity`.
- A DataTable column's `entity`, for right-click in a cell that shows another entity.
- `SessionNav.renderSession`, to draw each session with an identity.
- `PinMap.ref` (`PinMapHandle.goTo`), `Popover.Popup.headerActions`, the export `hasAddressParts`, and
  `IconCrown`.

## 0.18.0 → 0.19.0

No code edits are needed.

Behaviour to review:

- `DataTable`: a table with a sortable column now shows a sort menu in the toolbar while cards show,
  including on phones. If you already offer your own sort control there, pass `cardSort={false}`.
- `DataTable`: while cards show, the columns menu moves ahead of Export and `toolbar`. A test that finds
  these by position needs updating.
- Flat style: an off `Switch` and a `Slider`'s thumb now show on every surface. Remove any override you
  added for this. Screenshot tests of these controls in Flat will change.

New props:

- `DataTable.view` holds `"table"` or `"cards"` at any width. The default `"auto"` keeps today's
  behaviour. If you force a view with `cardBreakpoint={Infinity}` or `{0}`, use this instead.
- `DataTable.cardMinWidth`, `cardMaxWidth`, `renderCard` and `renderCardSkeleton`: a grid of cards and
  your own card design. See [Choose a card view](data-filters.md#choose-a-card-view).
- `DataTable.cardSort` turns the sort menu off.
- `FileDialog`: `mode="folder"` with `onChoose`, and `places` for shortcuts to common folders in every
  mode.
- `TopologyCanvas.listFlush` removes the list view's inset. If you override `.fa-topology-list` to do
  this, pass the prop and delete the override.

## 0.17.1 → 0.18.0

Breaking:

- `addressField.lookupStatusError` is gone. If you override it through `configureMessages` or a language
  pack, remove the override; `addressLookupFailed` is the message for that error.

```ts
// Before
configureMessages({ addressField: { lookupStatusError: (status) => `Lookup failed: ${status}` } })
// After
configureMessages({ addressField: { addressLookupFailed: (status) => `Lookup failed: ${status}` } })
```

Behaviour to review:

- `Toolbar.Group` with a choice folds tool by tool, not as a whole, so part of it can show beside More.
- `Menu`: rows with no icon line up with rows that have one, so such a row starts further in. A menu with
  no icons or ticks is unchanged.
- `AddressInput` and `AddressField`: a failed lookup shows new wording, and a line under the field. Tests
  that look for "Search failed" there need the new text.
- `loadMessagePack` now runs its loader even if a pack for the language is already registered, and the
  packs merge. To avoid the download, do not call it for a language you register yourself.
- Language packs: wording changed in all eleven. Update tests that assert translated strings.
- `formatRelative` from `glass-ux/data-table`: up to 20 seconds ahead now reads "just now".

New props: `Histogram.series` and `blend`; `BarChart.layout="overlay"`, `blend` and `BarSeries.color`;
`Autocomplete.errorText`; `OptionStatus.errorText`.

## 0.17.0 → 0.17.1

No code edits are needed.

Behaviour to review:

- `DataTable`: with rows selected on a table with pages, the pager stays in the Tab order after the
  bar's actions, and the status text next to it hides. On a narrow table the footer takes two lines.
- `registerMessagePack`: packs for one language merge instead of replacing. If you relied on a later
  pack removing an earlier pack's messages, that no longer happens.
- `SearchTrigger`: a custom `placeholder` now also becomes its accessible name, so tests that find it
  by the default name need that placeholder or their own `aria-label`.
- A link inside a `ContextMenu.Trigger`: the click that follows a long press which opened the menu no
  longer reaches the link's `onClick`.

## 0.16.2 → 0.17.0

Baked glass rendering has been removed. It had to return to the live blur whenever a scroller moved
its panels, and swapping panels to the blur and back made scrolling slower than the live blur alone
([Blur and scrolling](performance.md#blur-and-scrolling)). `glassRendering: "none"`, which draws no
blur at all, takes its place.

Code edits, where a project uses these:

- Replace or remove `glassRendering: "baked"`. It no longer type-checks, and at runtime it blurs live.

  ```ts
  // Before
  configureAppearance({ glassRendering: "baked" });

  // Keep the live blur: leave the setting out
  configureAppearance({});

  // Or draw no blur, for the smoothest scrolling
  configureAppearance({ glassRendering: "none" });
  ```

  With `"none"`, every backdrop filter is gone and Glass takes Frosted's fills, so review the look.
  A stored or exported theme that says `"baked"` still imports, and blurs live.
- Remove calls to `installBakedFrost`, and uses of `FROST_LIVE_ATTRIBUTE`, `FROST_READY_ATTRIBUTE`
  and `FROST_CANVAS_ATTRIBUTE`. `AppearanceProvider` no longer installs anything for this.
- CSS that reads `data-frost`, `data-frost-live`, `data-frost-canvas`, `--glass-frost-panel`,
  `--glass-frost-chrome` or `--glass-baked-*` no longer matches anything. Delete it.
- If you use selective stylesheets, run `glass-ux styles --scan` again.

Behaviour to review:

- Removable chips: `EntityIdentity` and `EntityChip` with `onRemove` now keep their link, `onOpen`,
  actions and preview. `Composer` context chips are links with a preview. Pass `preview={false}` to
  leave the preview out. Inside the chip's group, the part that opens is now its own element
  (`.fa-entity-chip-main`, `.fa-ai-chip-main`), so tests should find the link or button by role.
- `AlertDialog` and `confirm()`: an `onConfirm` that returns or resolves to exactly `false` now
  keeps the dialog open. Check any that return a boolean for another reason.
- `Toast`: tests or tools that find a toast with `getByRole("dialog")` or `getByRole("alertdialog")`
  need `getByRole("group", { name })`.
- `Autocomplete`: with nothing to show, the popup stays shut and `aria-expanded` is `false`. While
  suggestions are showing, Base UI still hides the rest of the page from assistive technology, as
  it does for every combobox popup.
- `Composer`: a rejecting `onSend` keeps the draft and is no longer an unhandled rejection, so a
  global rejection handler no longer sees it. Report the failure in `onSend`.
- `ReferenceInput`: the kind filter no longer wraps. It scrolls in one row, and Alt ←/→ brings the
  chosen kind into view.
- `WindowFrame.AppBar`: a `subtitle` that is an element, rather than a string or number, is no longer
  wrapped in a truncating paragraph. It is drawn as given, so give it its own truncation.
- `DataTable`: on a narrow toolbar, an active search can move the table's own tools to a second
  line. In cards, a value holding a one-line element gives way before the field's label.
- `AiStatusStrip`: below 26rem the state can take two lines.

## 0.16.1 → 0.16.2

No code edits are needed.

Behaviour to review:

- `Rail`: items that do not fit its height move into a More menu instead of scrolling, and the
  current section stays visible. Set `overflow="scroll"` on `Rail.Root` to keep the scrolling
  column.
- `TabBar`: the bar shows at most five tabs, More included, and fewer when a tab would be too
  narrow to read. The rest move into a More sheet. Bars with six or more `TabBar.Item`s now fold
  even on wider phones; raise `maxItems` to keep more in the bar. A `TabBar.More` you wrote lists
  the folded tabs before its own rows, and counts as one of the tabs.
- Sheet rows for folded tabs are buttons that click the tab, so they do not offer a browser's
  link actions. Tabs that need them can be written as `TabBar.MoreItem` links.

## 0.16.0 → 0.16.1

Code edits, where a project uses these:

- `FileKind` adds `"layered-image"`. Exhaustive switches and records keyed by `FileKind`
  need the new case. PSD, PSB, XCF, KRA, ORA, Affinity Photo and Paint.NET files now use
  that kind and the `file-layers` icon instead of `image`.

Behaviour to review:

- Dark Flat canvases use OKLCH lightness `0.18` across all palettes, down from `0.215`.
  Hue and chroma, light Flat and Glass canvases are unchanged.
- The 47 image-editing icons are new exports from `glass-ux/icons`; existing icon names
  and artwork are unchanged.

## 0.15.0 → 0.16.0

Behaviour to review:

- `colorWheelColor(value)` returns a stronger colour for the same value: the rim is now each hue's
  most saturated sRGB colour, and lightness moves toward it. A tint stored as the colour rather than
  the value will differ from one taken now; the stored `{ hue, amount }` values are unchanged.
- `ColorPicker`'s area is narrower for cyan, teal and yellow hues, so a colour sits further toward
  the rim than before, and an arrow key there moves chroma by a little less.
- `GradientPicker` without a value starts from `#2563eb` to `#c026d3`. Pass `defaultValue` to keep
  the old start.

## 0.14.0 → 0.15.0

Behaviour to review:

- In right-to-left pages, `CodeBlock`'s code, `InlineCode` and `DiffView` lay out left to right,
  so a DiffView's line numbers and signs move to the left. Pass `dir` to DiffView to keep the old
  order.
- A Slider in right-to-left text under a `DirectionProvider` draws each thumb at its value. Before,
  it sat one thumb's width past the end of the fill; a screenshot taken then will differ.

## 0.13.1 → 0.14.0

Code edits, where a project uses these:

- Selectors on inner class names. The classes were never public API, but a stylesheet or test
  may reach them:
  - `fa-avatar-crop` is `fa-image-cropper-frame`; `fa-avatar-crop-area`, `-image` and `-mask` are
    `fa-image-cropper-area`, `-image` and `-mask`; `fa-avatar-crop-drop` is
    `fa-image-cropper-overlay`. `fa-avatar-crop-current` stays.
  - `fa-avatar-dialog-status`, `-hint` and `-message` are `fa-image-crop-dialog-status`, `-hint`
    and `-message`. `fa-avatar-dialog` stays, alongside `fa-image-crop-dialog`.
  - ResultDiff's `.fa-ai-diff-rows`, `-line`, `-number`, `-sign` and `-text` are `.fa-diff-rows`,
    `-line`, `-number`, `-sign` and `-text`. `.fa-ai-diff` stays on the root.
  - `WindowFrame.StatusItem`'s label class is `fa-status-bar-label`, not `fa-window-status-label`.
    Other status classes stay, and each part also gains its `fa-status-bar-*` class.
- `HistogramProps` is a union of `HistogramValuesProps` and `HistogramBinnedProps`. An
  `interface` cannot extend a union: extend `HistogramValuesProps`, which is the old shape, or use
  a type alias.
- `ChartKind` adds `combo`, `funnel`, `radar` and `sankey`, and `DataTableStateChange` adds
  `expanded`. A `switch` that covers every member, or a `Record` keyed by either, needs the new
  cases. `onStateChange` passes a third argument, `{ unloaded }`, only for a selection change in a
  tree table.
- `useAriaShortcut` returns undefined for a chord such as `g e`, which `aria-keyshortcuts` cannot
  express. Code that spreads or asserts its value needs to allow for that.

Behaviour to review:

- `formatShortcut` and `Kbd` display each step of a shortcut with spaces: `formatShortcut("g e",
  "other")` is "G E", not "G e". A test that compares the text needs the new form.
- A palette command whose `shortcut` is a chord no longer runs on its last step alone. Run it
  through a `KeymapProvider`.
- `ImageLightbox` and `ResultImages` load the viewer the first time an image is opened, so the
  dialog arrives after the click rather than in the same tick. Tests need to wait for it.
- Lightbox thumbnails are one tab stop, the current picture, with the arrow keys, Home and End
  moving between them. Only thumbnails near the strip's view load. Tests that tab through
  thumbnails, or expect every thumbnail image to be requested, need updating. The viewer takes
  new keys (R, Shift+R, F, 1), and the zoom readout shows `1:1` at actual size.
- `Menu.Submenu`: a hover-opened submenu stays open for 300 ms after the pointer leaves, and
  moving to a sibling row closes it after the same delay. A test that hovers away and expects it
  gone at once needs to wait.
- `Segmented` and `SwatchPicker` fold to their menu in right-to-left text when they run out of
  room, instead of clipping. A right-to-left layout that clipped may now show the menu.
- `overflowsOwnBox` allows 2px rather than 1px, so a row at a fit boundary can stay on its wider
  form up to 2px past its box. A test that asserts the exact width of a fold needs a look.
- `cropImage` rejects with "The image could not be encoded." rather than "The photo could not be
  encoded.".
- Light mode code colours are darker, with new hues, in every palette: compare screenshots of code.
  Comments take the same ink as parameters and punctuation. Light Glass gives the code well a
  firmer fill, `--glass-fill-code`. A code block's `--fa-code-token-*` override still works.
- DiffView and ResultDiff have their own well, so a diff that sat directly on a panel now shows a
  ground of its own.
- Line numbers in DiffView, ResultDiff and CodeBlock use `--fg-muted`, so they read stronger.
- `AppShell` renders its boot script only in server HTML, so a client-rendered shell has no
  `script` element.
- `glassUx()` lists more dependencies, so the first dev server start optimises more of them once.

## 0.13.0 → 0.13.1

No code changes are required. Behaviour to review:

- A docked Sidebar's landmark (`nav`, or `aside` with `as="aside"`) is now its outer element.
  Role and name queries find the same landmark; a test that walks from the landmark to the
  pane's DOM parent will see one more level.
- With nested sidebars that share a shortcut, one sidebar now toggles rather than all of them.

## 0.12.1 → 0.13.0

No code changes are required; AppShell, SectionDrawer and Sheet keep their props and exports.
Behaviour to review:

- SectionDrawer groups have `role="group"` and keep collapsed rows in the page (hidden), so
  tests that counted rendered rows may count hidden ones. Items and group titles gain wrapper
  elements; class names on existing elements are unchanged, and the header subtitle is a
  `div` instead of a `p`. In a host without a CSS reset, group titles take the page font.
- ⌘B / Ctrl B does not toggle the drawer while typing in rich text, and "/" follows
  `configureShortcuts`.
- Brand icons keep their names but have new artwork; check screens that pair them with logos.

## 0.12.0 → 0.12.1

No code changes are required. The new `glass-ux/on-screen-keyboard` entry adds components
and messages; applications that override messages can add the `onScreenKeyboard` namespace.

## 0.11.7 → 0.12.0

Message overrides (`configureMessages`, `MessagesProvider`, language packs) are the only
code that may need edits.

- Removed messages, replaced by whole sentences that take the object: `splitPane.hide` and
  `splitPane.show` (use `hidePane` and `showPane`), `jsonTree.collapse` and `jsonTree.expand`
  (use `collapseNode` and `expandNode`), `referenceInput.matches` (use `noMatchesFor`).
  `noFor` now ends with the noun in parentheses in packs; the English text is unchanged.
- Application text is passed to messages as written, not lower-cased: `actions.moreOptions`,
  `referenceInput.noFor`, `toolActivity.copy`, `metric.minimumAverageMaximum` (`range`) and
  `dataTable.dateCondition`. The English defaults lower-case it themselves, so English output is
  the same; an override that expected lower case must lower-case it. New messages: `toolActivity.rowLabel`,
  `results.diffSummary`, `dataTable.groupSummary`, `map.mapLoadFailedAt`, `topology.clusterSummary`,
  the `byteUnits` namespace and the `durationField` word lists.
- `DataTableNoun`, `MapNoun` and a table result's `noun` accept a form per plural category
  (`one`, `few`, `many`, ...) besides `other`; `{ one, other }` keeps working. Counts choose
  the form with the locale's plural rules, so `formatCount` now follows them in every language.
- More text is passed on as written: `addressField.enterThe` and `checkThe` receive the
  country's field name ("Postcode"); `asks.chooseEntities`, `chooseOneEntity`, `search`,
  `find` and `enter` the application's noun or label; `dataTable.summaryPreset` the date
  preset ("Last 24 hours"); and the all-day event name uses the new `scheduler.allDayOn`
  sentence. English
  output is the same; a pack or override that expected lower case lower-cases it itself. New
  messages: `kanban` (`moveCard`, `moveToColumn`, `moveUp`, `moveDown`, `movedTo`,
  `moveNotSaved`), `dataTable.resultsFound`, `lightbox.shown`, `scheduler.allDayOn`.
- `KanbanMove.input` can be `"menu"` (the new Move menu) as well as `"pointer"` and
  `"keyboard"`; a `switch` over it needs a case. Kanban cards are list items with a named
  `group` inside (not `role="button"` on the item): tests that found a card with
  `getByRole("button")` use `getByRole("group")`.
- Byte sizes use the language's unit symbols ("1,5 Go" in French; English is unchanged), and
  `parseBytes` reads them and the locale's own digits. `formatDuration` writes non-English
  locales with `Intl.DurationFormat` where the runtime has it, and `parseDuration` takes a
  `locale` and reads that language's unit words; English output and input are unchanged.

## 0.11.6 → 0.11.7

No code changes are required. `AvatarSize` gains `"2xl"`; code that switches over every size
needs a case for it. TopologyCanvas now draws a dot grid behind the map; pass `grid={false}`
to keep the previous plain backdrop.

Stepper: `aria-current="step"` and the current highlight now follow `value`, not a step's
`status: "current"`. If you set `status: "current"` on a step other than `value`, set `value`
to that step instead. A step with an explicit `status` at `value` keeps its marker (a check
for `complete`) and gains the highlight.

## 0.11.5 → 0.11.6

No code changes are required.

## 0.11.4 → 0.11.5

No code changes are required. In narrow containers vertical tabs now show the horizontal tab
strip with a More menu instead of chips or a picker; replace `layout="chips"` or
`layout="select"` with `layout="tabs"`, and update tests or styles that targeted
`.fa-vtabs-picker` or `[data-layout="chips"]`. A section past the strip's width is reached
through More.

## 0.11.3 → 0.11.4

No code changes are required.

## 0.11.2 → 0.11.3

No code changes are required. A scrolling or `overflow: hidden` wrapper of your own that
holds controls at its edge can add `fa-focus-room`, or `var(--focus-reach)` to its padding,
so their focus rings are not cut off; remove any padding added to work around the settings
dialog's pane. The settings dialog's pane, the Kanban board and the JSON tree keep their
content where it was but extend 4px further under their scrollbars.

## 0.11.1 → 0.11.2

No code changes are required. Workarounds for these fixes can go: stopping pointer events
around menus in `renderEvent`, width limits around `actions`, and `useDraggable` in place of
`Draggable` for `liftKeys`. Sticky timeline rows now scroll away in narrow or crowded
timelines.

## 0.11.0 → 0.11.1

No code changes are required. Pass `confirmOnCancel` to `EntitySettingsDialog` where Cancel
should ask before discarding unsaved changes.

## 0.10.1 → 0.11.0

No code changes are required.

- `onSlotSelect` gets a second argument (`{ element }`) and `editable` may return a string. A
  callback typed with the old signatures still compiles.
- The Scheduler header puts `actions` before the view switch; without `actions` it is unchanged.

## 0.10.0 → 0.10.1

No code changes are required.

- `Markdown` in containers 34rem and wider uses 26px lines, so long answers and documents
  are taller. Update visual snapshots of wide Markdown.

## 0.9.14 → 0.10.0

No code changes are required.

- The root element now carries `data-style="glass"` (or `"flat"`). With Flat, it also
  reports `data-glass="solid"`, `data-background="plain"` and `data-motion="reduced"`
  whatever the stored choices are.
- The `DataTable` footer is a space step taller, so the selection bar can inset its
  buttons. Selecting rows still leaves the footer in place.

## 0.9.13 → 0.9.14

No code changes are required.

- A `DataTable` column header's accessible name is its label alone. Tests that matched the
  longer name ("Reorder Person column …") should match the label.

## 0.9.12 → 0.9.13

No code changes are required.

- A required `Combobox` or `ComboboxField` no longer shows its Clear button. Pass
  `clearable` to keep it, or `clearable={false}` to hide it on an optional one. CSS that hid
  the button (`.fa-combobox button[aria-label="Clear"]`) can go.
- Radios, radio cards and labelled checkboxes inside a `Field` each have their own id. Tests
  that found options by a shared id should find them by role and name.

## 0.9.11 → 0.9.12

No code changes are required.

- Built-in wording now comes from `glass-ux/i18n`. English text is unchanged except
  relative times and long durations, which `Intl` formats in the component's locale
  ("3 min ago" may read "3 minutes ago"); update text snapshots that assert them. To show
  another language, register its pack: `registerMessagePack(de)` from `glass-ux/i18n/de`.
- Library CSS uses logical properties (`margin-inline-start` rather than `margin-left`).
  Application CSS that overrides a library rule with the physical property now adds to it
  instead of replacing it; override the logical property.
- Server components can import the library: modules that need the client say so. Apps that
  wrapped library imports in their own `"use client"` files can keep them.
- Development warnings test `process.env.NODE_ENV !== "production"`. Vite, webpack, Next.js
  and esbuild define it; a custom bundler must too.
- Charts: `Threshold.tone` is optional. Passing `bands` (even `[]`) replaces the shading a
  status threshold implied before.
- `print.css` and `forced-colors.css` are unlayered so they win over component styles. An
  application with its own shell grid adds print rules for it (see docs/ui-rules.md R4.10).
- DataTable stores column order with the existing per-person column state; earlier stored
  preferences are read as before.

- Light mode is less washed out: the canvas is a step deeper (`--canvas` lightness 0.94,
  was 0.972), the colour fields are stronger, panel glass is a little clearer (fill 0.5)
  with a firmer edge and shadow, and `--fg-muted`, `--fg-subtle` and `--line` are darker.
  Visual snapshots of light-mode screens need updating. Dark mode is unchanged.
- The lighter chart tier (`--chart-l-a`, light mode) is 0.62 instead of 0.63, so every
  data colour keeps 3:1 on the clearer panel glass.
- `.canvas-silk` is now the artwork layer for every background with artwork, not only
  Silk. Keep it mounted once behind the shell; it hides itself for backgrounds without
  artwork and for Solid. CSS that set its `background` or `mask` should set
  `--canvas-overlay-colour`, `--canvas-overlay-fill` or `--canvas-overlay-mask` instead.
- `BACKGROUNDS` is now a mutable `BackgroundStyle[]` (like `PALETTES`) and
  `BackgroundStyle` accepts application ids from `defineBackground`. A `switch` over
  `BackgroundStyle` needs a `default` branch.
- The appearance controls now offer six more palettes and ten more backgrounds; an
  application with its own controls built from `PALETTES` and `BACKGROUNDS` gets them
  automatically. Lock or filter them with `configureAppearance` if a product should not.

## 0.9.10 → 0.9.11

No code changes are required.

- AI result files and composer attachments now show their kind (PDF, spreadsheet, archive,
  audio and so on) instead of the plain page, and JSON, YAML and XML show the data icon
  rather than the code icon. A test or snapshot that looked for `data-icon="code"` or
  `data-icon="file"` on those rows needs the new icon name.
- An application mapping file names or MIME types to icons can use `FileIcon` from
  `glass-ux/file-icon` (or `fileKind` for the kind alone), and colour kinds from its own CSS
  with `[data-file-kind]`.
- An `<img>` in an `AspectRatio` with its own loading and error handling can move to `Image`
  from `glass-ux/image`; give it the same `ratio`, and its `alt`.

## 0.9.9 → 0.9.10

No code changes are required.

- Charts keep breaking a line at missing samples. To join gaps with a dashed bridge instead,
  pass `gaps="bridge"` to `LineChart` or `AreaChart`; data that dropped nulls to avoid holes
  can keep them now.
- A `ConversationLog` keeps a reader at the end while an answer streams again; nothing to
  change. A test that waits for a completed answer and checks the log is at its end should
  pass consistently.
- A rule that hid a `Tree`'s group counts (`.fa-tree-count { display: none }`) can become
  `groupCounts={false}`.
- A `Tree` is unchanged unless you opt in. For an explorer, pass `selectableGroups` (branches
  select on click and open from the chevron), mark unloaded branches `hasChildren: true` and
  fetch them in `onLoadChildren`, and page long branches with `hasMore` and `onLoadMore`. A
  wrapper that turned group clicks into selections, or kept placeholder children to force a
  chevron, can go.
- Window actions are unchanged unless you wrap them. To stop a narrow window's actions pushing
  its controls out of the frame, wrap each action in `Window.Action` with a `label` (and an
  `icon` and `onSelect`, or `menu` content for a menu or a Segmented choice). Actions are
  `secondary` by default and fold into More; mark the one that must stay `priority="primary"`.
- A split view built in the application (a tree beside a table, a list above details) can
  move to `SplitPane` from `glass-ux/split-pane`. Its size is remembered per window kind
  inside a window body; pass `storageKey` elsewhere, or `storageKey={null}` to forget it.
- A stylesheet that clipped a range `Slider`'s track to stop it widening a scroll area
  (`overflow-x: clip` on `.fa-slider-track`) can go: the slider clips its own range, and
  that override also cut off the value bubble over a thumb at either end.

## 0.9.8 → 0.9.9

No code changes are required.

- Panels in `AppShell`'s routed view are now frosted like the drawer and inspector. Review
  screenshots of routed pages; with live rendering their frost drops out for the length of a
  route cross-fade.
- In a `ConversationLog` of 20 or more turns, scroll to a turn with
  `useConversationLog().scrollToTurn(index)` instead of `scrollIntoView` on its element.
- Under a `TooltipProvider` a `Tooltip` renders only its trigger, marked `data-fa-tooltip`,
  and one host per provider shows the bubble. Tests that inspected Base UI's per-trigger
  tooltip internals should hover or focus the trigger and check the visible bubble.
- A surface can choose its own level: `glass="reduced"` or `glass="solid"` on `Surface` and
  `Panel`, or `data-glass` on any element. It never goes more transparent than the page.

### Baked glass rendering (optional)

Baked rendering gives panels and chrome on the page canvas a copy of the canvas blurred once,
instead of a live blur every frame. It looks the same at rest and removes most compositor work
while anything animates (docs/performance.md, "Baked frost"). To use it:

1. Select it where you configure appearance, at module scope:

   ```ts
   configureAppearance({ defaults: { palette: "graphite" }, glassRendering: "baked" });
   ```

   With server rendering, call it before `appearanceBootScript()`, so the first frame
   carries `data-glass-rendering="baked"` on `<html>`.
2. Keep `AppearanceProvider` mounted; it bakes the canvas. Without the provider, call
   `applyAppearance` (or run the boot script) after `configureAppearance`, and call
   `installBakedFrost()` once at startup.
3. Draw the page canvas with `canvas-ambient` or `canvas-background` (and `canvas-silk` for
   Silk). Images in your own canvas must be same-origin or served with CORS; otherwise the
   materials keep the live blur.
4. If your Content Security Policy restricts images, allow `blob:` in `img-src`: the baked
   canvas is a `blob:` image.
5. Panels and chrome must sit on the canvas (the layout contract). A layer that rests over
   other content — a sticky header over a list, a panel overlapping another — would show the
   canvas through it; give it `glass-overlay` or `glass-float`, which always blur live.

Scrolling, sliding panes, dragged and floating windows, overlays and mode islands keep the
live blur automatically. Browsers without `background-clip: border-area`, and iOS and iPadOS,
keep it everywhere. Text on a baked panel may draw with subpixel antialiasing on Windows and
Linux, so pixel snapshots taken there can change.

## 0.9.7 → 0.9.8

No code changes are required.

- A local aspect-ratio box (padding-top hacks or your own `aspect-ratio` wrapper) can move
  to `AspectRatio` from `glass-ux/aspect-ratio`.
- Overrides for a full-screen window's background (`background-clip`, hiding `::before`),
  for the narrow scope icon's width, and `data-mode="dark"` on controls inside `glass-float`
  can go.
- Content on `glass-float` that set its own light text colour can rely on the float's
  `--fg` and `--fg-muted`.
- A click handler on `.fa-chart-hit` that read `aria-valuenow` can move to `LineChart`
  `onActivate`, and a drawn selection to `selected`.

## 0.9.6 → 0.9.7

No code changes are required.

- Managed windows show a Full screen control beside Pop out. Turn it off for a kind with
  `fullscreen: false` on its `WindowKindDefinition`. Content that drew its own Full screen
  button in `Window.Actions` can drop it and read `useWindow().fullscreen` instead.
- Tests that list a window's controls should expect `data-control="fullscreen"` after
  `popout` where the browser supports full screen (jsdom does not, so unit tests see no
  change).
- A pop-out route whose manager has no storage no longer needs its own handshake: the
  library asks the workspace for its state. Remove any shim that rebroadcast state for it.
- Your own Base UI portals inside a window should pass `container={popupContainer()}` so
  they open inside a window in full screen.

## 0.9.5 → 0.9.6

No code changes are required. Stand-in glyphs for sites (for example `IconMapPin` for an
office, `IconPackage` for a warehouse, `IconTag` for a shop) can move to `IconOffice`,
`IconWarehouse`, `IconStore`, `IconSchool`, `IconHospital` and `IconFactory`, and
organisation relationships to `IconPartner` and `IconSupplier`.

## 0.9.4 → 0.9.5

No code changes are required.

- To draw a window's scope with the application's own identity component, return `chip` and
  `icon` from `WindowScopes.describe` alongside `label`. A scope without them keeps the
  library's pill and `avatar`.

## 0.9.3 → 0.9.4

No code changes are required.

- A paged `DataTable` is unchanged. To load more as the reader scrolls, pass `infinite` and
  append each batch to `rows` (docs/data-filters.md, "Load more as the reader scrolls").
- With graphql-orm and Apollo Client, `connectionPagination()` from
  `glass-ux/adapters/graphql-orm` replaces a hand-written `fetchMore` `updateQuery` or field
  policy that concatenates `Edges`.

## 0.9.2 → 0.9.3

No code changes are required.

- A single-series `LineChart` or `AreaChart`, and a multi-series one with only one series
  visible, now shows the floating chart tooltip (`.fa-chart-tip`, portalled to the body)
  while hovered or under the keyboard cursor. Tests that expected no tooltip for one series,
  or that read the hovered value only from the head readout, should expect the tooltip; the
  head readout still updates. Tests that counted `.fa-chart-tip` elements on a page should
  allow for it.
- `PieChart`, `DonutChart` and `Sunburst` show the same tooltip in the full tier. Tests that
  took a screenshot or checked what covers the legend while a slice is hovered should
  account for it.

## 0.9.1 → 0.9.2

No code changes are required.

- A disabled menu row's reason is now its tooltip, not a line under the row. Tests that
  looked for the reason text (or `.fa-menu-reason`) inside the open menu should hover or
  arrow to the row and expect a `tooltip`, or check the row's accessible description.
- `reasonShown`, `reasonId` and `reasonRuns` are deprecated and do nothing for menus;
  remove them. They are planned for removal in 0.10.
- A chart's full-tier head has a second icon button, "Copy as CSV", after "View as table".
  Tests that selected the head's only button should select it by name.

## 0.9.0 → 0.9.1

No code changes are required.

- Browser tests that open a dialog from the keyboard and expect focus on the header close
  button should expect the first control instead (in a `SettingsDialog`, the current
  section's tab). Pass `initialFocus` to keep another target.
- A test that pressed Escape twice, once for a tooltip and once for its dialog, needs one
  press now.

## 0.8.3 → 0.9.0

0.9.0 removes the gallery and the deep import paths from the package, makes the formatting
locale configurable and renames the selection props on four components. None of these has an
alias, so update imports, locale setup and props before upgrading.

### Required changes

**The gallery is no longer in the package.** Remove imports of `glass-ux/gallery`,
`glass-ux/gallery/*` and `glass-ux/gallery/styles.css`. Link to the
[documentation site](https://dastari.github.io/glass-ux/) instead, or serve the
`glass-ux-docs.tar.gz` asset from the same release where the catalogue must be available
offline. Keep your own component examples in your application.

**Deep imports no longer resolve.** Import from the package's named entries; the
[API index](api/README.md) lists each component's entry. Anything only reachable through an
internal path is no longer public: copy it into your application, or ask for it to become an
entry.

| 0.8 | 0.9 |
| --- | --- |
| `glass-ux/ui/<family>/<file>` (e.g. `glass-ux/ui/button/button`) | `glass-ux/<family>` (e.g. `glass-ux/button`) |
| `glass-ux/lib/appearance/<file>` | `glass-ux/appearance` |
| `glass-ux/lib/actions/actions` | `glass-ux/actions` |
| `glass-ux/lib/fit-form` | `glass-ux/fit-form` |
| `glass-ux/lib/use-media-query` | `glass-ux/dialog` (`useMediaQuery`, `usePhoneLayout`, `PHONE_QUERY`) |
| `glass-ux/ui/data-table/cells/relative-time` | `glass-ux/data-table` |
| `glass-ux/ui/country-select/countries` | `glass-ux/country-select` |
| `glass-ux/shell/context-switcher/index` | `glass-ux/shell/context-switcher` |
| `glass-ux/shell/<file>`, `glass-ux/windows/<file>`, `glass-ux/ai/<file>` | `glass-ux/shell`, `glass-ux/windows`, `glass-ux/ai` or the named `glass-ux/ai/<part>` entry |
| `glass-ux/icons/generated/icons` | `glass-ux/icons` |

**Set the formatting locale.** Glass UX used to format everything as en-AU. It now follows
`<html lang>`, falling back to en-US. To keep Australian formats, set `<html lang="en-AU">`
or call `configureLocale("en-AU")` from `glass-ux/locale` beside `configureAppearance`.

- For SSR, call `configureLocale` with the same tag on the server and the client.
- To format one region differently, wrap it in `<LocaleProvider locale="…">`, or pass a
  component's `locale` prop.
- Schema helpers cannot see a provider: pass a field's explicit `locale` to its schema too.
- A custom chart `format` callback now receives the locale as its second argument.
- `parseMoney` and `parseBytes` read the locale's decimal mark, so in a locale such as de-DE
  `1.234,5` means 1234.5.

**Selection props.** Replace `onSelect` with `onSelectedIdChange` on `Tree`,
`TopologyCanvas`, `GeoMap` and `SessionNav`. The callback receives the id first; the object
`onSelect` received is `details.item`.

| Component | 0.8 | 0.9 |
| --- | --- | --- |
| `Tree` | `onSelect={(node) => setSelected(node.id)}` | `onSelectedIdChange={setSelected}` (node: `details.item`) |
| `TopologyCanvas` | `onSelect={setSelected}` | `onSelectedIdChange={(id) => setSelected(id)}` |
| `GeoMap` | `onSelect={(point) => select(point?.id ?? null)}` | `onSelectedIdChange={(id) => select(id)}` (point: `details.item`) |
| `SessionNav` | `activeId={id}` and `onSelect={(session) => open(session)}` | `selectedId={id}` and `onSelectedIdChange={(id, { item }) => open(item!)}` |

- A fixed `selectedId` with no handler stays fixed. Use `defaultSelectedId` to let the
  component keep the selection, and `selectedId={null}` to clear it.
- `onSelectedIdChange` does not fire when the selected item is pressed again. Handle the press
  separately if you relied on `onSelect` for that, for example to close a drawer.

### Review

- If your repository vendors the archive, commit only the `.tgz` and delete any unpacked copy.
- Source maps are no longer shipped. Debuggers show the compiled ES modules, which follow the
  source closely.
- `docs/api/typedoc.json` is gone. Read `docs/api/*.md` or the type declarations.
- Firefox ESR 140 now shows the theme colours. No code changes are needed.
- A `MapSilhouette` outside a map now fills its container, which needs a definite height.
  Remove any wrapper you added to clip or position it.

## 0.8.2 → 0.8.3

No code changes are required.

- Tests that find the date input of an AI date-time ask by the name "Date" should use the
  part's new name, "<label> Date" (for example "Date and time Date"), or the group name.
- Replace a native `<input type="time">` beside a `DateField` with `DateTimeField` or
  `TimeField` to get typed entry, the list of times and time zone handling.

## 0.8.1 → 0.8.2

No code changes are required.

- In Solid, controls, wells, soft tints and skeletons now have opaque fills. In Frosted,
  controls and wells are close to opaque. Review screenshots taken in those materials.
- Markdown with `wrapTableCells` shows every table row instead of a 14-row scroll box.

## 0.8.0 → 0.8.1

No code changes are required.

- The drag preview now renders in the top layer. Remove any z-index you set to raise it over
  dialogs.
- During a pointer drag a transparent shield covers the page and shows the cursor. Hover
  styles under the pointer pause until the drop.

## 0.7 → 0.8

0.8.0 renames the organisation switcher to a generic context switcher and removes the
names deprecated in 0.7. Neither has an alias, so update imports, props and CSS before
upgrading. Coming from 0.7.0 or 0.7.1, also read the 0.7.x sections below.

### Required changes

**`OrgSwitcher` is `ContextSwitcher`.** It switches any context: organisations, projects,
workspaces. Import it from `glass-ux/shell` or the new `glass-ux/shell/context-switcher`
entry. `glass-ux/shell/org-switcher` is gone.

```diff
- import { OrgSwitcher, useRecentOrganisations } from "glass-ux/shell";
+ import { ContextSwitcher, useRecentContexts } from "glass-ux/shell";

- <OrgSwitcher organisations={orgs} searchPlaceholder="Find a customer" … />
+ <ContextSwitcher items={orgs} labels={{ placeholder: "Find a customer" }} … />
```

| 0.7                                            | 0.8                                                 |
| ---------------------------------------------- | --------------------------------------------------- |
| `OrgSwitcher`, `OrgSwitcherProps`              | `ContextSwitcher`, `ContextSwitcherProps`           |
| `OrgSwitcherPanel`, `OrgSwitcherPanelProps`    | `ContextSwitcherPanel`, `ContextSwitcherPanelProps` |
| `OrgSwitcherRemote`                            | `ContextSwitcherRemote`                             |
| `OrgAvatar`, `OrgAvatarProps`, `OrgAvatarSize` | `ContextAvatar`, `ContextAvatarProps`, `ContextAvatarSize` |
| `describeOrgScope`                             | `describeContext`                                   |
| `SwitcherOrganisation`                         | `ContextItem`                                       |
| `OrgTree`, `OrgTint`                           | `ContextTree`, `ContextTint`                        |
| `buildOrgTree`                                 | `buildContextTree`                                  |
| `orgCode`, `orgInitials`, `orgTint`            | `contextCode`, `contextInitials`, `contextTint`     |
| `useRecentOrganisations`                       | `useRecentContexts`                                 |
| `glass-ux/shell/org-switcher`                  | `glass-ux/shell/context-switcher`                   |

Props and fields:

- `organisations` is `items` on `ContextSwitcher` and `ContextSwitcherPanel`.
- `searchPlaceholder` is gone; pass `labels={{ placeholder: "…" }}`.
- `OrgAvatar`'s `org` prop is `ContextAvatar`'s `item`.
- `ContextTree.ordered` entries are `{ item, depth }` (were `{ org, depth }`).
- A `SwitcherRow` carries `item` (was `org`), and its `kind` is `"item"` (was
  `"organisation"`). The list rows' `data-kind` attribute follows.
- `describeContext` returns `item` (was `org`).
- `SwitcherLabels.organisations` is `group`, and `SwitcherLabels` gains keys for every
  word the switcher shows or announces. Partial `labels` props still merge over the
  defaults. Code that builds a whole `SwitcherLabels` (for `switcherGroups`) should start
  from `switcherLabels(noun)` or `DEFAULT_SWITCHER_LABELS`.

CSS: `.fa-org-switcher*` classes are `.fa-context-switcher*`, and `.fa-org-avatar*` are
`.fa-context-avatar*`. Update stylesheets and test selectors that name them.

Unchanged: with no `labels`, the switcher still speaks of organisations, so its accessible
names ("Organisation: Northstar Studio", "Search organisations") and the default words stay
the same. `useRecentContexts` reads the same storage format under your key, so saved recents
survive.

**Deprecated names from 0.7 are removed.**

| Removed                                        | Use                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| `toWhere` on DataTable filter and search specs | `toCondition`                                                             |
| `WhereInput` from `glass-ux/data-table`        | `FilterCondition`                                                         |
| `EndpointStatus` (badge, data-table)           | `StatusKind`                                                              |
| DesktopSession `endpoint` prop                 | `target`                                                                  |
| `POPUP_OFFSET`, `POPUP_COLLISION_PADDING`      | Popups read `--popup-offset` and `--popup-collision`; override the tokens |

```diff
- filters.text({ field: "Hostname", toWhere: (value) => … })
+ filters.text({ field: "Hostname", toCondition: (value) => … })
- import type { WhereInput } from "glass-ux/data-table";
+ import type { FilterCondition } from "glass-ux/data-table";
- import type { EndpointStatus } from "glass-ux/badge";
+ import type { StatusKind } from "glass-ux/badge";
- <DesktopSession endpoint={device} … />
+ <DesktopSession target={device} … />
```

- `CustomFilterSpec` is an interface again and requires `toCondition`, so an interface may
  extend it. `CustomFilterConditionSpec`, the 0.7 union of the two names, is removed: use
  `CustomFilterSpec`, or `CustomFilterOptions` for the `filters.custom` argument.
- `DesktopSession`'s `target` is now required.
- `POPUP_OFFSET` and `POPUP_COLLISION_PADDING` have no replacement export. Positioning code
  of your own should read the `--popup-offset` and `--popup-collision` tokens, which follow
  UI scale and density.
- The GraphQL adapter keeps its own `toWhere()` function and `WhereInput` type.

### Other changes

No code changes are required. Drag and drop is a new entry, `glass-ux/drag-drop`. The
redrawn company and manufacturer icons keep their names; review screenshots that include
them.

- Scroll regions whose content fits no longer swallow the mouse wheel, so the page or pane
  around them scrolls. Remove workarounds that forwarded wheel events past a DataTable,
  Panel body, ScrollArea or window body. A region that overflows still stops the wheel at its
  ends, as before.

## 0.7.1 → 0.7.2

No code changes are required. Meters stay neutral while healthy unless you pass
`tone="data"`.

## 0.7.0 → 0.7.1

No code changes are required.

- Remove any workaround that pinned the docked Inspector's or drawer's width; AppShell sizes
  both panes again.
- Import `resolveActions` from `glass-ux/actions` instead of
  `glass-ux/lib/actions/actions`.
- A window body that is still loading is now announced as a `status` named "Loading
  window". Tests that find it by role should query `getByRole("status", { name: "Loading
  window" })`.

## 0.6 → 0.7

### Required changes

**The GraphQL filter adapter has its own entry.** The `where`/`evaluate` translation for
GraphQL ORM servers moved out of the core library. Core DataTable filters and search no
longer refer to any server shape.

```diff
- import { toWhere, searchWhere } from "glass-ux/lib/graphql-orm/where";
- import { evaluateWhere } from "glass-ux/lib/graphql-orm/evaluate";
+ import { toWhere, searchWhere, evaluateWhere } from "glass-ux/adapters/graphql-orm";
```

Every export keeps its name: `toWhere`, `searchWhere`, `columnWhere`, `columnEntries`,
`toFilterInput`, `decimalText`, `rfc3339`, `evaluateWhere`, `WhereInput`, `WhereOptions`
and `EvaluateOptions`. In-memory matching (`filterRows`, `matchesFilter`, `searchRows`)
stays in `glass-ux/data-table`.

**`CustomFilterSpec` is a type, not an interface.** A custom filter now requires exactly one
of `toCondition` or the deprecated `toWhere`. Object literals and `satisfies` checks are
unchanged. An interface that extends it must become an intersection:

```diff
- interface TagFilter extends CustomFilterSpec<string[]> {
-   suggestions: string[];
- }
+ type TagFilter = CustomFilterSpec<string[]> & {
+   suggestions: string[];
+ };
```

**Removed deep-import helpers.** These were reachable only through the wildcard paths and were
unused by the library:

| Removed                                        | Replacement                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `readMotionScale` from `glass-ux/ui/map/theme` | `motionScale()` from `glass-ux/appearance`                                                  |
| `fitRect` from `glass-ux/windows/geometry`     | `clamp` from the same module on each of `x`, `y`, `w`, `h`                                  |
| `stackOrder` from `glass-ux/windows/geometry`  | `windows.filter((w) => !w.poppedOut && w.layout !== "tiled").toSorted((a, b) => a.z - b.z)` |

### Deprecated names

The old names still work in 0.7 and will be removed in 0.8.

| Deprecated                                     | Use                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| `toWhere` on DataTable filter and search specs | `toCondition`                                                             |
| `WhereInput` from `glass-ux/data-table`        | `FilterCondition`                                                         |
| `EndpointStatus` (badge, data-table)           | `StatusKind`                                                              |
| `DesktopSession` `endpoint` prop               | `target`                                                                  |
| `POPUP_OFFSET`, `POPUP_COLLISION_PADDING`      | Popups read `--popup-offset` and `--popup-collision`; override the tokens |

The GraphQL adapter keeps its own `toWhere()` function and `WhereInput` type; those names
describe that server's `Where` input and are not deprecated.

### Behaviour to review

- **Command palette group order.** The default order is now
  `DEFAULT_PALETTE_GROUP_ORDER` (`["Recent", "*", "Actions", "Navigation"]`). It no longer
  places "Endpoints" and "Organisations" last. To keep the previous order, pass
  `groupOrder={[...DEFAULT_PALETTE_GROUP_ORDER, "Endpoints", "Organisations"]}` to
  `PaletteProvider`.
- **Tree default icons** are `IconFolder` (branches) and `IconFile` (leaves). Supply
  `icon` per node to restore device or organisation icons.
- **Popup gaps.** Every anchored popup uses `--popup-offset` (6px at the default scale), so
  popovers and preview cards sit 2px closer to their trigger; arrowed tooltips sit 12px
  away and context menus 3px. Gaps now follow UI scale and density.
- **Unavailable controls stay focusable.** Map, topology and calendar controls that cannot
  act are `aria-disabled` with a reason instead of `disabled`; at the minimum or maximum
  month the calendar's previous/next buttons remain in the tab order.
- **Button announcements.** A Button that tracks pending, success and failure renders a
  visually hidden polite live region beside itself. Pass `statusAnnouncement={false}` when
  the host already announces the outcome. Host selectors such as `:last-child` around such
  buttons may need adjusting.
- **Clearable inputs clear on Escape.** Any `Input` with `clearable` now clears on Escape,
  as `SearchField` already did.
- **`null` as a controlled value.** `Segmented` (`value`), `TagInput` (`value`),
  `MultiSelect` (`value`) and `Tree` (`expanded`) treat `null` like `undefined`
  (uncontrolled). `SwatchPicker` keeps `value={null}` as a controlled “nothing chosen”.
- **Opaque materials in Solid.** In Solid, reduced transparency and browsers without
  `backdrop-filter`, `glass-card` and `glass-float` are opaque. An overlay rendered inside a
  panel or chrome layer uses an opaque fill instead of a second blur.
- **DataTable cards** show the subtitle under the title and flow fields on wrapping lines by
  column priority. Below 36rem the toolbar stays on one row and search folds to an icon.
- **Motion.** Popups, dialogs, toasts and indicators use spring easing; under Still or the
  operating system's reduced-motion setting they remain instant, as before.
- **SwatchPicker folds instead of wrapping.** By default (`collapse="auto"`) the swatches
  stay on one line, and when they do not fit the box they are given the picker becomes one
  menu button showing the chosen swatch. It used to wrap onto more lines. Pass
  `collapse="none"` to keep every swatch and wrap, for example in a phone sheet. The picker
  also follows `SegmentedCollapseContext`, so a host that forces `"menu"` (the TopBar's module
  slot on a phone) folds a picker placed there; its own `collapse` prop wins. Tests that
  find swatches by name in a narrow box should open the menu (`Palette: Ocean`) and pick the
  `menuitemradio` instead.

### Package contents

- `dist/gallery/api.generated.json` and `demo-coverage.generated.json` are no longer
  published; no package export pointed at them.
- Declaration maps (`*.d.ts.map`) are no longer published. Go-to-definition opens the
  declaration file.
- Generated icons are tree-shakeable: importing one icon no longer bundles all of them.
