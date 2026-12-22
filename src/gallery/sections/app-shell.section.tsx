import { Fragment, useContext, useState, type ReactNode } from "react"
import { DemoScope } from "../demo-scope.js"
import { MOCK_ORGANISATIONS, PORTRAITS, toContextItem } from "../fixtures/organisations.js"
import { WORKSPACE_SETTINGS, ORGANISATION_SETTINGS, moduleRail } from "../fixtures/brand.js"
import { ContainerLab, Example, Rules, SectionPage, Specimen, TokenTable } from "../kit.js"
import { IconArrowLeft, IconAi, IconArchive, IconAlerts, IconBarcode, IconCalendar, IconCart, IconChartLine, IconClock, IconDashboard, IconEndpoint, IconFolder, IconHistory, IconInbox, IconNewChat, IconOrganisation, IconPlus, IconReporting, IconSearch, IconSettings, IconTickets, IconToolbox, IconUsers, IconWrench } from "../../icons/generated/icons.js"
import { AccountButton, AppFrame, AppShell, EntityHeader, EntityHeaderSkeleton, Rail, SearchTrigger, SectionDrawer, ShellBrand, TabBar, TopBar, TopBarSettingsButton,  } from "../../shell/index.js"
import { ContextSwitcher } from "../../shell/context-switcher/index.js"
import { ActionBar } from "../../ui/actions/index.js"
import { CountBadge, StatusBadge, StatusDot } from "../../ui/badge/index.js"
import { BrandMark } from "../../ui/brand/index.js"
import { Breadcrumb } from "../../ui/breadcrumb/index.js"
import { ButtonLink } from "../../ui/button-link/index.js"
import { Button } from "../../ui/button/index.js"
import { EmptyState } from "../../ui/empty-state/index.js"
import { FloatingSearch } from "../../ui/input/index.js"
import { Menu } from "../../ui/menu/index.js"
import { Segmented } from "../../ui/segmented/index.js"
import { Sidebar, SidebarInset } from "../../ui/sidebar/index.js"
import { TabNav } from "../../ui/tabs/index.js"
import { ENDPOINTS, endpointActions } from "./overlays.fixtures.js"

/* ── Anatomy diagrams ────────────────────────────────────────────────────── */

function DesktopDiagram() {
  return (
    <div className="gallery-shell-diagram" role="img" aria-label="Desktop shell: brand and rail on the left, top bar across, section drawer, workspace with the primary window and a tiled window, dock, and inspector on the right">
      <span data-part="brand" data-canvas="">Mark</span>
      <span data-part="top" data-canvas="">Top bar (application) · organisation · breadcrumb · search · Glass UX settings · account</span>
      <span data-part="rail" data-canvas="">Rail</span>
      <span data-part="drawer" data-glass="">Section drawer</span>
      <span data-part="work">
        <span data-part="primary" data-canvas="">Primary window: page header and tabs on the canvas, content in panels</span>
        <span data-part="tile" data-glass="">Tiled window</span>
        <span data-part="dock" data-glass="">Dock</span>
      </span>
      <span data-part="inspector" data-glass="">Inspector</span>
    </div>
  )
}

function PhoneDiagram() {
  return (
    <div className="gallery-shell-diagram" data-phone="" role="img" aria-label="Phone shell: top bar, workspace and a floating tab bar">
      <span data-part="top" data-canvas="">Top bar</span>
      <span data-part="work" data-canvas="">Workspace</span>
      <span data-part="tabbar" data-glass="">Tab bar</span>
    </div>
  )
}

/* ── Live parts ──────────────────────────────────────────────────────────── */

const RAIL_ITEMS: Array<{ label: string; icon: ReactNode; shortcut: string }> = moduleRail("rmm").map((item) => ({
  label: item.label,
  icon: <item.icon />,
  shortcut: item.shortcut,
}))

const SPECIMEN_ITEMS = [
  { label: "Conversation history", icon: <IconHistory />, count: 0 },
  { label: "Archived chats", icon: <IconArchive />, count: 6 },
]
const SPECIMEN_PROJECTS = ["Northstar Studio migration", "Patch Tuesday · October"]

const OVERFLOW_ITEMS = [
  { label: "Projects", icon: <IconFolder /> },
  { label: "Search", icon: <IconSearch /> },
  { label: "History", icon: <IconHistory /> },
  { label: "Archive", icon: <IconArchive /> },
  { label: "Calendar", icon: <IconCalendar /> },
  { label: "Reports", icon: <IconReporting /> },
  { label: "Team", icon: <IconUsers /> },
  { label: "Inbox", icon: <IconInbox /> },
]

