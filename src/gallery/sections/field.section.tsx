import { useState } from "react"
import { ContainerLab, Rules, SectionPage, Specimen, TokenTable } from "../kit.js"
import { IconOrganisation } from "../../icons/generated/icons.js"
import { Button } from "../../ui/button/index.js"
import { Checkbox } from "../../ui/checkbox/index.js"
import { Field, FieldSkeleton } from "../../ui/field/index.js"
import { FormGroup, FormStack } from "../../ui/form/index.js"
import { Input } from "../../ui/input/index.js"
import { NumberField } from "../../ui/number-field/index.js"
import { Select } from "../../ui/select/index.js"
import { SettingRow, SettingRowSkeleton } from "../../ui/setting-row/index.js"
import { Switch } from "../../ui/switch/index.js"
import { Textarea } from "../../ui/textarea/index.js"
import { ENVIRONMENTS } from "./forms.fixtures.js"

function StabilityDemo() {
  const [invalid, setInvalid] = useState(false)
  return (
    <FormStack>
      <Field
        label="Device name"
        hint="Shown in lists and the breadcrumb."
        error={invalid ? "Use letters, numbers and hyphens only" : undefined}
      >
        <Input defaultValue="ORB 7C71" width="medium" />
      </Field>
      <Field label="Asset tag" optional>
        <Input placeholder="DEMO-000000" width="medium" />
      </Field>
      <Button size="sm" variant="ghost" className="self-start" onClick={() => setInvalid((value) => !value)}>
        {invalid ? "Clear the error" : "Show an error"}
      </Button>
    </FormStack>
  )
}

