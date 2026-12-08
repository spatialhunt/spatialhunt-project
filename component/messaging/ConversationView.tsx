"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, Button } from "@/component/ui/Primitives";
import { ConversationList, ChatWindow } from "@/component/messaging/Messaging";
import { LoadingState, NotFoundState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { messagingService } from "@/lib/services/messaging.service";
import { describeApiError } from "@/lib/form-helpers";
import { useAuthSession } from "@/lib/use-auth-session";
import { useLoad } from "@/lib/use-load";
import type { Conversation } from "@/lib/types";

const POLL_MS = 15000;

/**
 * One conversation, with the list beside it on large screens.
 * Checks for new messages every 15 seconds while the tab is open.
 */
export function ConversationView({
  conversationId,
  basePath,
  inspectionHrefFor,
}: {
  conversationId: string;
  basePath: string;
  /** Tenants get a "Request inspection" button that links to the listing. */
  inspectionHrefFor?: (c: Conversation) => string | undefined;
}) {
  const session = useAuthSession();
  const [sendError, setSendError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [all, detail] = await Promise.all([
      messagingService.getConversations(),
      messagingService.getConversation(conversationId),
    ]);
    return { all, conversation: detail.conversation, messages: detail.messages };
  }, [conversationId]);

  const { data, loading, error, notFound, reload, setData } = useLoad(load);
  const loaded = data !== null;

  useEffect(() => {
    if (!loaded) return;
    let stopped = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const detail = await messagingService.getConversation(conversationId);
        if (stopped) return;
        setData((prev) =>
          prev ? { ...prev, conversation: detail.conversation, messages: detail.messages } : prev,
        );
      } catch {
        // Keep what is on screen; the next check tries again.
      }
    };
    const timer = setInterval(() => void tick(), POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [loaded, conversationId, setData]);

  async function handleSend(content: string): Promise<void> {
    setSendError(null);
    try {
      const msg = await messagingService.sendMessage({ conversationId, content });
      setData((prev) =>
        prev
          ? {
              ...prev,
              messages: prev.messages.some((m) => m.id === msg.id) ? prev.messages : [...prev.messages, msg],
            }
          : prev,
      );
    } catch (err) {
      const d = describeApiError(err);
      setSendError(d.network ? "Could not reach the server. Your message was not sent." : d.message);
      throw err;
    }
  }

  if (loading) return <LoadingState title="Loading conversation" />;
  if (error) return <LoadError title="Couldn't load this conversation" message={error} onRetry={reload} />;
  if (notFound || !data) {
    return (
      <NotFoundState
        title="Conversation not found"
        action={
          <Link href={basePath}>
            <Button variant="primary">Back to messages</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={data.conversation.counterpartName ?? "Messages"}
        description={data.conversation.propertyTitle}
        actions={
          <Link href={basePath} className="lg:hidden">
            <Button variant="secondary">All conversations</Button>
          </Link>
        }
      />
      {sendError && <p className="mb-3 text-sm text-[#B42318]">{sendError}</p>}
      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="hidden h-[520px] lg:block">
          <ConversationList conversations={data.all} activeId={conversationId} basePath={basePath} />
        </div>
        <div className="h-[520px]">
          <ChatWindow
            messages={data.messages}
            selfId={session?.userId ?? ""}
            onSend={handleSend}
            propertyTitle={data.conversation.propertyTitle}
            inspectionHref={inspectionHrefFor?.(data.conversation)}
          />
        </div>
      </div>
    </div>
  );
}