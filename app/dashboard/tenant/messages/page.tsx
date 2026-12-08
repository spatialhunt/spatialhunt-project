"use client";

import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { ConversationList } from "@/component/messaging/Messaging";
import { LoadingState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { PageHeader } from "@/component/ui/Primitives";
import { messagingService } from "@/lib/services/messaging.service";
import { useLoad } from "@/lib/use-load";

const loadConversations = () => messagingService.getConversations();

export default function TenantMessagesPage() {
  const { data, loading, error, reload } = useLoad(loadConversations);

  return (
    <TenantDashboardLayout>
      <PageHeader
        title="Messages"
        description="Chat with landlords inside SpatialHunt. Your phone number and email stay private."
      />
      {loading ? (
        <LoadingState title="Loading messages" />
      ) : error ? (
        <LoadError title="Couldn't load your messages" message={error} onRetry={reload} />
      ) : (
        <div className="h-[520px]">
          <ConversationList conversations={data ?? []} basePath="/dashboard/tenant/messages" />
        </div>
      )}
    </TenantDashboardLayout>
  );
}