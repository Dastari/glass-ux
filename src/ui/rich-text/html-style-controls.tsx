import { Toolbar } from "@base-ui/react/toolbar";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getSelectionStyleValueForProperty, $patchStyleText } from "@lexical/selection";
import { $getSelection, $isRangeSelection, COMMAND_PRIORITY_LOW, SELECTION_CHANGE_COMMAND } from "lexical";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  IconCaseSensitive,
  IconChevronDown,
  IconHighlighter,
  IconPalette,
  IconText,
} from "../../icons/generated/icons.js";
import { useMessages } from "../../lib/i18n/index.js";
import { observeElementSizes } from "../../lib/resize-observer.js";
import { Button } from "../button/index.js";
import { ColorPicker } from "../color-picker/index.js";
import { Menu, MenuPrimitive } from "../menu/index.js";
import { Popover } from "../popover/index.js";
import { Tooltip } from "../tooltip/index.js";
import { richTextHtmlMessages } from "./html-messages.js";

const useIsoLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

/** Collapse the four text-style controls into one menu below this container width, in rem: the
 * full HTML toolbar, with Attach and the view switch, needs about 45rem on one line. */
const OVERFLOW_REM = 46;

/** Mail-safe font stacks; Default clears `font-family` so the reader's font applies. */
const FONT_FAMILIES = [
  { value: "", key: "fontDefault" },
  { value: "Arial, Helvetica, sans-serif", key: "fontSans" },
  { value: 'Georgia, "Times New Roman", serif', key: "fontSerif" },
  { value: '"Courier New", Courier, monospace', key: "fontMono" },
] as const;

/** Named sizes mapped to mail-safe px values; Normal clears `font-size`. */
const FONT_SIZES = [
  { value: "12px", key: "sizeSmall" }, // tokens:allow mail content font size
  { value: "", key: "sizeNormal" },
  { value: "18px", key: "sizeLarge" }, // tokens:allow mail content font size
  { value: "24px", key: "sizeHuge" }, // tokens:allow mail content font size
] as const;

/** Mail-safe text colour swatches (user content written into HTML, not theme colours). */
const TEXT_SWATCHES = [
  { value: "#000000", key: "swatchBlack" }, // tokens:allow mail content colour
  { value: "#4b5563", key: "swatchGrey" }, // tokens:allow mail content colour
  { value: "#b91c1c", key: "swatchRed" }, // tokens:allow mail content colour
  { value: "#c2410c", key: "swatchOrange" }, // tokens:allow mail content colour
  { value: "#a16207", key: "swatchAmber" }, // tokens:allow mail content colour
  { value: "#15803d", key: "swatchGreen" }, // tokens:allow mail content colour
  { value: "#0f766e", key: "swatchTeal" }, // tokens:allow mail content colour
  { value: "#1d4ed8", key: "swatchBlue" }, // tokens:allow mail content colour
  { value: "#6d28d9", key: "swatchPurple" }, // tokens:allow mail content colour
  { value: "#be185d", key: "swatchPink" }, // tokens:allow mail content colour
] as const;

/** Mail-safe highlight tints that keep dark ink readable on light mail pages. */
const HIGHLIGHT_SWATCHES = [
  { value: "#fef08a", key: "swatchYellow" }, // tokens:allow mail content colour
  { value: "#fde68a", key: "swatchAmber" }, // tokens:allow mail content colour
  { value: "#fed7aa", key: "swatchOrange" }, // tokens:allow mail content colour
  { value: "#fecaca", key: "swatchRed" }, // tokens:allow mail content colour
  { value: "#fbcfe8", key: "swatchPink" }, // tokens:allow mail content colour
  { value: "#e9d5ff", key: "swatchPurple" }, // tokens:allow mail content colour
  { value: "#bfdbfe", key: "swatchBlue" }, // tokens:allow mail content colour
  { value: "#99f6e4", key: "swatchTeal" }, // tokens:allow mail content colour
  { value: "#bbf7d0", key: "swatchGreen" }, // tokens:allow mail content colour
  { value: "#e5e7eb", key: "swatchGrey" }, // tokens:allow mail content colour
] as const;