function RailOverflowFrame({ labels = false }: { labels?: boolean }) {
  const [current, setCurrent] = useState("Projects")
  const [overflow, setOverflow] = useState<"more" | "scroll">("more")
  const scope = useContext(DemoScope)
  const name = labels ? "Rail labels (specimen)" : "Rail overflow (specimen)"
  return (
    <div className="gallery-shell-rail-frame" data-testid={labels ? "rail-labels" : "rail-overflow"}>
      <Rail.Root aria-label={scope ? `${name}: ${scope}` : name} overflow={overflow} labels={labels}>
        {OVERFLOW_ITEMS.map((item) => (
          <Rail.Item
            key={item.label}
            icon={item.icon}
            label={item.label}
            active={item.label === current}
            badge={item.label === "Inbox" ? <CountBadge value={4} tone="accent" overlay aria-hidden /> : undefined}
            onClick={() => setCurrent(item.label)}
          />
        ))}
        <Rail.Spacer />
        <Rail.Item icon={<IconSettings />} label="Settings" onClick={() => setCurrent("Settings")} active={current === "Settings"} />
      </Rail.Root>
      <div className="gallery-shell-rail-frame-side">
        <Segmented
          size="sm"
          aria-label="Overflow"
          value={overflow}
          onValueChange={setOverflow}
          options={[
            { value: "more", label: "More" },
            { value: "scroll", label: "Scroll" },
          ]}
        />
        <p className="type-caption text-fg-muted">{current}</p>
      </div>
    </div>
  )
}

const GROUPED_ITEMS = [
  [
    { label: "Dashboard", icon: <IconDashboard /> },
    { label: "Inbox", icon: <IconInbox /> },
  ],
  [
    { label: "Jobs", icon: <IconTickets /> },
    { label: "Calendar", icon: <IconCalendar /> },
    { label: "Timesheets", icon: <IconClock /> },
  ],
  [
    { label: "Orders", icon: <IconCart /> },
    { label: "Customers", icon: <IconUsers /> },
    { label: "Sales reports", icon: <IconChartLine /> },
  ],
  [
    { label: "Parts", icon: <IconToolbox /> },
    { label: "Servicing", icon: <IconWrench /> },
  ],
]

/** Groups divided by Rail.Separator: a group that moves into More takes its line with it. */
function RailGroupsFrame() {
  const [current, setCurrent] = useState("Dashboard")
  const scope = useContext(DemoScope)
  const name = "Rail groups (specimen)"
  return (
    <div className="gallery-shell-rail-frame" data-testid="rail-groups">
      <Rail.Root aria-label={scope ? `${name}: ${scope}` : name}>
        {GROUPED_ITEMS.map((group, index) => (
          <Fragment key={group[0]!.label}>
            {index ? <Rail.Separator /> : null}
            {group.map((item) => (
              <Rail.Item key={item.label} icon={item.icon} label={item.label} active={item.label === current} onClick={() => setCurrent(item.label)} />
            ))}
          </Fragment>
        ))}
        <Rail.Spacer />
        <Rail.Item icon={<IconHistory />} label="Activity" onClick={() => setCurrent("Activity")} active={current === "Activity"} />
        <Rail.Item icon={<IconSettings />} label="Settings" onClick={() => setCurrent("Settings")} active={current === "Settings"} />
      </Rail.Root>
      <div className="gallery-shell-rail-frame-side">
        <p className="type-caption text-fg-muted">{current}</p>
      </div>
    </div>
  )
}

/** Rail labels in a working shell: the rail's column, the mark above it and the drawer beside it. */
function LabelledRailShell() {
  const scope = useContext(DemoScope)
  const prefix = scope ? `${scope}: ` : ""
  return (
    <div className="gallery-shell-labelled" data-testid="rail-labels-shell">
      <AppShell
        contentAs="div"
        className="h-full!"
        brand={<ShellBrand label="Meridian" href="#examples" mark={<IconOrganisation />} />}
        rail={
          <Rail.Root aria-label={`${prefix}Labelled rail sample navigation`} labels>
            <Rail.Item icon={<IconFolder />} label="Projects" active />
            <Rail.Item icon={<IconCalendar />} label="Calendar" />
            <Rail.Item icon={<IconInbox />} label="Inbox" badge={<CountBadge value={4} tone="accent" overlay aria-hidden />} />
            <Rail.Item icon={<IconOrganisation />} label="Organisations" />
            <Rail.Spacer />
            <Rail.Item icon={<IconSettings />} label="Settings" />
          </Rail.Root>
        }
        drawer={
          <SectionDrawer.Root aria-label={`${prefix}Labelled rail sample sections`}>
            <SectionDrawer.Header title="Projects" />
            <SectionDrawer.Body>
              <SectionDrawer.List>
                <SectionDrawer.Item label="Exhibition" count={3} active />
                <SectionDrawer.Item label="Archive" />
              </SectionDrawer.List>
            </SectionDrawer.Body>
          </SectionDrawer.Root>
        }
        topBar={<span>Projects / Exhibition</span>}
      >
        <p className="p-5">Sample project workspace</p>
      </AppShell>
    </div>
  )
}

