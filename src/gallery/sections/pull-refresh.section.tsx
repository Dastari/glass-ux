import { useRef, useState } from "react"
import { IconRefresh } from "../../icons/generated/icons.js"
import { Button } from "../../ui/button/index.js"
import { ListRow } from "../../ui/list-row/index.js"
import { PullRefresh, PullRefreshIndicator, usePullRefresh, type PullRefreshHandle } from "../../ui/pull-refresh/index.js"
import { Switch } from "../../ui/switch/index.js"
import { Rules, SectionPage, Specimen } from "../kit.js"

const PLACES = ["Harbour Café", "Cedar Studio", "Northside Library", "Meridian Hall", "Orbit Cycles", "Willow Clinic", "Quay Books", "Station Bakery", "Fern Nursery", "Lantern Theatre", "Pier Gallery", "Summit Outfitters"]

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 1200))

function RefreshList() {
  const list = useRef<PullRefreshHandle>(null)
  const [count, setCount] = useState(0)
  const [offline, setOffline] = useState(false)
  const load = async () => {
    await wait()
    if (offline) throw new Error("Offline")
    setCount((current) => current + 1)
  }
  return (
    <div className="flex w-full max-w-96 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <Switch checked={offline} onCheckedChange={setOffline} label="Fail the next refresh" />
        <Button size="sm" icon={<IconRefresh />} onClick={() => void list.current?.refresh()}>Refresh list</Button>
      </div>
      <div className="gallery-phone" data-testid="pull-refresh">
        <PullRefresh aria-label="Deliveries" className="h-full" contentClassName="gallery-phone-body" onRefresh={load} actionsRef={list}>
          <p className="type-caption text-fg-muted">Refreshes: {count}</p>
          <ul className="gallery-phone-rows">
            {PLACES.map((name, index) => (
              <li key={name}>
                <ListRow title={name} meta={`Delivery ${310 + index}`} onClick={() => {}} />
              </li>
            ))}
          </ul>
        </PullRefresh>
      </div>
    </div>
  )
}

/** usePullRefresh on a scroll container the screen already has. */
function OwnScroller() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const pull = usePullRefresh({ scrollRef, onRefresh: wait })
  return (
    <div className="gallery-phone" data-short="" data-testid="pull-refresh-hook">
      <div ref={scrollRef} className="gallery-phone-screen" data-scroll-container="" tabIndex={0} role="region" aria-label="Messages">
        <div className="gallery-phone-body">
          <Button size="sm" icon={<IconRefresh />} disabled={pull.status === "refreshing"} focusableWhenDisabled onClick={() => void pull.refresh()}>Refresh messages</Button>
          <ul className="gallery-phone-rows">
            {PLACES.map((name) => (
              <li key={name}><ListRow title={name} /></li>
            ))}
          </ul>
        </div>
      </div>
      <PullRefreshIndicator pull={pull} />
    </div>
  )
}

export default function PullRefreshSection() {
  return (
    <SectionPage>
      <Specimen title="List" description="On a touch screen, pull the list down from its top. The button does the same everywhere. Rows stay in place while it loads.">
        <RefreshList />
      </Specimen>
      <Specimen title="Your own scroll container" description="usePullRefresh adds the gesture to an existing container, and PullRefreshIndicator draws it.">
        <OwnScroller />
      </Specimen>
      <Rules
        do={[
          "Always keep a Refresh button or menu item: the gesture needs touch.",
          "Return the promise of the load, so progress lasts until it settles and a failure is reported.",
          "It does not start inside a bottom sheet, where the same drag closes the sheet.",
        ]}
        dont={[
          "Do not replace loaded rows with skeletons while refreshing.",
          "Do not make pulling the only way to refresh.",
        ]}
      />
    </SectionPage>
  )
}
