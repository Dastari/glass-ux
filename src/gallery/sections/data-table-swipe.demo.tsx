/** DataTable `swipeActions`: a phone's order list, held in the card view. */
import { useState } from "react";
import { IconArchive, IconCheck, IconTrash } from "../../icons/generated/icons.js";
import { defineActions } from "../../ui/actions/index.js";
import { Badge } from "../../ui/badge/index.js";
import { createDataTableColumns, DataTable } from "../../ui/data-table/index.js";

interface Delivery {
  id: string;
  name: string;
  address: string;
  state: "Waiting" | "Done";
}

const DELIVERIES: Delivery[] = [
  { id: "d1", name: "Oak shelving", address: "Harbour Street 12", state: "Waiting" },
  { id: "d2", name: "Ceramic tiles", address: "Ridge Road 4", state: "Waiting" },
  { id: "d3", name: "Window glass", address: "Dune Lane 31", state: "Waiting" },
  { id: "d4", name: "Paint and brushes", address: "Station Square 2", state: "Waiting" },
];

const columns = (() => {
  const col = createDataTableColumns<Delivery>();
  return col.columns([
    col.accessor("name", { header: "Delivery", width: 14, cardRole: "title" }),
    col.accessor("address", { header: "Address", width: 14, cardRole: "subtitle" }),
    col.accessor("state", {
      header: "State",
      width: 8,
      cardRole: "status",
      cell: ({ getValue }) => (
        <Badge size="sm" tone={getValue() === "Done" ? "success" : "neutral"}>
          {getValue()}
        </Badge>
      ),
    }),
  ]);
})();

export function SwipeCardsDemo() {
  const [rows, setRows] = useState(DELIVERIES);
  const [opened, setOpened] = useState("");
  const [actions] = useState(() => {
    const take = (targets: readonly Delivery[]) =>
      setRows((current) => current.filter((row) => !targets.some((target) => target.id === row.id)));
    return defineActions<Delivery>("delivery", [
      {
        id: "done",
        label: "Done",
        icon: IconCheck,
        group: "manage",
        primary: true,
        disabledReason: ([delivery]) => delivery?.state === "Done" && "Already done",
        run: ([delivery]) =>
          setRows((current) => current.map((row) => (row.id === delivery?.id ? { ...row, state: "Done" } : row))),
      },
      { id: "archive", label: "Archive", icon: IconArchive, group: "organise", run: take },
      {
        id: "remove",
        label: "Remove",
        icon: IconTrash,
        group: "danger",
        confirm: ([delivery]) => ({
          title: `Remove ${delivery?.name}?`,
          body: "The delivery cannot be restored.",
          confirmLabel: "Remove delivery",
          tone: "danger",
        }),
        run: take,
      },
    ]);
  });
  return (
    <div className="w-full max-w-md" data-testid="dt-swipe">
      <DataTable<Delivery>
        id="gallery-swipe"
        label="Deliveries"
        columns={columns}
        rows={rows}
        rowCount={rows.length}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.name}
        noun={{ one: "delivery", other: "deliveries" }}
        view="cards"
        height="auto"
        selectable={false}
        actions={actions}
        swipeActions={{ start: ["done"], end: ["archive", "remove"] }}
        rowOpen="click"
        onRowOpen={(row) => setOpened(row.name)}
      />
      <output className="sr-only">{opened}</output>
    </div>
  );
}