/** Normalise `#rgb`, `#rrggbb` and `rgb(r, g, b)` to lowercase `#rrggbb` for swatch matching. */
function normalizeColour(raw: string): string {
  const value = raw.trim().toLowerCase();
  if (!value || value === "transparent" || value === "inherit" || value === "initial") return "";
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(value);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  if (/^#[0-9a-f]{6}$/.test(value)) return value;
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(value);
  if (rgb) {
    if (rgb[4] !== undefined && Number(rgb[4]) === 0) return "";
    const hex = [rgb[1], rgb[2], rgb[3]]
      .map((part) => Math.max(0, Math.min(255, Number(part))).toString(16).padStart(2, "0"))
      .join("");
    return `#${hex}`;
  }
  return value;
}

const normalizeFamily = (raw: string) =>
  raw.replace(/['"]/g, "").replace(/\s*,\s*/g, ", ").trim().toLowerCase();

function matchFontFamily(raw: string): string {
  const normalized = normalizeFamily(raw);
  if (!normalized) return "";
  const found = FONT_FAMILIES.find((item) => item.value && normalizeFamily(item.value) === normalized);
  return found ? found.value : raw.trim();
}

function matchFontSize(raw: string): string {
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return "";
  const found = FONT_SIZES.find((item) => item.value && item.value === normalized);
  return found ? found.value : normalized;
}

interface SwatchChoice {
  value: string;
  label: string;
}

function ColourPopover({
  open,
  onOpenChange,
  disabled,
  title,
  buttonLabel,
  clearLabel,
  customLabel,
  icon,
  value,
  swatches,
  onSelect,
  onCustomChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled?: boolean;
  title: string;
  buttonLabel: string;
  clearLabel: string;
  customLabel: string;
  icon: ReactNode;
  value: string;
  swatches: readonly SwatchChoice[];
  onSelect: (colour: string | null) => void;
  onCustomChange: (colour: string) => void;
}) {
  const [showCustom, setShowCustom] = useState(false);
  useEffect(() => {
    if (!open) setShowCustom(false);
  }, [open]);

  return (
    <Popover.Root open={open && !disabled} onOpenChange={onOpenChange}>
      <Popover.Trigger
        render={
          <Toolbar.Button
            disabled={disabled}
            focusableWhenDisabled={false}
            render={
              <Button
                type="button"
                variant={value ? "soft" : "ghost"}
                size="sm"
                icon={
                  <span className="fa-rich-text-color-icon">
                    {icon}
                    <span
                      className="fa-rich-text-color-bar"
                      data-empty={value ? undefined : ""}
                      style={value ? ({ "--_swatch": value } as CSSProperties) : undefined}
                      aria-hidden
                    />
                  </span>
                }
                aria-label={buttonLabel}
                disabled={disabled}
                onMouseDown={(event) => event.preventDefault()}
              />
            }
          />
        }
      />
      <Popover.Popup title={title} size="sm" align="start">
        <div className="fa-rich-text-color-popover">
          <div className="fa-rich-text-swatch-grid" role="group" aria-label={title}>
            {swatches.map((swatch) => (
              <Tooltip key={swatch.value} content={swatch.label}>
                <button
                  type="button"
                  className="fa-rich-text-swatch"
                  aria-label={swatch.label}
                  aria-pressed={value === swatch.value}
                  style={{ "--_swatch": swatch.value } as CSSProperties}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onSelect(swatch.value);
                    onOpenChange(false);
                  }}
                />
              </Tooltip>
            ))}
          </div>
          <div className="fa-rich-text-color-actions">
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onSelect(null);
                onOpenChange(false);
              }}
            >
              {clearLabel}
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              aria-expanded={showCustom}
              onClick={() => setShowCustom((prev) => !prev)}
            >
              {customLabel}
            </Button>
          </div>
          {showCustom ? (
            <ColorPicker
              size="sm"
              eyeDropper={false}
              aria-label={customLabel}
              value={/^#[0-9a-f]{6}$/i.test(value) ? value : undefined}
              onValueChange={onCustomChange}
            />
          ) : null}
        </div>
      </Popover.Popup>
    </Popover.Root>
  );
}

/**
 * HTML-format text style controls (font family, font size, text colour and highlight colour).
 * Lazy-loaded with the HTML engine; Markdown documents never import this module.
 * Collapses into a single Text styles menu when the editor container is narrow.
 */
