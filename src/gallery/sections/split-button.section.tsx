import { useState } from "react"
import { Example, Rules, SectionPage, Specimen } from "../kit.js"
import { IconArchive, IconClock, IconGitMerge, IconSave, IconSend, IconTrash } from "../../icons/generated/icons.js"
import { Menu } from "../../ui/menu/index.js"
import { SplitButton } from "../../ui/split-button/index.js"

type Merge = "merge" | "squash" | "rebase"
const MERGE_LABELS: Record<Merge, string> = { merge: "Merge", squash: "Squash and merge", rebase: "Rebase and merge" }

export default function SplitButtonSection() {
  const [last, setLast] = useState("Nothing yet")
  const [merge, setMerge] = useState<Merge>("squash")
  return (
    <SectionPage>
      <Specimen title="Variants" description="Both halves share the variant and size. The chevron is named after the main action and opens a Menu aligned to its end.">
        <Example label="Primary">
          <SplitButton
            variant="primary"
            icon={<IconSend />}
            onClick={() => setLast("Sent")}
            menu={
              <>
                <Menu.Item icon={<IconClock />} onClick={() => setLast("Scheduled for 8:00 am")}>
                  Send tomorrow at 8:00 am
                </Menu.Item>
                <Menu.Item icon={<IconClock />} onClick={() => setLast("Scheduled for Monday")}>
                  Send Monday at 8:00 am
                </Menu.Item>
                <Menu.Separator />
                <Menu.Item onClick={() => setLast("Choosing a time")}>Choose a time…</Menu.Item>
              </>
            }
          >
            Send
          </SplitButton>
        </Example>
        <Example label="Secondary">
          <SplitButton
            icon={<IconSave />}
            onClick={() => setLast("Saved")}
            menu={
              <>
                <Menu.Item onClick={() => setLast("Saved a copy")}>Save a copy</Menu.Item>
                <Menu.Item onClick={() => setLast("Saved as a template")}>Save as template</Menu.Item>
              </>
            }
          >
            Save
          </SplitButton>
        </Example>
        <Example label="Danger">
          <SplitButton
            variant="danger"
            icon={<IconTrash />}
            onClick={() => setLast("Deleted")}
            menu={
              <Menu.Item icon={<IconArchive />} onClick={() => setLast("Kept")}>
                Keep anyway
              </Menu.Item>
            }
          >
            Delete
          </SplitButton>
        </Example>
        <Example label="Small">
          <SplitButton size="sm" onClick={() => setLast("Exported CSV")} menu={<Menu.Item onClick={() => setLast("Exported JSON")}>Export JSON</Menu.Item>}>
            Export CSV
          </SplitButton>
        </Example>
        <p className="w-full text-sm text-muted" aria-live="polite">
          Last action: {last}
        </p>
      </Specimen>

      <Specimen title="Remembered choice" description="The menu picks how the main half acts, and the main half's label says what it will do.">
        <SplitButton
          variant="primary"
          icon={<IconGitMerge />}
          onClick={() => setLast(MERGE_LABELS[merge])}
          menu={
            <Menu.RadioGroup value={merge} onValueChange={(value) => setMerge(value as Merge)}>
              {(Object.keys(MERGE_LABELS) as Merge[]).map((key) => (
                <Menu.RadioItem key={key} value={key}>
                  {MERGE_LABELS[key]}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          }
        >
          {MERGE_LABELS[merge]}
        </SplitButton>
      </Specimen>

      <Specimen title="Disabled" description="disabled or disabledReason turn off both halves; menuDisabled only the menu.">
        <Example label="Both">
          <SplitButton disabledReason="Choose a recipient first" variant="primary" icon={<IconSend />} menu={<Menu.Item>Send later</Menu.Item>}>
            Send
          </SplitButton>
        </Example>
        <Example label="Menu only">
          <SplitButton menuDisabled icon={<IconSave />} menu={<Menu.Item>Save a copy</Menu.Item>}>
            Save
          </SplitButton>
        </Example>
      </Specimen>

      <Rules
        do={["Use it when one action is the usual choice and the rest are variations of it.", "Keep the main action out of the menu; list only the alternatives."]}
        dont={["Use it for a menu with no main action; give a single button a trailing chevron instead.", "Put destructive alternatives behind a safe main action without a confirmation."]}
      />
    </SectionPage>
  )
}