/** Canvas-placed desktop drawer: no surface card, soft leading divider only, no trailing border. */
function CanvasDrawerShell() {
  const scope = useContext(DemoScope)
  const prefix = scope ? `${scope}: ` : ""
  const [surface, setSurface] = useState<"canvas" | "surface">("canvas")
  return (
    <div className="flex flex-col gap-3">
      <Segmented
        size="sm"
        aria-label={`${prefix}Drawer surface`}
        value={surface}
        onValueChange={setSurface}
        options={[
          { value: "canvas", label: "Canvas" },
          { value: "surface", label: "Surface" },
        ]}
      />
      <div className="gallery-shell-labelled" data-testid="canvas-drawer-shell">
        <AppShell
          contentAs="div"
          className="h-full!"
          drawerSurface={surface}
          brand={<ShellBrand label="Meridian" href="#examples" mark={<IconOrganisation />} />}
          rail={
            <Rail.Root aria-label={`${prefix}Canvas drawer sample navigation`}>
              <Rail.Item icon={<IconFolder />} label="Projects" active />
              <Rail.Item icon={<IconCalendar />} label="Calendar" />
              <Rail.Item icon={<IconInbox />} label="Inbox" />
              <Rail.Spacer />
              <Rail.Item icon={<IconSettings />} label="Settings" />
            </Rail.Root>
          }
          drawer={
            <SectionDrawer.Root aria-label={`${prefix}Canvas drawer sample sections`}>
              <SectionDrawer.Header title="Projects" back={<ButtonLink href="#" variant="ghost" size="sm" icon={<IconArrowLeft />} aria-label="Back to shell" />} />
              <SectionDrawer.Body scroll="area" edges="fade">
                <SectionDrawer.List>
                  <SectionDrawer.Item icon={<IconFolder />} label="All projects" count={12} active />
                  <SectionDrawer.Item icon={<IconArchive />} label="Archived" count={4} />
                </SectionDrawer.List>
              </SectionDrawer.Body>
            </SectionDrawer.Root>
          }
          topBar={<span>Projects / All projects</span>}
        >
          <p className="p-5">Primary workspace on the canvas</p>
        </AppShell>
      </div>
    </div>
  )
}

function TabBarOverflowFrame() {
  const [current, setCurrent] = useState("Projects")
  const scope = useContext(DemoScope)
  return (
    <div className="gallery-shell-tabbar-frame" data-testid="tabbar-overflow">
      <TabBar.Root aria-label={scope ? `Tab bar overflow (specimen): ${scope}` : "Tab bar overflow (specimen)"}>
        {OVERFLOW_ITEMS.map((item) => (
          <TabBar.Item key={item.label} icon={item.icon} label={item.label} active={item.label === current} onClick={() => setCurrent(item.label)} />
        ))}
      </TabBar.Root>
      <p className="type-caption text-fg-muted">{current}</p>
    </div>
  )
}

const ORDER_TABS = [
  { label: "Home", icon: <IconDashboard /> },
  { label: "Orders", icon: <IconCart /> },
  { label: "Scan", icon: <IconBarcode /> },
  { label: "People", icon: <IconUsers /> },
]

/** Four tabs beside a round control: a create button, or a search that opens across the bar. */
function TabBarDockFrame({ search = false }: { search?: boolean }) {
  const scope = useContext(DemoScope)
  const prefix = scope ? `${scope}: ` : ""
  const [current, setCurrent] = useState("Home")
  const [created, setCreated] = useState(0)
  const [query, setQuery] = useState("")
  return (
    <div className="gallery-shell-tabbar-frame" data-testid={search ? "tabbar-search" : "tabbar-dock"}>
      <TabBar.Dock>
        <TabBar.Root aria-label={`${prefix}${search ? "Orders with search" : "Orders with create"} (specimen)`}>
          {ORDER_TABS.map((item) => (
            <TabBar.Item key={item.label} icon={item.icon} label={item.label} active={item.label === current} onClick={() => setCurrent(item.label)} />
          ))}
        </TabBar.Root>
        {search ? (
          <FloatingSearch aria-label={`${prefix}Search orders`} placeholder="Search orders" value={query} onValueChange={setQuery} />
        ) : (
          <TabBar.Accessory icon={<IconPlus />} label="New order" onClick={() => setCreated((count) => count + 1)} />
        )}
      </TabBar.Dock>
      <p className="type-caption text-fg-muted">{search ? `Query: ${query || "none"}` : `${current} · orders created: ${created}`}</p>
    </div>
  )
}

/** More with its destinations under headings. Office is empty without permission. */
function TabBarGroupsFrame() {
  const scope = useContext(DemoScope)
  const [office, setOffice] = useState(true)
  return (
    <div className="gallery-shell-tabbar-frame" data-testid="tabbar-groups">
      <TabBar.Root aria-label={scope ? `Grouped destinations (specimen): ${scope}` : "Grouped destinations (specimen)"}>
        <TabBar.Item icon={<IconDashboard />} label="Home" active />
        <TabBar.Item icon={<IconBarcode />} label="Scan" />
        <TabBar.More>
          <TabBar.MoreGroup label="Orders">
            <TabBar.MoreItem icon={<IconCart />} label="Open orders" />
            <TabBar.MoreItem icon={<IconHistory />} label="Past orders" />
            <TabBar.MoreItem icon={<IconArchive />} label="Returns" />
          </TabBar.MoreGroup>
          <TabBar.MoreGroup label="Office">
            {office ? <TabBar.MoreItem icon={<IconReporting />} label="Reports" /> : null}
            {office ? <TabBar.MoreItem icon={<IconUsers />} label="Staff" /> : null}
          </TabBar.MoreGroup>
        </TabBar.More>
      </TabBar.Root>
      <Button size="sm" variant="secondary" aria-pressed={office} onClick={() => setOffice(!office)}>
        Office access
      </Button>
    </div>
  )
}

