"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Conversation, Message } from "@/lib/types";
import { Button, Input } from "@/component/ui/Primitives";
import { EmptyState } from "@/component/shared/AppStates";
import { formatDateTime, timeAgo } from "@/lib/time";

export function ConversationList({
  conversations,
  activeId,
  basePath,
}: {
  conversations: Conversation[];
  activeId?: string;
  basePath: string;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter(
      (c) =>
        c.propertyTitle?.toLowerCase().includes(query) ||
        c.counterpartName?.toLowerCase().includes(query) ||
        c.lastMessage?.toLowerCase().includes(query),
    );
  }, [conversations, q]);

  return (
    <div className="flex h-full flex-col rounded-[8px] border border-[#EEEEEE] bg-[#FAFAF8]">
      <div className="border-b border-[#EEEEEE] p-3">
        <Input
          aria-label="Search conversations"
          placeholder="Search conversations"
          value={q}
          onChange={(e: { target: { value: string } }) => setQ(e.target.value)}
        />
      </div>
      <ul className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <li className="p-4">
            <EmptyState
              title="No conversations"
              description="Conversations about listings appear here. Phone numbers and emails stay private."
            />
          </li>
        ) : (
          filtered.map((c) => {
            const active = c.id === activeId;
            const unread = (c.unreadCount ?? 0) > 0;
            return (
              <li key={c.id}>
                <Link
                  href={`${basePath}/${c.id}`}
                  className={`block border-b border-[#EEEEEE] px-4 py-3 transition hover:bg-[#F1F7F5] ${
                    active ? "bg-[#EAF3F0]" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#2E2E2E]">
                        {c.counterpartName || "Conversation"}
                      </p>
                      <p className="truncate text-sm text-[#1E5A4F]">{c.propertyTitle || "Property"}</p>
                      {c.lastMessage && (
                        <p
                          className={`mt-1 truncate text-sm ${
                            unread ? "font-semibold text-[#2E2E2E]" : "text-[#777777]"
                          }`}
                        >
                          {c.lastMessageFromSelf ? "You: " : ""}
                          {c.lastMessage}
                        </p>
                      )}
                      {c.updatedAt && (
                        <p className="mt-0.5 text-xs text-[#999999]">{timeAgo(c.updatedAt)}</p>
                      )}
                    </div>
                    {unread && (
                      <span className="shrink-0 rounded-full bg-[#F4B942] px-2 py-0.5 text-xs font-bold text-[#1E5A4F]">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}

export function ChatWindow({
  messages,
  selfId,
  onSend,
  propertyTitle,
  inspectionHref,
  footerNote = "Your phone number and email stay private in this chat.",
}: {
  messages: Message[];
  selfId: string;
  /** Should throw if sending fails, so the typed text is kept. */
  onSend: (content: string) => Promise<void>;
  propertyTitle?: string;
  inspectionHref?: string;
  footerNote?: string;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const scroller = useRef<HTMLDivElement | null>(null);

  // Stay at the newest message when the chat opens or a message arrives.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function send() {
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      await onSend(content);
      setText("");
    } catch {
      // The page shows what went wrong. Keep the text so nothing typed is lost.
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-full min-h-[420px] flex-col rounded-[8px] border border-[#EEEEEE] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[#EEEEEE] px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#2E2E2E]">Messages</p>
          <p className="truncate text-sm text-[#777777]">{propertyTitle || "Property conversation"}</p>
        </div>
        {inspectionHref && (
          <Link href={inspectionHref} className="shrink-0">
            <Button variant="amber" className="!py-2 text-sm">
              Request inspection
            </Button>
          </Link>
        )}
      </div>

      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="text-center text-sm text-[#8A8A8A]">No messages yet. Say hello.</p>
        )}
        {messages.map((m) => {
          const mine = m.senderId === selfId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[80%]">
                <div
                  className={`whitespace-pre-wrap break-words rounded-[8px] px-3 py-2 text-sm ${
                    mine ? "bg-[#1E5A4F] text-white" : "bg-[#F1F7F5] text-[#2E2E2E]"
                  }`}
                >
                  {m.content}
                </div>
                <p className={`mt-1 text-xs text-[#999999] ${mine ? "text-right" : "text-left"}`}>
                  {formatDateTime(m.createdAt)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 border-t border-[#EEEEEE] p-3">
        <Input
          aria-label="Message"
          placeholder="Type a message…"
          maxLength={2000}
          value={text}
          onChange={(e: { target: { value: string } }) => setText(e.target.value)}
          onKeyDown={(e: { key: string; shiftKey: boolean; preventDefault: () => void }) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
        />
        <Button variant="primary" onClick={() => void send()} disabled={sending || !text.trim()}>
          {sending ? "Sending…" : "Send"}
        </Button>
      </div>
      <p className="px-4 pb-3 text-xs text-[#8A8A8A]">{footerNote}</p>
    </div>
  );
}