export function HtmlStyleControls({
  disabled,
  restore,
}: {
  disabled?: boolean;
  restore: () => void;
}) {
  const messages = useMessages(richTextHtmlMessages);
  const [editor] = useLexicalComposerContext();
  const groupRef = useRef<HTMLSpanElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [highlightOpen, setHighlightOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [styles, setStyles] = useState({
    color: "",
    backgroundColor: "",
    fontFamily: "",
    fontSize: "",
  });

  useEffect(() => {
    if (disabled) {
      setFontOpen(false);
      setSizeOpen(false);
      setColorOpen(false);
      setHighlightOpen(false);
      setOverflowOpen(false);
    }
  }, [disabled]);

  useIsoLayoutEffect(() => {
    const container = groupRef.current?.closest<HTMLElement>(".fa-rich-text");
    if (!container) return;
    const measure = () => {
      const width = container.clientWidth;
      if (width <= 0) return;
      const rootFont = Number.parseFloat(getComputedStyle(container.ownerDocument.documentElement).fontSize) || 16;
      setCollapsed(width < rootFont * OVERFLOW_REM);
    };
    measure();
    const observer = observeElementSizes(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const refresh = () => {
      const next = $getSelection();
      if (!$isRangeSelection(next)) return;
      const color = normalizeColour($getSelectionStyleValueForProperty(next, "color", ""));
      const backgroundColor = normalizeColour($getSelectionStyleValueForProperty(next, "background-color", ""));
      const fontFamily = matchFontFamily($getSelectionStyleValueForProperty(next, "font-family", ""));
      const fontSize = matchFontSize($getSelectionStyleValueForProperty(next, "font-size", ""));
      setStyles((prev) =>
        prev.color === color &&
        prev.backgroundColor === backgroundColor &&
        prev.fontFamily === fontFamily &&
        prev.fontSize === fontSize
          ? prev
          : { color, backgroundColor, fontFamily, fontSize },
      );
    };
    const cleanup = [
      editor.registerUpdateListener(({ editorState }) => editorState.read(refresh)),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          refresh();
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
    ];
    return () => cleanup.forEach((remove) => remove());
  }, [editor]);

  const applyStyle = (patch: Record<string, string | null>, focusEditor = true) => {
    if (disabled || !editor.isEditable()) return;
    editor.update(() => {
      restore();
      const selection = $getSelection();
      if ($isRangeSelection(selection)) $patchStyleText(selection, patch);
    });
    if (focusEditor) editor.focus();
  };

  const fonts = FONT_FAMILIES.map((item) => ({ value: item.value, label: messages[item.key] }));
  const sizes = FONT_SIZES.map((item) => ({ value: item.value, label: messages[item.key] }));
  const textSwatches = TEXT_SWATCHES.map((item) => ({ value: item.value, label: messages[item.key] }));
  const highlightSwatches = HIGHLIGHT_SWATCHES.map((item) => ({ value: item.value, label: messages[item.key] }));

  const fontLabel = fonts.find((item) => item.value === styles.fontFamily)?.label ?? (styles.fontFamily || messages.fontDefault);
  const sizeLabel = sizes.find((item) => item.value === styles.fontSize)?.label ?? (styles.fontSize || messages.sizeNormal);
  const colorLabel = textSwatches.find((item) => item.value === styles.color)?.label ?? (styles.color || messages.automatic);
  const highlightLabel = highlightSwatches.find((item) => item.value === styles.backgroundColor)?.label ?? (styles.backgroundColor || messages.none);
  const hasStyle = Boolean(styles.color || styles.backgroundColor || styles.fontFamily || styles.fontSize);

  return (
    <span ref={groupRef} className="fa-rich-text-styles" data-collapsed={collapsed ? "" : undefined}>
      {collapsed ? (
        <Menu.Root open={overflowOpen && !disabled} onOpenChange={setOverflowOpen}>
          <MenuPrimitive.Trigger
            render={
              <Toolbar.Button
                disabled={disabled}
                focusableWhenDisabled={false}
                render={
                  <Button
                    type="button"
                    variant={hasStyle ? "soft" : "ghost"}
                    size="sm"
                    icon={<IconPalette />}
                    iconEnd={<IconChevronDown />}
                    aria-label={messages.textStyles}
                    disabled={disabled}
                    onMouseDown={(event) => event.preventDefault()}
                  />
                }
              />
            }
          />
          <Menu.Popup align="start">
            <Menu.Submenu icon={<IconText />} label={messages.font}>
              <MenuPrimitive.RadioGroup
                value={styles.fontFamily}
                onValueChange={(next) => applyStyle({ "font-family": next || null })}
              >
                {fonts.map((item) => (
                  <Menu.RadioItem
                    key={item.value || "default"}
                    value={item.value}
                    closeOnClick
                    style={item.value ? { fontFamily: item.value } : undefined}
                  >
                    {item.label}
                  </Menu.RadioItem>
                ))}
              </MenuPrimitive.RadioGroup>
            </Menu.Submenu>
            <Menu.Submenu icon={<IconCaseSensitive />} label={messages.fontSize}>
              <MenuPrimitive.RadioGroup
                value={styles.fontSize}
                onValueChange={(next) => applyStyle({ "font-size": next || null })}
              >
                {sizes.map((item) => (
                  <Menu.RadioItem key={item.value || "normal"} value={item.value} closeOnClick>
                    {item.label}
                  </Menu.RadioItem>
                ))}
              </MenuPrimitive.RadioGroup>
            </Menu.Submenu>
            <Menu.Submenu icon={<IconPalette />} label={messages.textColour}>
              <MenuPrimitive.RadioGroup
                value={styles.color}
                onValueChange={(next) => applyStyle({ color: next || null })}
              >
                <Menu.RadioItem value="" closeOnClick>
                  {messages.automatic}
                </Menu.RadioItem>
                {textSwatches.map((swatch) => (
                  <Menu.RadioItem key={swatch.value} value={swatch.value} closeOnClick>
                    <span
                      className="fa-rich-text-menu-swatch"
                      style={{ "--_swatch": swatch.value } as CSSProperties}
                      aria-hidden
                    />
                    {swatch.label}
                  </Menu.RadioItem>
                ))}
              </MenuPrimitive.RadioGroup>
            </Menu.Submenu>
            <Menu.Submenu icon={<IconHighlighter />} label={messages.highlightColour}>
              <MenuPrimitive.RadioGroup
                value={styles.backgroundColor}
                onValueChange={(next) => applyStyle({ "background-color": next || null })}
              >
                <Menu.RadioItem value="" closeOnClick>
                  {messages.none}
                </Menu.RadioItem>
                {highlightSwatches.map((swatch) => (
                  <Menu.RadioItem key={swatch.value} value={swatch.value} closeOnClick>
                    <span
                      className="fa-rich-text-menu-swatch"
                      style={{ "--_swatch": swatch.value } as CSSProperties}
                      aria-hidden
                    />
                    {swatch.label}
                  </Menu.RadioItem>
                ))}
              </MenuPrimitive.RadioGroup>
            </Menu.Submenu>
          </Menu.Popup>
        </Menu.Root>
      ) : (
        <>
          <Menu.Root open={fontOpen && !disabled} onOpenChange={setFontOpen}>
            <MenuPrimitive.Trigger
              render={
                <Toolbar.Button
                  disabled={disabled}
                  focusableWhenDisabled={false}
                  render={
                    <Button
                      type="button"
                      variant={styles.fontFamily ? "soft" : "ghost"}
                      size="sm"
                      icon={<IconText />}
                      aria-label={messages.fontButton(fontLabel)}
                      disabled={disabled}
                      onMouseDown={(event) => event.preventDefault()}
                    />
                  }
                />
              }
            />
            <Menu.Popup align="start">
              <MenuPrimitive.RadioGroup
                value={styles.fontFamily}
                onValueChange={(next) => applyStyle({ "font-family": next || null })}
              >
                {fonts.map((item) => (
                  <Menu.RadioItem
                    key={item.value || "default"}
                    value={item.value}
                    closeOnClick
                    style={item.value ? { fontFamily: item.value } : undefined}
                  >
                    {item.label}
                  </Menu.RadioItem>
                ))}
              </MenuPrimitive.RadioGroup>
            </Menu.Popup>
          </Menu.Root>
          <Menu.Root open={sizeOpen && !disabled} onOpenChange={setSizeOpen}>
            <MenuPrimitive.Trigger
              render={
                <Toolbar.Button
                  disabled={disabled}
                  focusableWhenDisabled={false}
                  render={
                    <Button
                      type="button"
                      variant={styles.fontSize ? "soft" : "ghost"}
                      size="sm"
                      icon={<IconCaseSensitive />}
                      aria-label={messages.fontSizeButton(sizeLabel)}
                      disabled={disabled}
                      onMouseDown={(event) => event.preventDefault()}
                    />
                  }
                />
              }
            />
            <Menu.Popup align="start">
              <MenuPrimitive.RadioGroup
                value={styles.fontSize}
                onValueChange={(next) => applyStyle({ "font-size": next || null })}
              >
                {sizes.map((item) => (
                  <Menu.RadioItem key={item.value || "normal"} value={item.value} closeOnClick>
                    {item.label}
                  </Menu.RadioItem>
                ))}
              </MenuPrimitive.RadioGroup>
            </Menu.Popup>
          </Menu.Root>
          <ColourPopover
            open={colorOpen}
            onOpenChange={setColorOpen}
            disabled={disabled}
            title={messages.textColour}
            buttonLabel={messages.textColourButton(colorLabel)}
            clearLabel={messages.automatic}
            customLabel={messages.customColour}
            icon={<IconPalette />}
            value={styles.color}
            swatches={textSwatches}
            onSelect={(colour) => applyStyle({ color: colour })}
            onCustomChange={(colour) => applyStyle({ color: colour }, false)}
          />
          <ColourPopover
            open={highlightOpen}
            onOpenChange={setHighlightOpen}
            disabled={disabled}
            title={messages.highlightColour}
            buttonLabel={messages.highlightColourButton(highlightLabel)}
            clearLabel={messages.none}
            customLabel={messages.customColour}
            icon={<IconHighlighter />}
            value={styles.backgroundColor}
            swatches={highlightSwatches}
            onSelect={(colour) => applyStyle({ "background-color": colour })}
            onCustomChange={(colour) => applyStyle({ "background-color": colour }, false)}
          />
        </>
      )}
    </span>
  );
}
