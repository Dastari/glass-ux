import { useState } from "react"
import { ContainerLab, Example, Rules, SectionPage, Specimen, TokenTable } from "../kit.js"
import {
  IconActivity,
  IconEdit,
  IconEndpoint,
  IconFileText,
  IconFileTransfer,
  IconHistory,
  IconOrganisation,
  IconPower,
  IconRefresh,
  IconRemoteControl,
  IconSettings,
  IconTerminal,
  IconViewOnly,
} from "../../icons/generated/icons.js"
import { ActionButton, Button } from "../../ui/button/index.js"
import { Dialog, SettingsDialog, SettingsSections, useDialogGuard, type DialogSize, type SettingsSection } from "../../ui/dialog/index.js"
import { Field } from "../../ui/field/index.js"
import { FormGroup, FormStack } from "../../ui/form/index.js"
import { SettingRow } from "../../ui/setting-row/index.js"
import { Input } from "../../ui/input/index.js"
import { RadioCard, RadioGroup } from "../../ui/radio/index.js"
import { Select } from "../../ui/select/index.js"
import { Switch } from "../../ui/switch/index.js"
import { Textarea } from "../../ui/textarea/index.js"

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/* ── Content ─────────────────────────────────────────────────────────────── */

/* One field per row (R15.2): stacked fields in one column, setting rows for switches. */
function EditDeviceFields({ onChange }: { onChange?: () => void }) {
  return (
    <FormStack>
        <Field label="Device name">
          <Input defaultValue="NST-C106" onChange={onChange} />
        </Field>
        <Field label="Asset tag" optional>
          <Input defaultValue="NST-00412" onChange={onChange} />
        </Field>
        <Field label="Description">
          <Input defaultValue="HP EliteOne 1000 G2 27-in 4K UHD AiO" onChange={onChange} />
        </Field>
        <Field label="Notes" counter={{ value: 70, max: 500 }}>
          <Textarea defaultValue="Front counter workstation. Used by Mira Rowan for rates enquiries." onChange={onChange} />
        </Field>
    </FormStack>
  )
}

const CONNECT_MODES = [
  { value: "interactive", title: "Interactive session", description: "View and control the device", icon: <IconRemoteControl /> },
  { value: "view", title: "View only", description: "Watch without control", icon: <IconViewOnly /> },
  { value: "files", title: "File transfer", description: "Move files without a session", icon: <IconFileTransfer /> },
  { value: "terminal", title: "Command prompt", description: "A remote shell as SYSTEM", icon: <IconTerminal /> },
]

function ConnectBody() {
  return (
    <RadioGroup variant="cards" defaultValue="interactive" aria-label="Connection type">
      {CONNECT_MODES.map((mode) => (
        <RadioCard key={mode.value} value={mode.value} title={mode.title} description={mode.description} icon={mode.icon} />
      ))}
    </RadioGroup>
  )
}

const EVENTS = Array.from({ length: 40 }, (_, index) => {
  const minute = String(59 - index).padStart(2, "0")
  const kinds = ["Service Control Manager · 7036", "Microsoft-Windows-Kernel-Power · 41", "Glass UX Agent · 1002", "Group Policy · 1502"]
  return { time: `10:${minute}:12`, source: kinds[index % kinds.length] ?? "" }
})

function EventLog() {
  return (
    <div className="flex flex-col">
      {EVENTS.map((event) => (
        <div key={event.time} className="flex min-w-0 gap-4 py-1.5 type-body">
          <time className="type-mono text-fg-muted">{event.time}</time>
          <span className="min-w-0 truncate">{event.source}</span>
        </div>
      ))}
    </div>
  )
}

const ORGANISATION_OPTIONS = [
  { value: "northstar", label: "Northstar Studio" },
  { value: "cedarvale", label: "Cedar Vale Collective" },
  { value: "fa", label: "Orbit Workspace" },
]

