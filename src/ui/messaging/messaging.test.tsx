// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  clusterMessages,
  ConversationList,
  isEmojiOnly,
  MessageComposer,
  MessageDetails,
  MessageList,
  MessengerLayout,
  TypingIndicator,
  type ConversationItem,
  type MessageItem,
} from "./index.js"

afterEach(cleanup)

describe("messaging clustering utilities", () => {
  it("clusters consecutive same-sender messages within burst window and splits across days or senders", () => {
    const items: MessageItem[] = [
      {
        id: "1",
        direction: "outgoing",
        sender: { id: "mira", name: "Mira Rowan" },
        body: "First",
        at: "2026-09-08T08:11:00Z",
      },
      {
        id: "2",
        direction: "outgoing",
        sender: { id: "mira", name: "Mira Rowan" },
        body: "Second",
        at: "2026-09-08T08:12:00Z",
      },
      {
        id: "3",
        direction: "outgoing",
        sender: { id: "mira", name: "Mira Rowan" },
        body: "Third",
        at: "2026-09-08T08:13:00Z",
      },
      {
        id: "4",
        direction: "outgoing",
        sender: { id: "avery", name: "Avery Quinn" },
        body: "Different operator",
        at: "2026-09-08T08:13:30Z",
      },
      {
        id: "5",
        direction: "incoming",
        sender: { id: "jun", name: "Jun Park" },
        body: "Next day reply",
        at: "2026-09-09T09:00:00Z",
        unread: true,
      },
    ]

    const timeline = clusterMessages(items)
    const kinds = timeline.map((e) => e.kind)
    expect(kinds).toEqual(["day", "burst", "burst", "day", "unread", "burst"])

    const firstBurst = timeline[1]
    expect(firstBurst?.kind).toBe("burst")
    if (firstBurst?.kind === "burst") {
      expect(firstBurst.burst.items.map((i) => i.position)).toEqual(["first", "middle", "last"])
    }

    const secondBurst = timeline[2]
    expect(secondBurst?.kind).toBe("burst")
    if (secondBurst?.kind === "burst") {
      expect(secondBurst.burst.items.map((i) => i.position)).toEqual(["single"])
    }
  })

  it("detects 1 to 3 emoji-only messages", () => {
    expect(isEmojiOnly("🎉")).toBe(true)
    expect(isEmojiOnly("👍 ❤️")).toBe(true)
    expect(isEmojiOnly("🎉 🙌 🔥")).toBe(true)
    expect(isEmojiOnly("🎉 🙌 🔥 ✨")).toBe(false)
    expect(isEmojiOnly("Hello 🎉")).toBe(false)
    expect(isEmojiOnly("")).toBe(false)
  })
})

describe("ConversationList", () => {
  const conversations: ConversationItem[] = [
    {
      id: "c1",
      title: "Jun Park",
      channel: { id: "sms", label: "SMS" },
      preview: "On my way",
      unreadCount: 2,
      pinned: true,
      at: "2026-09-09T11:30:00Z",
    },
    {
      id: "c2",
      title: "Noor Haddad",
      channel: { id: "chat", label: "Chat" },
      draft: "See you at 9",
      at: "2026-09-09T10:00:00Z",
    },
  ]

  it("filters by search query and filter pills, and calls onSelect", () => {
    const onSelect = vi.fn()
    render(
      <ConversationList
        conversations={conversations}
        selectedId="c1"
        onSelect={onSelect}
        filters={[
          { id: "all", label: "All" },
          { id: "sms", label: "SMS", matches: (c) => c.channel?.id === "sms" },
        ]}
        now={new Date("2026-09-09T11:35:00Z")}
      />,
    )

    expect(screen.getByText("Draft: See you at 9")).toBeTruthy()
    fireEvent.click(screen.getByRole("tab", { name: /SMS/ }))
    expect(screen.queryByText("Noor Haddad")).toBeNull()
    expect(screen.getByText("Jun Park")).toBeTruthy()

    fireEvent.click(screen.getByRole("tab", { name: "All" }))
    fireEvent.click(screen.getByText("Noor Haddad"))
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "c2" }))
  })
})