/** A frame whose page can take the tab bar's place. */
function TabBarOverrideFrame() {
  const scope = useContext(DemoScope)
  const prefix = scope ? `${scope}: ` : ""
  const [current, setCurrent] = useState("Orders")
  const [mode, setMode] = useState<"tabs" | "action" | "hidden">("tabs")
  return (
    <div className="gallery-shell-frame" data-testid="tabbar-override">
      <AppFrame
        sidebarTrigger={false}
        topBar={<TopBar breadcrumb={<Breadcrumb items={[{ id: "orders", label: current }]} />} />}
        tabBar={
          <TabBar.Dock>
            <TabBar.Root aria-label={`${prefix}Order sections on phones`}>
              {ORDER_TABS.map((item) => (
                <TabBar.Item key={item.label} icon={item.icon} label={item.label} active={item.label === current} onClick={() => setCurrent(item.label)} />
              ))}
            </TabBar.Root>
            <TabBar.Accessory icon={<IconPlus />} label="New order" onClick={() => setMode("action")} />
          </TabBar.Dock>
        }
      >
        <SidebarInset render={<div />} className="gallery-shell-frame-work" tabIndex={0} role="region" aria-label={`${prefix}Orders`}>
          <div className="p-4">
            <Segmented
              size="sm"
              aria-label={`${prefix}Bottom of the page`}
              value={mode}
              onValueChange={setMode}
              options={[
                { value: "tabs", label: "Tabs" },
                { value: "action", label: "Page action" },
                { value: "hidden", label: "Hidden" },
              ]}
            />
          </div>
          <ul className="gallery-shell-frame-rows" data-testid="override-rows">
            {Array.from({ length: 14 }, (_, index) => (
              <li key={index}>
                <span>Order {1040 + index}</span>
                <button type="button" className="text-accent-text">Open {1040 + index}</button>
              </li>
            ))}
          </ul>
          {mode === "action" ? (
            <TabBar.Override>
              <Button size="lg" className="w-full" onClick={() => setMode("tabs")}>Save order</Button>
            </TabBar.Override>
          ) : null}
          {mode === "hidden" ? <TabBar.Override /> : null}
        </SidebarInset>
      </AppFrame>
    </div>
  )
}

function RailAndDrawer() {
  const scope = useContext(DemoScope)
  // SectionDrawer.Search: local state, the host filters its own rows and highlights the match.
  const [query, setQuery] = useState("")
  const needle = query.trim().toLocaleLowerCase("en-AU")
  const keep = (label: string) => !needle || label.toLocaleLowerCase("en-AU").includes(needle)
  const items = SPECIMEN_ITEMS.filter((item) => keep(item.label))
  const projects = SPECIMEN_PROJECTS.filter(keep)
  return (
    <div className="gallery-shell-sidebar">
      <Rail.Root aria-label={scope ? `Main (specimen): ${scope}` : "Main (specimen)"}>
        {RAIL_ITEMS.map((item) => (
          <Rail.Item key={item.label} icon={item.icon} label={item.label} shortcut={item.shortcut} active={item.label === "Assistant"} />
        ))}
        <Rail.Spacer />
        <Rail.Item icon={<IconSettings />} label={ORGANISATION_SETTINGS.label} shortcut={ORGANISATION_SETTINGS.shortcut} />
      </Rail.Root>
      <SectionDrawer.Root aria-label={scope ? `Assistant navigation (specimen): ${scope}` : "Assistant navigation (specimen)"}>
        <SectionDrawer.Header icon={<BrandMark mark="ai" />} title="Assistant" />
        <SectionDrawer.Search noun="Assistant" value={query} onValueChange={setQuery} />
        <SectionDrawer.Body>
          <Button variant="primary" block icon={<IconNewChat />}>
            New chat
          </Button>
          {items.length ? (
            <SectionDrawer.List>
              {items.map((item) => (
                <SectionDrawer.Item key={item.label} icon={item.icon} label={<SectionDrawer.Match text={item.label} query={query} />} count={item.count} />
              ))}
            </SectionDrawer.List>
          ) : null}
          {projects.length ? (
            <SectionDrawer.Group id="gallery.ai.projects" title="Projects">
              <SectionDrawer.List>
                {projects.map((label) => (
                  <SectionDrawer.Item key={label} icon={<IconFolder />} label={<SectionDrawer.Match text={label} query={query} />} active={label === SPECIMEN_PROJECTS[0]} />
                ))}
              </SectionDrawer.List>
            </SectionDrawer.Group>
          ) : null}
          {!items.length && !projects.length ? <EmptyState icon={<IconSearch />}>{`No items match "${query.trim()}"`}</EmptyState> : null}
        </SectionDrawer.Body>
        <SectionDrawer.Footer>
          <SectionDrawer.List>
            <SectionDrawer.Item icon={<IconSettings />} label="AI settings" />
          </SectionDrawer.List>
        </SectionDrawer.Footer>
      </SectionDrawer.Root>
    </div>
  )
}