const AGENT_SECTIONS: SettingsSection[] = [
  {
    value: "general",
    label: "General",
    icon: <IconSettings />,
    content: (
      <FormStack>
        <FormGroup label="Identity">
          <Field label="Device name">
            <Input defaultValue="LMN-7C71" />
          </Field>
          <Field label="Description" optional>
            <Input defaultValue="HP EliteOne 1000 G2 27-in 4K UHD AiO" />
          </Field>
          <Field label="Agent group" nativeLabel={false}>
            <Select
              defaultValue="workstations"
              options={[
                { value: "workstations", label: "Workstations" },
                { value: "servers", label: "Servers" },
                { value: "kiosks", label: "Kiosks" },
              ]}
            />
          </Field>
        </FormGroup>
        <FormGroup label="Agent">
          <SettingRow label="Keep the agent up to date" description="Installs agent releases at the next check-in." control={<Switch defaultChecked />} />
          <SettingRow label="Verbose logging" description="Collects extra logs for 24 h; slows the agent slightly." control={<Switch />} />
          <SettingRow label="Release ring" value="Production · 6.8.0" control={<Button size="sm">Change</Button>} />
        </FormGroup>
        <Field label="Notes" counter={{ value: 70, max: 500 }}>
            <Textarea defaultValue="Primary office workstation. Used by the IT team for remote support and maintenance." />
          </Field>
      </FormStack>
    ),
  },
  {
    value: "organisation",
    label: "Org & location",
    icon: <IconOrganisation />,
    content: (
      <FormStack>
        <Field label="Organisation" nativeLabel={false}>
          <Select defaultValue="northstar" options={ORGANISATION_OPTIONS} />
        </Field>
        <Field label="Site">
          <Input defaultValue="Mossbridge office" />
        </Field>
      </FormStack>
    ),
  },
  {
    value: "updates",
    label: "Updates",
    icon: <IconRefresh />,
    content: (
      <FormStack>
          <SettingRow label="Agent" value="6.8.0" description="Checked 4 min ago" control={<Button size="sm">Check now</Button>} />
          <SettingRow label="Install outside business hours" description="Waits for 6 pm–6 am local time." control={<Switch defaultChecked />} />
      </FormStack>
    ),
  },
  { value: "overrides", label: "Overrides", icon: <IconEdit />, content: <p className="text-fg-muted">No policy overrides on LMN-7C71</p> },
  { value: "audit", label: "Audit history", icon: <IconHistory />, content: <EventLog /> },
  { value: "usage", label: "Data usage", icon: <IconActivity />, content: <p className="text-fg-muted">1.2 GB this month · 38 MB today</p> },
  { value: "lifecycle", label: "Lifecycle", icon: <IconPower />, content: <p className="text-fg-muted">Enrolled 14 Mar 2024 · warranty to 13 Mar 2027</p> },
]

/* ── Live demos ──────────────────────────────────────────────────────────── */

function SaveFooter({ label = "Save changes" }: { label?: string }) {
  return (
    <Dialog.Footer>
      <Dialog.Close render={<Button>Cancel</Button>} />
      <ActionButton variant="primary" onAction={() => wait(900)} pendingLabel="Saving…" successLabel="Saved">
        {label}
      </ActionButton>
    </Dialog.Footer>
  )
}

const SIZE_DEMOS: Array<{ size: DialogSize; label: string }> = [
  { size: "sm", label: "sm 400" },
  { size: "md", label: "md 560" },
  { size: "lg", label: "lg 760" },
  { size: "xl", label: "xl 1040" },
  { size: "full", label: "full" },
]

function SizeDemo({ size, label }: { size: DialogSize; label: string }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button>{label}</Button>} />
      <Dialog.Popup size={size}>
        {size === "sm" ? (
          <>
            <Dialog.Header icon={<IconEdit />} title="Rename endpoint" subtitle="NST-C106" />
            <Dialog.Body>
              <Field label="Name">
                <Input defaultValue="NST-C106" autoFocus />
              </Field>
            </Dialog.Body>
            <SaveFooter label="Rename" />
          </>
        ) : size === "md" ? (
          <>
            <Dialog.Header icon={<IconEndpoint />} title="Edit device" subtitle="NST-C106 · Northstar Studio" />
            <Dialog.Body>
              <EditDeviceFields />
            </Dialog.Body>
            <SaveFooter />
          </>
        ) : size === "lg" ? (
          <>
            <Dialog.Header icon={<IconRemoteControl />} tone="accent" title="Connect to NST-C106" subtitle="AzureAD\MiraRowan · signed in" />
            <Dialog.Body>
              <ConnectBody />
            </Dialog.Body>
            <Dialog.Footer>
              <Dialog.Close render={<Button>Cancel</Button>} />
              <Dialog.Close render={<Button variant="primary">Connect</Button>} />
            </Dialog.Footer>
          </>
        ) : size === "xl" ? (
          <>
            <Dialog.Header icon={<IconSettings />} title="Agent settings" subtitle="LMN-7C71" />
            <SettingsSections sections={AGENT_SECTIONS} label="Agent settings sections" />
            <SaveFooter />
          </>
        ) : (
          <>
            <Dialog.Header icon={<IconFileText />} title="Event log" subtitle="NST-C106 · System · 40 events" />
            <Dialog.Body>
              <EventLog />
            </Dialog.Body>
          </>
        )}
      </Dialog.Popup>
    </Dialog.Root>
  )
}

