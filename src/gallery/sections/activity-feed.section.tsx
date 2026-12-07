import { useState } from "react";
import {
  IconActivity,
  IconCalendar,
  IconCheck,
  IconFileText,
  IconFlag,
  IconGitBranch,
  IconTag,
  IconTickets,
  IconUserCheck,
} from "../../icons/generated/icons.js";
import { ActivityFeed, type ActivityItem } from "../../ui/activity-feed/index.js";
import { Avatar } from "../../ui/avatar/index.js";
import { Badge } from "../../ui/badge/index.js";
import { Button } from "../../ui/button/index.js";
import { Switch } from "../../ui/switch/index.js";
import { SectionPage, Specimen } from "../kit.js";

const VERSIONS: ActivityItem[] = [
  { id: "v14", content: "Version 14 · Published by Mira Rowan", at: "2026-03-12T09:30:00Z", tone: "success", toneLabel: "Published" },
  {
    id: "v13",
    content: "Version 13 · Floor plan revised",
    at: "2026-03-11T16:10:00Z",
    tone: "accent",
    toneLabel: "Draft",
    children: [
      { id: "v13-lighting", content: "Lighting study · Avery Quinn", at: "2026-03-11T14:05:00Z", icon: <IconGitBranch /> },
      { id: "v13-materials", content: "Material options · Noor Haddad", at: "2026-03-10T11:40:00Z", icon: <IconGitBranch /> },
    ],
  },
  { id: "v12", content: "Version 12 · Rejected at review", at: "2026-03-09T10:00:00Z", tone: "danger", toneLabel: "Rejected" },
  { id: "v11", content: "Version 11 · First issue", at: "2026-03-02T08:15:00Z", tone: "neutral", toneLabel: "Archived" },
];

function VersionHistory() {
  const [selected, setSelected] = useState<string | null>("v13-lighting");
  return (
    <div className="w-full max-w-xl" data-testid="activity-history">
      <ActivityFeed aria-label="Version history" items={VERSIONS} selectedId={selected} onSelectedIdChange={setSelected} />
      <output className="sr-only" data-testid="activity-selected">{selected}</output>
    </div>
  );
}

const MINUTE = 60_000;

/** A help-desk ticket's history at a fictional freight company, oldest first. */
function ticketHistory(now: number): ActivityItem[] {
  return [
    {
      id: "opened",
      content: <>Priya Nair opened the ticket from the portal for <strong>HF-PRN-07</strong></>,
      at: now - 42 * MINUTE,
      icon: <IconTickets />,
    },
    {
      id: "report",
      content: <strong>Priya Nair</strong>,
      at: now - 42 * MINUTE,
      icon: <Avatar name="Priya Nair" decorative />,
      detail: (
        <div className="flex flex-col gap-1">
          <p className="m-0">
            <strong>Label printer offline</strong> · Printers ·{" "}
            <Badge size="sm" tone="danger">
              Down
            </Badge>
          </p>
          <p className="m-0">HF-PRN-07 · Halden Freight · Dock 3</p>
          <p className="m-0">No labels since 08:42, the second time this week. Monday's outage cleared after a restart.</p>
        </div>
      ),
    },
    { id: "sla", content: "First response due within 1 hour", at: now - 41 * MINUTE },
    {
      id: "priority",
      content: (
        <>
          Routing rules set the priority to <strong>High</strong> and added the group <strong>Service desk</strong>
        </>
      ),
      at: now - 41 * MINUTE,
      icon: <IconFlag />,
    },
    {
      id: "assigned",
      content: (
        <>
          Ari Moss assigned the ticket to <strong>Sam Okafor</strong>
        </>
      ),
      at: now - 30 * MINUTE,
      icon: <IconUserCheck />,
    },
    {
      id: "tags",
      content: (
        <>
          Sam Okafor added the tags <strong>Printing</strong> and <strong>Hardware</strong>
        </>
      ),
      at: now - 24 * MINUTE,
      icon: <IconTag />,
    },
    {
      id: "status",
      content: (
        <>
          Sam Okafor changed the status to <strong>In progress</strong>
        </>
      ),
      at: now - 20 * MINUTE,
      icon: <IconActivity />,
    },
    {
      id: "reply",
      content: <strong>Sam Okafor</strong>,
      at: now - 6 * MINUTE,
      icon: <Avatar name="Sam Okafor" decorative />,
      detail: (
        <p className="m-0">
          Replaced the network cable at Dock 3 and the printer answers again. The ticket stays open until the first run
          tomorrow.
        </p>
      ),
    },
  ];
}

function TicketTimeline() {
  const [items, setItems] = useState(() => ticketHistory(Date.now()));
  // Arrivals go to the end of an oldest-first timeline, so nothing above them moves (R17.3).
  const addCheck = () =>
    setItems((current) => [
      ...current,
      {
        id: `check-${current.length}`,
        content: (
          <>
            Monitoring reported <strong>HF-PRN-07</strong> online
          </>
        ),
        at: Date.now(),
        icon: <IconCheck />,
        tone: "success",
      },
    ]);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4" data-testid="activity-ticket">
      <div>
        <Button size="sm" onClick={addCheck}>
          Add a monitoring event
        </Button>
      </div>
      <ActivityFeed aria-label="Ticket history" items={items} variant="timeline" order="oldest" timePlacement="inline" />
    </div>
  );
}

