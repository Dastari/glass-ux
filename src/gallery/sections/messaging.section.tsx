import { useMemo, useState } from "react"
import {
  IconArchive,
  IconBellOff,
  IconChat,
  IconImage,
  IconPhone,
  IconPin,
  IconSearch,
  IconTrash,
} from "../../icons/generated/icons.js"
import { Button } from "../../ui/button/index.js"
import { EmptyState } from "../../ui/empty-state/index.js"
import {
  ConversationList,
  ConversationListSkeleton,
  MessageBubble,
  MessageComposer,
  MessageDetails,
  MessageHeader,
  MessageList,
  MessageListSkeleton,
  MessengerLayout,
  TypingIndicator,
  type ConversationAction,
  type ConversationItem,
  type MessageAttachment,
  type MessageComposerAttachment,
  type MessageComposerDraft,
  type MessageItem,
  type MessageReplyRef,
  type MessagingChannel,
  type MessagingParticipant,
} from "../../ui/messaging/index.js"
import { Surface } from "../../ui/surface/index.js"
import { Switch } from "../../ui/switch/index.js"
import { SCENE_IMAGES } from "../fixtures/scenes.js"
import { SectionPage, Specimen } from "../kit.js"

const DEMO_NOW = new Date("2026-09-09T11:35:00Z")

const CHAT_CHANNEL: MessagingChannel = {
  id: "chat",
  label: "Chat",
  icon: <IconChat />,
  tone: "accent",
}

const SMS_CHANNEL: MessagingChannel = {
  id: "sms",
  label: "SMS",
  icon: <IconPhone />,
  tone: "info",
  detail: "+61 400 555 014",
}

const SAMPLE_PHOTO_A = SCENE_IMAGES.harbour
const SAMPLE_PHOTO_B = SCENE_IMAGES.dusk

const OPERATOR_AVERY: MessagingParticipant = {
  id: "op-avery",
  name: "Avery Quinn",
  presence: "online",
  detail: "Dispatch",
}

const OPERATOR_MIRA: MessagingParticipant = {
  id: "op-mira",
  name: "Mira Rowan",
  presence: "online",
  detail: "Operations",
}

const CONTACT_JUN: MessagingParticipant = {
  id: "jun",
  name: "Jun Park",
  presence: "online",
  detail: "+61 400 555 014",
}

const CONTACT_NOOR: MessagingParticipant = {
  id: "noor",
  name: "Noor Haddad",
  presence: "away",
  detail: "Site lead",
}

const CONTACT_SOREN: MessagingParticipant = {
  id: "soren",
  name: "Soren Lind",
  presence: "online",
  detail: "Lighting",
}

const INITIAL_CONVERSATIONS: ConversationItem[] = [
  {
    id: "jun-sms",
    title: "Jun Park",
    participants: [CONTACT_JUN],
    channel: SMS_CHANNEL,
    preview: "Delivery failed · SMS provider offline",
    at: "2026-09-09T11:30:00Z",
    unreadCount: 2,
    pinned: true,
    status: "failed",
  },
  {
    id: "harbour-crew",
    title: "Harbour Library Crew",
    participants: [CONTACT_NOOR, CONTACT_SOREN, CONTACT_JUN],
    channel: CHAT_CHANNEL,
    preview: "Uploaded the revised stair drawings",
    at: "2026-09-09T11:18:00Z",
    unreadCount: 1,
    pinned: true,
    typing: true,
  },
  {
    id: "noor-direct",
    title: "Noor Haddad",
    participants: [CONTACT_NOOR],
    channel: CHAT_CHANNEL,
    draft: "Confirming Thursday 09:00 walkthrough",
    preview: "Sounds good, see you on site",
    at: "2026-09-09T09:42:00Z",
  },
  {
    id: "soren-sms",
    title: "Soren Lind",
    participants: [CONTACT_SOREN],
    channel: { ...SMS_CHANNEL, detail: "+61 400 555 029" },
    preview: "Fixtures arrived at loading dock B",
    at: "2026-09-08T16:15:00Z",
    muted: true,
  },
]

