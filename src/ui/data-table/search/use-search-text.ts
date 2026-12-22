import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react"
import { MAX_SEARCH_LENGTH, normalizeSearch, SEARCH_DEBOUNCE_MS, type DataTableSearchConnection } from "./types.js"

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

/**
 * The debounced text of a table's search field: local while typing, the committed query once
 * typing pauses. Enter and leaving the field commit at once, and so do Clear and Esc. Returns
 * SearchField's props; the toolbar's field and an external one share them.
 */
export function useSearchText(binding: Pick<DataTableSearchConnection, "value" | "onChange" | "label" | "placeholder">) {
  const { value, label, placeholder } = binding
  const [text, setText] = useState(value)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef(binding)
  useIsoLayoutEffect(() => {
    latest.current = binding
  })

  // A query changed from outside (Back, Clear search) replaces the text, unless the text
  // already says it (a trailing space being typed stays).
  const [synced, setSynced] = useState(value)
  if (synced !== value) {
    setSynced(value)
    if (normalizeSearch(text) !== value) setText(value)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  const commit = (next: string) => {
    clearTimeout(timer.current)
    timer.current = undefined
    const query = normalizeSearch(next)
    if (query !== latest.current.value) latest.current.onChange(query)
  }

  return {
    value: text,
    onValueChange: (next: string) => {
      setText(next)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => commit(next), SEARCH_DEBOUNCE_MS)
    },
    onClear: () => commit(""),
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== "Enter") return
      event.preventDefault()
      commit(event.currentTarget.value)
    },
    onBlur: (event: FocusEvent<HTMLInputElement>) => {
      if (timer.current !== undefined) commit(event.currentTarget.value)
    },
    placeholder,
    "aria-label": label,
    enterKeyHint: "search" as const,
    maxLength: MAX_SEARCH_LENGTH,
  }
}
