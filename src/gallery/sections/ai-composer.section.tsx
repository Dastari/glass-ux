import { useState } from "react"
import {
  AiHero,
  AiStatusStrip,
  Composer,
  ComposerContextPicker,
  ComposerModelPicker,
  SuggestionChips,
  type AiAttachment,
  type ComposerAccessMode,
  type ComposerModelOption,
  type ComposerModelProvider,
  type EntityRef,
} from "../../ai/index.js"
import {
  IconAnthropic,
  IconCpu,
  IconEye,
  IconGemini,
  IconShield,
  IconShieldCheck,
  IconSparkle,
} from "../../icons/generated/icons.js"
import { toast } from "../../ui/toast/index.js"
import { ContainerLab, Example, Rules, SectionPage, Specimen, TokenTable } from "../kit.js"
import { BUDGET, BUDGET_LOW, BUDGET_OUT, COMMANDS, E, MODEL, NOW, SCOPED_SUGGESTIONS, SUGGESTIONS } from "./ai.fixtures.js"
import { AiGallery, DockedColumn, LabScroll } from "./ai.kit.js"
import { screenshot } from "./ai.screens.js"

const ATTACHMENTS: AiAttachment[] = [
  { id: "a1", name: "printer-error.png", size: 412_000, mime: "image/png", state: "ready", previewUrl: screenshot({ app: "Print queue", hue: 20 }) },
  { id: "a4", name: "switch-ports.png", size: 318_000, mime: "image/png", state: "ready", previewUrl: screenshot({ app: "Switch ports", hue: 215 }) },
  { id: "a2", name: "NST-C106-system-log.evtx", size: 2_480_000, state: "uploading", progress: 0.42 },
  { id: "a3", name: "spooler-dump.dmp", size: 48_000_000, state: "rejected", reason: "Over the 25 MB limit" },
]

const EFFORTS = [
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
  { id: "extra", label: "Extra" },
]

const PROVIDERS: ComposerModelProvider[] = [
  { id: "aurora", label: "Aurora", icon: <IconGemini /> },
  { id: "claude", label: "Anthropic", icon: <IconAnthropic /> },
  { id: "local", label: "Local", icon: <IconCpu /> },
  { id: "auto", label: "Router", icon: <IconSparkle /> },
]

const INITIAL_MODELS: ComposerModelOption[] = [
  { id: "aurora-pro", name: "Aurora 4 Pro", shortName: "4 Pro", provider: "aurora", efforts: EFFORTS, defaultEffort: "high", favorite: true, shortcut: "Ctrl+1" },
  { id: "aurora-fast", name: "Aurora 4 Fast", shortName: "4 Fast", provider: "aurora", efforts: EFFORTS.slice(0, 3), defaultEffort: "medium", badge: "Fast", favorite: true, shortcut: "Ctrl+2" },
  { id: "aurora-mini", name: "Aurora 4 Mini", shortName: "4 Mini", provider: "aurora", favorite: false, shortcut: "Ctrl+3" },
  { id: "sonnet-4", name: "Claude Sonnet 4", shortName: "Sonnet 4", provider: "claude", efforts: EFFORTS, defaultEffort: "high", favorite: true, shortcut: "Ctrl+4" },
  { id: "opus-4", name: "Claude Opus 4", shortName: "Opus 4", provider: "claude", efforts: EFFORTS, defaultEffort: "extra", favorite: false, shortcut: "Ctrl+5" },
  { id: "local-coder", name: "Local Coder 32B", shortName: "Coder 32B", provider: "local", badge: "Offline", favorite: false, shortcut: "Ctrl+6", disabledReason: "Local runtime is not installed on this host" },
  { id: "auto-route", name: "Auto Router", shortName: "Auto", provider: "auto", favorite: false },
]

const ACCESS_MODES: ComposerAccessMode[] = [
  { id: "full", label: "Full access", description: "Run approved tools and edits without pausing", icon: <IconShieldCheck />, tone: "accent" },
  { id: "ask", label: "Ask before acting", description: "Confirm before changing endpoints or files", icon: <IconShield /> },
  { id: "plan", label: "Plan only", description: "Read-only inspection and recommendations", icon: <IconEye />, tone: "warning" },
]

