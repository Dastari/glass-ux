import { DocsDirection, LANGUAGES, restoreDocsLanguage, setDocsLanguage, useDocsLanguage, type DocsLanguage } from "./language.js";
import { createRoot } from "react-dom/client";
import {
  createContext,
  lazy,
  Suspense,
  use,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  Link,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import {
  AppearanceProvider,
  useAppearance,
  PALETTES,
  PALETTE_LABELS,
  BACKGROUNDS,
  BACKGROUND_LABELS,
  configureAppearance,
  type Appearance,
  type CornerShape,
  type GlassRendering,
  type GlassVariant,
  type VisualStyle,
} from "glass-ux/appearance";
import { ActionProvider } from "glass-ux/actions";
import { PaletteProvider } from "glass-ux/command-palette";
import { TooltipProvider } from "glass-ux/tooltip";
import { Segmented } from "glass-ux/segmented";
import { SwatchPicker } from "glass-ux/swatch-picker";
import { Select } from "glass-ux/select";
import { Button } from "glass-ux/button";
import { ButtonLink } from "glass-ux/button-link";
import { Dialog } from "glass-ux/dialog";
import { Popover } from "glass-ux/popover";
import { Sidebar, SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from "glass-ux/sidebar";
import { BrandMark } from "glass-ux/brand";
import { DOCUMENTATION_VERSION } from "glass-ux/gallery/release.generated";
import {
  IconSun,
  IconMoon,
  IconSystem,
  IconSidebar,
  IconSettings,
  IconGithub,
  IconCode,
} from "glass-ux/icons";
import { Skeleton } from "glass-ux/skeleton";
// Navigation reads metadata modules only; each route's content loads on demand.
import { sections } from "glass-ux/gallery/registry";
import { componentFamilies } from "glass-ux/gallery/component-families";
import { libraryGuides } from "glass-ux/gallery/library-guides";
import { templates } from "glass-ux/gallery/template-catalogue";
import { configureDemoBrand } from "glass-ux/gallery/fixtures/brand";
import { DocsKitProvider } from "glass-ux/gallery/site";
import { site } from "glass-ux/gallery/site.generated";
import "./styles.css";

const Showcase = lazy(() =>
  import("./showcase").then((module) => ({ default: module.Showcase })),
);
const ComponentDocumentation = lazy(() =>
  import("glass-ux/gallery/documentation").then((module) => ({
    default: module.ComponentDocumentation,
  })),
);
const FoundationDocumentation = lazy(() =>
  import("glass-ux/gallery/documentation").then((module) => ({
    default: module.FoundationDocumentation,
  })),
);
const TemplateDocumentation = lazy(() =>
  import("glass-ux/gallery/template-documentation").then((module) => ({
    default: module.TemplateDocumentation,
  })),
);
const TemplatePreview = lazy(() =>
  import("glass-ux/gallery/template-documentation").then((module) => ({
    default: module.TemplatePreview,
  })),
);
const LibraryGuide = lazy(() =>
  import("glass-ux/gallery/guide").then((module) => ({
    default: module.LibraryGuide,
  })),
);

/**
 * A route's placeholder while its code loads: the document column's heading and opening
 * lines, in the place the page will occupy, so the shell and toolbar never move.
 */
function RouteLoading() {
  return (
    <div
      className="docs-route-loading"
      role="status"
      aria-label="Loading the page"
    >
      <Skeleton.Text type="display" width="45%" />
      <Skeleton.Text lines={3} />
      <Skeleton.Block className="docs-route-loading-block" radius="surface" />
    </div>
  );
}

configureDemoBrand();
configureAppearance({
  themeColor: true,
  defaults: {
    palette: "ocean",
    glassVariant: "hybrid",
    style: import.meta.env.VITE_GLASS_UX_STYLE === "flat" ? "flat" : "glass",
  },
});

const CORNER_SHAPE_OPTIONS: Array<{ value: CornerShape; label: string }> = [
  { value: "round", label: "Round" },
  { value: "squircle", label: "Squircle" },
];

const RENDERING_OPTIONS: Array<{ value: GlassRendering; label: string }> = [
  { value: "live", label: "Live" },
  { value: "none", label: "None" },
];

const LIQUID_VARIANT_OPTIONS: Array<{ value: GlassVariant; label: string; fullLabel: string }> = [
  { value: "classic", label: "Classic", fullLabel: "Classic Glass" },
  { value: "optical", label: "Optical", fullLabel: "Liquid Optical (Pure CSS)" },
  { value: "bezel", label: "Bezel", fullLabel: "Liquid Bezel (Split Ring)" },
  { value: "hybrid", label: "Hybrid", fullLabel: "Liquid Hybrid (Two-Tier)" },
  { value: "snell", label: "Snell", fullLabel: "Liquid Snell (Full SVG)" },
];

function RepositoryLink() {
  return (
    <ButtonLink
      href="https://github.com/Dastari/glass-ux"
      target="_blank"
      rel="noopener noreferrer"
      variant="ghost"
      size="sm"
      className="docs-repository-link"
      icon={<IconGithub />}
      aria-label="Glass UX on GitHub"
      title="GitHub repository"
    >
      {null}
    </ButtonLink>
  );
}

const COMPONENT_GROUPS = ["Components", "Patterns", "Charts", "AI"] as const;
function componentGroup(family: string) {
  return family === "charts"
    ? "Charts"
    : family === "ai"
      ? "AI"
      : ["shell", "windows"].includes(family)
        ? "Patterns"
        : "Components";
}
const foundations = sections.filter(
  (section) => section.group === "Foundations",
);

/**
 * A directory group: a remembered disclosure, or while searching an open group of its matches
 * (every match shows, whatever the group's remembered state).
 */
function DirectoryGroup({
  id,
  title,
  count,
  searching,
  children,
}: {
  id: string;
  title: string;
  count: number;
  searching: boolean;
  children: ReactNode;
}) {
  return (
    <Sidebar.Group id={id} collapsible={!searching}>
      <Sidebar.GroupLabel count={searching ? undefined : count}>
        {title}
      </Sidebar.GroupLabel>
      <Sidebar.GroupContent>
        <Sidebar.Menu>{children}</Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>
  );
}

/** One destination: its label with the search's matches marked, and the route's link. */
function DirectoryLink({
  label,
  query,
  active = false,
  icon,
  link,
  onClick,
}: {
  label: string;
  query: string;
  active?: boolean;
  icon?: ReactNode;
  link: ReactElement;
  onClick: () => void;
}) {
  return (
    <Sidebar.MenuItem>
      <Sidebar.MenuButton icon={icon} active={active} render={link} onClick={onClick}>
        <Sidebar.Match text={label} query={query} />
      </Sidebar.MenuButton>
    </Sidebar.MenuItem>
  );
}

/** The expanded controls' size: md in the phone sheet, sm in the desktop popover. */
const ChoiceSize = createContext<"sm" | "md">("md");

function AppearanceChoices<V extends string>({
  label,
  value,
  options,
  onValueChange,
  disabled = false,
}: {
  label: string;
  value: V;
  options: Array<{ value: V; label: string; icon?: ReactNode }>;
  onValueChange: (value: V) => void;
  disabled?: boolean;
}) {
  const size = use(ChoiceSize);
  return (
    <div className={disabled ? "docs-appearance-control docs-glass-only" : "docs-appearance-control"}>
      <span className="type-label">{label}</span>
      <div className="docs-appearance-options" role="group" aria-label={label}>
        {options.map((option) => (
          <Button
            key={option.value}
            variant={value === option.value ? "soft" : "secondary"}
            size={size}
            icon={option.icon}
            aria-pressed={value === option.value}
            disabled={disabled}
            onClick={() => onValueChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The components' interface language in the appearance sheet: touch-sized choices like the rest. */
function LanguageChoices() {
  const { language } = useDocsLanguage();
  return (
    <AppearanceChoices<DocsLanguage>
      label="Interface language"
      value={language}
      onValueChange={(next) => void setDocsLanguage(next)}
      options={LANGUAGES.map((option) => ({ value: option.value, label: option.label }))}
    />
  );
}

/** The components' interface language; the docs' own prose stays English. */
function LanguageSelect() {
  const { language } = useDocsLanguage();
  return (
    <Select<DocsLanguage>
      size="sm"
      className="docs-language-select"
      aria-label="Interface language"
      value={language}
      onValueChange={(next) => {
        if (next) void setDocsLanguage(next);
      }}
      options={LANGUAGES.map((option) => ({ value: option.value, label: option.label }))}
    />
  );
}

function Toolbar({ expanded = false }: { expanded?: boolean }) {
  const { appearance, update } = useAppearance();
  const rendering = appearance.glassRendering ?? "live";
  const variant = appearance.glassVariant ?? "classic";
  const cornerShape = appearance.cornerShape ?? "round";
  const setGlassRendering = (glassRendering: GlassRendering) => update({ glassRendering });
  const setGlassVariant = (glassVariant: GlassVariant) =>
    update({ style: "glass", glass: "full", glassRendering: "live", glassVariant });
  const setCornerShape = (next: CornerShape) => update({ cornerShape: next });
  const choiceSize = use(ChoiceSize);
  const flat = appearance.style === "flat";
  if (expanded)
    return (
      <div
        className="docs-toolbar"
        data-expanded=""
        role="region"
        aria-label="Appearance controls"
      >
        <AppearanceChoices<VisualStyle>
          label="Visual style"
          value={appearance.style ?? "glass"}
          onValueChange={(style) => update({ style })}
          options={[{ value: "flat", label: "Flat" }, { value: "glass", label: "Glass" }]}
        />
        <AppearanceChoices<Appearance["mode"]>
          label="Mode"
          value={appearance.mode}
          onValueChange={(mode) => update({ mode })}
          options={[
            { value: "light", label: "Light", icon: <IconSun /> },
            { value: "dark", label: "Dark", icon: <IconMoon /> },
            { value: "system", label: "Match system", icon: <IconSystem /> },
          ]}
        />
        <div className="docs-appearance-control">
          <span className="type-label">Palette</span>
          <SwatchPicker
            aria-label="Palette"
            size={choiceSize}
            collapse="none"
            value={appearance.palette}
            onValueChange={(palette) => update({ palette, accentHue: null })}
            options={PALETTES.map((palette) => ({
              value: palette,
              label: PALETTE_LABELS[palette] ?? palette,
              palette,
            }))}
          />
        </div>
        <AppearanceChoices<Appearance["glass"]>
          label="Material"
          value={flat ? "solid" : appearance.glass}
          disabled={flat}
          onValueChange={(glass) => update({ glass })}
          options={[
            { value: "full", label: "Glass" },
            { value: "reduced", label: "Frosted" },
            { value: "solid", label: "Solid" },
          ]}
        />
        <AppearanceChoices<GlassVariant>
          label="Glass optics"
          value={variant}
          onValueChange={setGlassVariant}
          options={LIQUID_VARIANT_OPTIONS.map((option) => ({
            value: option.value,
            label: option.fullLabel,
          }))}
        />
        <AppearanceChoices<CornerShape>
          label="Corners"
          value={cornerShape}
          onValueChange={setCornerShape}
          options={CORNER_SHAPE_OPTIONS}
        />
        <AppearanceChoices<GlassRendering>
          label="Blur"
          value={rendering}
          disabled={flat}
          onValueChange={setGlassRendering}
          options={RENDERING_OPTIONS}
        />
        <AppearanceChoices<"full" | "reduced">
          label="Animations"
          value={flat || appearance.motion === "reduced" ? "reduced" : "full"}
          disabled={flat}
          onValueChange={(motion) => update({ motion })}
          options={[
            { value: "full", label: "Animated" },
            { value: "reduced", label: "Still" },
          ]}
        />
        <AppearanceChoices<Appearance["density"]>
          label="Density"
          value={appearance.density}
          onValueChange={(density) => update({ density })}
          options={[
            { value: "comfortable", label: "Comfortable" },
            { value: "compact", label: "Compact" },
          ]}
        />
        <AppearanceChoices<NonNullable<Appearance["background"]>>
          label="Background"
          value={flat ? "plain" : appearance.background ?? "silk"}
          disabled={flat}
          onValueChange={(background) => update({ background })}
          options={BACKGROUNDS.map((value) => ({
            value,
            label: BACKGROUND_LABELS[value],
          }))}
        />
        <LanguageChoices />
      </div>
    );
  // One line that gives way in order (fa-fit-row): the palette folds to a menu first (its
  // twelve swatches are the widest control), then blur, density, animations and material;
  // the background select truncates last; the mode switch keeps its icons.
  return (
    <div
      className="docs-toolbar fa-fit-row"
      role="region"
      aria-label="Appearance controls"
    >
      <Segmented
        size="sm"
        iconOnly
        aria-label="Mode"
        value={appearance.mode}
        onValueChange={(mode) => update({ mode })}
        options={[
          { value: "light", label: "Light", icon: <IconSun /> },
          { value: "dark", label: "Dark", icon: <IconMoon /> },
          { value: "system", label: "Match system", icon: <IconSystem /> },
        ]}
      />
      <SwatchPicker
        size="sm"
        className="fa-fit-0"
        aria-label="Palette"
        value={appearance.palette}
        onValueChange={(palette) => update({ palette, accentHue: null })}
        options={PALETTES.map((palette) => ({
          value: palette,
          label: PALETTE_LABELS[palette] ?? palette,
          palette,
        }))}
      />
      <Segmented
        size="sm"
        className="fa-fit-4 docs-glass-only"
        aria-label="Material"
        value={flat ? "solid" : appearance.glass}
        disabled={flat}
        onValueChange={(glass) => update({ glass })}
        options={[
          { value: "full", label: "Glass" },
          { value: "reduced", label: "Frosted" },
          { value: "solid", label: "Solid" },
        ]}
      />
      <Segmented<GlassVariant>
        size="sm"
        className="docs-variant-switch"
        aria-label="Glass optics"
        value={variant}
        onValueChange={setGlassVariant}
        options={LIQUID_VARIANT_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
      />
      <Segmented<CornerShape>
        size="sm"
        className="docs-corners-switch"
        aria-label="Corners"
        value={cornerShape}
        onValueChange={setCornerShape}
        options={CORNER_SHAPE_OPTIONS}
      />
      <Segmented
        size="sm"
        className="fa-fit-1 docs-glass-only"
        aria-label="Blur"
        value={rendering}
        disabled={flat}
        onValueChange={setGlassRendering}
        options={RENDERING_OPTIONS}
      />
      <Segmented
        size="sm"
        className="fa-fit-3 docs-glass-only"
        aria-label="Animations"
        value={flat || appearance.motion === "reduced" ? "reduced" : "full"}
        disabled={flat}
        onValueChange={(motion) => update({ motion })}
        options={[
          { value: "full", label: "Animated" },
          { value: "reduced", label: "Still" },
        ]}
      />
      <Segmented
        size="sm"
        className="fa-fit-2"
        aria-label="Density"
        value={appearance.density}
        onValueChange={(density) => update({ density })}
        options={[
          { value: "comfortable", label: "Comfortable" },
          { value: "compact", label: "Compact" },
        ]}
      />
      <Select
        size="sm"
        className="docs-background-select fa-fit-5 docs-glass-only"
        aria-label="Background"
        value={flat ? "plain" : appearance.background ?? "silk"}
        disabled={flat}
        onValueChange={(background) => {
          if (background) update({ background });
        }}
        options={BACKGROUNDS.map((value) => ({
          value,
          label: BACKGROUND_LABELS[value],
        }))}
      />
    </div>
  );
}
/**
 * The desktop header's appearance controls: the toolbar while its folded controls fit
 * (a container query on this box), else one Appearance button whose popover holds them.
 */
function HeaderAppearance() {
  return (
    <div className="docs-header-appearance">
      <Toolbar />
      <Popover.Root>
        <Popover.Trigger
          render={
            <Button
              variant="ghost"
              size="sm"
              icon={<IconSettings />}
              aria-label="Appearance"
              className="docs-appearance-button"
            >
              Appearance
            </Button>
          }
        />
        <Popover.Popup
          align="end"
          size="lg"
          className="docs-appearance-popover"
        >
          <ChoiceSize value="sm">
            <Toolbar expanded />
          </ChoiceSize>
        </Popover.Popup>
      </Popover.Root>
    </div>
  );
}

function VisualStyleSwitch() {
  const { appearance, update } = useAppearance();
  return (
    <Segmented<VisualStyle>
      size="sm"
      className="docs-style-switch"
      aria-label="Visual style"
      value={appearance.style ?? "glass"}
      onValueChange={(style) => update({ style })}
      options={[{ value: "flat", label: "Flat" }, { value: "glass", label: "Glass" }]}
    />
  );
}

function Layout() {
  return (
    <AppearanceProvider>
      <TooltipProvider>
        <ActionProvider>
          <PaletteProvider>
            <DocsKitProvider site={site}>
              <Outlet />
            </DocsKitProvider>
          </PaletteProvider>
        </ActionProvider>
      </TooltipProvider>
    </AppearanceProvider>
  );
}

function DocsLayout() {
  return (
    <SidebarProvider
      storageKey="glass-ux-docs.sidebar"
      className="gallery-shell docs-layout"
    >
      <DocsFrame />
    </SidebarProvider>
  );
}

/**
 * The documentation's frame: the directory in a Sidebar (a sheet on phones, ⌘B / Ctrl B
 * toggles it, the rail resizes it) beside the routed page.
 */
function DocsFrame() {
  const [query, setQuery] = useState("");
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const appearanceButton = useRef<HTMLButtonElement>(null);
  const { appearance } = useAppearance();
  const { isMobile: phone, openMobile, setOpenMobile } = useSidebar();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const activePath = pathname.startsWith(import.meta.env.BASE_URL)
    ? `/${pathname.slice(import.meta.env.BASE_URL.length)}`
    : pathname;
  const search = query.trim().toLowerCase();
  const matches = (...text: string[]) =>
    text.join(" ").toLowerCase().includes(search);
  const items = componentFamilies.filter((item) =>
    item.components.some((component) =>
      matches(
        component.name,
        component.description,
        component.id,
        componentGroup(item.family),
      ),
    ),
  );
  const guides = libraryGuides.filter((guide) =>
    matches(guide.title, guide.id, "Guides"),
  );
  const foundationItems = foundations.filter((section) =>
    matches(section.title, section.summary, section.id, "Foundations"),
  );
  const templateItems = templates.filter((template) =>
    matches(template.title, template.summary, template.id, "Templates"),
  );
  const showTypes = matches("Types and helpers", "TypeDoc", "API reference");
  const showSource = matches("Source and releases", "GitHub");
  const empty =
    !items.length &&
    !guides.length &&
    !foundationItems.length &&
    !templateItems.length &&
    !showTypes &&
    !showSource;
  const searching = Boolean(search);
  const marked = query.trim();
  // Choosing a destination clears the search; the phone sheet closes itself.
  const activate = () => setQuery("");
  return (
    <>
      {phone ? (
        <header className="docs-mobile-header">
          <Link to="/" className="gallery-brand" aria-label="Glass UX" onClick={activate}>
            <BrandMark mark="product" tones="palette" className="gallery-brand-mark" />
            <span className="gallery-brand-name">Glass UX</span>
          </Link>
          <div className="docs-mobile-actions">
            <RepositoryLink />
            <Button
              variant="ghost"
              icon={<IconSidebar />}
              aria-label="Browse"
              aria-expanded={openMobile}
              aria-haspopup="dialog"
              onClick={() => setOpenMobile(true)}
            >
              <span className="docs-mobile-action-label">Browse</span>
            </Button>
            <Button
              ref={appearanceButton}
              variant="ghost"
              icon={<IconSettings />}
              aria-label="Appearance"
              aria-expanded={appearanceOpen}
              aria-haspopup="dialog"
              onClick={() => setAppearanceOpen(true)}
            >
              <span className="docs-mobile-action-label">Appearance</span>
            </Button>
          </div>
        </header>
      ) : null}
      <Sidebar
        className="docs-sidebar"
        variant={appearance.style === "flat" ? "sidebar" : "floating"}
        resizable
        aria-label="Documentation navigation"
      >
        <Sidebar.Header
          icon={<BrandMark mark="product" tones="palette" />}
          title={
            <Link to="/" onClick={activate}>
              Glass UX
            </Link>
          }
          subtitle={`v${DOCUMENTATION_VERSION}`}
          // The page header's trigger toggles the docked sidebar; the sheet keeps its close button.
          toggle={phone}
        />
        <Sidebar.Search
          aria-label="Search documentation"
          placeholder="Search"
          value={query}
          onValueChange={setQuery}
        />
        <Sidebar.Content className="docs-directory">
          {empty ? (
            <p role="status" className="type-caption text-fg-muted docs-directory-empty">
              No documentation matches “{marked}”.
            </p>
          ) : null}
          {guides.length ? (
            <DirectoryGroup id="guides" title="Guides" count={guides.length} searching={searching}>
              {guides.map((guide) => (
                <DirectoryLink
                  key={guide.id}
                  label={guide.title}
                  query={marked}
                  active={activePath === `/guides/${guide.id}`}
                  onClick={activate}
                  link={<Link to="/guides/$guide" params={{ guide: guide.id }} />}
                />
              ))}
            </DirectoryGroup>
          ) : null}
          {foundationItems.length ? (
            <DirectoryGroup
              id="foundations"
              title="Foundations"
              count={foundationItems.length}
              searching={searching}
            >
              {foundationItems.map((section) => (
                <DirectoryLink
                  key={section.id}
                  label={section.title}
                  query={marked}
                  active={activePath === `/foundations/${section.id}`}
                  onClick={activate}
                  link={<Link to="/foundations/$section" params={{ section: section.id }} />}
                />
              ))}
            </DirectoryGroup>
          ) : null}
          {templateItems.length ? (
            <DirectoryGroup
              id="templates"
              title="Templates"
              count={templateItems.length}
              searching={searching}
            >
              {templateItems.map((template) => (
                <DirectoryLink
                  key={template.id}
                  label={template.title}
                  query={marked}
                  active={activePath === `/templates/${template.id}`}
                  onClick={activate}
                  link={<Link to="/templates/$template" params={{ template: template.id }} />}
                />
              ))}
            </DirectoryGroup>
          ) : null}
          {COMPONENT_GROUPS.map((group) => {
            const entries = items.filter((item) => componentGroup(item.family) === group);
            return entries.length ? (
              <DirectoryGroup
                key={group}
                id={group.toLowerCase()}
                title={group}
                count={entries.length}
                searching={searching}
              >
                {entries.map((item) => (
                  <DirectoryLink
                    key={item.id}
                    label={item.name}
                    query={marked}
                    active={item.components.some(
                      (component) => activePath === `/components/${component.id}`,
                    )}
                    onClick={activate}
                    link={
                      <Link
                        to="/components/$component"
                        params={{ component: item.id }}
                        hash={
                          search && !matches(item.name, item.description, item.id)
                            ? item.components.find((component) =>
                                matches(component.name, component.description, component.id),
                              )?.id
                            : undefined
                        }
                      />
                    }
                  />
                ))}
              </DirectoryGroup>
            ) : null;
          })}
        </Sidebar.Content>
        <Sidebar.Footer>
          {showTypes || showSource ? (
            <Sidebar.Menu>
              {showTypes ? (
                <DirectoryLink
                  icon={<IconCode />}
                  label="API reference"
                  query=""
                  onClick={activate}
                  link={<a href={`${import.meta.env.BASE_URL}api/`} />}
                />
              ) : null}
              {showSource ? (
                <DirectoryLink
                  icon={<IconGithub />}
                  label="Source and releases"
                  query=""
                  onClick={activate}
                  link={<a href="https://github.com/Dastari/glass-ux" />}
                />
              ) : null}
            </Sidebar.Menu>
          ) : null}
          <div className="docs-language">
            <LanguageSelect />
          </div>
        </Sidebar.Footer>
        <Sidebar.Rail />
      </Sidebar>
      <SidebarInset className="gallery-main docs-main" tabIndex={0} aria-label="Documentation">
        {!phone ? (
          <header className="gallery-header docs-header">
            <SidebarTrigger className="docs-sidebar-trigger" />
            <VisualStyleSwitch />
            <RepositoryLink />
            <HeaderAppearance />
          </header>
        ) : null}
        <div
          className="gallery-content docs-content"
          data-scroll-container
          tabIndex={0}
          role="region"
          aria-label="Documentation content"
        >
          <Suspense fallback={<RouteLoading />}>
            <Outlet />
          </Suspense>
        </div>
      </SidebarInset>
      {phone ? (
        <Dialog.Root open={appearanceOpen} onOpenChange={setAppearanceOpen}>
          <Dialog.Popup
            className="docs-mobile-dialog docs-appearance-dialog"
            finalFocus={appearanceButton}
          >
            <Dialog.Header role="presentation" title="Appearance" />
            <Dialog.Body>
              <Toolbar expanded />
            </Dialog.Body>
          </Dialog.Popup>
        </Dialog.Root>
      ) : null}
    </>
  );
}
const rootRoute = createRootRoute({ component: Layout });
const docsRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "docs",
  component: DocsLayout,
});
const indexRoute = createRoute({
  getParentRoute: () => docsRoute,
  path: "/",
  component: Showcase,
});
const componentRoute = createRoute({
  getParentRoute: () => docsRoute,
  path: "/components/$component",
  component: () => {
    const { component } = componentRoute.useParams();
    return <ComponentDocumentation key={component} id={component} />;
  },
});
const guideRoute = createRoute({
  getParentRoute: () => docsRoute,
  path: "/guides/$guide",
  component: () => {
    const { guide } = guideRoute.useParams();
    return <LibraryGuide key={guide} id={guide} />;
  },
});
const foundationRoute = createRoute({
  getParentRoute: () => docsRoute,
  path: "/foundations/$section",
  component: () => {
    const { section: id } = foundationRoute.useParams();
    const section = foundations.find((section) => section.id === id);
    if (!section) return <p>Foundation not found.</p>;
    if (id === "icons") return <ComponentDocumentation id="icons" />;
    return <FoundationDocumentation key={id} id={id} />;
  },
});
const previewLink = (template: string) => <Link to="/templates/$template/preview" params={{ template }} />;
const templateRoute = createRoute({
  getParentRoute: () => docsRoute,
  path: "/templates/$template",
  component: () => {
    const { template } = templateRoute.useParams();
    return (
      <TemplateDocumentation
        key={template}
        id={template}
        fullScreen={
          <ButtonLink
            variant="secondary"
            size="sm"
            render={<Link to="/templates/$template/preview" params={{ template }} />}
          >
            Open full screen
          </ButtonLink>
        }
      />
    );
  },
});
// A screen on its own, inside a real application shell, without the documentation around it.
const templatePreviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/templates/$template/preview",
  component: () => {
    const { template } = templatePreviewRoute.useParams();
    return (
      <Suspense fallback={<RouteLoading />}>
        <TemplatePreview id={template} link={previewLink} />
      </Suspense>
    );
  },
});
const router = createRouter({
  routeTree: rootRoute.addChildren([
    docsRoute.addChildren([
      indexRoute,
      componentRoute,
      guideRoute,
      foundationRoute,
      templateRoute,
    ]),
    templatePreviewRoute,
  ]),
  basepath: import.meta.env.BASE_URL.replace(/\/$/, "") || "/",
});
// The interface language: remembered, or previewed with ?lang=ar&dir=rtl for one visit.
restoreDocsLanguage();
createRoot(document.getElementById("root")!).render(
  <DocsDirection>
    <RouterProvider router={router} />
  </DocsDirection>,
);
