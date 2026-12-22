import { useState } from "react"
import { IconFilter, IconMoreHorizontal, IconPlus } from "../../icons/generated/icons.js"
import { PhoneNavBar } from "../../shell/index.js"
import { Button } from "../../ui/button/index.js"
import { FactList } from "../../ui/fact-list/index.js"
import { ListRow } from "../../ui/list-row/index.js"
import { Rules, SectionPage, Specimen } from "../kit.js"

const ORDERS = ["Harbour Café", "Cedar Studio", "Northside Library", "Meridian Hall", "Orbit Cycles", "Willow Clinic", "Quay Books", "Station Bakery", "Fern Nursery", "Lantern Theatre", "Pier Gallery", "Summit Outfitters"]

/** An orders list, and a record that opens above it. Both screens stay mounted, each with its own bar and actions. */
function OrdersScreens() {
  const [order, setOrder] = useState<string | null>(null)
  const [last, setLast] = useState("Choose an order")
  return (
    <div className="gallery-phone" data-testid="phone-nav">
      <div className="gallery-phone-screen" data-scroll-container="" tabIndex={0} role="region" aria-label="Orders screen" inert={order !== null} data-testid="phone-nav-list">
        <PhoneNavBar title="Orders" titleAs="h2" layout="phone" back={{ label: "Home", onClick: () => setLast("Back to Home") }} />
        <div className="gallery-phone-body">
          <PhoneNavBar.Actions>
            <Button shape="circle" variant="glass" aria-label="Filter orders" icon={<IconFilter />} onClick={() => setLast("Filter orders")} />
            <Button shape="circle" variant="primary" aria-label="New order" icon={<IconPlus />} onClick={() => setLast("New order")} />
          </PhoneNavBar.Actions>
          <p className="type-caption text-fg-muted">{last}</p>
          <ul className="gallery-phone-rows">
            {ORDERS.map((name, index) => (
              <li key={name}>
                <ListRow title={name} meta={`Order ${1042 + index}`} onClick={() => setOrder(name)} />
              </li>
            ))}
          </ul>
        </div>
      </div>
      {order === null ? null : (
        <div className="gallery-phone-screen" data-scroll-container="" tabIndex={0} role="region" aria-label="Order screen" data-testid="phone-nav-record">
          <PhoneNavBar title={order} titleAs="h2" layout="phone" back={{ label: "Orders", onClick: () => setOrder(null) }} />
          <PhoneNavBar.Actions>
            <Button shape="circle" variant="glass" aria-label="Order actions" icon={<IconMoreHorizontal />} />
          </PhoneNavBar.Actions>
          <div className="gallery-phone-body">
            <FactList facts={[{ label: "Items", value: "14" }, { label: "Due", value: "Friday" }, { label: "Driver", value: "Avery Quinn" }]} />
          </div>
        </div>
      )}
    </div>
  )
}

function LongTitle() {
  return (
    <div className="gallery-phone" data-short="" data-testid="phone-nav-long">
      <div className="gallery-phone-screen" data-scroll-container="" tabIndex={0} role="region" aria-label="Long title screen">
        <PhoneNavBar title="Quarterly maintenance inspection for the northern harbour depot" titleAs="h2" layout="phone" back={{ label: "Scheduled inspections", href: "#inspections" }} />
        <PhoneNavBar.Actions>
          <Button shape="circle" variant="glass" aria-label="Filter checks" icon={<IconFilter />} />
          <Button shape="circle" variant="glass" aria-label="Add a check" icon={<IconPlus />} />
        </PhoneNavBar.Actions>
        <div className="gallery-phone-body">
          <ul className="gallery-phone-rows">
            {ORDERS.map((name) => (
              <li key={name}><ListRow title={name} /></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default function PhoneNavBarSection() {
  return (
    <SectionPage>
      <Specimen title="List and record" description="Scroll the list: the title moves into the bar. Opening an order mounts a second screen with its own bar and actions. These frames use layout=&quot;phone&quot; to show the bar at every width.">
        <OrdersScreens />
      </Specimen>
      <Specimen title="Long title" description="The large title wraps and the compact one truncates. The actions keep their width, and the back label gives way to its chevron. Drag the frame's corner to change the width.">
        <LongTitle />
      </Specimen>
      <Rules
        do={[
          "Render the bar first in the scroll container, and pad the content after it, not the container.",
          "One or two round actions. More than that belongs in a menu.",
          "In an AppShell or AppFrame, set phoneTopBar={false} so the bar takes the top bar's place on phones.",
          "From 48rem the bar is hidden and PhoneNavBar.Actions leaves its controls where they are written.",
        ]}
        dont={[
          "Do not repeat the title in a TopBar breadcrumb above the bar on phones.",
          "Do not render a second h1. Use titleAs='h2' for a screen inside a page that has one.",
        ]}
      />
    </SectionPage>
  )
}
