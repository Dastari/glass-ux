/** Optional peers a page may reach. Listing one that is not installed would warn at every start. */
const OPTIONAL_PEERS = ["@hookform/resolvers/zod", "react-hook-form"];

const installed = (id: string) => {
  try {
    import.meta.resolve(id);
    return true;
  } catch {
    return false;
  }
};

/** Keep asset and lazy-gallery imports available to Vite's transforms. */
export function glassUx() {
  return {
    name: "glass-ux",
    config() {
      return {
        ssr: { noExternal: ["glass-ux"] },
        optimizeDeps: {
          exclude: ["glass-ux"],
          // These ESM dependencies use CommonJS shims internally. Vite's optimizer
          // must still process them when their parent package is excluded. The list is
          // complete: a dependency Vite first meets on a lazy route makes it optimise
          // again and reload the page, aborting the navigation, and modules loaded
          // across that change can reach a second copy of React (src/vite.test.ts).
          include: [
            ...OPTIONAL_PEERS.filter(installed).map((id) => `glass-ux > ${id}`),
            "glass-ux > @base-ui/react/accordion",
            "glass-ux > @base-ui/react/alert-dialog",
            "glass-ux > @base-ui/react/autocomplete",
            "glass-ux > @base-ui/react/avatar",
            "glass-ux > @base-ui/react/button",
            "glass-ux > @base-ui/react/checkbox",
            "glass-ux > @base-ui/react/checkbox-group",
            "glass-ux > @base-ui/react/collapsible",
            "glass-ux > @base-ui/react/combobox",
            "glass-ux > @base-ui/react/context-menu",
            "glass-ux > @base-ui/react/dialog",
            "glass-ux > @base-ui/react/direction-provider",
            "glass-ux > @base-ui/react/drawer",
            "glass-ux > @base-ui/react/field",
            "glass-ux > @base-ui/react/fieldset",
            "glass-ux > @base-ui/react/input",
            "glass-ux > @base-ui/react/menu",
            "glass-ux > @base-ui/react/menubar",
            "glass-ux > @base-ui/react/merge-props",
            "glass-ux > @base-ui/react/meter",
            "glass-ux > @base-ui/react/number-field",
            "glass-ux > @base-ui/react/otp-field",
            "glass-ux > @base-ui/react/popover",
            "glass-ux > @base-ui/react/preview-card",
            "glass-ux > @base-ui/react/progress",
            "glass-ux > @base-ui/react/radio",
            "glass-ux > @base-ui/react/radio-group",
            "glass-ux > @base-ui/react/scroll-area",
            "glass-ux > @base-ui/react/select",
            "glass-ux > @base-ui/react/separator",
            "glass-ux > @base-ui/react/slider",
            "glass-ux > @base-ui/react/switch",
            "glass-ux > @base-ui/react/tabs",
            "glass-ux > @base-ui/react/toast",
            "glass-ux > @base-ui/react/toggle",
            "glass-ux > @base-ui/react/toggle-group",
            "glass-ux > @base-ui/react/toolbar",
            "glass-ux > @base-ui/react/tooltip",
            "glass-ux > @base-ui/react/use-render",
            "glass-ux > @lexical/clipboard",
            "glass-ux > @lexical/code",
            "glass-ux > @lexical/html",
            "glass-ux > @lexical/link",
            "glass-ux > @lexical/list",
            "glass-ux > @lexical/markdown",
            "glass-ux > @lexical/react/LexicalCheckListPlugin",
            "glass-ux > @lexical/react/LexicalComposer",
            "glass-ux > @lexical/react/LexicalComposerContext",
            "glass-ux > @lexical/react/LexicalContentEditable",
            "glass-ux > @lexical/react/LexicalErrorBoundary",
            "glass-ux > @lexical/react/LexicalHistoryPlugin",
            "glass-ux > @lexical/react/LexicalLinkPlugin",
            "glass-ux > @lexical/react/LexicalListPlugin",
            "glass-ux > @lexical/react/LexicalMarkdownShortcutPlugin",
            "glass-ux > @lexical/react/LexicalRichTextPlugin",
            "glass-ux > @lexical/react/useLexicalEditable",
            "glass-ux > @lexical/react/useLexicalNodeSelection",
            "glass-ux > @lexical/rich-text",
            "glass-ux > @lexical/selection",
            "glass-ux > @tanstack/react-form",
            "glass-ux > @tanstack/react-router",
            "glass-ux > @tanstack/react-table",
            "glass-ux > @tanstack/react-virtual",
            "glass-ux > clsx",
            "glass-ux > country-flag-icons/string/3x2",
            "glass-ux > d3-array",
            "glass-ux > d3-hierarchy",
            "glass-ux > d3-scale",
            "glass-ux > d3-shape",
            "glass-ux > lexical",
            "glass-ux > libphonenumber-js/max",
            "glass-ux > maplibre-gl",
            "glass-ux > react",
            "glass-ux > react-dom",
            "glass-ux > react/jsx-runtime",
            "glass-ux > react-markdown",
            "glass-ux > rehype-sanitize",
            "glass-ux > remark-gfm",
            "glass-ux > shiki/core",
            "glass-ux > shiki/engine/javascript",
            "glass-ux > shiki/langs/bash.mjs",
            "glass-ux > shiki/langs/ini.mjs",
            "glass-ux > shiki/langs/json.mjs",
            "glass-ux > shiki/langs/log.mjs",
            "glass-ux > shiki/langs/powershell.mjs",
            "glass-ux > shiki/langs/sql.mjs",
            "glass-ux > shiki/langs/typescript.mjs",
            "glass-ux > shiki/langs/xml.mjs",
            "glass-ux > shiki/langs/yaml.mjs",
            "glass-ux > zod",
          ],
        },
      };
    },
  };
}