function LiveComposer() {
  const [context, setContext] = useState<EntityRef[]>([E.c106Online, E.northstar])
  const [attachments, setAttachments] = useState<AiAttachment[]>([ATTACHMENTS[0]!, ATTACHMENTS[1]!])
  const [models, setModels] = useState<ComposerModelOption[]>(INITIAL_MODELS)
  const [selectedModel, setSelectedModel] = useState("aurora-pro")
  const [selectedEffort, setSelectedEffort] = useState("high")
  const [accessMode, setAccessMode] = useState("full")
  const [run, setRun] = useState<"idle" | "sending" | "running" | "stopping">("idle")
  return (
    <Composer
      run={run}
      onSend={async (text) => {
        setRun("sending")
        await new Promise((resolve) => setTimeout(resolve, 500))
        setRun("running")
        toast.info("Sent", { description: text || `${attachments.length} attachment(s)` })
      }}
      onStop={() => {
        setRun("stopping")
        setTimeout(() => setRun("idle"), 700)
      }}
      onEditLast={() => toast.info("Editing your last message")}
      context={context}
      onContextChange={setContext}
      models={models}
      modelProviders={PROVIDERS}
      selectedModel={selectedModel}
      selectedEffort={selectedEffort}
      onModelChange={(id, effort) => {
        setSelectedModel(id)
        if (effort) setSelectedEffort(effort)
      }}
      onEffortChange={setSelectedEffort}
      onToggleFavoriteModel={(id) =>
        setModels((current) => current.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item)))
      }
      accessModes={ACCESS_MODES}
      accessMode={accessMode}
      onAccessModeChange={setAccessMode}
      onOpenSettings={() => toast.info("AI settings")}
      attachments={attachments}
      onAttach={(files) =>
        setAttachments((current) => [
          ...current,
          ...files.map((file, index) => ({
            id: `${NOW}-${current.length + index}-${file.name}`,
            name: file.name,
            size: file.size,
            mime: file.type,
            state: "ready" as const,
            previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
          })),
        ])
      }
      onRemoveAttachment={(id) => setAttachments((current) => current.filter((item) => item.id !== id))}
      onPreviewAttachment={(attachment) => toast.info("Preview", { description: attachment.name })}
      commands={COMMANDS}
    />
  )
}

function StandalonePickers() {
  const [context, setContext] = useState<EntityRef[]>([E.c106Online])
  const [models, setModels] = useState<ComposerModelOption[]>(INITIAL_MODELS)
  const [selectedModel, setSelectedModel] = useState("aurora-pro")
  const [selectedEffort, setSelectedEffort] = useState("high")
  const [accessMode, setAccessMode] = useState("full")
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ComposerContextPicker context={context} onContextChange={setContext} />
      <ComposerModelPicker
        models={models}
        providers={PROVIDERS}
        value={selectedModel}
        effort={selectedEffort}
        onValueChange={(id, effort) => {
          setSelectedModel(id)
          if (effort) setSelectedEffort(effort)
        }}
        onEffortChange={setSelectedEffort}
        onToggleFavorite={(id) =>
          setModels((current) => current.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item)))
        }
        accessModes={ACCESS_MODES}
        accessMode={accessMode}
        onAccessModeChange={setAccessMode}
        onOpenSettings={() => toast.info("AI settings")}
        align="start"
      />
    </div>
  )
}

