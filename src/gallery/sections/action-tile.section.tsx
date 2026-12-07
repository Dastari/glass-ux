import { useState } from "react";
import { SectionPage, Specimen, SwapSlot } from "../kit.js";
import { ActionTile, ActionTileSkeleton } from "../../ui/action-tile/index.js";
import { DetailGrid } from "../../ui/detail-tile/index.js";

function InteractiveActionTiles() {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="flex w-full flex-col gap-3">
      <DetailGrid min="md">
        <ActionTile
          tone="accent"
          label="Edition A · Console"
          value="€60.99"
          badge="-24%"
          numeric
          onClick={() => setPicked("Edition A · Console")}
        />
        <ActionTile
          tone="accent"
          label="Edition B · Digital"
          value="€67.99"
          badge="-15%"
          numeric
          onClick={() => setPicked("Edition B · Digital")}
        />
        <ActionTile
          tone="neutral"
          label="Benchmark suite"
          value="Test a build"
          detail="1440p upscaled · 4 profiles"
          onClick={() => setPicked("Benchmark suite")}
        />
      </DetailGrid>
      {picked ? (
        <p className="type-caption text-fg-muted m-0">Selected: {picked}</p>
      ) : null}
    </div>
  );
}

export default function ActionTileSection() {
  return (
    <SectionPage>
      <Specimen
        title="Accent and neutral tiles"
        description="Accent tiles draw the active palette gradient with sheen; neutral tiles sit in the control glass fill for secondary actions."
        wide
      >
        <InteractiveActionTiles />
      </Specimen>

      <Specimen
        title="Semantic tones"
        description="Use semantic tones sparingly when an action directly resolves a status."
        wide
      >
        <DetailGrid min="sm">
          <ActionTile tone="success" label="Rollout ready" value="Promote build" badge="99.8%" numeric />
          <ActionTile tone="warning" label="Certificates" value="Renew 3 hosts" badge="7d left" />
          <ActionTile tone="info" label="Diagnostics" value="Download trace" badge="4.2 MB" numeric />
        </DetailGrid>
      </Specimen>

      <Specimen title="Loading" description="Skeleton reserves the exact tile height, badge pill and circular cue." wide>
        <SwapSlot
          id="action-tile"
          skeleton={
            <DetailGrid min="md">
              <ActionTileSkeleton />
              <ActionTileSkeleton detail />
            </DetailGrid>
          }
          loaded={
            <DetailGrid min="md">
              <ActionTile label="Edition A" value="€60.99" badge="-24%" numeric />
              <ActionTile label="Benchmark suite" value="Test a build" detail="4 profiles" />
            </DetailGrid>
          }
        />
      </Specimen>
    </SectionPage>
  );
}
