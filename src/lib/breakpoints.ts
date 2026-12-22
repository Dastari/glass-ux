/*
 * Viewport queries as plain strings, free of hooks, so server code and the boot script can read
 * them too. use-media-query.ts re-exports them beside the hooks.
 */

/** The phone breakpoint from tailwind-theme.css (--breakpoint-md, 48rem): below it the shell and AppFrame show the TabBar and sidebars become sheets. */
export const PHONE_QUERY = "(width < 48rem)"
