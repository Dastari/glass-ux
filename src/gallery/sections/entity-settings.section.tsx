import { useStore } from "@tanstack/react-form"
import { useState } from "react"
import { z } from "zod"
import { Example, Rules, SectionPage, Specimen, TokenTable } from "../kit.js"
import { IconGlobe, IconLayers, IconMail, IconPause, IconSend, IconSettings, IconTrash } from "../../icons/generated/icons.js"
import { defineActions } from "../../ui/actions/index.js"
import { Button } from "../../ui/button/index.js"
import { EntityIdentity } from "../../ui/entity/index.js"
import {
  EntitySettingsDialog,
  InheritedSetting,
  resolveSetting,
  SecretField,
  SecretInput,
  secretValue,
  secretWillBeSet,
  SettingsSaveError,
  settingsFormBehaviour,
  TestButton,
  type SecretValue,
} from "../../ui/entity-settings/index.js"
import { Field } from "../../ui/field/index.js"
import { useAppForm } from "../../ui/form/index.js"
import { Input } from "../../ui/input/index.js"
import { Switch } from "../../ui/switch/index.js"
import { toast } from "../../ui/toast/index.js"

/* ── A generic entity: a mail relay the workspace and an organisation configure ── */

interface RelayValues {
  general: { name: string; hidden: boolean }
  connection: { host: string; port: number | null; username: string; password: SecretValue }
  policy: { retry: boolean | null; dailyLimit: number | null }
}

const SAVED: RelayValues = {
  general: { name: "Cedar Annex SMTP relay", hidden: false },
  connection: { host: "smtp.northstar.example", port: 587, username: "glass-ux-alerts", password: secretValue(true) },
  policy: { retry: null, dailyLimit: 2000 },
}

const relaySchema = z
  .object({
    general: z.object({ name: z.string().trim().min(1, "Enter a name").max(64, "Use 64 characters or fewer"), hidden: z.boolean() }),
    connection: z.object({
      host: z.string().trim().min(1, "Enter the mail server's host name"),
      port: z.number({ error: "Enter a port from 1 to 65535" }).int().min(1, "Enter a port from 1 to 65535").max(65535, "Enter a port from 1 to 65535").nullable(),
      username: z.string(),
      password: z.object({ stored: z.boolean(), action: z.enum(["keep", "replace", "clear"]), value: z.string() }),
    }),
    policy: z.object({ retry: z.boolean().nullable(), dailyLimit: z.number().int().min(1, "Allow at least one message a day").nullable() }),
  })
  .superRefine((values, context) => {
    if (values.connection.port === null) context.addIssue({ code: "custom", path: ["connection", "port"], message: "Enter a port from 1 to 65535" })
    if (values.connection.username && !secretWillBeSet(values.connection.password)) context.addIssue({ code: "custom", path: ["connection", "password"], message: "Enter the password for this user" })
  })

const RETRY_LAYERS = [
  { scope: "workspace", label: "the workspace", value: true },
  { scope: "organisation", label: "Northstar Studio", value: false },
] as const

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/* The relay as an entity: what its identity header shows and offers. Fictional. */
interface Relay {
  id: string
  name: string
}
const RELAY: Relay = { id: "relay-cedar", name: "Cedar Annex SMTP relay" }
const relayActions = defineActions<Relay>("relay", [
  { id: "test", label: "Send test message", icon: IconSend, group: "connect", primary: true, priority: 1, run: () => undefined },
  { id: "pause", label: "Pause sending", icon: IconPause, group: "manage", priority: 2, run: () => undefined },
  { id: "remove", label: "Remove", icon: IconTrash, group: "danger", run: () => undefined },
])