const SWITCHER_ORGS = MOCK_ORGANISATIONS.map(toContextItem)

function SpecimenTopBar({ label }: { label: string }) {
  const demo = useContext(DemoScope)
  const [scope, setScope] = useState<string | null>("northstar")
  const [unread, setUnread] = useState(3)
  return (
    <TopBar
      scope={<ContextSwitcher items={SWITCHER_ORGS} value={scope} onValueChange={setScope} />}
      breadcrumb={
        <Breadcrumb
          aria-label={`Breadcrumb: ${demo ? `${demo}: ` : ""}${label}`}
          items={[
            { id: "devices", label: "Devices", href: "#devices" },
            { id: "c106", label: "NST-C106", href: "#c106" },
            { id: "overview", label: "Overview" },
          ]}
        />
      }
      search={<SearchTrigger placeholder="Search devices, organisations, tickets…" shortcut="mod+shift+k" onOpen={() => {}} />}
      actions={
        <>
          <TopBarSettingsButton label={WORKSPACE_SETTINGS.label} data-keep="" />
        </>
      }
      account={
        <Menu.Root>
          <Menu.Trigger render={<AccountButton name="Avery Quinn" email="avery.quinn@orbit.example.com.au" avatarSrc={PORTRAITS[1]} unread={unread} />} />
          <Menu.Popup align="end">
            <Menu.Item disabledReason={unread === 0 ? "No unread notifications" : undefined} onClick={() => setUnread(0)}>Mark notifications read</Menu.Item>
          </Menu.Popup>
        </Menu.Root>
      }
    />
  )
}

// A fictional staff planner's sections.
const ROTA_SECTIONS = [
  { value: "schedule", label: "Schedule", icon: IconCalendar },
  { value: "people", label: "People", icon: IconUsers },
  { value: "requests", label: "Requests", icon: IconInbox },
  { value: "reports", label: "Reports", icon: IconReporting },
] as const
type RotaSection = (typeof ROTA_SECTIONS)[number]["value"]

const ROTA_PLACES: Record<RotaSection, string[]> = {
  schedule: ["This week", "Next week", "Unassigned shifts", "Templates"],
  people: ["Everyone", "Kitchen", "Front of house", "Delivery"],
  requests: ["Leave", "Swaps", "Availability"],
  reports: ["Hours by team", "Overtime", "Coverage"],
}

/** The planner's sections as link tabs; the sample links only change the current section. */
function RotaTabs({ value, onValueChange, label }: { value: RotaSection; onValueChange: (value: RotaSection) => void; label: string }) {
  return (
    <TabNav
      aria-label={label}
      items={ROTA_SECTIONS.map(({ value: section, label: name }) => ({ value: section, label: name }))}
      value={value}
      renderLink={(item, props) => (
        <a
          {...props}
          href={`#${item.value}`}
          onClick={(event) => {
            event.preventDefault()
            onValueChange(item.value as RotaSection)
          }}
        />
      )}
    />
  )
}

function RotaAccount() {
  return (
    <Menu.Root>
      <Menu.Trigger render={<AccountButton name="Rowan Ellis" email="rowan.ellis@harbour.example.com" avatarSrc={PORTRAITS[2]} />} />
      <Menu.Popup align="end">
        <Menu.Item>Sign out</Menu.Item>
      </Menu.Popup>
    </Menu.Root>
  )
}

function SpecimenNavTopBar({ label }: { label: string }) {
  const demo = useContext(DemoScope)
  const [scope, setScope] = useState<string | null>("northstar")
  const [section, setSection] = useState<RotaSection>("schedule")
  return (
    <TopBar
      scope={<ContextSwitcher items={SWITCHER_ORGS} value={scope} onValueChange={setScope} />}
      nav={<RotaTabs value={section} onValueChange={setSection} label={`Sections: ${demo ? `${demo}: ` : ""}${label}`} />}
      search={<SearchTrigger placeholder="Search people and shifts…" shortcut="mod+shift+k" onOpen={() => {}} />}
      actions={<TopBarSettingsButton label={WORKSPACE_SETTINGS.label} data-keep="" />}
      account={<RotaAccount />}
    />
  )
}

