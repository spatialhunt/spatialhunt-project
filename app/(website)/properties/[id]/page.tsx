/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useState } from "react";
﻿"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import PropertyCover from "@/component/properties/PropertyCover";
import { LoadingState, NotFoundState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { Button } from "@/component/ui/Primitives";
import { propertyService } from "@/lib/services/property.service";
import { apiFetch } from "@/lib/services/http";
import { describeApiError, isHttpUrl } from "@/lib/form-helpers";
import { formatNaira, formatPeriod } from "@/lib/property-display";
import { useAuthSession } from "@/lib/use-auth-session";
import { useLoad } from "@/lib/use-load";
import { SaveButton } from "@/component/property/SaveButton";
import { InspectionRequest } from "@/component/property/InspectionRequest";
import type { Property } from "@/lib/types";

type PublicProperty = Property & {
  owner?: { fullName: string; createdAt?: string } | null;
  ownerVerified?: boolean;
  ownerListingCount?: number;
};

const TYPE_LABEL: Record<string, string> = {
  SINGLE_ROOM: "Single room",
  APARTMENT: "Apartment",
  HOUSE: "House",
};

const FURNISHING_LABEL: Record<string, string> = {
  UNFURNISHED: "Unfurnished",
  SEMI_FURNISHED: "Semi-furnished",
  FURNISHED: "Furnished",
// ─── property data ───────────────────────────────────────────────────────────
const propertyData = {
  "two-bedroom-apartment": {
    title: "2 Bedroom Apartment",
    location: "Lekki Phase 1, Lagos",
    price: "₦2,500,000/year",
    beds: 2,
    bathrooms: 2,
    parking: 1,
    propertyType: "Apartment",
    furnishing: "Semi-Furnished",
    status: "Available",
    listedOn: "Aug 22, 2026",
    propertyId: "SH-LP1-A-1023",
    description:
      "Lovely 2 bedroom apartment in a secure estate with 24/7 electricity, security, clean water and well maintained environment.",
    about:
      "This modern 2 bedroom apartment offers comfort and convenience in one of Lagos most sought-after locations. Situated in a well secured estate with constant power supply, treated water supply, and 24/7 security.",
    response: "Response rate: 96%",
    responseTime: "Response time: within 30 mins",
  },
  "mock-lekki-2bed": {
    title: "2 Bedroom Apartment",
    location: "Lekki Phase 1, Lagos",
    price: "₦2,500,000/year",
    beds: 2,
    bathrooms: 2,
    parking: 1,
    propertyType: "Apartment",
    furnishing: "Semi-Furnished",
    status: "Available",
    listedOn: "Aug 1, 2026",
    propertyId: "SH-LP1-A-1001",
    description:
      "Secure estate apartment with 24/7 electricity and security in Lekki Phase 1.",
    about:
      "This 2 bedroom apartment sits inside a well-managed estate in Lekki Phase 1 with treated water, constant power supply, and professional security. Ideal for professionals and small families.",
    response: "Response rate: 94%",
    responseTime: "Response time: within 1 hour",
  },
  "mock-yaba-mini": {
    title: "Mini Flat near UNILAG",
    location: "Yaba, Lagos",
    price: "₦900,000/year",
    beds: 1,
    bathrooms: 1,
    parking: 0,
    propertyType: "Mini Flat",
    furnishing: "Unfurnished",
    status: "Available",
    listedOn: "Aug 5, 2026",
    propertyId: "SH-YB-M-2001",
    description:
      "Compact mini flat ideal for students — walkable to campus shuttle.",
    about:
      "A well-maintained mini flat in Yaba, perfectly positioned for students at UNILAG or staff at nearby institutions. Steady water supply and secure compound.",
    response: "Response rate: 90%",
    responseTime: "Response time: within 2 hours",
  },
  "mock-ikeja-3bed": {
    title: "3 Bedroom Duplex",
    location: "Ikeja GRA, Lagos",
    price: "₦4,500,000/year",
    beds: 3,
    bathrooms: 3,
    parking: 2,
    propertyType: "House",
    furnishing: "Semi-Furnished",
    status: "Pending Verification",
    listedOn: "Sep 12, 2026",
    propertyId: "SH-IK-D-3001",
    description:
      "Family duplex with parking and estate security in Ikeja GRA.",
    about:
      "Spacious family duplex in a serene Ikeja GRA location. Features ample parking for 2 cars, 24/7 estate security, and a well-designed layout for comfortable family living.",
    response: "Response rate: 88%",
    responseTime: "Response time: within 3 hours",
  },
};

const AMENITY_ICON: Record<string, string> = {
  Kitchen: "/filteredkitchen.svg",
  "Swimming Pool": "/swimming.svg",
  Balcony: "/balcony.svg",
  "Air Conditioning": "/aircondition.svg",
  Parking: "/parking.svg",
  Electricity: "/electric.svg",
};

/** "Oluwaseun David Olajide" becomes "Oluwaseun O." */
function displayName(full?: string | null): string {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Landlord";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

function ContactCard({ property, ownerName }: { property: PublicProperty; ownerName: string }) {
  const session = useAuthSession();
  const [content, setContent] = useState("Hi, is this property still available? I'd like to know more.");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const isOwner = session?.userId === property.ownerId;
  const rented = property.status === "RENTED";
  const loginHref = `/login?next=${encodeURIComponent(`/properties/${property.id}`)}`;
  const memberSince = property.owner?.createdAt
    ? new Date(property.owner.createdAt).toLocaleDateString("en-NG", { month: "long", year: "numeric" })
    : null;
  const count = property.ownerListingCount ?? 0;

  async function send() {
    const text = content.trim();
    if (text.length < 2) {
      setError("Write a short message first.");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const msg = await apiFetch<{ conversationId?: string }>(
        "/api/messages",
        {
          method: "POST",
          body: JSON.stringify({ propertyId: property.id, recipientId: property.ownerId, content: text }),
        },
        true,
      );
      setConversationId(msg?.conversationId ?? null);
      setSent(true);
    } catch (err) {
      const d = describeApiError(err);
      setError(d.network ? "Could not reach the server. Your message was not sent." : d.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-lg border border-[#D9D9D9] bg-white p-5">
      <h2 className="text-base font-semibold">Contact the landlord</h2>

      <div className="mt-4 flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1E5A4F] text-lg font-bold text-white">
          {ownerName[0]?.toUpperCase() ?? "L"}
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-bold">
            <span className="truncate">{ownerName}</span>
            {property.ownerVerified && (
              <img src="/verify.svg" alt="Verified" className="h-4 w-4 shrink-0" />
            )}
          </p>
          {property.ownerVerified && (
            <p className="text-sm font-semibold text-[#117E25]">Identity verified</p>
          )}
          <p className="text-sm text-[#666666]">
            {memberSince ? `Member since ${memberSince}` : null}
            {memberSince && count > 0 ? " · " : null}
            {count > 0 ? `${count} verified listing${count === 1 ? "" : "s"}` : null}
          </p>
        </div>
      </div>

      <div className="mt-5">
        {rented ? (
          <p className="rounded-md bg-[#F7F7F7] px-3 py-2 text-sm text-[#555555]">
            This property has been rented.
          </p>
        ) : isOwner ? (
          <div className="space-y-3">
            <p className="rounded-md bg-[#F7F7F7] px-3 py-2 text-sm text-[#555555]">
              This is your listing.
            </p>
            <Link href={`/landlord/listings/${property.id}`}>
              <Button variant="secondary" className="w-full">Manage listing</Button>
            </Link>
          </div>
        ) : !session ? (
          <div className="space-y-3">
            <p className="text-sm text-[#555555]">
              Sign in to message {ownerName}. Your phone number and email stay private.
            </p>
            <Link href={loginHref}>
              <Button variant="primary" className="w-full">Log in to message</Button>
            </Link>
            <Link href="/signup/tenant" className="block text-center text-sm font-semibold text-[#1E5A4F] hover:underline">
              New here? Create a tenant account
            </Link>
          </div>
        ) : session.role !== "TENANT" ? (
          <p className="rounded-md bg-[#F7F7F7] px-3 py-2 text-sm text-[#555555]">
            Messaging landlords is available to tenant accounts. Sign in with a tenant account to
            contact {ownerName}.
          </p>
        ) : sent ? (
          <div className="space-y-3">
            <p className="rounded-md bg-[#DDF2E4] px-3 py-2 text-sm font-semibold text-[#117E25]">
              Message sent. {ownerName} will be notified.
            </p>
            <Link href={`/dashboard/tenant/messages${conversationId ? `/${conversationId}` : ""}`}>
              <Button variant="primary" className="w-full">View your conversation</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <label htmlFor="landlord-message" className="block text-sm font-medium">
              Your message
            </label>
            <textarea
              id="landlord-message"
              rows={4}
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-md border border-[#D9D9D9] px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#1E5A4F]"
            />
            {error && <p className="text-sm text-[#B42318]">{error}</p>}
            <Button variant="primary" className="w-full" disabled={sending} onClick={() => void send()}>
              {sending ? "Sending…" : "Send message"}
            </Button>
            <p className="text-xs text-[#777777]">
              Chat happens inside SpatialHunt. Your contact details stay private.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PropertyDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const load = useCallback(
    () => propertyService.getProperty(id) as Promise<PublicProperty>,
    [id],
  );
  const { data: property, loading, error, notFound, reload } = useLoad(load);
  const [activeImage, setActiveImage] = useState(0);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const shell = "mx-auto w-full max-w-350 px-5 py-10 md:px-10 lg:px-16 xl:px-20";

  if (loading) return <LoadingState title="Loading property" />;
  if (error) {
    return (
      <div className={shell}>
        <LoadError title="Couldn't load this property" message={error} onRetry={reload} />
      </div>
    );
  }
  if (notFound || !property) {
    return (
      <div className={shell}>
        <NotFoundState
          title="Property not found"
          action={
            <Link href="/properties">
              <Button variant="primary">Browse properties</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const photos = [...(property.photos ?? [])].sort((a, b) => a.order - b.order);
  const images = photos.filter((p) => !p.isWalkthroughVideo && isHttpUrl(p.url));
  const video = photos.find((p) => p.isWalkthroughVideo && isHttpUrl(p.url));
  const index = images.length > 0 ? Math.min(activeImage, images.length - 1) : 0;
  const current = images[index] ?? null;
  const go = (delta: number) =>
    setActiveImage((i) => (Math.min(i, images.length - 1) + delta + images.length) % images.length);

  const ownerName = displayName(property.owner?.fullName);
  const amenities = property.amenities ?? [];
  const rented = property.status === "RENTED";
  const mapHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${property.address}, ${property.city}, ${property.state}`,
  )}`;

  const details: [string, string][] = [
    ["Property type", TYPE_LABEL[property.type] ?? property.type],
    ["Furnishing", FURNISHING_LABEL[property.furnishing ?? "UNFURNISHED"] ?? "—"],
    ["Status", rented ? "Rented" : "Available"],
    [
      "Listed on",
      property.createdAt
        ? new Date(property.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })
        : "—",
    ],
    ["Reference", `SH-${property.id.slice(0, 8).toUpperCase()}`],
  ];

  async function handleShare() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: property?.title,
          text: `Check out this property on SpatialHunt: ${property?.title}`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setShareNote("Link copied");
        setTimeout(() => setShareNote(null), 2500);
      }
    } catch {
      // The person closed the share sheet.
    }
  }

  return (
    <main className="w-full bg-white text-[#2E2E2E]">
      <div className="mx-auto w-full max-w-350 px-5 py-8 md:px-10 md:py-10 lg:px-16 xl:px-20">
        {/* breadcrumb + share */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] pb-4">
          <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-[#555555]">
            <Link href="/" className="font-medium hover:text-[#1E5A4F]">Home</Link>
            <span aria-hidden>›</span>
            <Link href="/properties" className="font-medium hover:text-[#1E5A4F]">Properties</Link>
            <span aria-hidden>›</span>
            <span className="truncate font-medium text-[#2E2E2E]">{property.title}</span>
          </nav>
                    <div className="flex items-center gap-5">
            <SaveButton propertyId={property.id} ownerId={property.ownerId} />
            <button
              type="button"
              onClick={() => void handleShare()}
              className="flex items-center gap-2 text-sm font-medium hover:text-[#1E5A4F]"
            >
              <img src="/share.svg" alt="" className="h-4 w-4" />
              {shareNote ?? "Share"}
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-8">
            {/* gallery */}
            <div>
              <div className="relative h-64 w-full overflow-hidden rounded-lg border border-[#D9D9D9] bg-[#F7F7F7] sm:h-80 lg:h-105">
                <PropertyCover key={current?.id ?? "none"} src={current?.url ?? ""} />
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-lg shadow-sm hover:bg-white"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={() => go(1)}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-lg shadow-sm hover:bg-white"
                    >
                      ›
                    </button>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImage(i)}
                      aria-label={`View photo ${i + 1}`}
                      className={`h-14 w-20 shrink-0 overflow-hidden rounded-md border ${
                        i === index ? "border-2 border-[#1E5A4F]" : "border-[#D9D9D9]"
                      }`}
                    >
                      <PropertyCover src={img.url} />
                    </button>
                  ))}
                </div>
              )}

              {video && (
                <p className="mt-3 text-sm">
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#1E5A4F] underline"
                  >
                    ▶ Watch the walkthrough video
                  </a>
                </p>
              )}
            </div>

            {/* title, price, facts */}
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{property.title}</h1>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-[#666666]">
                    <img src="/location.svg" alt="" className="h-4 w-4 shrink-0" />
                    {property.address}, {property.city}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#117E2526] px-2.5 py-1 text-xs font-semibold text-[#117E25]">
                  <img src="/verify.svg" alt="" className="h-3.5 w-3.5" />
                  Verified property
                </span>
              </div>

              <p className="mt-4 text-2xl font-bold text-[#1E5A4F]">
                {formatNaira(property.price)}
                <span className="ml-1 text-sm font-medium text-[#999999]">
                  {formatPeriod(property.pricePeriod)}
                </span>
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#D9D9D9] pb-5 text-sm text-[#555555]">
                <span className="flex items-center gap-1.5">
                  <img src="/beds.svg" alt="" className="h-5 w-5" />
                  {property.bedrooms} {property.bedrooms === 1 ? "Bed" : "Beds"}
                </span>
                <span className="flex items-center gap-1.5">
                  <img src="/bathroom.svg" alt="" className="h-5 w-5" />
                  {property.bathrooms} {property.bathrooms === 1 ? "Bathroom" : "Bathrooms"}
                </span>
                {amenities.includes("Parking") && (
                  <span className="flex items-center gap-1.5">
                    <img src="/parking.svg" alt="" className="h-5 w-5" />
                    Parking
                  </span>
                )}
              </div>

              <dl className="mt-5 grid gap-x-10 gap-y-3 text-sm sm:grid-cols-2">
                {details.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 border-b border-[#F0F0F0] pb-2">
                    <dt className="text-[#777777]">{label}</dt>
                    <dd className={`text-right font-semibold ${label === "Status" && !rented ? "text-[#117E25]" : ""}`}>
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* about */}
            <section className="border-t border-[#D9D9D9] pt-6">
              <h2 className="text-lg font-bold">About this property</h2>
              <p className="mt-3 whitespace-pre-line text-base leading-7 text-[#555555]">
                {property.description}
              </p>
            </section>

            {/* amenities */}
            {amenities.length > 0 && (
              <section className="border-t border-[#D9D9D9] pt-6">
                <h2 className="text-lg font-bold">Amenities</h2>
                <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                  {amenities.map((a) => (
                    <li key={a} className="flex items-center gap-2.5 text-sm font-medium text-[#555555]">
                      <img src={AMENITY_ICON[a] ?? "/greengood.svg"} alt="" className="h-5 w-5 shrink-0 object-contain" />
                      {a}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* location */}
            <section className="border-t border-[#D9D9D9] pt-6">
              <h2 className="text-lg font-bold">Location</h2>
              <p className="mt-2 text-sm text-[#555555]">
                {property.address}, {property.city}, {property.state}
              </p>
              <a
                href={mapHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 rounded-md border border-[#2E2E2E] px-3.5 py-2 text-sm font-semibold hover:border-[#1E5A4F] hover:text-[#1E5A4F]"
              >
                <img src="/mapicon.svg" alt="" className="h-4 w-4" />
                View on Google Maps
              </a>
            </section>
          </div>

          {/* right column */}
          <aside className="space-y-6">
            <ContactCard property={property} ownerName={ownerName} />
            <InspectionRequest
              propertyId={property.id}
              ownerId={property.ownerId}
              status={property.status}
            />
            <div className="rounded-lg border border-[#D9D9D9] bg-[#F7F7F7] p-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#1E5A4F]">
                <img src="/why.svg" alt="" className="h-5 w-5 shrink-0" />
                Why rent direct on SpatialHunt?
              </h2>
              <ul className="mt-4 space-y-3">
                {[
                  "Chat directly with the landlord",
                  "Every listing is reviewed by our team",
                  "Landlord identity is checked",
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-sm font-medium text-[#555555]">
                    <img src="/greengood.svg" alt="" className="h-4 w-4 shrink-0" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
