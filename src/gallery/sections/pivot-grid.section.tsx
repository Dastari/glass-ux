import { useState } from "react"
import { Rules, SectionPage, Specimen } from "../kit.js"
import { PivotGrid, pivotCounts, type PivotGridCell } from "../../ui/pivot-grid/index.js"
import { Panel, PanelBody } from "../../ui/surface/index.js"

// Fictional maintenance work orders: a site and a stage each.
const SITES = ["Harbour Depot", "Cedar Substation", "Ridge Plant", "North Yard"]
const STAGES = ["Logged", "Scheduled", "In progress", "Sign-off", "Done"]
const ORDERS = [
  [0, 0], [0, 0], [0, 1], [0, 2], [0, 2], [0, 2], [0, 3], [0, 4], [0, 4],
  [1, 0], [1, 1], [1, 1], [1, 3], [1, 4],
  [2, 0], [2, 0], [2, 0], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 4],
  [3, 1], [3, 2], [3, 4],
].map(([site, stage]) => ({ site: SITES[site!]!, stage: STAGES[stage!]! }))

const counts = pivotCounts(ORDERS, (order) => order.site, (order) => order.stage)
const orders = (count: number) => (count === 1 ? "1 work order" : `${count} work orders`)

function WorkBySiteAndStage() {
  const [chosen, setChosen] = useState<string | null>(null)
  return (
    <div className="flex w-full flex-col gap-3">
      <Panel aria-label="Work orders by site and stage">
        <PanelBody>
          <PivotGrid
            aria-label="Work orders by site and stage"
            corner="Site"
            rows={SITES.map((site) => ({ id: site, label: site }))}
            columns={STAGES.map((stage) => ({ id: stage, label: stage }))}
            cell={(site, stage): PivotGridCell => {
              const count = counts.get(site, stage)
              return { content: count || "–", label: count ? orders(count) : "none", weight: count / counts.max, empty: count === 0 }
            }}
            rowTotal={(site) => counts.row(site)}
            columnTotal={(stage) => counts.column(stage)}
            grandTotal={counts.total}
            onActivate={(site, stage) => setChosen(`${site}, ${stage}`)}
          />
        </PanelBody>
      </Panel>
      <p className="text-fg-muted" aria-live="polite">
        {chosen ? `Opened ${chosen}` : "Activate a cell to open its work orders."}
      </p>
    </div>
  )
}

// Fictional crew and the certificates each role needs.
type Cert = "valid" | "expiring" | "expired" | "none" | "n/a"
const CERTIFICATES = ["First aid", "Working at heights", "Confined space", "High voltage"]
const CREW: { name: string; role: string; certs: Cert[] }[] = [
  { name: "Avery Quinn", role: "Supervisor", certs: ["valid", "valid", "expiring", "valid"] },
  { name: "Noor Haddad", role: "Electrician", certs: ["valid", "expired", "n/a", "valid"] },
  { name: "Mira Rowan", role: "Fitter", certs: ["expiring", "valid", "valid", "n/a"] },
  { name: "Jun Park", role: "Apprentice", certs: ["valid", "none", "n/a", "n/a"] },
  { name: "Sol Ibarra", role: "Electrician", certs: ["valid", "valid", "n/a", "expired"] },
]
const CERT_CELL: Record<Cert, Omit<PivotGridCell, "content"> & { text: string }> = {
  valid: { text: "Valid", label: "Valid", tone: "success" },
  expiring: { text: "Expiring", label: "Expiring within 30 days", tone: "warning" },
  expired: { text: "Expired", label: "Expired", tone: "danger" },
  none: { text: "Missing", label: "Missing", tone: "danger" },
  "n/a": { text: "–", label: "Not required", empty: true },
}

function CrewCertificates() {
  return (
    <Panel aria-label="Crew certificates">
      <PanelBody>
        <PivotGrid
          aria-label="Crew certificates"
          corner="Crew"
          rows={CREW.map((person) => ({ id: person.name, label: person.name, detail: person.role }))}
          columns={CERTIFICATES.map((certificate) => ({ id: certificate, label: certificate }))}
          cell={(name, certificate) => {
            const status = CREW.find((person) => person.name === name)!.certs[CERTIFICATES.indexOf(certificate)]!
            const { text, ...cell } = CERT_CELL[status]
            return { ...cell, content: text }
          }}
        />
      </PanelBody>
    </Panel>
  )
}

export default function PivotGridSection() {
  return (
    <SectionPage>
      <Specimen
        title="Counts"
        description="Work orders by site and stage, shaded by each cell's share of the largest, with totals. Arrow keys move between cells, Home and End along a row, and Enter or a click opens a cell's rows; empty cells do not."
        layout="stack"
        wide
      >
        <WorkBySiteAndStage />
      </Specimen>

      <Specimen title="Status per cell" description="Each cell is a state rather than a count: tones fill the cell, and the words are in the cell and its name." layout="stack" wide>
        <CrewCertificates />
      </Specimen>

      <Specimen title="Narrow containers" description="The grid scrolls; the row and column headings stay in view." layout="stack">
        <div className="h-70 w-full max-w-90">
          <CrewCertificates />
        </div>
      </Specimen>

      <Rules
        do={[
          "Count with pivotCounts once per render and read it in cell.",
          "Give each cell a label in words: its name joins the row, the column and the label.",
          "Narrow the collection to the cell's row and column values in onActivate, then show the rows.",
        ]}
        dont={["Do not use tone to mean quantity; use weight.", "Do not put controls inside cells: a cell is one stop that activates."]}
      />
    </SectionPage>
  )
}
