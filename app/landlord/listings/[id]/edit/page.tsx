/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader, Surface, Button } from "@/component/ui/Primitives";
import { ListingWizard } from "@/component/landlord/ListingWizard";
import { LoadingState, NotFoundState } from "@/component/shared/AppStates";
import { propertyService } from "@/lib/services/property.service";
import { ApiError } from "@/lib/services/http";
import { describeApiError } from "@/lib/form-helpers";
import type { Property } from "@/lib/types";

export default function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setProperty(await propertyService.getProperty(id));
      setNotFound(false);
      setError(null);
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

  if (loading) return <LoadingState title="Loading listing" />;

  if (error) {
    return (
      <Surface className="max-w-xl border-[#F0D9A8] bg-[#FFF6D9]">
        <p className="font-semibold text-[#C58D16]">Couldn&apos;t load this listing</p>
        <p className="mt-1 text-sm text-[#777777]">{error}</p>
        <Button
          variant="primary"
          className="mt-4"
          onClick={() => {
            setLoading(true);
            setError(null);
            void load();
          }}
        >
          Try again
        </Button>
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

  const blocked = property.status === "PENDING_VERIFICATION" || property.status === "RENTED";

  return (
    <div>
      <PageHeader
        title="Edit listing"
        description={property.title}
        actions={
          <Link href={`/landlord/listings/${id}`}>
            <Button variant="ghost">Cancel</Button>
          </Link>
        }
      />

      {blocked ? (
        <Surface className="max-w-xl border-[#F0D9A8] bg-[#FFF6D9]">
          <p className="font-semibold text-[#C58D16]">
            {property.status === "RENTED" ? "This listing is rented" : "This listing is under review"}
          </p>
          <p className="mt-1 text-sm text-[#777777]">
            {property.status === "RENTED"
              ? "Rented listings can't be edited."
              : "You can edit it again once our team has finished reviewing it."}
          </p>
        </Surface>
      ) : (
        <>
          {property.status === "VERIFIED" && (
            <Surface className="mb-5 max-w-3xl border-[#F0D9A8] bg-[#FFF6D9]">
              <p className="text-sm text-[#555555]">
                This listing is live. You can change the description, price and amenities. To change
                the address or size, deactivate it from My Listings and submit it for review again.
              </p>
            </Surface>
          )}
          <ListingWizard propertyId={id} initialProperty={property} />
        </>
      )}
    </div>
  );
}