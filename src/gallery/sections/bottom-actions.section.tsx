import { useContext, useState } from "react"
import { DemoScope } from "../demo-scope.js"
import { IconCalendar, IconInbox, IconMoreHorizontal, IconUsers } from "../../icons/generated/icons.js"
import { AppFrame, BottomActions, TabBar, TopBar } from "../../shell/index.js"
import { Button } from "../../ui/button/index.js"
import { FactList } from "../../ui/fact-list/index.js"
import { Field } from "../../ui/field/index.js"
import { Input } from "../../ui/input/index.js"
import { Segmented } from "../../ui/segmented/index.js"
import { SidebarInset } from "../../ui/sidebar/index.js"
import { Example, Rules, SectionPage, Specimen } from "../kit.js"

const CHECKS = ["Vehicle", "Trailer", "Load", "Straps", "Paperwork", "Fuel", "Route", "Contact", "Gate code", "Dock"]

/** A long record with fields: the last one, and any focused one, scrolls clear of the bar. */
function DeliveryRecord() {
  const [driver, setDriver] = useState("")
  const [state, setState] = useState("Not started")
  return (
    <div className="gallery-phone" data-testid="bottom-actions">
      <div className="gallery-phone-screen" data-scroll-container="" tabIndex={0} role="region" aria-label="Delivery record">
        <div className="gallery-phone-body">
          <p className="type-caption text-fg-muted">{state}</p>
          <Field label="Driver">
            <Input value={driver} onValueChange={setDriver} />
          </Field>
          {CHECKS.map((name) => (
            <Field key={name} label={name}>
              <Input />
            </Field>
          ))}
        </div>
        <BottomActions
          layout="phone"
          aria-label="Delivery actions"
          primary={
            <Button variant="primary" disabledReason={driver ? undefined : "Enter a driver first"} onClick={() => setState("Started")}>
              Start delivery
            </Button>
          }
          secondary={<Button onClick={() => setState("Reassigned")}>Reassign</Button>}
        />
      </div>
    </div>
  )
}

function ShortRecord() {
  return (
    <div className="gallery-phone" data-short="" data-testid="bottom-actions-short">
      <div className="gallery-phone-screen" data-scroll-container="" tabIndex={0} role="region" aria-label="Short record">
        <div className="gallery-phone-body">
          <FactList facts={[{ label: "Shift", value: "Friday" }, { label: "Team", value: "Kitchen" }]} />
        </div>
        <BottomActions layout="phone" aria-label="Shift actions" primary={<Button variant="primary">Confirm this shift and notify the team</Button>} secondary={<Button aria-label="More shift actions" icon={<IconMoreHorizontal />} />} />
      </div>
    </div>
  )
}

/** On a phone the bar sits over the frame's TabBar, or takes its place. */
function WithTabBar() {
  const scope = useContext(DemoScope)
  const [mode, setMode] = useState<"above" | "replace">("above")
  return (
    <div className="gallery-shell-frame" data-testid="bottom-actions-frame">
      <AppFrame
        shortcut={false}
        sidebarTrigger={false}
        topBar={<TopBar breadcrumb={<span>Shift requests</span>} />}
        tabBar={
          <TabBar.Root aria-label={scope ? `${scope}: sections` : "Sections"}>
            <TabBar.Item icon={<IconCalendar />} label="Schedule" />
            <TabBar.Item icon={<IconInbox />} label="Requests" active />
            <TabBar.Item icon={<IconUsers />} label="People" />
          </TabBar.Root>
        }
      >
        <SidebarInset render={<div />} className="gallery-shell-frame-work" tabIndex={0} role="region" aria-label="Request">
          <div className="gallery-phone-body">
            <Segmented aria-label="Tab bar" value={mode} onValueChange={(value) => setMode(value as "above" | "replace")} options={[{ value: "above", label: "Above" }, { value: "replace", label: "Replace" }]} />
            {CHECKS.map((name) => (
              <Field key={name} label={name}>
                <Input />
              </Field>
            ))}
            <BottomActions tabBar={mode} aria-label="Request actions" primary={<Button variant="primary">Approve</Button>} secondary={<Button>Decline</Button>} />
          </div>
        </SidebarInset>
      </AppFrame>
    </div>
  )
}

export default function BottomActionsSection() {
  return (
    <SectionPage>
      <Specimen title="Over a record" description="Fields scroll under the bar and stop above it when focused. The primary button's disabledReason also shows above it.">
        <DeliveryRecord />
      </Specimen>
      <Specimen title="Short content" description="The bar stays at the bottom of a screen with little content. A long label wraps. Drag the frame's corner to change the width.">
        <ShortRecord />
      </Specimen>
      <Specimen title="With a tab bar" description="Below 48rem the bar sits above the TabBar, or hides it with tabBar=&quot;replace&quot;. On wider screens it is a plain row of buttons." wide layout="bare">
        <WithTabBar />
      </Specimen>
      <Specimen title="Inline" description="From 48rem the same component is placed where it is written, with the reason beside the buttons." layout="stack">
        <Example label="Unavailable">
          <BottomActions aria-label="Inline actions" primary={<Button variant="primary" disabledReason="Two checks are still open">Confirm</Button>} secondary={<Button>Save draft</Button>} />
        </Example>
      </Specimen>
      <Rules
        do={[
          "One primary action, and at most two others.",
          "Render it last in the scroll container's content.",
          "Use replace only for a step in a task, where changing section is not the next thing to do.",
        ]}
        dont={[
          "Do not put navigation or filters in the bar.",
          "Do not add a fixed bar or safe-area padding of your own around it.",
        ]}
      />
    </SectionPage>
  )
}