function RelaySettings({ open, onOpenChange, preview = false, loading = false, saveDisabledReason, identity = false, create = false }: { open: boolean; onOpenChange: (open: boolean) => void; preview?: boolean; loading?: boolean; saveDisabledReason?: string; identity?: boolean; create?: boolean }) {
  const [saved, setSaved] = useState<RelayValues>(SAVED)
  const [tab, setTab] = useState("general")
  const form = useAppForm({
    ...settingsFormBehaviour,
    defaultValues: saved,
    validators: { onDynamic: relaySchema },
    onSubmit: async ({ value }) => {
      await wait(500)
      // The server checks what the browser cannot: does the host answer?
      if (value.connection.host.includes("invalid")) throw new SettingsSaveError("Cedar Annex SMTP relay was not saved", { "connection.host": `No mail server answers at ${value.connection.host}` })
      const password = value.connection.password
      setSaved({ ...value, connection: { ...value.connection, password: secretValue(password.action === "replace" ? true : password.action === "clear" ? false : password.stored) } })
    },
  })
  const retry = useStore(form.store, (state) => state.values.policy.retry)
  const inherited = resolveSetting([...RETRY_LAYERS, { scope: "relay", label: "this relay", value: retry }], true)
  return (
    <EntitySettingsDialog
      open={open}
      onOpenChange={onOpenChange}
      confirmOnCancel
      mode={create ? "create" : "edit"}
      preview={preview}
      loading={loading}
      saveDisabledReason={saveDisabledReason}
      form={form}
      tab={tab}
      onTabChange={setTab}
      {...(identity
        ? {
            identity: {
              name: RELAY.name,
              kind: "Mail relay",
              icon: <IconMail />,
              state: { id: "up", label: "Sending", tone: "success" as const },
              facts: ["smtp.northstar.example", "Northstar Studio"],
              actions: relayActions,
              target: RELAY,
            },
          }
        : {
            media: <EntityIdentity tier="icon" name="Cedar Annex SMTP relay" kind="Mail relay" icon={<IconMail />} state={{ id: "up", label: "Sending", tone: "success" }} />,
            subtitle: "smtp.northstar.example · Northstar Studio",
            entityName: "Cedar Annex SMTP relay",
          })}
      onSaveError={(error) => toast.danger(error instanceof Error ? error.message : "Not saved", { description: "Fix the marked fields and save again." })}
      tabs={[
        {
          value: "general",
          label: "General",
          icon: <IconSettings />,
          fields: ["general"],
          content: (
            <>
              <form.AppField name="general.name">{(field) => <field.TextField label="Name" width="medium" required />}</form.AppField>
              <form.AppField name="general.hidden">{(field) => <field.SwitchRow label="Hide from lists" description="It stays reachable by link." />}</form.AppField>
            </>
          ),
        },
        {
          value: "connection",
          label: "Connection",
          icon: <IconGlobe />,
          fields: ["connection"],
          content: (
            <>
              <form.AppField name="connection.host">{(field) => <field.TextField label="Host" width="medium" spellCheck={false} hint="Try a host with “invalid” in it to see a server error." />}</form.AppField>
              <form.AppField name="connection.port">{(field) => <field.NumberField label="Port" width="short" format={{ useGrouping: false }} />}</form.AppField>
              <form.AppField name="connection.username">{(field) => <field.TextField label="User" width="medium" optional autoComplete="off" />}</form.AppField>
              <form.AppField name="connection.password">{() => <SecretField label="Password" secretName="password" width="medium" />}</form.AppField>
              <TestButton
                fields={["Server", "TLS", "Auth"]}
                onTest={async () => {
                  await wait(700)
                  const { port, host } = form.state.values.connection
                  if (port !== 587 && port !== 25) return { ok: false, summary: `Connection refused on port ${port ?? "—"} — relays usually answer on 587` }
                  return { ok: true, summary: `${host} answered in 42 ms`, details: { Server: "Postfix 3.8", TLS: "STARTTLS · TLS 1.3", Auth: "PLAIN accepted" } }
                }}
              >
                Test connection
              </TestButton>
            </>
          ),
        },
        {
          value: "policy",
          label: "Policy",
          icon: <IconLayers />,
          fields: ["policy"],
          content: (
            <>
              <form.AppField name="policy.retry">
                {(field) => (
                  <InheritedSetting
                    label="Retry failed sends"
                    source={inherited.inherited.source?.label ?? "the workspace"}
                    inheritedValue={inherited.inherited.value ? "On" : "Off"}
                    overridden={field.state.value !== null}
                    onOverride={() => field.handleChange(!inherited.inherited.value)}
                    onReset={() => field.handleChange(null)}
                    scope="this relay"
                    control={<Switch checked={field.state.value ?? false} onCheckedChange={(checked) => field.handleChange(checked)} aria-label="Retry failed sends" />}
                  />
                )}
              </form.AppField>
              <form.AppField name="policy.dailyLimit">{(field) => <field.NumberField label="Daily limit" unit="messages" width="short" />}</form.AppField>
            </>
          ),
        },
      ]}
    />
  )
}

