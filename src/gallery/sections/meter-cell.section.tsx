import { MeterCell } from "../../ui/meter-cell/index.js";
import { SectionPage, Specimen } from "../kit.js";

export default function MeterCellSection() {
  return (
    <SectionPage>
      <Specimen
        title="Measurements and thresholds"
        description="The shared meter carries its accessible name, exact reading, and warning/danger thresholds."
      >
        <div className="flex w-full max-w-xl flex-col gap-controls">
          <MeterCell value={40} max={40} valueText="40 of 40 seats" tone="success" label="Seats assigned" />
          <MeterCell
            label="Storage used"
            value={24}
            max={50}
            valueText="24 GB of 50 GB"
            description="26 GB available"
          />
          <MeterCell
            label="Storage used"
            value={42}
            max={50}
            valueText="42 GB of 50 GB"
            description="8 GB available"
          />
          <MeterCell
            label="Storage used"
            value={49}
            max={50}
            valueText="49 GB of 50 GB"
            description="1 GB available"
          />
        </div>
      </Specimen>
      <Specimen
        title="Data colour"
        description='tone="data" draws a healthy level in the first data colour, for columns that compare levels. Warning and danger still apply past 75% and 90%.'
      >
        <div className="flex w-full max-w-xl flex-col gap-controls">
          <MeterCell
            tone="data"
            label="Archive volume used"
            value={24}
            max={50}
            valueText="24 GB of 50 GB"
            description="26 GB available"
          />
          <MeterCell
            tone="data"
            label="Media volume used"
            value={42}
            max={50}
            valueText="42 GB of 50 GB"
            description="8 GB available"
          />
          <MeterCell
            tone="data"
            label="Scratch volume used"
            value={49}
            max={50}
            valueText="49 GB of 50 GB"
            description="1 GB available"
          />
        </div>
      </Specimen>
      <Specimen
        title="Low is bad"
        description='direction="low-bad" puts warning and danger at the bottom, for battery charge and signal strength beside temperature and wear.'
      >
        <div className="flex w-full max-w-xl flex-col gap-controls">
          <MeterCell direction="low-bad" tone="success" label="Battery charge" value={92} valueText="92%" />
          <MeterCell direction="low-bad" label="Wi-Fi signal" value={22} valueText="22%" description="−82 dBm" />
          <MeterCell direction="low-bad" label="Battery health" value={8} valueText="8%" description="Replace the battery" />
        </div>
      </Specimen>
      <Specimen
        title="Narrow cell"
        description="Below 5.5rem, the track gives way while the reading and exact breakdown remain reachable."
      >
        <div className="flex w-20 flex-col gap-controls">
          <MeterCell
            label="Seats used"
            value={8}
            max={10}
            valueText="8 / 10"
            description="8 assigned seats of 10 purchased; 2 available"
          />
          <MeterCell
            tone="data"
            label="Rooms booked"
            value={3}
            max={10}
            valueText="3 / 10"
            description="3 rooms booked of 10; 7 available"
          />
        </div>
      </Specimen>
    </SectionPage>
  );
}