/** A full-width top bar above a flush, resizable sidebar, with a tab bar on phones. */
function RotaFrame() {
  const demo = useContext(DemoScope)
  const prefix = demo ? `${demo}: ` : ""
  const [scope, setScope] = useState<string | null>("northstar")
  const [section, setSection] = useState<RotaSection>("schedule")
  const [place, setPlace] = useState("This week")
  const go = (next: RotaSection) => {
    setSection(next)
    setPlace(ROTA_PLACES[next][0]!)
  }
  const current = ROTA_SECTIONS.find((item) => item.value === section)!
  return (
    <div className="gallery-shell-frame" data-testid="app-frame">
      <AppFrame
        storageKey="gallery-frame.sidebar"
        shortcut={false}
        topBar={
          <TopBar
            scope={<ContextSwitcher items={SWITCHER_ORGS} value={scope} onValueChange={setScope} />}
            nav={<RotaTabs value={section} onValueChange={go} label={`${prefix}Frame sections`} />}
            search={<SearchTrigger placeholder="Search people and shifts…" shortcut="mod+shift+k" onOpen={() => {}} />}
            account={<RotaAccount />}
          />
        }
        tabBar={
          <TabBar.Root aria-label={`${prefix}Frame sections on phones`}>
            {ROTA_SECTIONS.map(({ value, label, icon: Icon }) => (
              <TabBar.Item key={value} icon={<Icon />} label={label} active={value === section} onClick={() => go(value)} />
            ))}
          </TabBar.Root>
        }
      >
        <Sidebar resizable aria-label={`${prefix}${current.label} navigation`}>
          <Sidebar.Header title={current.label} toggle={false} />
          <Sidebar.Content>
            <Sidebar.Group>
              <Sidebar.Menu>
                {ROTA_PLACES[section].map((name) => (
                  <Sidebar.MenuItem key={name}>
                    <Sidebar.MenuButton active={name === place} onClick={() => setPlace(name)}>
                      {name}
                    </Sidebar.MenuButton>
                  </Sidebar.MenuItem>
                ))}
              </Sidebar.Menu>
            </Sidebar.Group>
          </Sidebar.Content>
          <Sidebar.Rail />
        </Sidebar>
        {/* The workspace scrolls on its own, so it takes focus for keyboard scrolling. */}
        <SidebarInset render={<div />} className="gallery-shell-frame-work" tabIndex={0} role="region" aria-label={`${place} shifts`}>
          <ul className="gallery-shell-frame-rows" data-testid="app-frame-rows">
            {Array.from({ length: 14 }, (_, index) => (
              <li key={index}>
                <span>{place}</span>
                <span className="text-fg-muted">Shift {index + 1} · {7 + (index % 10)}:00</span>
              </li>
            ))}
          </ul>
        </SidebarInset>
      </AppFrame>
    </div>
  )
}

function SpecimenHeader() {
  const endpoint = ENDPOINTS[0]!
  return (
    <EntityHeader
      icon={<IconEndpoint />}
      iconStatus={<StatusDot status="online" overlay />}
      title={endpoint.name}
      status={<StatusBadge status="online" />}
      subtitle={endpoint.model}
      actions={<ActionBar set={endpointActions} targets={[endpoint]} label={endpoint.name} />}
    />
  )
}

function SpecimenTabBar({ condensed }: { condensed?: boolean }) {
  return (
    <TabBar.Root aria-label={condensed ? "Main, condensed (specimen)" : "Main (specimen)"} condensed={condensed}>
      <TabBar.Item icon={<IconAi />} label="AI" />
      <TabBar.Item icon={<IconEndpoint />} label="Devices" active />
      <TabBar.Item icon={<IconTickets />} label="Tickets" />
      <TabBar.Item icon={<IconAlerts />} label="Alerts" />
      <TabBar.More>
        <TabBar.MoreItem icon={<IconDashboard />} label="Dashboard" />
        <TabBar.MoreItem icon={<IconOrganisation />} label="Organisations" />
        <TabBar.MoreItem icon={<IconSettings />} label={ORGANISATION_SETTINGS.label} />
        <TabBar.MoreItem icon={<IconSettings />} label={WORKSPACE_SETTINGS.label} />
      </TabBar.More>
    </TabBar.Root>
  )
}

const BREAKPOINTS: Array<[string, string]> = [
  ["Phone · under 48rem", "Top bar, workspace and a floating tab bar (four destinations and More). The section drawer is a left Sheet and More a bottom Sheet. Windows are full-screen sheets with a switcher."],
  ["Tablet · 48–64rem", "The rail stays on the canvas; the section drawer slides over from the left (a Sheet) from the top bar's toggle. The inspector is a right Sheet. Windows float or maximise."],
  ["Desktop · 64rem and wider", "Rail and a resizable section drawer (14–28rem, collapses to the rail). The inspector docks from 80rem when opened. Windows float by default and tile in two columns."],
  ["Wide · 120rem (1920px) and wider", "The inspector is open by default, unless inspectorDefault is closed. New windows tile beside the page."],
  ["Ultra-wide · 160rem (2560px) and wider", "Up to three columns: the page and two columns of tiled windows."],
]