const INITIAL_MESSAGES: Record<string, MessageItem[]> = {
  "jun-sms": [
    {
      id: "m1",
      direction: "outgoing",
      sender: OPERATOR_MIRA,
      channel: SMS_CHANNEL,
      body: "Task for Tuesday, September 9\nSite inspection at Harbour Library North Wing.",
      at: "2026-09-08T08:11:00Z",
      status: "delivered",
    },
    {
      id: "m2",
      direction: "outgoing",
      sender: OPERATOR_MIRA,
      channel: SMS_CHANNEL,
      body: "Gate code is 4820 — call dispatch if the dock is locked.",
      at: "2026-09-08T08:11:40Z",
      status: "read",
      reactions: [{ emoji: "👍", count: 1, people: ["Jun Park"] }],
    },
    {
      id: "m3",
      direction: "incoming",
      sender: CONTACT_JUN,
      channel: SMS_CHANNEL,
      body: "Got it, arriving 15 minutes early to unload.",
      at: "2026-09-09T10:52:00Z",
      unread: true,
    },
    {
      id: "m4",
      direction: "incoming",
      sender: CONTACT_JUN,
      channel: SMS_CHANNEL,
      body: "Sending through the skylight progress photos now.",
      at: "2026-09-09T10:53:00Z",
      attachments: [
        {
          id: "att-photo-1",
          kind: "image",
          name: "north-wing-skylight.svg",
          url: SAMPLE_PHOTO_A,
          alt: "North wing skylight progress",
        },
        {
          id: "att-photo-2",
          kind: "image",
          name: "atrium-framing.svg",
          url: SAMPLE_PHOTO_B,
          alt: "Atrium framing view",
        },
      ],
    },
    {
      id: "m5",
      direction: "outgoing",
      sender: OPERATOR_AVERY,
      channel: SMS_CHANNEL,
      replyTo: {
        id: "m3",
        senderName: "Jun Park",
        snippet: "Got it, arriving 15 minutes early to unload.",
      },
      body: "Thanks Jun — dock B is open now.",
      at: "2026-09-09T11:28:00Z",
      status: "delivered",
    },
    {
      id: "m6",
      direction: "outgoing",
      sender: OPERATOR_AVERY,
      channel: SMS_CHANNEL,
      body: "Let us know once the glazing team signs off.",
      at: "2026-09-09T11:30:00Z",
      status: "failed",
      error: "No enabled SMS providers are configured",
    },
  ],
  "harbour-crew": [
    {
      id: "h1",
      direction: "system",
      body: "Mira Rowan added Soren Lind to Harbour Library Crew",
      at: "2026-09-09T09:00:00Z",
    },
    {
      id: "h2",
      direction: "incoming",
      sender: CONTACT_NOOR,
      body: "Uploaded the revised level-2 stair drawings and lighting schedule.",
      at: "2026-09-09T11:12:00Z",
      attachments: [
        {
          id: "att-pdf-1",
          kind: "file",
          name: "harbour-stair-schedule-r4.pdf",
          mimeType: "application/pdf",
          sizeBytes: 1_482_200,
        },
      ],
      reactions: [
        { emoji: "🎉", count: 2, reacted: true, people: ["Avery Quinn", "Soren Lind"] },
      ],
    },
    {
      id: "h3",
      direction: "incoming",
      sender: CONTACT_SOREN,
      body: "Checking luminaire clearances against section B now.",
      at: "2026-09-09T11:16:00Z",
    },
    {
      id: "h4",
      direction: "outgoing",
      sender: OPERATOR_AVERY,
      body: "Awesome — keep the corridor fittings on circuit 3.",
      at: "2026-09-09T11:18:00Z",
      status: "read",
    },
  ],
  "noor-direct": [
    {
      id: "n1",
      direction: "incoming",
      sender: CONTACT_NOOR,
      body: "Sounds good, see you on site Thursday morning.",
      at: "2026-09-09T09:42:00Z",
    },
    {
      id: "n2",
      direction: "outgoing",
      sender: OPERATOR_AVERY,
      body: "🙌",
      at: "2026-09-09T09:43:00Z",
      status: "read",
    },
  ],
  "soren-sms": [
    {
      id: "s1",
      direction: "incoming",
      sender: CONTACT_SOREN,
      channel: { ...SMS_CHANNEL, detail: "+61 400 555 029" },
      body: "Fixtures arrived at loading dock B.",
      at: "2026-09-08T16:15:00Z",
    },
  ],
}

