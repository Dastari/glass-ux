import { useCallback, useEffect, useRef, type RefObject } from "react";

/** Runs a chip's removal, then keeps focus in the chips: see `useChipRemoval`. */
export type RemoveChip = (button: HTMLElement, run: () => void) => void;

/**
 * Focus after a chip is removed (R20.3): the next chip's remove button, or the Filters button
 * after the last. The host may apply the change later, and the chips may move between the toolbar
 * and their own line as it lands, so focus waits until the chip has left `keys` and the line has
 * settled. `keys` lists the drawn chips' `data-chip` values.
 */
export function useChipRemoval(
  keys: readonly string[],
  root: RefObject<HTMLElement | null>,
): RemoveChip {
  const pending = useRef<{ key: string; next: string | undefined } | null>(null);
  const signature = keys.join("\u0000");
  useEffect(() => {
    const removed = pending.current;
    if (!removed || signature.split("\u0000").includes(removed.key)) return;
    pending.current = null;
    requestAnimationFrame(() => {
      // A person who has already moved to another control keeps it.
      if (document.activeElement?.closest("button, a, input, textarea, select, [role='row']"))
        return;
      const chip = [
        ...document.querySelectorAll<HTMLElement>(
          ".fa-dt-filter-list [data-chip]",
        ),
        ...(root.current?.querySelectorAll<HTMLElement>("[data-chip]") ?? []),
      ].find((element) => element.dataset.chip === removed.next);
      const target =
        chip?.querySelector<HTMLElement>(".fa-dt-filter-chip-remove") ??
        root.current?.querySelector<HTMLElement>(".fa-dt-filters-button") ??
        root.current?.querySelector<HTMLElement>(".fa-dt-search button");
      target?.focus();
    });
  }, [signature, root]);
  return useCallback((button, run) => {
    const chip = button.closest<HTMLElement>("[data-chip]");
    const chips = [
      ...(chip?.closest("[role='list']")?.querySelectorAll<HTMLElement>("[data-chip]") ?? []),
    ];
    pending.current = chip?.dataset.chip
      ? {
          key: chip.dataset.chip,
          next: chips[chips.indexOf(chip) + 1]?.dataset.chip,
        }
      : null;
    run();
  }, []);
}
