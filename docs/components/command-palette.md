# Command palette

`glass-ux/command-palette` · [Live component catalogue](https://dastari.github.io/glass-ux/)

`PaletteProvider` hosts the palette once near the root: ⌘K / Ctrl+K opens it, and whatever is mounted
contributes commands with `usePaletteCommands`. The palette matches what is typed against each
command's label, `detail`, `keywords` and group, ranks the groups by `groupOrder`, and runs the
chosen command once it has closed.

```tsx
<PaletteProvider>
  <App />
</PaletteProvider>

function ProjectCommands({ projects }: { projects: Project[] }) {
  const commands = useMemo(
    () => projects.map((project) => ({ id: `project:${project.id}`, label: project.name, group: "Projects", run: () => openProject(project.id) })),
    [projects]
  )
  usePaletteCommands(commands)
  return null
}
```

Memoise the array: a new array replaces the source's commands. `useCommandPalette()` opens, closes
or toggles the palette, for a search field in the top bar.

## Records from a server

`usePaletteQuery()` gives the text typed in the palette and whether it is open. The query is empty
whenever the palette opens or closes, so a host can start, reset or suspend its search. Register
what the server found with `matched`: the palette then shows those rows whatever the query, in the
order given, where its own match would hide a record found by a field it cannot see, such as a phone
number or a description. Their group ranks with the best local match, then by `groupOrder`.

```tsx
function PeopleSearch() {
  const { query, open } = usePaletteQuery()
  const term = useDebouncedValue(query.trim(), 200)
  const { data, isFetching } = useQuery({
    queryKey: ["people", term],
    queryFn: () => searchPeople(term),
    enabled: open && term.length > 1,
  })
  const commands = useMemo(
    () => (data ?? []).map((person) => ({
      id: `person:${person.id}`,
      label: person.name,
      detail: person.role,
      group: "People",
      run: () => navigate(`/people/${person.id}`),
    })),
    [data]
  )
  usePaletteCommands(commands, { loading: isFetching, matched: true })
  return null
}
```

`loading` shows skeleton rows after the results while the request runs. One command can carry
`matched: true` on its own instead. An in-page `CommandPanel` reports its query through
`onQueryChange`.