function InteractiveMessenger() {
  const [conversations, setConversations] = useState<ConversationItem[]>(INITIAL_CONVERSATIONS)
  const [byThread, setByThread] = useState<Record<string, MessageItem[]>>(INITIAL_MESSAGES)
  const [selectedId, setSelectedId] = useState<string | null>("jun-sms")
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [tails, setTails] = useState(false)
  const [smsOffline, setSmsOffline] = useState(true)
  const [activeChannelId, setActiveChannelId] = useState("sms")
  const [draftText, setDraftText] = useState("")
  const [replyTo, setReplyTo] = useState<MessageReplyRef | null>(null)
  const [editing, setEditing] = useState<MessageItem | null>(null)
  const [staged, setStaged] = useState<MessageComposerAttachment[]>([])

  const activeConversation = conversations.find((c) => c.id === selectedId) ?? null
  const threadMessages = useMemo(
    () => (selectedId ? (byThread[selectedId] ?? []) : []),
    [byThread, selectedId],
  )

  const sharedMedia = useMemo<MessageAttachment[]>(
    () =>
      threadMessages.flatMap((m) => (m.attachments ?? []).filter((a) => a.kind === "image")),
    [threadMessages],
  )
  const sharedFiles = useMemo<MessageAttachment[]>(
    () =>
      threadMessages.flatMap((m) => (m.attachments ?? []).filter((a) => a.kind === "file")),
    [threadMessages],
  )

  const activeChannel =
    activeChannelId === "sms"
      ? (activeConversation?.channel?.id === "sms" ? activeConversation.channel : SMS_CHANNEL)
      : CHAT_CHANNEL

  const handleSelectConversation = (conv: ConversationItem) => {
    setSelectedId(conv.id)
    setReplyTo(null)
    setEditing(null)
    setSearchOpen(false)
    setActiveChannelId(conv.channel?.id ?? "chat")
    setConversations((prev) =>
      prev.map((item) => (item.id === conv.id ? { ...item, unreadCount: 0 } : item)),
    )
  }

  const handleSend = (draft: MessageComposerDraft) => {
    if (!selectedId) return
    if (draft.editingId) {
      setByThread((prev) => ({
        ...prev,
        [selectedId]: (prev[selectedId] ?? []).map((m) =>
          m.id === draft.editingId ? { ...m, body: draft.body, editedAt: DEMO_NOW } : m,
        ),
      }))
      setEditing(null)
      setDraftText("")
      return
    }

    const nextMsg: MessageItem = {
      id: `m-${Date.now()}`,
      direction: "outgoing",
      sender: OPERATOR_AVERY,
      channel: activeChannel,
      body: draft.body || undefined,
      replyTo: draft.replyTo ?? undefined,
      attachments: draft.attachments.map((att) => ({
        id: att.id,
        kind: att.kind,
        name: att.name,
        url: att.previewUrl,
        sizeBytes: att.sizeBytes,
      })),
      at: new Date(),
      status: "sent",
    }

    setByThread((prev) => ({
      ...prev,
      [selectedId]: [...(prev[selectedId] ?? []), nextMsg],
    }))
    setConversations((prev) =>
      prev.map((item) =>
        item.id === selectedId
          ? {
              ...item,
              preview: draft.body || draft.attachments[0]?.name || item.preview,
              draft: undefined,
              status: undefined,
              at: new Date(),
            }
          : item,
      ),
    )
    setDraftText("")
    setReplyTo(null)
    setStaged([])
  }

  const handleToggleReaction = (message: MessageItem, emoji: string) => {
    if (!selectedId) return
    setByThread((prev) => ({
      ...prev,
      [selectedId]: (prev[selectedId] ?? []).map((item) => {
        if (item.id !== message.id) return item
        const existing = item.reactions ?? []
        const found = existing.find((r) => r.emoji === emoji)
        const next = found
          ? existing
              .map((r) =>
                r.emoji === emoji
                  ? { ...r, reacted: !r.reacted, count: r.count + (r.reacted ? -1 : 1) }
                  : r,
              )
              .filter((r) => r.count > 0)
          : [...existing, { emoji, count: 1, reacted: true, people: [OPERATOR_AVERY.name] }]
        return { ...item, reactions: next }
      }),
    }))
  }

  const handleRetry = (message: MessageItem) => {
    if (!selectedId) return
    setSmsOffline(false)
    setByThread((prev) => ({
      ...prev,
      [selectedId]: (prev[selectedId] ?? []).map((item) =>
        item.id === message.id ? { ...item, status: "delivered", error: undefined } : item,
      ),
    }))
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedId ? { ...c, status: undefined, preview: message.body } : c)),
    )
  }

  const handleDiscard = (message: MessageItem) => {
    if (!selectedId) return
    setByThread((prev) => ({
      ...prev,
      [selectedId]: (prev[selectedId] ?? []).filter((item) => item.id !== message.id),
    }))
  }

  const handleDelete = (message: MessageItem) => {
    if (!selectedId) return
    setByThread((prev) => ({
      ...prev,
      [selectedId]: (prev[selectedId] ?? []).map((item) =>
        item.id === message.id ? { ...item, deleted: true, body: undefined, attachments: undefined } : item,
      ),
    }))
  }

  const handlePinMessage = (message: MessageItem) => {
    if (!selectedId) return
    setByThread((prev) => ({
      ...prev,
      [selectedId]: (prev[selectedId] ?? []).map((item) =>
        item.id === message.id ? { ...item, pinned: !item.pinned } : item,
      ),
    }))
  }

  const handleAttachFiles = (files: readonly File[]) => {
    const next: MessageComposerAttachment[] = files.map((file, idx) => ({
      id: `staged-${Date.now()}-${idx}`,
      name: file.name,
      kind: file.type.startsWith("image/") ? "image" : "file",
      sizeBytes: file.size,
      file,
      previewUrl: file.type.startsWith("image/") ? SAMPLE_PHOTO_A : undefined,
    }))
    setStaged((prev) => [...prev, ...next])
  }

  const convActions = (conv: ConversationItem): ConversationAction[] => [
    {
      id: "pin",
      label: conv.pinned ? "Unpin" : "Pin",
      icon: <IconPin />,
      onSelect: (target) =>
        setConversations((prev) =>
          prev.map((item) => (item.id === target.id ? { ...item, pinned: !item.pinned } : item)),
        ),
    },
    {
      id: "mute",
      label: conv.muted ? "Unmute" : "Mute",
      icon: <IconBellOff />,
      onSelect: (target) =>
        setConversations((prev) =>
          prev.map((item) => (item.id === target.id ? { ...item, muted: !item.muted } : item)),
        ),
    },
    {
      id: "archive",
      label: "Archive",
      icon: <IconArchive />,
      onSelect: (target) => {
        setConversations((prev) => prev.filter((item) => item.id !== target.id))
        if (selectedId === target.id) setSelectedId(null)
      },
    },
  ]

  const isSmsNoticeVisible = smsOffline && activeChannel.id === "sms"

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-end gap-4">
        <Switch checked={tails} onCheckedChange={setTails} label="Corner tails" />
        <Switch checked={smsOffline} onCheckedChange={setSmsOffline} label="SMS provider offline" />
      </div>

      <Surface radius="surface" className="h-144 w-full overflow-hidden p-0">
        <MessengerLayout
          aria-label="Workspace messenger"
          hasActiveConversation={Boolean(activeConversation)}
          detailsOpen={detailsOpen}
          onDetailsOpenChange={setDetailsOpen}
          list={
            <ConversationList
              title="Messages"
              subtitle="People and SMS"
              conversations={conversations}
              selectedId={selectedId}
              onSelect={handleSelectConversation}
              onCompose={() => setSelectedId("noor-direct")}
              filters={[
                { id: "all", label: "All" },
                { id: "unread", label: "Unread", matches: (c) => (c.unreadCount ?? 0) > 0 },
                { id: "sms", label: "SMS", matches: (c) => c.channel?.id === "sms" },
              ]}
              actions={convActions}
              now={DEMO_NOW}
            />
          }
          thread={
            activeConversation ? (
              <>
                <MessageHeader
                  title={activeConversation.title}
                  subtitle={
                    activeConversation.participants && activeConversation.participants.length > 1
                      ? `${activeConversation.participants.length} participants`
                      : activeConversation.channel?.detail ?? "Online"
                  }
                  participants={activeConversation.participants}
                  channel={activeConversation.channel}
                  onBack={() => setSelectedId(null)}
                  searchOpen={searchOpen}
                  onSearchToggle={() => setSearchOpen((open) => !open)}
                  detailsOpen={detailsOpen}
                  onDetailsToggle={() => setDetailsOpen((open) => !open)}
                />
                <MessageList
                  messages={threadMessages}
                  currentUserId={OPERATOR_AVERY.id}
                  showOutgoingSender
                  tails={tails}
                  now={DEMO_NOW}
                  typing={activeConversation.id === "harbour-crew" ? [CONTACT_SOREN] : []}
                  searchOpen={searchOpen}
                  onSearchOpenChange={setSearchOpen}
                  onToggleReaction={handleToggleReaction}
                  onReply={(msg) =>
                    setReplyTo({
                      id: msg.id,
                      senderName: msg.sender?.name ?? activeConversation.title,
                      snippet: msg.body ?? "",
                      attachmentLabel: msg.attachments?.[0]?.name,
                    })
                  }
                  onEdit={(msg) => {
                    setEditing(msg)
                    setDraftText(msg.body ?? "")
                  }}
                  onPin={handlePinMessage}
                  onDelete={handleDelete}
                  onRetry={handleRetry}
                  onDiscard={handleDiscard}
                  onDropFiles={handleAttachFiles}
                />
                <MessageComposer
                  value={draftText}
                  onValueChange={setDraftText}
                  onSend={handleSend}
                  replyTo={replyTo}
                  onCancelReply={() => setReplyTo(null)}
                  editing={editing}
                  onCancelEdit={() => {
                    setEditing(null)
                    setDraftText("")
                  }}
                  attachments={staged}
                  onAttachFiles={handleAttachFiles}
                  onRemoveAttachment={(id) => setStaged((prev) => prev.filter((a) => a.id !== id))}
                  menuActions={[
                    {
                      id: "sample-photo",
                      label: "Attach sample photo",
                      icon: <IconImage />,
                      onSelect: () =>
                        setStaged((prev) => [
                          ...prev,
                          {
                            id: `photo-${Date.now()}`,
                            name: "site-update.svg",
                            kind: "image",
                            sizeBytes: 428_000,
                            previewUrl: SAMPLE_PHOTO_B,
                          },
                        ]),
                    },
                  ]}
                  channel={activeChannel}
                  channels={[CHAT_CHANNEL, SMS_CHANNEL]}
                  onChannelChange={setActiveChannelId}
                  segmentLength={activeChannel.id === "sms" ? 160 : undefined}
                  notice={
                    isSmsNoticeVisible
                      ? {
                          tone: "danger",
                          text: "No enabled SMS providers are configured.",
                          action: {
                            label: "Enable SMS",
                            onClick: () => setSmsOffline(false),
                          },
                        }
                      : null
                  }
                  disabledReason={
                    isSmsNoticeVisible ? "Enable an SMS provider or switch to Chat to send." : undefined
                  }
                />
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState icon={<IconChat />}>Select a conversation from the list.</EmptyState>
              </div>
            )
          }
          details={
            activeConversation ? (
              <MessageDetails
                title={activeConversation.title}
                subtitle={activeConversation.channel?.detail ?? "Workspace thread"}
                participants={activeConversation.participants}
                channel={activeConversation.channel}
                quickActions={
                  <>
                    <Button
                      size="xs"
                      variant="soft"
                      icon={<IconSearch />}
                      onClick={() => {
                        setDetailsOpen(false)
                        setSearchOpen(true)
                      }}
                    >
                      Search
                    </Button>
                    <Button
                      size="xs"
                      variant="soft"
                      icon={<IconBellOff />}
                      onClick={() =>
                        setConversations((prev) =>
                          prev.map((c) =>
                            c.id === activeConversation.id ? { ...c, muted: !c.muted } : c,
                          ),
                        )
                      }
                    >
                      {activeConversation.muted ? "Unmute" : "Mute"}
                    </Button>
                  </>
                }
                metadata={[
                  { label: "Channel", value: activeConversation.channel?.label ?? "Chat" },
                  ...(activeConversation.channel?.detail
                    ? [{ label: "Number", value: activeConversation.channel.detail }]
                    : []),
                  { label: "Messages", value: String(threadMessages.length) },
                ]}
                sharedMedia={sharedMedia}
                sharedFiles={sharedFiles}
              />
            ) : null
          }
        />
      </Surface>
    </div>
  )
}