export default function FieldSection() {
  return (
    <SectionPage>
      <Specimen
        title="Anatomy"
        description="A stacked field: the label row (label · required or optional · aside), the control at the form column's width, then one reserved caption line for the hint, the error and the counter. One field per row (R15.2)."
      >
        <FormStack>
          <Field label="Device name" required hint="Shown in lists and the breadcrumb.">
            <Input defaultValue="NST-C106" width="medium" />
          </Field>
          <Field label="Environment" nativeLabel={false} aside="Changed 2 days ago">
            <Select options={ENVIRONMENTS} defaultValue="production" />
          </Field>
          <Field label="Serial number" error="This serial is already used by NST-3BB4">
            <Input defaultValue="8CC0481GWV" width="medium" />
          </Field>
          <Field label="Notes" optional counter={{ value: 70, max: 500 }}>
            <Textarea defaultValue="Primary office workstation. Used by the IT team for remote support." minRows={2} />
          </Field>
          <Field label="Login message" counter={{ value: 212, max: 200 }} error="Shorten to 200 characters">
            <Textarea
              minRows={2}
              defaultValue="This device is managed by Orbit Workspace for Northstar Studio. Unauthorised access is prohibited. Activity on this device may be monitored and recorded for security and support purposes by Orbit Workspace."
            />
          </Field>
        </FormStack>
      </Specimen>

      <Specimen
        title="Widths follow the content"
        description="Controls fill the form column. A value known to be short declares it: short ≈ 8 characters (port, year, PIN), medium ≈ 24rem (name, hostname). Never widen a control to fill a row (R15.6)."
      >
        <FormStack>
          <Field label="Port" hint="1–65535">
            <NumberField defaultValue={3389} min={1} max={65535} width="short" format={{ useGrouping: false }} />
          </Field>
          <Field label="Hostname">
            <Input defaultValue="NST-C106" width="medium" />
          </Field>
          <Field label="Site address">
            <Input defaultValue="Council Chambers, 24 Sample Avenue, Mossbridge TAS 7190" />
          </Field>
        </FormStack>
      </Specimen>

      <Specimen
        title="The message line never moves anything"
        description="The error replaces the hint in the same line, so the field below stays put. With a precise pointer a long message truncates and its full text is in the tooltip; on a touch screen it wraps."
      >
        <StabilityDemo />
      </Specimen>

      <Specimen
        title="Messages that wrap"
        description="A field narrow for its text size wraps its message in full. messageLines sets it for one field: 1 keeps a single line, Infinity always wraps."
      >
        <div className="w-60 max-w-full" data-testid="field-message-narrow">
          <Field label="Order number" error="Use a number that is not already taken by another order">
            <Input defaultValue="1042" />
          </Field>
        </div>
        <div className="w-80 max-w-full" data-testid="field-message-lines">
          <Field label="Reference" messageLines={Infinity} hint="Shown on the invoice, the packing slip and every message to the customer">
            <Input defaultValue="NS-1042" />
          </Field>
        </div>
      </Specimen>

      <Specimen
        title="Groups"
        description="Related rows sit under an overline group label, --gap-section apart — space and the label, never a divider (R15.8)."
      >
        <FormStack>
          <FormGroup label="Network">
            <Field label="Primary DNS">
              <Input defaultValue="10.20.0.10" width="medium" />
            </Field>
            <Field label="Secondary DNS" optional>
              <Input placeholder="10.20.0.11" width="medium" />
            </Field>
          </FormGroup>
          <FormGroup label="Proxy">
            <Field label="Proxy" nativeLabel={false}>
              <Select
                options={[
                  { value: "none", label: "No proxy" },
                  { value: "pac", label: "Automatic (PAC)" },
                ]}
                defaultValue="none"
              />
            </Field>
            <SettingRow label="Bypass for local addresses" control={<Switch defaultChecked />} />
          </FormGroup>
        </FormStack>
      </Specimen>

      <Specimen
        title="Consent"
        description="A horizontal field is only for explicit consent: the checkbox, the statement and a message line for the error. Settings are switches in setting rows, never lone checkboxes (R15.4)."
      >
        <FormStack>
          <Field
            orientation="horizontal"
            message="reserve"
            label="I have notified the site contact"
            description="Required before a remote wipe."
            error="Confirm before scheduling the wipe"
          >
            <Checkbox invalid />
          </Field>
        </FormStack>
      </Specimen>

      <Specimen
        title="Disabled and read-only"
        description="Disabled fades the whole field. Read-only keeps the value legible in a recessed well, still selectable."
      >
        <FormStack>
          <Field label="Organisation" disabled>
            <Input defaultValue="Northstar Studio" disabled icon={<IconOrganisation />} />
          </Field>
          <Field label="Agent ID">
            <Input defaultValue="a1f7-44c2-9e0b-6c13" readOnly width="medium" />
          </Field>
        </FormStack>
      </Specimen>

      <Specimen
        title="Loading"
        description="Each skeleton is the row's exact box: a label-role line, the control's height and the reserved message line (R9.3). Real row on the left, skeleton on the right."
        wide
      >
        <div className="grid w-full grid-cols-2 gap-5" data-testid="skeleton-parity">
          <Field label="Device name" data-testid="real-input">
            <Input defaultValue="NST-C106" />
          </Field>
          <FieldSkeleton data-testid="skeleton-input" />
          <Field label="Notes" data-testid="real-textarea">
            <Textarea minRows={3} defaultValue="Primary office workstation." />
          </Field>
          <FieldSkeleton control="textarea" rows={3} data-testid="skeleton-textarea" />
          <SettingRow
            label="Keep agent up to date"
            description="Download and install agent releases as they ship."
            control={<Switch defaultChecked />}
            data-testid="real-switch"
          />
          <SettingRowSkeleton className="w-full" data-testid="skeleton-switch" />
          <Field label="Search" data-testid="real-input-sm">
            <Input size="sm" placeholder="Search endpoints" />
          </Field>
          <FieldSkeleton size="sm" data-testid="skeleton-input-sm" />
        </div>
      </Specimen>

      <ContainerLab>
        {(preset) =>
          preset?.id === "row" ? (
            <div className="flex h-full items-center px-1">
              <Input defaultValue="Northstar Studio — Front office, Mossbridge" aria-label="Location" />
            </div>
          ) : preset?.id === "header" ? (
            <div className="flex h-full items-center px-2">
              <Input size="sm" placeholder="Filter by hostname, user or serial number" aria-label="Filter" />
            </div>
          ) : (
            <div className="h-full overflow-y-auto" data-scroll-container>
              <FormStack className="p-3">
                <Field label="Device name with a very long label that truncates" required hint="Shown in lists and the breadcrumb.">
                  <Input defaultValue="NST-C106" width="medium" />
                </Field>
                <Field label="Serial number" error="This serial is already used by NST-3BB4 in Northstar Studio">
                  <Input defaultValue="8CC0481GWV" />
                </Field>
                <SettingRow
                  label="Keep agent up to date"
                  description="Download and install agent releases as they ship."
                  control={<Switch defaultChecked />}
                />
              </FormStack>
            </div>
          )
        }
      </ContainerLab>

      <Rules
        do={[
          "Put one field per row; first and last name are two rows.",
          "Name the thing in the label (“Serial number”), in sentence case.",
          "Mark the optional fields; required is the default.",
          "Write errors that say what is wrong and how to fix it.",
          "Give short values a short box: width “short” or “medium”.",
          "Use a group label to split long forms, not a divider.",
        ]}
        dont={[
          "Put two fields side by side, or widen a control to fill a row.",
          "Restate the label in the hint or the placeholder.",
          "Put errors anywhere but the field's own message line.",
          "Rely on a message longer than one line where the field is wide.",
          "Show an error before the user has left the field.",
        ]}
      />

      <TokenTable
        tokens={[
          ["--form-measure", "The form column"],
          ["--field-short", "width=\"short\""],
          ["--field-medium", "width=\"medium\""],
          ["--type-label-size", "Label"],
          ["--type-caption-line", "Message line height"],
          ["--fg-muted", "Hint text"],
          ["--danger-text", "Error text, required marker"],
          ["--fg-subtle", "Counter, Optional tag"],
          ["--gap-fields", "Row rhythm in a FormStack"],
          ["--gap-section", "Between groups"],
        ]}
      />
    </SectionPage>
  )
}
