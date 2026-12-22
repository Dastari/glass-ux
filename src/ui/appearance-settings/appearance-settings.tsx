import { Radio as BaseRadio } from "@base-ui/react/radio"
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group"
import { useRef, useState, type ReactNode } from "react"
import { IconMoon, IconSun, IconSystem } from "../../icons/generated/icons.js"
import {
  BACKGROUND_LABELS,
  BACKGROUNDS,
  FONT_OPTIONS,
  isLocked,
  PALETTE_LABELS,
  PALETTES,
  prepareBackgroundImage,
  useAppearance,
  type Appearance,
  type BackgroundStyle,
  type CornerShape,
  type DarkCanvas,
  type FloatingChrome,
  type GlassRendering,
  type GlassVariant,
} from "../../lib/appearance/index.js"
import { cx } from "../../lib/cx.js"
import { useMessages } from "../../lib/i18n/use-messages.js"
import { formatPercent } from "../../lib/locale/intl.js"
import { useLocale } from "../../lib/locale/use-locale.js"
import { Button } from "../button/index.js"
import { ColorField } from "../color-picker/index.js"
import { FormGroup, FormStack } from "../form/index.js"
import { Segmented } from "../segmented/index.js"
import { Select } from "../select/index.js"
import { SettingRow } from "../setting-row/index.js"
import { Slider } from "../slider/index.js"
import { SwatchPicker } from "../swatch-picker/index.js"
import { appearanceSettingsMessages } from "./messages.js"

/**
 * The groups AppearanceSettings can show:
 *   style       Glass or Flat, Flat's floating bars, glass optics, blur on or off and the dark canvas (opt-in)
 *   theme       mode and palette
 *   colours     the person's own accent, second accent and canvas tint
 *   background  the canvas style, and a picture for the Picture background
 *   display     material, density and animation
 *   size        interface size
 *   shape       corner shape, corner rounding and line weight
 *   fonts       interface, heading and code fonts
 */
export type AppearanceSection = "style" | "theme" | "colours" | "background" | "display" | "size" | "shape" | "fonts"

/** The default groups: everything a person usually changes. Style, shape and fonts are opt-in. */
export const DEFAULT_APPEARANCE_SECTIONS: readonly AppearanceSection[] = ["theme", "colours", "background", "display", "size"]

export interface AppearanceSettingsProps {
  /** Which groups to show, in this order. Default: theme, colours, background, display and size. */
  sections?: readonly AppearanceSection[]
  /** Backgrounds to offer, in order. Default: every registered background (`BACKGROUNDS`). */
  backgrounds?: readonly BackgroundStyle[]
  /** Palettes to offer. Default: every registered palette (`PALETTES`). */
  palettes?: readonly string[]
  /**
   * What a setting the application locked with `configureAppearance({ locked })` looks like:
   * `"disable"` (default) shows it, unchangeable, with "Set by your organisation"; `"hide"` leaves it out.
   */
  locked?: "disable" | "hide"
  /**
   * What the rows Flat overrides (Material, Background and Animation) look like while the style
   * is Flat: `"disable"` (default) shows them, unchangeable, with "Not used in Flat"; `"hide"`
   * leaves them out. Their stored values are kept and apply again in Glass. Material and Blur stay
   * available while Flat's floating bars are glass.
   */
  flat?: "disable" | "hide"
  /** Show a "Reset to defaults" button after the groups. Default true. */
  reset?: boolean
  /** Wording overrides. */
  labels?: Partial<typeof appearanceSettingsMessages.defaults>
  /** Layout only. */
  className?: string
}

/**
 * A ready-made appearance panel: every preference the appearance runtime stores, as setting
 * rows in groups, applied as soon as they change and remembered per person. Put it in a
 * SettingsDialog section, a Sheet or a page; it needs an AppearanceProvider above it.
 * Settings the application locked are shown fixed (or hidden), and lists follow
 * `definePalette` and `defineBackground`.
 */