describe("MessageList and MessageBubble", () => {
  it("renders burst positions, shared-inbox outgoing attribution, tapbacks, and anchored failure actions", () => {
    const onRetry = vi.fn()
    const onDiscard = vi.fn()
    const onToggleReaction = vi.fn()

    const items: MessageItem[] = [
      {
        id: "m1",
        direction: "outgoing",
        sender: { id: "mira", name: "Mira Rowan" },
        body: "First line",
        at: "2026-09-09T08:11:00Z",
        status: "delivered",
      },
      {
        id: "m2",
        direction: "outgoing",
        sender: { id: "mira", name: "Mira Rowan" },
        body: "Second line",
        at: "2026-09-09T08:11:30Z",
        status: "read",
        reactions: [{ emoji: "👍", count: 2, reacted: true, people: ["Avery", "Jun"] }],
      },
      {
        id: "m3",
        direction: "outgoing",
        sender: { id: "avery", name: "Avery Quinn" },
        body: "Test SMS",
        at: "2026-09-09T11:30:00Z",
        status: "failed",
        error: "No enabled SMS providers are configured",
      },
    ]

    const { container } = render(
      <MessageList
        messages={items}
        currentUserId="avery"
        showOutgoingSender
        now={new Date("2026-09-09T11:35:00Z")}
        onRetry={onRetry}
        onDiscard={onDiscard}
        onToggleReaction={onToggleReaction}
      />,
    )

    // Mira Rowan is shown once above her 2-message burst
    expect(screen.getAllByText("Mira Rowan")).toHaveLength(1)
    expect(container.querySelector('[data-message-id="m1"]')?.getAttribute("data-position")).toBe("first")
    expect(container.querySelector('[data-message-id="m2"]')?.getAttribute("data-position")).toBe("last")

    // Tapback reaction toggles
    fireEvent.click(screen.getByRole("button", { name: "👍 2" }))
    expect(onToggleReaction).toHaveBeenCalledWith(expect.objectContaining({ id: "m2" }), "👍")

    // Anchored failure recovery
    expect(screen.getByText("No enabled SMS providers are configured")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledWith(expect.objectContaining({ id: "m3" }))
    fireEvent.click(screen.getByRole("button", { name: "Discard" }))
    expect(onDiscard).toHaveBeenCalledWith(expect.objectContaining({ id: "m3" }))
  })
})

describe("MessageComposer", () => {
  it("sends on Enter, shows SMS segments, reply banner, and respects disabledReason", () => {
    const onSend = vi.fn()
    const onCancelReply = vi.fn()

    const { rerender } = render(
      <MessageComposer
        onSend={onSend}
        replyTo={{ id: "m1", senderName: "Jun Park", snippet: "Arriving early" }}
        onCancelReply={onCancelReply}
        segmentLength={160}
        channel={{ id: "sms", label: "SMS", detail: "+61 400 555 014" }}
      />,
    )

    expect(screen.getByText("Replying to Jun Park")).toBeTruthy()
    const input = screen.getByRole("textbox", { name: "Message" })
    fireEvent.change(input, { target: { value: "Dock B is open" } })
    expect(screen.getByText(/1 SMS/)).toBeTruthy()

    fireEvent.keyDown(input, { key: "Enter" })
    expect(onSend).toHaveBeenCalledWith(
      expect.objectContaining({
        body: "Dock B is open",
        channelId: "sms",
        replyTo: expect.objectContaining({ id: "m1" }),
      }),
    )

    rerender(
      <MessageComposer
        defaultValue="Blocked message"
        onSend={onSend}
        disabledReason="No SMS provider"
      />,
    )
    const sendBtn = screen.getByRole("button", { name: "Send message" })
    expect((sendBtn as HTMLButtonElement).disabled).toBe(true)
  })
})

describe("MessageDetails, MessengerLayout, and TypingIndicator", () => {
  it("renders participant roster, metadata, and typing status", () => {
    render(
      <MessengerLayout
        list={<div>Rail</div>}
        thread={<TypingIndicator participants={[{ id: "soren", name: "Soren Lind" }]} />}
        detailsOpen
        details={
          <MessageDetails
            title="Harbour Library Crew"
            participants={[
              { id: "noor", name: "Noor Haddad", detail: "Site lead" },
              { id: "soren", name: "Soren Lind", detail: "Lighting" },
            ]}
            metadata={[{ label: "Channel", value: "Chat" }]}
          />
        }
      />,
    )

    expect(screen.getByRole("status", { name: "Soren Lind is typing…" })).toBeTruthy()
    expect(screen.getByText("Harbour Library Crew")).toBeTruthy()
    expect(screen.getByText("Noor Haddad")).toBeTruthy()
    expect(screen.getByText("Chat")).toBeTruthy()
  })
})
