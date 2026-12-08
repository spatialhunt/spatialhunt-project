"use client";

import { useState } from "react";
import Link from "next/link";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { CompactPropertyCard } from "@/component/property/CompactPropertyCard";
import { EmptyState, LoadingState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { Button, PageHeader } from "@/component/ui/Primitives";
import { fetchFavoriteProperties, removeFavorite } from "@/lib/favorites-client";
import { describeApiError } from "@/lib/form-helpers";
import { useLoad } from "@/lib/use-load";

export default function SavedPropertiesPage() {
  const { data, loading, error, reload, setData } = useLoad(fetchFavoriteProperties);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleRemove(id: string) {
    setActionError(null);
    try {
      await removeFavorite(id);
      setData((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
    } catch (err) {
      const d = describeApiError(err);
      setActionError(d.network ? "Could not reach the server. Nothing was changed." : d.message);
    }
  }

  const properties = data ?? [];

  return (
    <TenantDashboardLayout>
      <PageHeader
        title="Saved Properties"
        description="Homes you've bookmarked for later. Remove any time."
      />

      {actionError && <p className="mb-4 text-sm text-[#B42318]">{actionError}</p>}

      {loading ? (
        <LoadingState title="Loading saved properties" />
      ) : error ? (
        <LoadError title="Couldn't load your saved properties" message={error} onRetry={reload} />
      ) : properties.length === 0 ? (
        <EmptyState
          title="No saved properties yet"
          description="When you find a home you like, tap Save on its page to keep it here."
          action={
            <Link href="/properties">
              <Button variant="primary">Find a home</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <CompactPropertyCard key={property.id} property={property} onRemove={handleRemove} />
          ))}
        </div>
      )}
    </TenantDashboardLayout>
  );
}