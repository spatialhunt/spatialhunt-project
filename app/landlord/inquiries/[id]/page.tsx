"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader, Surface, Button } from "@/component/ui/Primitives";
import { LoadingState, NotFoundState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { messagingService } from "@/lib/services/messaging.service";
import { useLoad } from "@/lib/use-load";

export default function InquiryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const load = useCallback(async () => (await messagingService.getConversation(id)).conversation, [id]);
  const { data: inquiry, loading, error, notFound, reload } = useLoad(load);

  if (loading) return <LoadingState title="Loading inquiry" />;
  if (error) return <LoadError title="Couldn't load this inquiry" message={error} onRetry={reload} />;
  if (notFound || !inquiry) {
    return (
      <NotFoundState
        title="Inquiry not found"
        action={
          <Link href="/landlord/inquiries">
            <Button variant="primary">Back to inquiries</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <PageHeader
        title={inquiry.counterpartName ?? "Tenant inquiry"}
        description={inquiry.propertyTitle ?? "Property inquiry"}
        actions={
          <Link href={`/landlord/messages/${id}`}>
            <Button variant="primary">Open conversation</Button>
          </Link>
        }
      />
      <Surface>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[#777777]">Tenant</dt>
            <dd className="font-medium text-[#2E2E2E]">{inquiry.counterpartName ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#777777]">Property</dt>
            <dd className="font-medium text-[#2E2E2E]">{inquiry.propertyTitle ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#777777]">Last message</dt>
            <dd className="text-[#2E2E2E]">{inquiry.lastMessage ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#777777]">Updated</dt>
            <dd className="text-[#2E2E2E]">
              {inquiry.updatedAt ? new Date(inquiry.updatedAt).toLocaleString() : "—"}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-[#8A8A8A]">
          Reply in Messages to keep contact details private.
        </p>
      </Surface>
    </div>
  );
}