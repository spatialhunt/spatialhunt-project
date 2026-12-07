"use client";

import { useParams } from "next/navigation";
import { ConversationView } from "@/component/messaging/ConversationView";

export default function LandlordConversationPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  return <ConversationView conversationId={conversationId} basePath="/landlord/messages" />;
}