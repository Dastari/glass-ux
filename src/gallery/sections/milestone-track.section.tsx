import { useState } from "react";
import { SectionPage, Specimen, SwapSlot } from "../kit.js";
import { IconArrowRight, IconFlask } from "../../icons/generated/icons.js";
import { ActionTile } from "../../ui/action-tile/index.js";
import { ActivityFeed } from "../../ui/activity-feed/index.js";
import { Avatar } from "../../ui/avatar/index.js";
import { Badge, FreshnessChip } from "../../ui/badge/index.js";
import { Button } from "../../ui/button/index.js";
import { DetailGrid, DetailTile } from "../../ui/detail-tile/index.js";
import { HeroMetric } from "../../ui/metric/index.js";
import {
  MilestoneTrack,
  MilestoneTrackSkeleton,
  type MilestoneMarker,
  type MilestoneSegment,
} from "../../ui/milestone-track/index.js";
import { Surface } from "../../ui/surface/index.js";
import { Tabs } from "../../ui/tabs/index.js";

const MILESTONES: MilestoneSegment[] = [
  { id: "boot", value: 6, label: "Exe runs" },
  { id: "frame", value: 12, label: "First frame" },
  { id: "menu", value: 18, label: "Main menu" },
  { id: "world", value: 24, label: "In the world" },
  { id: "playable", value: 30, label: "Playable" },
  { id: "complete", value: 100, label: "Complete" },
];

const RANGES = [
  {
    id: "quality",
    from: 30,
    to: 100,
    label: "Frame rate · Graphical fidelity · Memory use",
  },
];

function InteractiveRaceTrack() {
  const [selected, setSelected] = useState("foxhound");
  const markers: MilestoneMarker[] = [
    {
      id: "kestrel",
      value: 44.2,
      label: "kestrel",
      detail: "Build 1402 · 288 reports",
      icon: <Avatar name="Kestrel" size="xs" />,
      highlighted: selected === "kestrel",
      onSelect: () => setSelected("kestrel"),
    },
    {
      id: "northstar",
      value: 56.1,
      label: "northstar",
      detail: "Build 1419 · 312 reports",
      icon: <Avatar name="North Star" size="xs" />,
      highlighted: selected === "northstar",
      onSelect: () => setSelected("northstar"),
    },
    {
      id: "harbour",
      value: 62.4,
      label: "harbour",
      detail: "Build 1425 · 409 reports",
      icon: <Avatar name="Harbour" size="xs" />,
      highlighted: selected === "harbour",
      onSelect: () => setSelected("harbour"),
    },
    {
      id: "foxhound",
      value: 64.9,
      label: "foxhound",
      detail: "Build 1431 · 520 reports",
      icon: <Avatar name="Foxhound" size="xs" />,
      highlighted: selected === "foxhound",
      onSelect: () => setSelected("foxhound"),
    },
  ];
  const active = markers.find((m) => m.id === selected) ?? markers[3]!;
  return (
    <Surface padding="panel" radius="surface" className="w-full">
      <MilestoneTrack
        aria-label="Community compatibility progress"
        value={active.value}
        milestones={MILESTONES}
        markers={markers}
        ranges={RANGES}
      />
    </Surface>
  );
}

