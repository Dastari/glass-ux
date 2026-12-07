import type { ReactNode } from "react"
import { ContainerLab, Rules, SectionPage, Specimen, SwapSlot, TokenTable } from "../kit.js"
import {
  IconClock,
  IconCpu,
  IconMemory,
  IconNetwork,
  IconOperatingSystem,
  IconOrganisation,
  IconTag,
  IconUser,
  IconEndpoint,
} from "../../icons/generated/icons.js"
import { DetailGrid, DetailTile, DetailTileSkeleton } from "../../ui/detail-tile/index.js"
import { ScrollArea } from "../../ui/scroll-area/index.js"

interface Fact {
  label: string
  value: string
  /** Additional detail for this value or request. */
  detail?: string
  icon?: ReactNode
  numeric?: boolean
  truncate?: boolean
}

/** NST-C106, as in the endpoint overview mockup. */
const FACTS: Fact[] = [
  { label: "Manufacturer", value: "HP", icon: <IconOrganisation /> },
  { label: "Model", value: "EliteOne 1000 G2", detail: "27-in 4K UHD AiO", icon: <IconEndpoint /> },
  { label: "Serial number", value: "8CC0481GWV", icon: <IconTag />, numeric: true, truncate: true },
  { label: "Operating system", value: "Windows 11 Business", detail: "10.0.26300", icon: <IconOperatingSystem /> },
  { label: "Processor", value: "Intel(R) Core(TM) i5-8500T @ 2.10GHz", icon: <IconCpu /> },
  { label: "Physical memory", value: "7.8 GB", icon: <IconMemory />, numeric: true },
  { label: "Uptime", value: "2 days", icon: <IconClock /> },
  { label: "Domain", value: "WORKGROUP", icon: <IconNetwork /> },
  { label: "Registered user", value: "AzureAD\\MiraRowan", icon: <IconUser />, truncate: true },
]

function Facts({ facts = FACTS, min }: { facts?: Fact[]; min?: "sm" | "md" | "lg" }) {
  return (
    <DetailGrid min={min}>
      {facts.map((fact) => (
        <DetailTile key={fact.label} {...fact} />
      ))}
    </DetailGrid>
  )
}

const LOADING = FACTS.slice(0, 4)

/** Skeleton and loaded grids side by side, at the same width, so their boxes can be compared. */
function LoadingFacts() {
  return (
    <div className="grid w-full grid-cols-2 gap-6">
      <div>
        <DetailGrid min="sm">
          {LOADING.map((fact) => (
            <DetailTileSkeleton key={fact.label} detail={Boolean(fact.detail)} />
          ))}
        </DetailGrid>
      </div>
      <div>
        <DetailGrid min="sm">
          {LOADING.map((fact) => (
            <DetailTile key={fact.label} {...fact} />
          ))}
        </DetailGrid>
      </div>
    </div>
  )
}

export default function DetailTileSection() {
  return (
    <SectionPage>
      <Specimen
        title="Detail grid"
        description="Icon in the shared tile box, caption label, value at medium weight and an optional second line. Columns follow the container — never a fixed count."
        wide
      >
        <div className="w-full">
          <Facts />
        </div>
      </Specimen>

      <Specimen title="Values" description="Values wrap to two lines then end with an ellipsis; identifiers stay on one line. The full value is in the title.">
        <div className="w-110 max-w-full">
          <DetailGrid min="lg">
            <DetailTile label="Processor" value="Intel(R) Core(TM) i5-8500T @ 2.10GHz with Radeon Vega 8 integrated graphics" icon={<IconCpu />} />
            <DetailTile label="Serial number" value="8CC0481GWV-AU-2024-ELITEONE-1000-G2" icon={<IconTag />} numeric truncate />
            <DetailTile label="Operating system" value="Windows 11 Business" detail="10.0.26300 · 24H2 · Insider Preview channel" icon={<IconOperatingSystem />} />
          </DetailGrid>
        </div>
      </Specimen>

      <Specimen wide title="Loading" description="Each skeleton tile is the loaded tile's exact box: same icon box, same type roles, same lines.">
        <div className="flex w-full flex-col gap-6">
          <LoadingFacts />
          <SwapSlot
            id="detail-tile"
            skeleton={
              <DetailGrid min="sm">
                {LOADING.map((fact) => (
                  <DetailTileSkeleton key={fact.label} detail={Boolean(fact.detail)} />
                ))}
              </DetailGrid>
            }
            loaded={
              <DetailGrid min="sm">
                {LOADING.map((fact) => (
                  <DetailTile key={fact.label} {...fact} />
                ))}
              </DetailGrid>
            }
          />
        </div>
      </Specimen>

      <Specimen title="Value-first summary tiles" description="Use layout=&quot;value-first&quot; for compact KPI summary rows where the prominent figure leads and the caption sits underneath." wide>
        <div className="w-full">
          <DetailGrid min="sm">
            <DetailTile layout="value-first" label="Furthest milestone" value="Playable" />
            <DetailTile layout="value-first" label="Top-3 average" value="61.7%" numeric />
            <DetailTile layout="value-first" label="Testers" value="946" numeric />
            <DetailTile layout="value-first" label="Builds ranked" value="4" numeric />
          </DetailGrid>
        </div>
      </Specimen>

      <Specimen title="Without icons" description="Tiles narrower than 13rem drop the icon box. A list of plain facts can omit icons everywhere.">
        <div className="w-110 max-w-full">
          <Facts facts={FACTS.slice(0, 6).map((fact) => ({ ...fact, icon: undefined }))} min="sm" />
        </div>
      </Specimen>

      <Specimen title="Over imagery" description="Tiles are a fill material, so they sit inside any pane without stacking blur." backdrop>
        <div className="w-full">
          <Facts facts={FACTS.slice(0, 4)} />
        </div>
      </Specimen>

      <ContainerLab description="Columns reflow with the box; narrow tiles drop the icon; the pane and tall-narrow boxes scroll the grid inside themselves.">
        {() => (
          <ScrollArea aria-label="NST-C106 details">
            <div className="p-2">
              <Facts facts={FACTS.slice(0, 6)} />
            </div>
          </ScrollArea>
        )}
      </ContainerLab>

      <Rules
        do={[
          "Use the label to name the fact and the value to state it: “Manufacturer · HP”.",
          "Put the build, version or unit detail on the second line.",
          "Mark serials, IPs and versions numeric so their figures line up.",
          "Ship DetailTileSkeleton for every tile that loads.",
        ]}
        dont={[
          "Fix the column count; let the grid reflow (R5.5).",
          "Put actions or long sentences in a tile; open a dialog or panel instead.",
          "Repeat the label in the value (“HP manufacturer”).",
          "Nest panels to group tiles; use spacing or a second grid.",
        ]}
      />

      <TokenTable
        tokens={[
          ["--glass-fill-control", "Tile fill"],
          ["--radius-tile", "Tile radius"],
          ["--tile-icon-box", "Icon box"],
          ["--gap-tiles", "Grid gap"],
          ["--fg-muted", "Label and detail"],
          ["--fg", "Value"],
          ["--weight-medium", "Value weight"],
        ]}
      />
    </SectionPage>
  )
}