/* ── Building blocks on their own ──────────────────────────────────────────── */

function Inherited() {
  const [photo, setPhoto] = useState<boolean | null>(null)
  const [snmp, setSnmp] = useState(false)
  return (
    <div className="flex w-full max-w-[var(--form-measure)] flex-col gap-4">
      <InheritedSetting
        label="Show signed-in user's photo"
        source="Northstar Studio"
        inheritedValue="On"
        overridden={photo !== null}
        onOverride={() => setPhoto(false)}
        onReset={() => setPhoto(null)}
        scope="this device"
        control={<Switch checked={photo ?? false} onCheckedChange={(checked) => setPhoto(checked)} aria-label="Show signed-in user's photo" />}
      />
      <InheritedSetting label="Credentials" source="the workspace" inheritedValue="v2c · port 161" overridden={snmp} onOverride={() => setSnmp(true)} onReset={() => setSnmp(false)} scope="this device">
        <Field label="User">
          <Input defaultValue="glass-ux-monitor" width="medium" />
        </Field>
      </InheritedSetting>
      <InheritedSetting label="Daily limit" source="the workspace" inheritedValue="5,000" overridden={false} onOverride={() => undefined} onReset={() => undefined} disabledReason="Only workspace admins can override this" />
    </div>
  )
}

function Secrets() {
  const [set, setSet] = useState<SecretValue>(secretValue(true))
  const [fresh, setFresh] = useState<SecretValue>(secretValue(false))
  return (
    <>
      <Example label="Stored: Set, Replace, Clear">
        <div className="w-90 max-w-full" data-testid="secret-stored">
          <Field label="Community">
            <SecretInput value={set} onValueChange={setSet} name="community" />
          </Field>
        </div>
      </Example>
      <Example label="Nothing stored">
        <div className="w-90 max-w-full">
          <Field label="Privacy password" hint="Never shown again after saving.">
            <SecretInput value={fresh} onValueChange={setFresh} name="privacy password" />
          </Field>
        </div>
      </Example>
      <Example label="Marked for clearing">
        <div className="w-90 max-w-full">
          <Field label="Authentication password">
            <SecretInput value={{ stored: true, action: "clear", value: "" }} onValueChange={() => undefined} name="authentication password" />
          </Field>
        </div>
      </Example>
    </>
  )
}

function Tests() {
  return (
    <>
      <Example label="Passes">
        <div className="w-100 max-w-full" data-testid="test-pass">
          <TestButton
            fields={["sysName", "sysDescr", "Uptime"]}
            onTest={async () => {
              await wait(700)
              return { ok: true, summary: "Answered v2c via LMN-4E5E", details: { sysName: "fa-ricoh-l2", sysDescr: "Ricoh IM C3000 firmware 1.12", Uptime: "41 days 6 h" } }
            }}
          >
            Test SNMP
          </TestButton>
        </div>
      </Example>
      <Example label="Fails, with the reason">
        <div className="w-100 max-w-full" data-testid="test-fail">
          <TestButton
            fields={["Agent", "Response"]}
            onTest={async () => {
              await wait(700)
              return { ok: false, summary: "Connection refused on port 8080 via LMN-4E5E — check the port", details: { Agent: "LMN-4E5E" } }
            }}
          >
            Test connection
          </TestButton>
        </div>
      </Example>
    </>
  )
}

