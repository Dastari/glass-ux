import { HANDSET_QUERY, useMediaQuery } from "../../hooks/index.js"
import { useMemo, useState } from "react"
import {
  IconArchive,
  IconBellOff,
  IconChat,
  IconPhone,
  IconPin,
  IconSearch,
} from "../../icons/generated/icons.js"
import { Button } from "../../ui/button/index.js"
import { EmptyState } from "../../ui/empty-state/index.js"
import {
  ConversationList,
  MessageComposer,
  MessageDetails,
  MessageHeader,
  MessageList,
  MessengerLayout,
  type ConversationItem,
  type MessageComposerAttachment,
  type MessageComposerDraft,
  type MessageItem,
  type MessageReplyRef,
  type MessagingChannel,
  type MessagingParticipant,
} from "../../ui/messaging/index.js"
import { Panel } from "../../ui/surface/index.js"

const NOW = new Date("2026-09-09T11:35:00Z")

const CHAT: MessagingChannel = { id: "chat", label: "Chat", icon: <IconChat />, tone: "accent" }
const SMS: MessagingChannel = { id: "sms", label: "SMS", icon: <IconPhone />, tone: "info", detail: "+61 400 555 014" }

const AVERY: MessagingParticipant = { id: "avery", name: "Avery Quinn", presence: "online", detail: "Dispatch" }
const MIRA: MessagingParticipant = { id: "mira", name: "Mira Rowan", presence: "online", detail: "Operations" }
const JUN: MessagingParticipant = { id: "jun", name: "Jun Park", presence: "online", detail: "+61 400 555 014" }
const NOOR: MessagingParticipant = { id: "noor", name: "Noor Haddad", presence: "away", detail: "Site lead" }

const THREADS: ConversationItem[] = [
  {
    id: "jun",
    title: "Jun Park",
    participants: [JUN],
    channel: SMS,
    preview: "Arriving 15 minutes early to unload.",
    at: "2026-09-09T11:28:00Z",
    unreadCount: 1,
    pinned: true,
  },
  {
    id: "team",
    title: "Harbour Library Crew",
    participants: [NOOR, JUN, MIRA],
    channel: CHAT,
    preview: "Uploaded the revised stair drawings",
    at: "2026-09-09T11:18:00Z",
    pinned: true,
    typing: true,
  },
  {
    id: "noor",
    title: "Noor Haddad",
    participants: [NOOR],
    channel: CHAT,
    draft: "Confirming Thursday walkthrough",
    preview: "See you on site Thursday morning",
    at: "2026-09-09T09:42:00Z",
  },
]

const SEED_MESSAGES: Record<string, MessageItem[]> = {
  jun: [
    {
      id: "m1",
      direction: "outgoing",
      sender: MIRA,
      channel: SMS,
      body: "Task for Tuesday, September 9\nSite inspection at Harbour Library North Wing.",
      at: "2026-09-08T08:11:00Z",
      status: "delivered",
    },
    {
      id: "m2",
      direction: "outgoing",
      sender: MIRA,
      channel: SMS,
      body: "Gate code is 4820 — call dispatch if the dock is locked.",
      at: "2026-09-08T08:11:45Z",
      status: "read",
      reactions: [{ emoji: "👍", count: 1, people: ["Jun Park"] }],
    },
    {
      id: "m3",
      direction: "incoming",
      sender: JUN,
      channel: SMS,
      body: "Arriving 15 minutes early to unload.",
      at: "2026-09-09T11:28:00Z",
      unread: true,
    },
  ],
  team: [
    {
      id: "t1",
      direction: "incoming",
      sender: NOOR,
      body: "Uploaded the revised stair drawings for level 2.",
      at: "2026-09-09T11:15:00Z",
      attachments: [
        {
          id: "f1",
          kind: "file",
          name: "harbour-stair-schedule-r4.pdf",
          mimeType: "application/pdf",
          sizeBytes: 1_482_200,
        },
      ],
    },
    {
      id: "t2",
      direction: "outgoing",
      sender: AVERY,
      body: "Thanks Noor — reviewing now.",
      at: "2026-09-09T11:18:00Z",
      status: "read",
    },
  ],
  noor: [
    {
      id: "n1",
      direction: "incoming",
      sender: NOOR,
      body: "See you on site Thursday morning.",
      at: "2026-09-09T09:42:00Z",
    },
  ],
}

/**
 * Full-height instant messaging screen: pinned conversation rail on the start edge,
 * clustered transcript and floating capsule composer in the centre, and a collapsible
 * details inspector on the end edge. Collapses to single-pane drill-down on phones.
 */