function NestedDemo() {
  return (
    <Dialog.Root>
      <Dialog.Trigger render={<Button>Nested</Button>} />
      <Dialog.Popup size="md">
        <Dialog.Header icon={<IconEndpoint />} title="Edit device" subtitle="NST-C106" />
        <Dialog.Body>
          <EditDeviceFields />
        </Dialog.Body>
        <Dialog.Footer
          start={
            <Dialog.Root>
              <Dialog.Trigger render={<Button variant="ghost">Change organisation…</Button>} />
              <Dialog.Popup size="sm">
                <Dialog.Header icon={<IconOrganisation />} title="Change organisation" subtitle="NST-C106" />
                <Dialog.Body>
                  <Field label="Organisation" nativeLabel={false}>
                    <Select defaultValue="northstar" options={ORGANISATION_OPTIONS} />
                  </Field>
                </Dialog.Body>
                <SaveFooter label="Move" />
              </Dialog.Popup>
            </Dialog.Root>
          }
        >
          <Dialog.Close render={<Button>Cancel</Button>} />
          <Dialog.Close render={<Button variant="primary">Save changes</Button>} />
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  )
}

function GuardDemo() {
  const [open, setOpen] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [version, setVersion] = useState(0)
  const guard = useDialogGuard({
    open,
    onOpenChange: (next) => {
      setOpen(next)
      if (!next) setDirty(false)
    },
    dirty,
    onDiscard: () => setVersion((value) => value + 1),
    title: "Discard changes to NST-C106?",
  })
  return (
    <Dialog.Root {...guard.rootProps}>
      <Dialog.Trigger render={<Button>Unsaved changes</Button>} />
      <Dialog.Popup size="md">
        <Dialog.Header icon={<IconEndpoint />} title="Edit device" subtitle="NST-C106" />
        <Dialog.Body>
          <EditDeviceFields key={version} onChange={() => setDirty(true)} />
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close render={<Button>Cancel</Button>} />
          <ActionButton
            variant="primary"
            disabled={!dirty}
            onAction={async () => {
              await wait(700)
              setDirty(false)
            }}
            pendingLabel="Saving…"
            successLabel="Saved"
          >
            Save changes
          </ActionButton>
        </Dialog.Footer>
        {guard.confirm}
      </Dialog.Popup>
    </Dialog.Root>
  )
}

function SheetDemo() {
  return (
    <Dialog.Root sheet>
      <Dialog.Trigger render={<Button>As a sheet</Button>} />
      <Dialog.Popup>
        <Dialog.Header icon={<IconRemoteControl />} tone="accent" title="Connect to NST-C106" subtitle="AzureAD\MiraRowan · signed in" />
        <Dialog.Body>
          <ConnectBody />
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close render={<Button>Cancel</Button>} />
          <Dialog.Close render={<Button variant="primary">Connect</Button>} />
        </Dialog.Footer>
      </Dialog.Popup>
    </Dialog.Root>
  )
}

/* ── Section ─────────────────────────────────────────────────────────────── */