const SLOTS: Array<[string, string]> = [
  ["AppShell.brand", "ShellBrand: the product mark over the rail (the configured BrandMark product mark by default)."],
  ["AppShell.rail", "Rail.Root (labels draws names under the icons) with Rail.Item (icon, label, shortcut, active, render link), Rail.Separator between groups and Rail.Spacer. Items that do not fit move into a More menu, each separator with its group."],
  ["AppShell.drawer", "SectionDrawer for the current section; omit for none. Docked, resizable and collapsible on desktops, a left Sheet below. SectionDrawer.Search (between Header and Body, fixed while the list scrolls) filters the list with local state: / or ⌘F / Ctrl F focuses it from anywhere in the drawer, ↓ enters the list, Esc clears and then returns focus; highlight with SectionDrawer.Match, or hand the query to a Tree. SectionDrawer.Body fill hands the height to a Tree that scrolls itself; useDrawerDismiss closes the sheet after a choice."],
  ["AppShell.topBar", "TopBar with scope (ContextSwitcher: the organisation or project in the URL, first after the logo), breadcrumb (RouteBreadcrumb after the scope, fed from route matches), search (SearchTrigger → useCommandPalette().open), actions and account (AccountButton with the shared Avatar, a Menu trigger)."],
  ["Workspace.scopes", "The current organisation and how to draw one. Windows from another organisation show its chip; the dock groups by organisation (R14.4)."],
  ["AppShell.children", "The Workspace: primary (the routed view) and the dock."],
  ["AppShell.inspector", "Inspector (title, icon, actions, footer, closeName). Docked at 80rem and wider, a Sheet below. inspectorDefault sets whether it starts open; a stored choice wins."],
  ["AppShell.tabBar", "TabBar.Root with TabBar.Item, TabBar.More, TabBar.MoreItem and TabBar.MoreGroup for phones. TabBar.Dock puts a TabBar.Accessory or a FloatingSearch beside it. A page replaces or hides the bar with TabBar.Override."],
  ["TopBar.nav", "TabNav of the product's sections after the scope, in place of the breadcrumb. Hidden on phones when the shell or frame has a tabBar."],
  ["AppFrame", "A frame without a rail: topBar across the top, a Sidebar and SidebarInset beside each other under it, and tabBar on phones. Takes SidebarProvider's props."],
  ["EntityHeader", "icon, iconStatus, title, status, subtitle (data only), actions (ActionBar over the entity's ActionSet), tabs (RouteTabs)."],
]

/* ── Section ─────────────────────────────────────────────────────────────── */

