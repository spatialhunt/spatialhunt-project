"use client";

import { useParams } from "next/navigation";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { ConversationView } from "@/component/messaging/ConversationView";

export default function TenantConversationPage() {
  const { conversationId } = useParams<{ conversationId: string }>();

  return (
    <TenantDashboardLayout>
      <ConversationView
        conversationId={conversationId}
        basePath="/dashboard/tenant/messages"
        inspectionHrefFor={(c) => `/properties/${c.propertyId}`}
      />
    </TenantDashboardLayout>
  );
}