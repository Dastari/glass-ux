import type { RowData } from "@tanstack/react-table";
import { useCallback, type RefObject } from "react";
import type { ActionRunHandler } from "../actions/index.js";
import RowSwipe from "../actions/row-swipe.js";
import type { SwipeActions } from "../actions/swipe-types.js";
import type { MenuContent } from "./actions-menu.js";

/**
 * `swipeActions` on the card list, loaded with the first table that sets it. One per table: it
 * listens on the scroller and finds the card under the touch, so cards know nothing of it.
 */
export default function CardSwipe<T extends RowData>({
  scrollRef,
  swipe,
  resolve,
  onRun,
}: {
  scrollRef: RefObject<HTMLDivElement | null>;
  swipe: SwipeActions;
  /** The row's ⋯ menu content. */
  resolve: (rowId: string) => MenuContent<T> | null;
  onRun: ActionRunHandler<T> | undefined;
}) {
  const rowOf = useCallback(
    (target: Element) => {
      if (target.closest(".fa-dt-card-grip")) return null;
      const card = target.closest<HTMLElement>(".fa-dt-card[data-row-id]");
      // A table inside a detail panel answers for its own cards.
      return card?.closest(".fa-dt-scroll") === scrollRef.current ? card : null;
    },
    [scrollRef],
  );
  return (
    <RowSwipe<T>
      root={scrollRef}
      rowOf={rowOf}
      swipe={swipe}
      resolve={(row) => resolve(row.dataset.rowId ?? "")}
      onRun={onRun}
      role="gridcell"
    />
  );
}
