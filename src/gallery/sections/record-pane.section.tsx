import { useRef, useState } from "react"
import { Rules, SectionPage, Specimen } from "../kit.js"
import { Button } from "../../ui/button/index.js"
import { createDataTableColumns, DataTable } from "../../ui/data-table/index.js"
import { FactList } from "../../ui/fact-list/index.js"
import { IconArrowLeft, IconCheck } from "../../icons/generated/icons.js"
import { RecordPane, useRecordStepper } from "../../ui/record-pane/index.js"
import { Panel, PanelBody } from "../../ui/surface/index.js"

// Fictional purchase requests waiting for approval.
interface Request {
  id: string
  item: string
  requester: string
  team: string
  amount: string
  reason: string
}

const REQUESTS: Request[] = [
  { id: "PR-3104", item: "Standing desks (4)", requester: "Mira Rowan", team: "Design", amount: "A$2,360", reason: "Replaces fixed desks in the studio." },
  { id: "PR-3107", item: "Thermal camera", requester: "Noor Haddad", team: "Maintenance", amount: "A$1,190", reason: "Finds failing joints in switchboards before they trip." },
  { id: "PR-3111", item: "Conference speakerphone", requester: "Jun Park", team: "Sales", amount: "A$540", reason: "The meeting room 2 unit drops calls." },
  { id: "PR-3112", item: "Label printer", requester: "Sol Ibarra", team: "Warehouse", amount: "A$310", reason: "Shelf labels for the new racking." },
  { id: "PR-3115", item: "Drawing tablet", requester: "Avery Quinn", team: "Design", amount: "A$780", reason: "Replaces a tablet with a failed pen sensor." },
]

const col = createDataTableColumns<Request>()
const columns = col.columns([
  col.accessor("id", { header: "Request", width: 7 }),
  col.accessor("item", { header: "Item", width: 14, cardRole: "title" }),
  col.accessor("requester", { header: "Requester", width: 9, priority: 1 }),
  col.accessor("amount", { header: "Amount", width: 6, align: "end", priority: 2 }),
])

function ApprovalQueue() {
  const [waiting, setWaiting] = useState(REQUESTS)
  const [openId, setOpenId] = useState<string | null>(REQUESTS[0]!.id)
  const [done, setDone] = useState<string[]>([])
  const pane = useRef<HTMLElement>(null)
  const stepper = useRecordStepper(
    waiting.map((request) => request.id),
    openId,
    setOpenId,
  )
  const open = waiting.find((request) => request.id === openId)
  // Acting moves on first, from the order as the person saw it, then takes the request out.
  const decide = (request: Request, outcome: string) => () => {
    stepper.advance(request.id)
    setWaiting((current) => current.filter((candidate) => candidate.id !== request.id))
    setDone((current) => [...current, `${request.id} ${outcome}`])
  }
  return (
    <div className="@container/queue w-full">
      <div className="grid h-120 gap-panels @3xl/queue:grid-cols-5">
        <Panel className="min-h-0 @3xl/queue:col-span-3" aria-label="Awaiting approval">
          <PanelBody className="flex min-h-0 flex-col">
            <DataTable
              id="record-pane-requests"
              label="Awaiting approval"
              noun={{ one: "request", other: "requests" }}
              rows={waiting}
              rowCount={waiting.length}
              columns={columns}
              getRowId={(request) => request.id}
              getRowLabel={(request) => request.item}
              selectable={false}
              rowOpen="click"
              onRowOpen={(request) => {
                setOpenId(request.id)
                requestAnimationFrame(() => pane.current?.focus())
              }}
            />
          </PanelBody>
        </Panel>
        {open ? (
          <RecordPane
            ref={pane}
            className="min-h-0 @3xl/queue:col-span-2"
            aria-label="Request"
            title={open.item}
            description={`${open.id} · ${open.team}`}
            stepper={stepper}
            onClose={() => setOpenId(null)}
            actions={[
              { id: "return", label: "Return", shortcut: "r", icon: <IconArrowLeft />, onRun: decide(open, "returned") },
              { id: "approve", label: "Approve", shortcut: "a", variant: "primary", icon: <IconCheck />, onRun: decide(open, "approved") },
            ]}
          >
            <div className="flex flex-col gap-section">
              <p className="max-w-measure">{open.reason}</p>
              <FactList
                facts={[
                  { label: "Requester", value: open.requester },
                  { label: "Team", value: open.team },
                  { label: "Amount", value: open.amount },
                ]}
              />
            </div>
          </RecordPane>
        ) : (
          <Panel className="min-h-0 @3xl/queue:col-span-2" aria-label="Request">
            <PanelBody className="flex flex-col items-start gap-3">
              <p className="text-fg-muted">{waiting.length ? "Open a request to review it." : "Nothing is waiting for approval."}</p>
              {waiting.length === 0 ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setWaiting(REQUESTS)
                    setDone([])
                    setOpenId(REQUESTS[0]!.id)
                  }}
                >
                  Start again
                </Button>
              ) : null}
            </PanelBody>
          </Panel>
        )}
      </div>
      <p className="mt-3 text-fg-muted">{done.length ? `Decided: ${done.join("; ")}` : "No decisions yet."}</p>
    </div>
  )
}

export default function RecordPaneSection() {
  return (
    <SectionPage>
      <Specimen
        title="Review queue"
        description="The pane shows where the request sits among those awaiting approval. With focus in the pane, J and K step, A approves and R returns; each decision takes the request out of the queue and opens the next one. Escape closes the pane."
        layout="stack"
        wide
      >
        <ApprovalQueue />
      </Specimen>

      <Rules
        do={[
          "Build the stepper from the ids the person sees, in their order, so next means the row below.",
          "Call advance before an action that moves the record out of the view.",
          "Focus the pane when a row opens it, and return focus to the row when it closes.",
          "Use RecordPane's footer for the record's few decisions; put the rest in its body or a menu.",
        ]}
        dont={["Do not give an action J, K or a key the page already uses.", "Do not open the pane over the list on a wide screen: put it beside the list."]}
      />
    </SectionPage>
  )
}