function VersionTimeline() {
  const [selected, setSelected] = useState<string | null>("v13");
  return (
    <div className="w-full max-w-xl" data-testid="activity-version-timeline">
      <ActivityFeed
        aria-label="Version timeline"
        items={VERSIONS}
        variant="timeline"
        order="newest"
        selectedId={selected}
        onSelectedIdChange={setSelected}
      />
    </div>
  );
}

/** The mark for an arrival: it takes no room, so setting and clearing it moves nothing. */
function NewEvents() {
  const [marked, setMarked] = useState(true);
  const [started] = useState(() => Date.now());
  const items: ActivityItem[] = [
    { id: "scan", content: "Dock 3 reported a label scan fault", at: started - 2 * MINUTE, icon: <IconFlag />, isNew: marked },
    { id: "assigned", content: "Ari Moss assigned the fault to Sam Okafor", at: started - 9 * MINUTE, icon: <IconUserCheck /> },
    { id: "restart", content: "HF-PRN-07 restarted", at: started - 25 * MINUTE, icon: <IconActivity /> },
  ];
  return (
    <div className="flex w-full max-w-xl flex-col gap-4" data-testid="activity-new">
      <Switch checked={marked} onCheckedChange={setMarked} label="The first event is new" />
      <ActivityFeed aria-label="Dock events" items={items} />
      <ActivityFeed aria-label="Dock history" items={items} variant="timeline" timePlacement="inline" />
      <ActivityFeed aria-label="Dock events to select" items={items} defaultSelectedId="assigned" />
    </div>
  );
}

export default function ActivityFeedSection() {
  const now = Date.now();
  return (
    <SectionPage>
      <Specimen
        title="Activity and scheduled events"
        description="The application supplies order and content. Times tick on the shared clock and expose their absolute date in a tooltip."
      >
        <div className="w-full max-w-xl">
          <ActivityFeed
            aria-label="Project activity"
            items={[
              {
                id: "review",
                content: (
                  <>
                    Mira Rowan reviewed the draft{" "}
                    <Badge size="sm" tone="success">
                      Complete
                    </Badge>
                  </>
                ),
                at: now - 2 * 3_600_000,
                icon: <IconCheck />,
              },
              {
                id: "document",
                content: "Avery Quinn attached the studio preview document",
                at: now - 6 * 3_600_000,
                icon: <IconFileText />,
              },
              {
                id: "scheduled",
                content: "Preview scheduled",
                at: now + 3 * 86_400_000,
                icon: <IconCalendar />,
              },
            ]}
          />
        </div>
      </Specimen>
      <Specimen
        title="Version history"
        description="Selection makes the feed one tab stop: arrow keys move, Enter or Space selects. Tone colours the marker, and one level of branches hangs under an event."
      >
        <VersionHistory />
      </Specimen>
      <Specimen
        title="Markers and branches without selection"
        description="Tone and branches alone leave the feed an ordinary list."
      >
        <div className="w-full max-w-xl" data-testid="activity-plain-timeline">
          <ActivityFeed aria-label="Release timeline" items={VERSIONS} />
        </div>
      </Specimen>
      <Specimen
        title="Ticket timeline"
        description="The timeline variant joins the markers with a rail. An avatar marks a post, whose message is its detail, and an event without a marker sits on the rail as a node. Sorted oldest first, so arrivals join the end and move nothing above them."
      >
        <TicketTimeline />
      </Specimen>
      <Specimen
        title="Selectable timeline"
        description="Newest first, with branches on a rail of their own. Selection works as in the version history."
      >
        <VersionTimeline />
      </Specimen>
      <Specimen
        title="Newly arrived"
        description="isNew draws a wash and an edge bar behind the row and reads “New:” before its content. The mark takes no room, so it moves nothing. The highlight settles once, and not at all under Still."
      >
        <NewEvents />
      </Specimen>
      <Specimen
        title="Horizontal change strip"
        description="A low-height scrollable row of compact event cards beside a pinned heading for dashboard changelogs and live updates."
        wide
      >
        <div className="w-full">
          <ActivityFeed
            aria-label="What changed"
            variant="strip"
            heading="What changed"
            items={[
              {
                id: "s1",
                content: "Scout spotted gitlab.example/harbour-runtime (build 44).",
                at: now - 2 * 3_600_000,
                tone: "accent",
              },
              {
                id: "s2",
                content: "Scout spotted gitlab.example/open-kestrel (build 39).",
                at: now - 5 * 3_600_000,
                tone: "accent",
              },
              {
                id: "s3",
                content: "Nightly benchmark promoted foxhound to Playable tier.",
                at: now - 14 * 3_600_000,
                tone: "success",
              },
              {
                id: "s4",
                content: "Memory telemetry added to all 1440p community runs.",
                at: now - 26 * 3_600_000,
                tone: "info",
              },
            ]}
          />
        </div>
      </Specimen>
      <Specimen
        title="Empty feed"
        description="The named list keeps its place when there are no events."
      >
        <ActivityFeed
          aria-label="Document activity"
          items={[]}
          empty="No document activity"
        />
      </Specimen>
    </SectionPage>
  );
}