export default function AiComposerSection() {
  return (
    <AiGallery>
      <SectionPage>
        <Specimen
          title="Try it"
          description="Multi-pane model & thinking-level picker (Ctrl+1–6 shortcuts), multi-category Context picker, image thumbnail cards, paste and drag-and-drop attachments, / commands and @ mentions."
          wide
          layout="stack"
        >
          <LiveComposer />
        </Specimen>

        <Specimen
          title="Model and context pickers"
          description="ComposerContextPicker and ComposerModelPicker can also be placed directly in toolbars or headers."
          layout="row"
        >
          <StandalonePickers />
        </Specimen>

        <Specimen title="Landing" description="The hero sits on the canvas; the composer is the landing's one card, with suggestions under it." wide layout="bare">
          <AiHero>
            <Composer size="lg" minRows={2} model={MODEL} onContextChange={() => {}} onAttach={() => {}} />
            <SuggestionChips suggestions={SUGGESTIONS} onSelect={() => {}} />
          </AiHero>
        </Specimen>

        <Specimen title="States" description="Running turns send into Stop; sending shows the spinner in place; a used budget disables the box and says why, without a banner." layout="stack">
          <Example label="Running">
            <Composer run="running" model={MODEL} onStop={() => {}} defaultValue="" />
          </Example>
          <Example label="Sending">
            <Composer run="sending" model={MODEL} defaultValue="Restart the spooler on NST-C106" />
          </Example>
          <Example label="Budget used">
            <Composer model={MODEL} disabledReason="Daily AI allowance used · resets in 2 h" onAttach={() => {}} onContextChange={() => {}} />
          </Example>
          <Example label="Dictation">
            <Composer model={MODEL} dictationPreview={0.6} />
          </Example>
        </Specimen>

        <Specimen title="Context and attachments" description="Image attachments render as rounded square thumbnails with corner remove; non-image files use compact chips with upload progress and rejection in place." layout="stack">
          <Composer
            model={MODEL}
            context={[E.c106Online, E.northstar]}
            onContextChange={() => {}}
            attachments={ATTACHMENTS}
            onRemoveAttachment={() => {}}
            onPreviewAttachment={(item) => toast.info("Preview", { description: item.name })}
            onAttach={() => {}}
          />
        </Specimen>

        <Specimen title="Status strip" description="Connection, budget and model as one caption line, the composer's last row (status): never a banner." layout="stack">
          <Composer model={MODEL} placeholder="Ask a follow-up…" status={<AiStatusStrip stream="connected" budget={BUDGET} model={MODEL.name} />} />
          <AiStatusStrip stream="connected" budget={BUDGET} model={MODEL.name} />
          <AiStatusStrip stream="connected" budget={BUDGET_LOW} model={MODEL.name} />
          <AiStatusStrip stream="reconnecting" attempt={2} retryAt={NOW + 4000} onRetry={() => {}} budget={BUDGET} model={MODEL.name} />
          <AiStatusStrip stream="offline" onRetry={() => {}} budget={BUDGET_OUT} />
        </Specimen>

        <Specimen title="Docked width" description="At 26rem the tools drop their labels and compact controls adapt; at 20rem nothing else gives way." layout="bare">
          <DockedColumn>
            <Composer
              models={INITIAL_MODELS}
              modelProviders={PROVIDERS}
              selectedModel="aurora-pro"
              selectedEffort="high"
              onModelChange={() => {}}
              context={[E.c106Online]}
              onContextChange={() => {}}
              onAttach={() => {}}
              placeholder="Ask about NST-C106…"
            />
            <SuggestionChips align="start" suggestions={SCOPED_SUGGESTIONS} onSelect={() => {}} />
          </DockedColumn>
        </Specimen>

        <ContainerLab description="The composer in fixed boxes: tools become icons, the model pill narrows, the text keeps its box and scrolls.">
          {() => (
            <LabScroll>
              <Composer model={MODEL} context={[E.c106Online]} onContextChange={() => {}} onAttach={() => {}} />
            </LabScroll>
          )}
        </ContainerLab>

        <Rules
          do={[
            "Keep one composer per conversation, floating over its bottom on the reading column.",
            "Show active scope and attachments above the input where the person can preview or remove them.",
            "Pass `models` and `onModelChange` when the host lets people switch models, or `model` alone when it is fixed for the workspace.",
          ]}
          dont={[
            "Clear the text before the server accepts the message.",
            "Put a disclaimer line under the composer.",
            "Nest a popup combobox inside another popover for context search.",
          ]}
        />

        <TokenTable
          tokens={[
            ["--radius-surface", "Composer radius"],
            ["--radius-tile", "Image attachment thumbnail card radius"],
            ["--focus-halo", "Focus halo"],
            ["--accent-soft", "Focus halo and active rail fill"],
            ["--control-h-md", "Send and mic circles"],
          ]}
        />
      </SectionPage>
    </AiGallery>
  )
}