export default function MessagingTemplate() {
  const handset = useMediaQuery(HANDSET_QUERY)
  const [conversations, setConversations] = useState<ConversationItem[]>(THREADS)
  const [messagesById, setMessagesById] = useState<Record<string, MessageItem[]>>(SEED_MESSAGES)
  const [selectedId, setSelectedId] = useState<string | null>("jun")
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [replyTo, setReplyTo] = useState<MessageReplyRef | null>(null)
  const [attachments, setAttachments] = useState<MessageComposerAttachment[]>([])

  const active = conversations.find((c) => c.id === selectedId) ?? null
  const items = useMemo(() => (selectedId ? (messagesById[selectedId] ?? []) : []), [messagesById, selectedId])

  const send = (payload: MessageComposerDraft) => {
    if (!selectedId) return
    const msg: MessageItem = {
      id: `msg-${Date.now()}`,
      direction: "outgoing",
      sender: AVERY,
      channel: active?.channel,
      body: payload.body || undefined,
      replyTo: payload.replyTo ?? undefined,
      attachments: payload.attachments.map((att) => ({
        id: att.id,
        kind: att.kind,
        name: att.name,
        sizeBytes: att.sizeBytes,
      })),
      at: new Date(),
      status: "sent",
    }
    setMessagesById((prev) => ({ ...prev, [selectedId]: [...(prev[selectedId] ?? []), msg] }))
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedId ? { ...c, preview: payload.body || c.preview, at: new Date() } : c)),
    )
    setDraft("")
    setReplyTo(null)
    setAttachments([])
  }

  return (
    <div className={handset ? "@container/screen h-full min-h-0" : "@container/screen h-full min-h-0 p-gutter"}>
      <Panel className="h-full min-h-0 overflow-hidden p-0">
        <MessengerLayout
          presentation={handset ? "fullscreen" : "framed"}
          hasActiveConversation={Boolean(active)}
          detailsOpen={detailsOpen}
          onDetailsOpenChange={setDetailsOpen}
          list={
            <ConversationList
              title="Messages"
              subtitle="People and SMS"
              conversations={conversations}
              selectedId={selectedId}
              onSelect={(conv) => {
                setSelectedId(conv.id)
                setReplyTo(null)
                setSearchOpen(false)
                setConversations((prev) =>
                  prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c)),
                )
              }}
              filters={[
                { id: "all", label: "All" },
                { id: "unread", label: "Unread", matches: (c) => (c.unreadCount ?? 0) > 0 },
                { id: "sms", label: "SMS", matches: (c) => c.channel?.id === "sms" },
              ]}
              actions={(conv) => [
                {
                  id: "pin",
                  label: conv.pinned ? "Unpin" : "Pin",
                  icon: <IconPin />,
                  onSelect: (target) =>
                    setConversations((prev) =>
                      prev.map((c) => (c.id === target.id ? { ...c, pinned: !c.pinned } : c)),
                    ),
                },
                {
                  id: "mute",
                  label: conv.muted ? "Unmute" : "Mute",
                  icon: <IconBellOff />,
                  onSelect: (target) =>
                    setConversations((prev) =>
                      prev.map((c) => (c.id === target.id ? { ...c, muted: !c.muted } : c)),
                    ),
                },
                {
                  id: "archive",
                  label: "Archive",
                  icon: <IconArchive />,
                  onSelect: (target) => {
                    setConversations((prev) => prev.filter((c) => c.id !== target.id))
                    if (selectedId === target.id) setSelectedId(null)
                  },
                },
              ]}
              now={NOW}
            />
          }
          thread={
            active ? (
              <>
                <MessageHeader
                  title={active.title}
                  subtitle={active.channel?.detail ?? "Online"}
                  participants={active.participants}
                  channel={active.channel}
                  onBack={() => setSelectedId(null)}
                  searchOpen={searchOpen}
                  onSearchToggle={() => setSearchOpen((o) => !o)}
                  detailsOpen={detailsOpen}
                  onDetailsToggle={() => setDetailsOpen((o) => !o)}
                />
                <MessageList
                  messages={items}
                  currentUserId={AVERY.id}
                  showOutgoingSender
                  now={NOW}
                  searchOpen={searchOpen}
                  onSearchOpenChange={setSearchOpen}
                  onReply={(msg) =>
                    setReplyTo({
                      id: msg.id,
                      senderName: msg.sender?.name ?? active.title,
                      snippet: msg.body ?? "",
                    })
                  }
                  onToggleReaction={(msg, emoji) => {
                    if (!selectedId) return
                    setMessagesById((prev) => ({
                      ...prev,
                      [selectedId]: (prev[selectedId] ?? []).map((item) => {
                        if (item.id !== msg.id) return item
                        const current = item.reactions ?? []
                        const found = current.find((r) => r.emoji === emoji)
                        const next = found
                          ? current
                              .map((r) =>
                                r.emoji === emoji
                                  ? { ...r, reacted: !r.reacted, count: r.count + (r.reacted ? -1 : 1) }
                                  : r,
                              )
                              .filter((r) => r.count > 0)
                          : [...current, { emoji, count: 1, reacted: true, people: [AVERY.name] }]
                        return { ...item, reactions: next }
                      }),
                    }))
                  }}
                />
                <MessageComposer
                  value={draft}
                  onValueChange={setDraft}
                  onSend={send}
                  replyTo={replyTo}
                  onCancelReply={() => setReplyTo(null)}
                  attachments={attachments}
                  onAttachFiles={(files) =>
                    setAttachments((prev) => [
                      ...prev,
                      ...files.map((file, i) => ({
                        id: `f-${Date.now()}-${i}`,
                        name: file.name,
                        kind: file.type.startsWith("image/") ? ("image" as const) : ("file" as const),
                        sizeBytes: file.size,
                        file,
                      })),
                    ])
                  }
                  onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
                  channel={active.channel}
                  segmentLength={active.channel?.id === "sms" ? 160 : undefined}
                />
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState icon={<IconChat />}>Select a conversation</EmptyState>
              </div>
            )
          }
          details={
            active ? (
              <MessageDetails
                title={active.title}
                subtitle={active.channel?.detail ?? "Workspace thread"}
                participants={active.participants}
                channel={active.channel}
                quickActions={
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
                }
                metadata={[{ label: "Channel", value: active.channel?.label ?? "Chat" }]}
                sharedFiles={items.flatMap((m) => (m.attachments ?? []).filter((a) => a.kind === "file"))}
              />
            ) : null
          }
        />
      </Panel>
    </div>
  )
}