function CompositeDashboardPreview() {
  const [section, setSection] = useState("lab");
  const [selected, setSelected] = useState("foxhound");
  const now = Date.now();
  const markers: MilestoneMarker[] = [
    {
      id: "kestrel",
      value: 44.2,
      label: "kestrel",
      detail: "Build 1402 · 288 reports",
      icon: <Avatar name="Kestrel" size="xs" />,
      highlighted: selected === "kestrel",
      onSelect: () => setSelected("kestrel"),
    },
    {
      id: "northstar",
      value: 56.1,
      label: "northstar",
      detail: "Build 1419 · 312 reports",
      icon: <Avatar name="North Star" size="xs" />,
      highlighted: selected === "northstar",
      onSelect: () => setSelected("northstar"),
    },
    {
      id: "harbour",
      value: 62.4,
      label: "harbour",
      detail: "Build 1425 · 409 reports",
      icon: <Avatar name="Harbour" size="xs" />,
      highlighted: selected === "harbour",
      onSelect: () => setSelected("harbour"),
    },
    {
      id: "foxhound",
      value: 64.9,
      label: "foxhound",
      detail: "Build 1431 · 520 reports",
      icon: <Avatar name="Foxhound" size="xs" />,
      highlighted: selected === "foxhound",
      onSelect: () => setSelected("foxhound"),
    },
  ];
  const active = markers.find((m) => m.id === selected) ?? markers[3]!;
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <Tabs.Root value={section} onValueChange={setSection}>
            <Tabs.List
              variant="pill"
              aria-label="Workspace sections"
              items={[
                { value: "race", label: "Race" },
                { value: "news", label: "News" },
                { value: "watchlist", label: "Watchlist" },
                { value: "scoring", label: "Scoring" },
                { value: "lab", label: "Lab", icon: <IconFlask /> },
              ]}
            />
          </Tabs.Root>
        </div>
        <FreshnessChip at={now - 2 * 3_600_000} />
      </div>

      <DetailGrid min="md">
        <ActionTile tone="accent" label="Edition A · Console" value="€60.99" badge="-24%" numeric />
        <ActionTile tone="accent" label="Edition B · Digital" value="€67.99" badge="-15%" numeric />
      </DetailGrid>

      <Surface padding="panel" radius="surface" className="flex w-full flex-col gap-6">
        <HeroMetric
          eyebrow="Overall progress · Community-tested in Harbour Lab"
          value={active.value}
          unit="%"
          subtitle={
            <>
              <span>
                Leader: <strong>{active.label}</strong> by harbour-lab.
              </span>
              <Badge size="sm">RT off</Badge>
              <span>Has reached “Playable”.</span>
            </>
          }
          stats={
            <DetailGrid min="sm">
              <DetailTile layout="value-first" label="Furthest milestone" value="Playable" />
              <DetailTile layout="value-first" label="Top-3 average" value="61.7%" numeric />
              <DetailTile layout="value-first" label="Testers" value="946" numeric />
              <DetailTile layout="value-first" label="Builds ranked" value="4" numeric />
            </DetailGrid>
          }
        />

        <MilestoneTrack
          aria-label="Overall progress"
          value={active.value}
          milestones={MILESTONES}
          markers={markers}
          ranges={RANGES}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="type-caption text-fg-muted m-0">
            <strong className="text-fg">1440p upscaled to 4K · no frame generation</strong> · Worked out every hour from 1,211 reports
          </p>
          <Button variant="primary" size="sm" iconEnd={<IconArrowRight />}>
            Test a build
          </Button>
        </div>
      </Surface>

      <Surface padding="panel" radius="surface" className="w-full">
        <ActivityFeed
          aria-label="What changed"
          variant="strip"
          heading="What changed"
          items={[
            {
              id: "c1",
              content: "Scout spotted gitlab.example/harbour-runtime (build 44).",
              at: now - 2 * 3_600_000,
              tone: "accent",
            },
            {
              id: "c2",
              content: "Scout spotted gitlab.example/open-kestrel (build 39).",
              at: now - 5 * 3_600_000,
              tone: "accent",
            },
            {
              id: "c3",
              content: "Nightly harness promoted foxhound to Playable tier.",
              at: now - 14 * 3_600_000,
              tone: "success",
            },
          ]}
        />
      </Surface>
    </div>
  );
}

export default function MilestoneTrackSection() {
  return (
    <SectionPage>
      <Specimen
        title="Full progress dashboard composition"
        description="Combines pill TabNav, FreshnessChip, ActionTile, HeroMetric with value-first DetailTiles, MilestoneTrack and the horizontal ActivityFeed strip."
        wide
      >
        <CompositeDashboardPreview />
      </Specimen>

      <Specimen
        title="Milestones and tethered markers"
        description="Clustered thresholds stagger across two rows below the bar; nearby entity pins fan apart above the bar while their stems stay anchored to exact values. Select any marker to inspect its score."
        wide
      >
        <InteractiveRaceTrack />
      </Specimen>

      <Specimen
        title="Release gates without markers"
        description="Use solid tone fills for rollout gates, SLA progress or deployment waves."
        wide
      >
        <Surface padding="panel" radius="surface" className="w-full">
          <MilestoneTrack
            aria-label="Fleet rollout progress"
            value={72}
            tone="success"
            fill="solid"
            milestones={[
              { id: "canary", value: 10, label: "Canary" },
              { id: "pilot", value: 25, label: "Pilot sites" },
              { id: "half", value: 50, label: "Regional wave" },
              { id: "all", value: 100, label: "All endpoints" },
            ]}
          />
        </Surface>
      </Specimen>

      <Specimen title="Loading" description="Skeleton reserves the bar, optional markers and label rows." wide>
        <SwapSlot
          id="milestone-track"
          skeleton={
            <Surface padding="panel" radius="surface" className="w-full">
              <MilestoneTrackSkeleton markers milestones={6} />
            </Surface>
          }
          loaded={
            <Surface padding="panel" radius="surface" className="w-full">
              <MilestoneTrack
                aria-label="Loaded progress"
                value={64.9}
                milestones={MILESTONES}
                ranges={RANGES}
              />
            </Surface>
          }
        />
      </Specimen>
    </SectionPage>
  );
}
