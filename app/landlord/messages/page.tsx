"use client";

import { PageHeader } from "@/component/ui/Primitives";
import { ConversationList } from "@/component/messaging/Messaging";
import { LoadingState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { messagingService } from "@/lib/services/messaging.service";
import { useLoad } from "@/lib/use-load";

const loadConversations = () => messagingService.getConversations();

export default function LandlordMessagesPage() {
  const { data, loading, error, reload } = useLoad(loadConversations);

  if (loading) return <LoadingState title="Loading messages" />;
  if (error) return <LoadError title="Couldn't load your messages" message={error} onRetry={reload} />;

  return (
    <div>
      <PageHeader title="Messages" description="In-app conversations with prospective tenants." />
      <div className="h-130">
        <ConversationList conversations={data ?? []} basePath="/landlord/messages" />
      </div>
    </div>
  );
}