import { useCallback, type RefObject } from "react";
import { resolveActions } from "../../lib/actions/actions.js";
import { ActionMenu } from "../actions/action-menu.js";
import RowSwipe from "../actions/row-swipe.js";
import type { SwipeActions } from "../actions/swipe-types.js";
import type { ListRowActions } from "./list-row.js";

/** A ListRow's ⋯ menu and its swipe, loaded with the first row that has actions. */
export default function RowActions<T>({
  actions: { set, target, label },
  swipe,
  frame,
}: {
  actions: ListRowActions<T>;
  swipe: SwipeActions | undefined;
  frame: RefObject<HTMLDivElement | null>;
}) {
  const rowOf = useCallback(
    () => frame.current?.firstElementChild as HTMLElement | null,
    [frame],
  );
  return (
    <>
      <ActionMenu set={set} targets={[target]} label={label} />
      {swipe ? (
        <RowSwipe<T>
          root={frame}
          rowOf={rowOf}
          swipe={swipe}
          resolve={() => ({
            groups: resolveActions(set, [target], "menu"),
            targets: [target],
            label,
          })}
        />
      ) : null}
    </>
  );
}
