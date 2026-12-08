/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader, Surface, Button } from "@/component/ui/Primitives";
import { PropertyStatusBadge, VerificationBadge } from "@/component/verification/StatusBadges";
import { LoadingState, NotFoundState } from "@/component/shared/AppStates";
import PropertyCover from "@/component/properties/PropertyCover";
import { propertyService } from "@/lib/services/property.service";
import { verificationService } from "@/lib/services/verification.service";
import { ApiError } from "@/lib/services/http";
import { describeApiError, isHttpUrl } from "@/lib/form-helpers";
import { formatNaira, formatPeriod } from "@/lib/property-display";
import type { Property } from "@/lib/types";

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const p = await propertyService.getProperty(id);
      setProperty(p);
      setNotFound(false);
      setError(null);

      setReviewNotes(null);
      if (p.status === "REJECTED") {
        try {
          const all = await verificationService.getMine();
          const latest = all
            .filter(
              (v) =>
                v.type === "PROPERTY_WALKTHROUGH" && v.propertyId === p.id && v.status === "REJECTED",
            )
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
          setReviewNotes(latest?.reviewNotes ?? null);
        } catch {
          setReviewNotes(null);
        }
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setProperty(null);
        setNotFound(true);
      } else {
        const d = describeApiError(err);
        setError(d.network ? "Could not reach the server. Check your connection and try again." : d.message);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  function retry() {
    setLoading(true);
    setError(null);
    void load();
  }

  if (loading) return <LoadingState title="Loading listing" />;

  if (error) {
    return (
      <Surface className="max-w-xl border-[#F0D9A8] bg-[#FFF6D9]">
        <p className="font-semibold text-[#C58D16]">Couldn&apos;t load this listing</p>
        <p className="mt-1 text-sm text-[#777777]">{error}</p>
        <Button variant="primary" className="mt-4" onClick={retry}>Try again</Button>
      </Surface>
    );
  }

  if (notFound || !property) {
    return (
      <NotFoundState
        title="Listing not found"
        action={
          <Link href="/landlord/listings">
            <Button variant="primary">Back to listings</Button>
          </Link>
        }
      />
    );
  }

  const status = property.status;
  const canEdit = status !== "PENDING_VERIFICATION" && status !== "RENTED";
  const photos = [...(property.photos ?? [])].sort((a, b) => a.order - b.order);
  const images = photos.filter((p) => !p.isWalkthroughVideo && isHttpUrl(p.url));
  const video = photos.find((p) => p.isWalkthroughVideo && isHttpUrl(p.url));

  return (
    <div>
      <PageHeader
        title={property.title}
        description={`${property.address}, ${property.city}, ${property.state}`}
        actions={
          <>
            {canEdit && (
              <Link href={`/landlord/listings/${id}/edit`}>
                <Button variant="secondary">Edit</Button>
              </Link>
            )}
            {status === "VERIFIED" && (
              <Link href={`/properties/${id}`} target="_blank">
                <Button variant="ghost">Preview public page</Button>
              </Link>
            )}
          </>
        }
      />

      {status === "DRAFT" && (
        <Surface className="mb-5 border-[#F0D9A8] bg-[#FFF6D9]">
          <p className="font-semibold text-[#C58D16]">Not submitted yet</p>
          <p className="mt-1 text-sm text-[#777777]">
            Finish your details, add at least one photo, then submit the listing for review.
          </p>
          <Link href={`/landlord/listings/${id}/edit`}>
            <Button variant="amber" className="mt-3">Continue editing</Button>
          </Link>
        </Surface>
      )}

      {status === "PENDING_VERIFICATION" && (
        <Surface className="mb-5 border-[#F0D9A8] bg-[#FFF6D9]">
          <p className="font-semibold text-[#C58D16]">Under review</p>
          <p className="mt-1 text-sm text-[#777777]">
            Our team is checking this listing. You&apos;ll get a notification as soon as there is an
            update.
          </p>
        </Surface>
      )}

      {status === "REJECTED" && (
        <Surface className="mb-5 border-[#F0D9A8] bg-[#FFF6D9]">
          <p className="font-semibold text-[#C58D16]">We need a little more information</p>
          <p className="mt-1 text-sm text-[#555555]">
            {reviewNotes ?? "Please update your listing and submit it again."}
          </p>
          <Link href={`/landlord/listings/${id}/edit`}>
            <Button variant="amber" className="mt-3">Fix and resubmit</Button>
          </Link>
        </Surface>
      )}

      {status === "VERIFIED" && (
        <Surface className="mb-5 border-[#BFE3C9] bg-[#DDF2E4]">
          <p className="font-semibold text-[#117E25]">Live</p>
          <p className="mt-1 text-sm text-[#555555]">This listing is verified and visible to tenants.</p>
        </Surface>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Surface>
          <div className="mb-4 flex flex-wrap gap-2">
            <PropertyStatusBadge status={status} />
            <VerificationBadge verified={status === "VERIFIED"} />
          </div>
          <p className="text-2xl font-bold text-[#1E5A4F]">
            {formatNaira(property.price)}
            <span className="ml-1 text-sm font-medium text-[#999999]">{formatPeriod(property.pricePeriod)}</span>
          </p>
          <p className="mt-4 text-sm text-[#2E2E2E]">{property.description}</p>
          <p className="mt-4 text-sm text-[#777777]">
            {property.bedrooms} bed · {property.bathrooms} bath · {property.type.replace(/_/g, " ")}
          </p>
        </Surface>

        <Surface>
          <h2 className="mb-3 font-semibold text-[#2E2E2E]">Amenities</h2>
          {(property.amenities ?? []).length === 0 ? (
            <p className="text-sm text-[#777777]">None listed.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {(property.amenities ?? []).map((a) => (
                <li key={a} className="rounded-[5px] bg-[#EAF3F0] px-2 py-1 text-xs text-[#1E5A4F]">
                  {a}
                </li>
              ))}
            </ul>
          )}

          <h2 className="mb-3 mt-5 font-semibold text-[#2E2E2E]">Photos</h2>
          {images.length === 0 ? (
            <p className="text-sm text-[#777777]">No photos yet.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {images.map((p) => (
                <div key={p.id} className="h-24 overflow-hidden rounded-[7px]">
                  <PropertyCover src={p.url} />
                </div>
              ))}
            </div>
          )}

          {video && (
            <p className="mt-4 text-sm">
              <a
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#1E5A4F] underline"
              >
                Open walkthrough video
              </a>
            </p>
          )}
        </Surface>
      </div>
    </div>
  );
}