export function AppearanceSettings({
  sections = DEFAULT_APPEARANCE_SECTIONS,
  backgrounds = BACKGROUNDS,
  palettes = PALETTES,
  locked = "disable",
  flat: flatMode = "disable",
  reset = true,
  labels,
  className,
}: AppearanceSettingsProps) {
  const t = useMessages(appearanceSettingsMessages, { labels })
  const locale = useLocale()
  const { appearance, update, reset: resetAll } = useAppearance()
  const paletteNames: Readonly<Record<string, string>> = {
    ocean: t.paletteOcean,
    aurora: t.paletteAurora,
    emerald: t.paletteEmerald,
    sunset: t.paletteSunset,
    graphite: t.paletteGraphite,
    ruby: t.paletteRuby,
    lagoon: t.paletteLagoon,
    indigo: t.paletteIndigo,
    rose: t.paletteRose,
    moss: t.paletteMoss,
    sand: t.paletteSand,
    slate: t.paletteSlate,
  }


  /** A row for one knob: hidden or fixed when the application locked it. */
  const row = (key: keyof Appearance | Array<keyof Appearance>, render: (fixed: boolean) => ReactNode) => {
    const keys = Array.isArray(key) ? key : [key]
    const fixed = keys.every((k) => isLocked(k))
    if (fixed && locked === "hide") return null
    return render(fixed)
  }
  const note = (fixed: boolean, description: ReactNode) => (fixed ? t.locked : description)

  // Flat draws solid panels on a plain canvas, without motion: the rows for those do nothing there.
  const inFlat = appearance.style === "flat"
  // Glass on Flat's floating chrome has a level and a blur, so those rows apply again.
  const floatingGlass = inFlat && appearance.floatingChrome === "glass"
  /** A row Flat overrides: hidden, or fixed with "Not used in Flat", while the style is Flat. */
  const flatRow = (key: keyof Appearance | Array<keyof Appearance>, render: (fixed: boolean, overridden: boolean) => ReactNode) =>
    inFlat && flatMode === "hide" ? null : row(key, (fixed) => render(fixed || inFlat, inFlat && !fixed))
  /** Material or Blur: overridden by Flat unless its floating chrome is glass. */
  const glassRow: typeof flatRow = (key, render) => (floatingGlass ? row(key, (fixed) => render(fixed, false)) : flatRow(key, render))
  const flatNote = (fixed: boolean, overridden: boolean, description: ReactNode) => (overridden ? t.notInFlat : note(fixed, description))

  const groups: Record<AppearanceSection, () => ReactNode> = {
    style: () => {
      const rows = [
        row("style", (fixed) => (
          <SettingRow
            key="style"
            label={t.style}
            description={note(fixed, t.styleDescription)}
            disabled={fixed}
            control={
              <Segmented<"glass" | "flat">
                aria-label={t.style}
                disabled={fixed}
                value={appearance.style ?? "glass"}
                onValueChange={(style) => update({ style })}
                options={[
                  { value: "glass", label: t.styleGlass },
                  { value: "flat", label: t.styleFlat },
                ]}
              />
            }
          />
        )),
        inFlat ? row("floatingChrome", (fixed) => (
          <SettingRow
            key="floatingChrome"
            label={t.floatingChrome}
            description={note(fixed, t.floatingChromeDescription)}
            disabled={fixed}
            control={
              <Segmented<FloatingChrome>
                aria-label={t.floatingChrome}
                disabled={fixed}
                value={appearance.floatingChrome ?? "match"}
                onValueChange={(floatingChrome) => update({ floatingChrome })}
                options={[
                  { value: "match", label: t.styleFlat },
                  { value: "glass", label: t.styleGlass },
                ]}
              />
            }
          />
        )) : null,
        flatRow("glassVariant", (fixed, overridden) => (
          <SettingRow
            key="optics"
            label={t.glassOptics}
            description={flatNote(fixed, overridden, t.glassOpticsDescription)}
            disabled={fixed}
            control={
              <Segmented<GlassVariant>
                aria-label={t.glassOptics}
                disabled={fixed}
                value={appearance.glassVariant ?? "classic"}
                onValueChange={(glassVariant) => update({ glassVariant })}
                options={[
                  { value: "classic", label: t.opticsClassic },
                  { value: "optical", label: t.opticsOptical },
                  { value: "bezel", label: t.opticsBezel },
                  { value: "hybrid", label: t.opticsHybrid },
                  { value: "snell", label: t.opticsSnell },
                ]}
              />
            }
          />
        )),
        glassRow("glassRendering", (fixed, overridden) => (
          <SettingRow
            key="blur"
            label={t.blur}
            description={flatNote(fixed, overridden, t.blurDescription)}
            disabled={fixed}
            control={
              <Segmented<GlassRendering>
                aria-label={t.blur}
                disabled={fixed}
                value={appearance.glassRendering ?? "live"}
                onValueChange={(glassRendering) => update({ glassRendering })}
                options={[
                  { value: "live", label: t.blurOn },
                  { value: "none", label: t.blurOff },
                ]}
              />
            }
          />
        )),
        row("darkCanvas", (fixed) => (
          <SettingRow
            key="darkCanvas"
            label={t.darkCanvas}
            description={note(fixed, t.darkCanvasDescription)}
            disabled={fixed}
            control={
              <Segmented<DarkCanvas>
                aria-label={t.darkCanvas}
                disabled={fixed}
                value={appearance.darkCanvas ?? "default"}
                onValueChange={(darkCanvas) => update({ darkCanvas })}
                options={[
                  { value: "default", label: t.darkCanvasDefault },
                  { value: "black", label: t.darkCanvasBlack },
                  { value: "black-on-phones", label: t.darkCanvasPhones },
                ]}
              />
            }
          />
        )),
      ]
      return rows.some(Boolean) ? (
        <FormGroup key="style" label={t.style}>
          {rows}
        </FormGroup>
      ) : null
    },
    theme: () => (
      <FormGroup key="theme" label={t.theme}>
        {row("mode", (fixed) => (
          <SettingRow
            label={t.mode}
            description={note(fixed, t.modeDescription)}
            disabled={fixed}
            control={
              <Segmented<Appearance["mode"]>
                aria-label={t.mode}
                disabled={fixed}
                value={appearance.mode}
                onValueChange={(mode) => update({ mode })}
                options={[
                  { value: "light", label: t.light, icon: <IconSun /> },
                  { value: "dark", label: t.dark, icon: <IconMoon /> },
                  { value: "system", label: t.system, icon: <IconSystem /> },
                ]}
              />
            }
          />
        ))}
        {row("palette", (fixed) => (
          <SettingRow
            label={t.palette}
            description={note(fixed, t.paletteDescription)}
            disabled={fixed}
            control={
              <SwatchPicker
                aria-label={t.palette}
                disabled={fixed}
                value={appearance.accentColor ? null : appearance.palette}
                onValueChange={(palette) => update({ palette, accentHue: null, accentColor: null, accentColor2: null, canvasTint: null })}
                options={palettes.map((palette) => ({ value: palette, label: paletteNames[palette] ?? PALETTE_LABELS[palette] ?? palette, palette }))}
              />
            }
          />
        ))}
      </FormGroup>
    ),
    colours: () => {
      const rows = (
        [
          ["accentColor", t.accent, t.accentDescription],
          ["accentColor2", t.secondAccent, t.secondAccentDescription],
          ["canvasTint", t.tint, t.tintDescription],
        ] as const
      ).map(([key, label, description]) =>
        row(key, (fixed) => (
          <SettingRow
            key={key}
            label={label}
            description={note(fixed, description)}
            disabled={fixed}
            control={
              <ColorField
                aria-label={label}
                width="short"
                clearable
                placeholder={t.colourDefault}
                disabled={fixed || (key === "accentColor2" && !appearance.accentColor)}
                value={appearance[key] ?? null}
                onValueChange={(value) => update({ [key]: value })}
              />
            }
          />
        )),
      )
      return rows.some(Boolean) ? (
        <FormGroup key="colours" label={t.custom}>
          {rows}
        </FormGroup>
      ) : null
    },
    background: () =>
      flatRow(["background", "backgroundImage"], (fixed, overridden) => (
        <FormGroup key="background" label={t.background}>
          {overridden ? <p className="fa-appearance-note">{t.notInFlat}</p> : null}
          <BackgroundTiles
            label={t.background}
            messages={t}
            value={appearance.background ?? "silk"}
            options={backgrounds}
            disabled={fixed || isLocked("background")}
            onValueChange={(background) => update({ background })}
          />
          {appearance.background === "image" ? (
            <PictureRow
              t={t}
              disabled={fixed || isLocked("backgroundImage")}
              note={overridden ? t.notInFlat : undefined}
              hasPicture={Boolean(appearance.backgroundImage)}
              onPicture={(backgroundImage) => update({ background: "image", backgroundImage })}
            />
          ) : null}
        </FormGroup>
      )),
    display: () => (
      <FormGroup key="display" label={t.display}>
        {glassRow("glass", (fixed, overridden) => (
          <SettingRow
            label={t.material}
            description={flatNote(fixed, overridden, t.materialDescription)}
            disabled={fixed}
            control={
              <Segmented<Appearance["glass"]>
                aria-label={t.material}
                disabled={fixed}
                value={appearance.glass}
                onValueChange={(glass) => update({ glass })}
                options={[
                  { value: "full", label: t.glass },
                  { value: "reduced", label: t.frosted },
                  { value: "solid", label: t.solid },
                ]}
              />
            }
          />
        ))}
        {row("density", (fixed) => (
          <SettingRow
            label={t.density}
            description={note(fixed, t.densityDescription)}
            disabled={fixed}
            control={
              <Segmented<Appearance["density"]>
                aria-label={t.density}
                disabled={fixed}
                value={appearance.density}
                onValueChange={(density) => update({ density })}
                options={[
                  { value: "comfortable", label: t.comfortable },
                  { value: "compact", label: t.compact },
                ]}
              />
            }
          />
        ))}
        {flatRow("motion", (fixed, overridden) => (
          <SettingRow
            label={t.motion}
            description={flatNote(fixed, overridden, t.motionDescription)}
            disabled={fixed}
            control={
              <Segmented<Appearance["motion"]>
                aria-label={t.motion}
                disabled={fixed}
                value={appearance.motion}
                onValueChange={(motion) => update({ motion })}
                options={[
                  { value: "system", label: t.motionSystem },
                  { value: "full", label: t.animated },
                  { value: "reduced", label: t.still },
                ]}
              />
            }
          />
        ))}
      </FormGroup>
    ),
    size: () =>
      row("uiScale", (fixed) => (
        <FormGroup key="size" label={t.size}>
          <SettingRow
            label={t.size}
            description={note(fixed, t.sizeDescription)}
            disabled={fixed}
            control={
              <Slider
                className="fa-appearance-slider"
                aria-label={t.size}
                disabled={fixed}
                min={0.875}
                max={1.25}
                step={0.125}
                marks
                value={appearance.uiScale}
                format={(value) => formatPercent(locale, Math.round(value * 100))}
                onValueChange={(value) => update({ uiScale: value as number })}
              />
            }
          />
        </FormGroup>
      )),
    shape: () => (
      <FormGroup key="shape" label={t.shape}>
        {row("cornerShape", (fixed) => (
          <SettingRow
            label={t.cornerShape}
            description={note(fixed, t.cornerShapeDescription)}
            disabled={fixed}
            control={
              <Segmented<CornerShape>
                aria-label={t.cornerShape}
                disabled={fixed}
                value={appearance.cornerShape ?? "round"}
                onValueChange={(cornerShape) => update({ cornerShape })}
                options={[
                  { value: "round", label: t.cornerRound },
                  { value: "squircle", label: t.cornerSquircle },
                ]}
              />
            }
          />
        ))}
        {row("radiusScale", (fixed) => (
          <SettingRow
            label={t.radius}
            description={fixed ? t.locked : undefined}
            disabled={fixed}
            control={
              <Slider
                className="fa-appearance-slider"
                aria-label={t.radius}
                disabled={fixed}
                min={0}
                max={1.5}
                step={0.25}
                marks
                value={appearance.radiusScale}
                format={(value) => formatPercent(locale, Math.round(value * 100))}
                onValueChange={(value) => update({ radiusScale: value as number })}
              />
            }
          />
        ))}
        {row("borderWidth", (fixed) => (
          <SettingRow
            label={t.lineWeight}
            description={fixed ? t.locked : undefined}
            disabled={fixed}
            control={
              <Slider
                className="fa-appearance-slider"
                aria-label={t.lineWeight}
                disabled={fixed}
                min={0.5}
                max={2}
                step={0.5}
                marks
                value={appearance.borderWidth}
                format={(value) => `${value} px`}
                onValueChange={(value) => update({ borderWidth: value as number })}
              />
            }
          />
        ))}
      </FormGroup>
    ),
    fonts: () => (
      <FormGroup key="fonts" label={t.fonts}>
        {(
          [
            ["fontSans", t.fontSans, FONT_OPTIONS.sans],
            ["fontDisplay", t.fontDisplay, [{ id: "match", label: t.fontMatch }, ...FONT_OPTIONS.display]],
            ["fontMono", t.fontMono, FONT_OPTIONS.mono],
          ] as const
        ).map(([key, label, options]) =>
          row(key, (fixed) => (
            <SettingRow
              key={key}
              label={label}
              description={fixed ? t.locked : undefined}
              disabled={fixed}
              control={
                <Select
                  aria-label={label}
                  width="medium"
                  disabled={fixed}
                  value={appearance[key]}
                  onValueChange={(value) => value && update({ [key]: value })}
                  options={options.map((option) => ({ value: option.id, label: option.label }))}
                />
              }
            />
          )),
        )}
      </FormGroup>
    ),
  }

  return (
    <FormStack className={cx("fa-appearance-settings", className)}>
      {sections.map((section) => groups[section]())}
      {reset ? (
        <div className="fa-appearance-reset">
          <Button variant="secondary" size="sm" onClick={resetAll}>
            {t.reset}
          </Button>
        </div>
      ) : null}
    </FormStack>
  )
}

