# PullRefresh

A scroll container that loads its content again when it is pulled down from the top, for an
app installed to a Home Screen, where there is no browser reload. Give it a definite height.
Rows stay in place while it runs, and a failure is shown with Try again. Pulling needs
touch, so also show a Refresh button or menu item that calls `actionsRef`.

```tsx
<PullRefresh aria-label="Orders" className="h-full" onRefresh={() => refetch()} actionsRef={list}>
  <Orders />
</PullRefresh>
```

`import { PullRefresh } from "glass-ux/pull-refresh"`

[Live examples](https://dastari.github.io/glass-ux/components/pull-refresh)

## Props

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| actionsRef | `Ref<PullRefreshHandle> \| undefined` | See type | no | — | Refresh from a button or menu item of yours: `actionsRef.current?.refresh()`. |
| aria-label | `string` | See type | yes | — | Names the scrolling region, which takes keyboard focus so it can be scrolled. |
| children | `ReactNode` | See type | no | — | The content or component slots rendered inside the component. |
| command | `boolean \| undefined` | false, true | no | true | Keep a Refresh button that appears on keyboard focus, before the content. Set `false` only when the screen always shows a Refresh command of its own. |
| contentClassName | `string \| undefined` | See type | no | — | Classes for the content inside the scroll container: its padding and layout. |
| disabled | `boolean \| undefined` | false, true | no | false | Turn pulling off, as while a selection is active. |
| onError | `((error: unknown) => void) \| undefined` | See type | no | — | Receives a failed refresh, for logging or a message of your own. The indicator reports it either way. |
| onRefresh | `() => Promise<unknown> \| void` | See type | yes | — | Load the content again. Progress shows until the returned promise settles; a rejection is reported. |
| scrollRef | `RefObject<HTMLDivElement \| null> \| undefined` | See type | no | — | The scroll container, to scroll it or measure it. |

Inherited properties:

| Prop | Type | Valid options | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| className | `string \| undefined` | See type | no | — | Classes applied to the outer element for layout. Use the component props and theme tokens for its appearance. |
| defaultValue | `string \| number \| readonly string[] \| undefined` | See type | no | — | The initial value when using the component without controlling its state. |

Also accepts the element’s standard HTML attributes and React DOM events.