export default function MessagingSection() {
  return (
    <SectionPage>
      <Specimen
        title="Full instant messenger"
        description="Adaptive three-region shell with pinned conversations, filter pills, clustered iMessage-style bursts, shared-inbox outgoing attribution, tapbacks, context menus, anchored failed-send recovery, floating capsule composer, and details inspector."
      >
        <InteractiveMessenger />
      </Specimen>

      <Specimen
        title="Message bubbles and states"
        description="Burst corners, optional tails, quoted replies, emoji-only sizing, link previews, tapbacks, deleted tombstones, and typing indicators."
      >
        <Surface padding="panel" radius="surface" className="flex w-full max-w-2xl flex-col gap-3">
          <MessageBubble
            position="first"
            message={{
              id: "b1",
              direction: "incoming",
              sender: CONTACT_NOOR,
              body: "Check the revised stair spec when you get a moment.",
              at: "2026-09-09T10:15:00Z",
            }}
          />
          <MessageBubble
            position="last"
            tails
            message={{
              id: "b2",
              direction: "incoming",
              sender: CONTACT_NOOR,
              body: "Uploaded the PDF and link below.",
              linkPreview: {
                url: "https://example.com/harbour-spec",
                siteName: "Cedar Portal",
                title: "Harbour Library — Level 2 Stair Revision",
                description: "Updated clearances and handrail mounting heights.",
              },
              reactions: [{ emoji: "❤️", count: 2, reacted: true, people: ["Avery Quinn", "Jun Park"] }],
              at: "2026-09-09T10:15:30Z",
            }}
          />
          <MessageBubble
            position="single"
            tails
            message={{
              id: "b3",
              direction: "outgoing",
              sender: OPERATOR_AVERY,
              replyTo: {
                id: "b1",
                senderName: "Noor Haddad",
                snippet: "Check the revised stair spec when you get a moment.",
              },
              body: "Reviewed and approved — sending to fabrication now.",
              at: "2026-09-09T10:17:00Z",
              editedAt: "2026-09-09T10:18:00Z",
              status: "read",
            }}
          />
          <MessageBubble
            position="single"
            message={{
              id: "b4",
              direction: "outgoing",
              body: "🎉",
              at: "2026-09-09T10:18:10Z",
              status: "delivered",
            }}
          />
          <MessageBubble
            position="single"
            message={{
              id: "b5",
              direction: "outgoing",
              deleted: true,
              at: "2026-09-09T10:19:00Z",
            }}
            actions={[
              {
                id: "remove",
                label: "Remove",
                icon: <IconTrash />,
                tone: "danger",
                onSelect: () => {},
              },
            ]}
          />
          <TypingIndicator participants={[CONTACT_SOREN]} />
        </Surface>
      </Specimen>

      <Specimen
        title="Loading skeletons"
        description="ConversationListSkeleton and MessageListSkeleton hold row and bubble geometry while threads load."
      >
        <div className="grid w-full gap-4 md:grid-cols-2">
          <Surface padding="panel" radius="surface">
            <ConversationListSkeleton rows={4} />
          </Surface>
          <Surface padding="panel" radius="surface">
            <MessageListSkeleton />
          </Surface>
        </div>
      </Specimen>
    </SectionPage>
  )
}