export default function AppShellSection() {
  return (
    <SectionPage>
      <Specimen
        title="Anatomy"
        description="Chrome and the page header sit on the canvas; only real content is glass: the section drawer, windows, the inspector, the dock and the phone tab bar."
        wide
        layout="bare"
      >
        <div className="gallery-shell-anatomy">
          <Example label="Desktop">
            <DesktopDiagram />
          </Example>
          <Example label="Phone">
            <PhoneDiagram />
          </Example>
        </div>
      </Specimen>

<Specimen title="Entity header" description="The primary window's title bar, on the canvas, with the entity's ActionBar. The title line never wraps: the actions give way first (buttons move into More), below 48rem the title steps down a size, and under 30rem the icon goes and every action is one ⋯ at the end of the title line." wide layout="stack">
        <Example label="Full">
          <div className="gallery-shell-window">
            <SpecimenHeader />
          </div>
        </Example>
        <Example label="Compact (a 30rem window)">
          <div className="gallery-shell-window" data-width="compact">
            <SpecimenHeader />
          </div>
        </Example>
        <Example label="Phone (a 22rem window)">
          <div className="gallery-shell-window" data-width="phone">
            <SpecimenHeader />
          </div>
        </Example>
        <Example label="Loading">
          <div className="gallery-shell-window">
            <EntityHeaderSkeleton />
          </div>
        </Example>
      </Specimen>

      <ContainerLab title="Entity header in the container lab" description="The header in a row, a header, a tile, a pane and a tall narrow column. With little height it keeps the title line only.">
        {() => (
          <div className="gallery-shell-window" data-fill="">
            <SpecimenHeader />
          </div>
        )}
      </ContainerLab>

      <Specimen title="Rail and section drawer" description="An icon-only rail with tooltips, and a resizable drawer for the section's navigation. The rail's gear opens the current organisation's settings. mod+B or the current rail item toggles the drawer.">
        <RailAndDrawer />
      </Specimen>

      <Specimen title="Rail overflow" description="Items that do not fit the rail's height move into a More menu, before the spacer, or the column scrolls. The current section stays visible, and an item chosen from the menu joins the rail. Drag the frame's bottom edge to change the height.">
        <RailOverflowFrame />
      </Specimen>

      <Specimen title="Rail groups" description="Rail.Separator divides groups of items. A separator goes into More with its group, so lines never meet, and More draws the same lines between the groups it holds. Drag the frame's bottom edge to change the height.">
        <RailGroupsFrame />
      </Specimen>
      <Specimen title="Rail labels" description="labels on Rail.Root draws every item's name under its icon, More included. Items that do not fit still move into More, and a name too long for the column ends in an ellipsis with the full name in its tooltip.">
        <RailOverflowFrame labels />
      </Specimen>

      <Specimen title="Rail labels in the shell" description="The shell's rail column follows the labelled rail's width, with the mark above it." wide layout="stack">
        <LabelledRailShell />
      </Specimen>

      <Specimen title="Canvas-placed desktop drawer" description="drawerSurface='canvas' on AppShell (or surface='canvas' on SectionDrawer.Root) places the docked desktop drawer directly on the ambient canvas with a soft leading divider against the rail and no trailing border, shadow or card corners. Below desktop width, the overlay sheet keeps its elevated surface." wide layout="stack">
        <CanvasDrawerShell />
      </Specimen>

      <Specimen title="Top bar" description="The application context: organisation switcher, search, settings and the account with its notification badge. As the bar narrows, the organisation and account fold to avatars and search to a button." wide layout="stack">
        {(["wide", "medium", "narrow"] as const).map((width) => (
          <Example key={width} label={width === "wide" ? "Wide" : width === "medium" ? "Medium" : "Narrow"}>
            <div className="gallery-shell-topbar" data-width={width}>
              <SpecimenTopBar label={width} />
            </div>
          </Example>
        ))}
      </Specimen>

      <Specimen title="Top bar with section tabs" description="nav puts a TabNav of three to six sections after the scope, with no separator. The tabs fill the bar's height, so the underline sits on its bottom edge. As the bar narrows the search folds to an icon first, then tabs move into More; the scope stays." wide layout="stack">
        {(["wide", "medium", "narrow"] as const).map((width) => (
          <Example key={width} label={width === "wide" ? "Wide" : width === "medium" ? "Medium" : "Narrow"}>
            <div className="gallery-shell-topbar" data-width={width} data-testid={`topbar-nav-${width}`}>
              <SpecimenNavTopBar label={width} />
            </div>
          </Example>
        ))}
      </Specimen>

      <Specimen title="Frame without a rail" description="AppFrame: a full-width top bar above a flush sidebar that collapses, resizes and remembers its width, with the workspace beside it. Docked here the sidebar draws only its inner edge. On phones the sidebar is a sheet from the top bar's trigger, the tab bar carries the sections and the workspace keeps clear of it." wide layout="bare">
        <RotaFrame />
      </Specimen>

      <Specimen title="Phone tab bar" description="The rail on phones: a floating glass pill above the safe area. Scrolling down condenses it; scrolling up restores it." backdrop>
        <Example label="Resting">
          <SpecimenTabBar condensed={false} />
        </Example>
        <Example label="Condensed">
          <SpecimenTabBar condensed />
        </Example>
      </Specimen>

      <Specimen title="Tab bar overflow" description="Five tabs at most, More included. Tabs beyond that, or too narrow to read, move into More's sheet, and the current destination stays in the bar. Drag the frame's corner to change the width.">
        <TabBarOverflowFrame />
      </Specimen>

      <Specimen title="Tab bar with a round control" description="TabBar.Dock puts one control of the bar's height beside it: a button, or a FloatingSearch that opens across the bar. Tabs fit the width it leaves. Large text grows labels until they fill their tabs; a long press then shows the full label.">
        <Example label="Accessory">
          <TabBarDockFrame />
        </Example>
        <Example label="Floating search">
          <TabBarDockFrame search />
        </Example>
      </Specimen>

      <Specimen title="Tab bar groups in More" description="TabBar.MoreGroup names a list of destinations with a visible heading. A group with no rows draws nothing.">
        <TabBarGroupsFrame />
      </Specimen>

      <Specimen title="Page action in place of the tab bar" description="TabBar.Override in a page replaces the bar with the page's own action, or hides it. The workspace keeps clear of what is shown, and unmounting it restores the bar. The bar shows below 48rem." wide layout="bare">
        <TabBarOverrideFrame />
      </Specimen>

      <Specimen title="Breakpoints" description="Only the shell reads the viewport (R7.1); everything inside adapts to its container." wide layout="bare">
        <table className="gallery-shell-table">
          <tbody>
            {BREAKPOINTS.map(([name, does]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{does}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Specimen>

      <Specimen title="Slots" description="The shell is generic: Glass UX's destinations, labels and brand come in as props." wide layout="bare">
        <table className="gallery-shell-table">
          <tbody>
            {SLOTS.map(([name, does]) => (
              <tr key={name}>
                <th scope="row">
                  <code>{name}</code>
                </th>
                <td>{does}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Specimen>

      <Rules
        do={[
          "Put the page header and tabs on the canvas and the content in panels.",
          "Give every rail destination a label, a shortcut and the current-section state.",
          "Keep the breadcrumb in the top bar, always at the same place.",
          "Pass Glass UX's navigation and brand into the shell as props.",
          "Let panes scroll inside themselves; the document never scrolls.",
        ]}
        dont={[
          "Wrap the top bar, rail or page header in glass.",
          "Add a second navigation bar or a page title under the breadcrumb.",
          "Use viewport media queries inside the workspace; use container queries.",
          "Hard-code a page width or centre a narrow column on wide screens.",
          "Reload the page between routes.",
        ]}
      />

      <TokenTable
        tokens={[
          ["--sidebar-w-rail", "Rail column"],
          ["--sidebar-w-rail-labelled", "Rail column with labels"],
          ["--sidebar-w", "Default section drawer width"],
          ["--topbar-h", "Top bar row"],
          ["--bottombar-h", "Phone tab bar"],
          ["--inspector-w", "Inspector width"],
          ["--gap-panels", "Gap between panes"],
          ["--page-gutter", "Space around the shell"],
          ["--target-min", "Rail items and tab bar targets"],
          ["--safe-bottom", "Safe area under the tab bar"],
        ]}
      />
    </SectionPage>
  )
}