/** Background tiles: a radio group whose options preview the background, artwork included. */
function BackgroundTiles({
  messages,
  label,
  value,
  options,
  disabled,
  onValueChange,
}: {
  label: string
  messages: typeof appearanceSettingsMessages.defaults
  value: BackgroundStyle
  options: readonly BackgroundStyle[]
  disabled: boolean
  onValueChange: (value: BackgroundStyle) => void
}) {
  const backgroundNames: Readonly<Record<string, string>> = {
    silk: messages.backgroundSilk,
    mesh: messages.backgroundMesh,
    currents: messages.backgroundCurrents,
    waves: messages.backgroundWaves,
    contours: messages.backgroundContours,
    facets: messages.backgroundFacets,
    grid: messages.backgroundGrid,
    pixels: messages.backgroundPixels,
    circuit: messages.backgroundCircuit,
    network: messages.backgroundNetwork,
    skyline: messages.backgroundSkyline,
    harbour: messages.backgroundHarbour,
    forest: messages.backgroundForest,
    hills: messages.backgroundHills,
    garden: messages.backgroundGarden,
    plain: messages.backgroundPlain,
    image: messages.backgroundImage,
  }
  return (
    <BaseRadioGroup<BackgroundStyle>
      className="fa-appearance-backgrounds"
      aria-label={label}
      value={value}
      disabled={disabled}
      onValueChange={(next) => onValueChange(next)}
    >
      {options.map((background) => (
        <BaseRadio.Root key={background} value={background} className="fa-appearance-background fa-pressable" nativeButton render={<button type="button" />}>
          <span className="fa-appearance-background-preview canvas-ambient" data-background={background} aria-hidden>
            <span className="canvas-silk" data-background={background} data-contained />
          </span>
          <span className="fa-appearance-background-label">{backgroundNames[background] ?? BACKGROUND_LABELS[background] ?? background}</span>
        </BaseRadio.Root>
      ))}
    </BaseRadioGroup>
  )
}

