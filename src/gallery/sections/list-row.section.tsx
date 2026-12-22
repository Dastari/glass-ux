import { useState } from "react";
import {
  IconArchive,
  IconCheck,
  IconFileText,
  IconFolder,
  IconTrash,
  IconUser,
} from "../../icons/generated/icons.js";
import { defineActions } from "../../ui/actions/index.js";
import { Badge, CountBadge } from "../../ui/badge/index.js";
import { FactList } from "../../ui/fact-list/index.js";
import { ListGroup, ListRow } from "../../ui/list-row/index.js";
import { SettingRow } from "../../ui/setting-row/index.js";
import { Switch } from "../../ui/switch/index.js";
import { toast } from "../../ui/toast/index.js";
import { SectionPage, Specimen } from "../kit.js";

interface Message {
  id: string;
  subject: string;
  from: string;
}

const MESSAGES: Message[] = [
  { id: "survey", subject: "Harbour survey dates", from: "Mira Rowan" },
  { id: "drawing", subject: "Drawing for the north stair", from: "Avery Quinn" },
  { id: "samples", subject: "Paint samples", from: "Tomas Vale" },
];

function SwipeRows() {
  const [messages, setMessages] = useState(MESSAGES);
  const [done, setDone] = useState<readonly string[]>([]);
  const take = (id: string) =>
    setMessages((current) => current.filter((message) => message.id !== id));
  const [actions] = useState(() =>
    defineActions<Message>("message", [
      {
        id: "done",
        label: "Done",
        icon: IconCheck,
        group: "manage",
        primary: true,
        run: ([message]) => {
          if (message) setDone((current) => [...new Set([...current, message.id])]);
        },
      },
      {
        id: "archive",
        label: "Archive",
        icon: IconArchive,
        group: "organise",
        run: ([message]) => {
          if (message) take(message.id);
        },
        successMessage: ([message]) => `${message?.subject} archived`,
      },
      {
        id: "remove",
        label: "Delete",
        icon: IconTrash,
        group: "danger",
        confirm: ([message]) => ({
          title: `Delete ${message?.subject}?`,
          body: "The message cannot be restored.",
          confirmLabel: "Delete message",
          tone: "danger",
        }),
        run: ([message]) => {
          if (message) take(message.id);
        },
      },
    ]),
  );
  return (
    <ListGroup header="Messages" className="w-full max-w-md" data-testid="swipe-rows">
      {messages.map((message) => (
        <ListRow
          key={message.id}
          title={message.subject}
          meta={message.from}
          icon={<IconUser />}
          trailing={done.includes(message.id) ? <Badge size="sm" tone="success">Done</Badge> : undefined}
          onClick={() => toast({ title: message.subject })}
          actions={{ set: actions, target: message, label: message.subject }}
          swipeActions={{ start: ["done"], end: ["archive", "remove"] }}
        />
      ))}
    </ListGroup>
  );
}

export default function ListRowSection() {
  const [selected, setSelected] = useState("draft");
  return (
    <SectionPage>
      <Specimen
        title="Selectable rows"
        description="Tab reaches each row; Enter and Space activate it. A separate action belongs beside the row, keeping interactive controls out of its button."
      >
        <div className="w-80 max-w-full" role="group" aria-label="Documents">
          <ListRow
            title="Review the draft"
            meta="Assigned to Mira Rowan"
            icon={<IconFileText />}
            trailing={<CountBadge value={3} />}
            selected={selected === "draft"}
            aria-current={selected === "draft" ? "page" : undefined}
            onClick={() => setSelected("draft")}
          />
          <ListRow
            title="Studio project"
            meta="Updated today"
            icon={<IconFolder />}
            selected={selected === "project"}
            aria-current={selected === "project" ? "page" : undefined}
            onClick={() => setSelected("project")}
          />
          <ListRow
            title="Archived document"
            meta="Read-only archive"
            disabled
          />
        </div>
      </Specimen>
      <Specimen
        title="Grouped list"
        description="ListGroup names the list by its header. Rows with a link or a handler press edge to edge; the others are static."
      >
        <div className="flex w-full max-w-md flex-col gap-6" data-testid="list-groups">
          <ListGroup
            header="Documents"
            footer="Only the approved revision can be signed."
          >
            <ListRow
              title="Drawing"
              meta="Revision B"
              icon={<IconFileText />}
              disclosure
              render={<a href="#grouped-list" />}
            />
            <ListRow
              title="Specification for the replacement of the north stair and its landing"
              meta="Revision A"
              icon={<IconFolder />}
              wrap
              disclosure
              onClick={() => toast({ title: "Specification" })}
            />
            <ListRow
              title="Status"
              trailing={
                <Badge size="sm" tone="success">
                  Approved
                </Badge>
              }
            />
          </ListGroup>
          <ListGroup header="Review">
            <SettingRow
              label="Notify reviewers"
              description="Send a message when a revision is added."
              control={<Switch defaultChecked />}
            />
            <FactList
              variant="rows"
              facts={[
                { label: "Owner", value: "Mira Rowan" },
                { label: "Due", value: "14 November" },
              ]}
            />
          </ListGroup>
        </div>
      </Specimen>
      <Specimen
        title="Swipe actions"
        description="On a touch screen, swipe a row either way for the actions swipeActions names. The ⋯ menu holds the same actions, and Delete asks first from either."
      >
        <SwipeRows />
      </Specimen>
      <Specimen
        title="Narrow and composed labels"
        description="Both lines reveal their full text when their measured width requires truncation."
      >
        <div className="w-48 max-w-full">
          <ListRow
            title={
              <>
                <strong>Review</strong> the complete seasonal studio preview
              </>
            }
            meta="Avery Quinn and the design review group"
            trailing={<CountBadge value={12} />}
          />
        </div>
      </Specimen>
    </SectionPage>
  );
}