export default function EntitySettingsSection() {
  const [open, setOpen] = useState(false)
  return (
    <SectionPage>
      <Specimen
        title="Settings dialog"
        description="A large dialog with the entity's identity, a tab rail and one form across the tabs. Tabs mark unsaved changes and errors; Save enables after a change, and closing with changes asks first. On touch phones it fills the screen and shows the tabs as chips."
      >
        <Button icon={<IconSettings />} onClick={() => setOpen(true)} data-testid="relay-open">
          Open relay settings
        </Button>
        <RelaySettings open={open} onOpenChange={setOpen} />
      </Specimen>

      <Specimen title="Its identity as the header" description="identity puts the entity's EntityIdentity in the header, with its state, facts and ActionBar beside the close button. The dialog is named from it. In a narrow dialog it takes its compact tier, and the actions fold into one ⋯." layout="bare" wide>
        <div className="flex w-full flex-col items-center gap-6 p-4">
          <div className="w-full max-w-4xl" data-testid="relay-identity-wide">
            <RelaySettings open onOpenChange={() => undefined} preview identity />
          </div>
          <div className="w-88 max-w-full" data-testid="relay-identity-narrow">
            <RelaySettings open onOpenChange={() => undefined} preview identity />
          </div>
        </div>
      </Specimen>

      <Specimen title="Creating a record" description='mode="create" opens on a new record filled from where it was started: Create works at once, and the tabs with fields show their unsaved dots until it is created.' layout="bare" wide>
        <div className="flex w-full justify-center p-4" data-testid="relay-create">
          <RelaySettings open onOpenChange={() => undefined} preview create />
        </div>
      </Specimen>

      <Specimen title="In the page" description="The same dialog drawn in place, for review." layout="bare" wide>
        <div className="flex w-full justify-center p-4" data-testid="relay-preview">
          <RelaySettings open onOpenChange={() => undefined} preview />
        </div>
      </Specimen>

      <Specimen title="Loading settings" description="The labelled group reserves field geometry while the host loads a document." layout="bare" wide><RelaySettings open onOpenChange={()=>undefined} preview loading/></Specimen>

      <Specimen title="Draft-only settings" description="Populated fields remain editable when the host has no admitted save operation. Save explains why it is unavailable; the dialog does not pretend a read or save is pending." layout="bare" wide>
        <RelaySettings open onOpenChange={() => undefined} preview saveDisabledReason="Saving this draft is not available" />
      </Specimen>

      <Specimen
        title="Inherited setting"
        description="Where a value comes from (workspace → organisation → this entity), with Override; overridden, it says so and offers Reset. A group setting shows its fields beneath while overridden."
        layout="stack"
      >
        <Inherited />
      </Specimen>

      <Specimen title="Secret field" description="Write-only: a stored secret is never shown, only Set, with Replace and Clear. Replace swaps in an empty password box with Keep current.">
        <Secrets />
      </Specimen>

      <Specimen title="Test button" description="Confirms in place (pending, then ✓ or ✕ with a shake) and says why on the line beside it. The result block keeps its rows before any test, so nothing moves.">
        <Tests />
      </Specimen>

      <Rules
        do={[
          "Give every entity one Settings dialog; send single-purpose actions to its tab.",
          "Declare which fields each tab owns, so its dots are right.",
          "Show server errors at their fields and open the tab that has them.",
          "Name the inherited source and value; let Reset return to it.",
          "Test with the values on screen, before saving.",
        ]}
        dont={[
          "Put a second dialog on top for a test or a picker.",
          "Display a stored secret, even masked.",
          "Close the dialog with unsaved changes without asking.",
          "Repeat the tab's name as a heading inside it.",
        ]}
      />

      <TokenTable
        tokens={[
          ["--form-measure", "The tab's form column"],
          ["--fg-muted", "Unsaved-changes dot"],
          ["--danger", "Error dot, failed test"],
          ["--success-text", "Passed test"],
          ["--fg", "Overridden marker"],
          ["--feedback-hold", "How long ✓ and ✕ hold"],
        ]}
      />
    </SectionPage>
  )
}