/** The Picture background's picture: choose a file (downsized before it is stored) or remove it. */
function PictureRow({
  t,
  disabled,
  note,
  hasPicture,
  onPicture,
}: {
  t: typeof appearanceSettingsMessages.defaults
  disabled: boolean
  /** Shown in place of the description while the row does nothing ("Not used in Flat"). */
  note?: string
  hasPicture: boolean
  onPicture: (url: string | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState(false)
  return (
    <SettingRow
      label={t.picture}
      description={error ? undefined : (note ?? (disabled ? t.locked : t.pictureDescription))}
      error={error ? t.pictureError : undefined}
      status={error ? "error" : undefined}
      disabled={disabled}
      control={
        <span className="fa-appearance-picture">
          <Button size="sm" variant="secondary" disabled={disabled} onClick={() => input.current?.click()}>
            {t.choosePicture}
          </Button>
          {hasPicture ? (
            <Button size="sm" variant="ghost" disabled={disabled} onClick={() => onPicture(null)}>
              {t.removePicture}
            </Button>
          ) : null}
          <input
            ref={input}
            type="file"
            accept="image/*"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (!file) return
              try {
                onPicture(await prepareBackgroundImage(file))
                setError(false)
              } catch {
                setError(true)
              }
            }}
          />
        </span>
      }
    />
  )
}