export default function DialogSection() {
  return (
    <SectionPage>
      <Specimen
        title="Live"
        description="Esc, the close button and the backdrop close a dialog; focus returns to the button that opened it. Only the body scrolls; header and footer stay put."
      >
        <Example label="Sizes">
          {SIZE_DEMOS.map((demo) => (
            <SizeDemo key={demo.size} {...demo} />
          ))}
        </Example>
        <Example label="Behaviour">
          <NestedDemo />
          <GuardDemo />
          <SheetDemo />
          <SettingsDialog
            trigger={<Button icon={<IconSettings />}>Agent settings</Button>}
            icon={<IconSettings />}
            title="Agent settings"
            subtitle="LMN-7C71"
            sections={AGENT_SECTIONS}
            footer={
              <>
                <Dialog.Close render={<Button>Cancel</Button>} />
                <ActionButton variant="primary" onAction={() => wait(900)} pendingLabel="Saving…" successLabel="Saved">
                  Save changes
                </ActionButton>
              </>
            }
          />
        </Example>
      </Specimen>

      <Specimen
        title="Anatomy"
        description="Icon tile, a title and a data subtitle; one scrolling body; footer actions with the primary last. No dividers: the edges appear only while content scrolls beneath them."
      >
        <Dialog.Preview size="md">
          <Dialog.Header icon={<IconEndpoint />} title="Edit device" subtitle="NST-C106 · Northstar Studio" />
          <Dialog.Body>
            <EditDeviceFields />
          </Dialog.Body>
          <Dialog.Footer start={<Button variant="ghost">Reset to defaults</Button>}>
            <Button>Cancel</Button>
            <Button variant="primary">Save changes</Button>
          </Dialog.Footer>
        </Dialog.Preview>
      </Specimen>

      <Specimen title="Scroll edges" description="Content runs on below the fold, so the footer shows its hairline. Scroll the body: the header gains one too, and the footer's goes at the end.">
        <Dialog.Preview size="md" height="short">
          <Dialog.Header icon={<IconFileText />} title="Event log" subtitle="NST-C106 · System · 40 events" />
          <Dialog.Body tabIndex={0} aria-label="Events">
            <EventLog />
          </Dialog.Body>
          <Dialog.Footer>
            <Button icon={<IconFileText />}>Export CSV</Button>
          </Dialog.Footer>
        </Dialog.Preview>
      </Specimen>

      <Specimen
        title="Settings dialog"
        description="An L3 rail of sections beside a scrolling pane, at a fixed height so switching sections never resizes it. The rail becomes chips in narrow dialogs. On touch phones, multiple sections open full screen."
        wide
      >
        <Dialog.Preview size="xl" kind="settings">
          <Dialog.Header icon={<IconSettings />} title="Agent settings" subtitle="LMN-7C71" />
          <SettingsSections sections={AGENT_SECTIONS} label="Agent settings sections" />
          <Dialog.Footer>
            <Button>Cancel</Button>
            <Button variant="primary">Save changes</Button>
          </Dialog.Footer>
        </Dialog.Preview>
      </Specimen>

      <Specimen title="Over imagery" description="The frame is glass-overlay with the dialog elevation; text holds its contrast over busy content." backdrop>
        <Dialog.Preview size="sm">
          <Dialog.Header icon={<IconEdit />} title="Rename endpoint" subtitle="NST-C106" />
          <Dialog.Body>
            <Field label="Name">
              <Input defaultValue="NST-C106" />
            </Field>
          </Dialog.Body>
          <Dialog.Footer>
            <Button>Cancel</Button>
            <Button variant="primary">Rename</Button>
          </Dialog.Footer>
        </Dialog.Preview>
      </Specimen>

      <ContainerLab
        title="Body content"
        description="A dialog body is an inline-size container: fields keep one column up to the form measure, and setting rows drop their control below the text when narrow."
      >
        {() => (
          <div className="h-full overflow-auto p-2" data-scroll-container>
            <EditDeviceFields />
          </div>
        )}
      </ContainerLab>

      <Rules
        do={[
          "Use a dialog for a focused task: create, edit, configure or confirm.",
          "Name the target in the subtitle with data (NST-C106), never a description of the dialog.",
          "Put the primary action last, on the right; tertiary actions go in the footer's start slot.",
          "Guard dirty dialogs with useDialogGuard so Esc and the backdrop ask before discarding.",
          "Stack at most two deep — a dialog and its confirmation.",
        ]}
        dont={[
          "Add a divider under the header or above the footer; the scroll edges appear on their own.",
          "Let the header or footer scroll away.",
          "Open a third dialog from a nested one; open a window instead.",
          "Repeat the tab or section label as a heading inside a settings pane.",
          "Size a dialog to its content's natural width; pick sm, md, lg, xl or full.",
        ]}
      />

      <TokenTable
        tokens={[
          ["--radius-dialog", "Frame corners"],
          ["--radius-sheet", "Bottom sheet top corners (phones)"],
          ["--inset-dialog", "Header, body and footer inset"],
          ["--shadow-4", "Dialog elevation"],
          ["--glass-fill-overlay", "Frame fill"],
          ["--scrim", "Backdrop tint"],
          ["--glass-blur-overlay", "Frame blur (the backdrop blurs a fifth of it)"],
          ["--line", "Scroll-edge hairline"],
          ["--overlay-enter-scale", "Enter scale"],
          ["--overlay-enter-shift", "Enter rise"],
          ["--duration-base", "Enter"],
          ["--duration-fast", "Exit"],
          ["--z-dialog", "Stacking"],
        ]}
      />
    </SectionPage>
  )
}
