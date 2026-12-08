/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Surface, Button } from "@/component/ui/Primitives";
import {
  PropertyStatusBadge,
  VerificationStatusBadge,
  InspectionStatusBadge,
} from "@/component/verification/StatusBadges";
import { LoadingState } from "@/component/shared/AppStates";
import { propertyService } from "@/lib/services/property.service";
import { verificationService } from "@/lib/services/verification.service";
import { inspectionService } from "@/lib/services/inspection.service";
import { apiFetch } from "@/lib/services/http";
import { useAuthSession } from "@/lib/use-auth-session";
import { formatNaira, formatPeriod } from "@/lib/property-display";
import type { Booking, NotificationItem, Property, Role, Verification } from "@/lib/types";

type MeResponse = { createdAt?: string; user?: { createdAt?: string } };
type VerificationRow = Verification & { property?: { title?: string } | null };

const OTHER_HOME: Record<Role, { href: string; label: string }> = {
  ADMIN: { href: "/admin/verifications", label: "Go to the admin area" },
  TENANT: { href: "/dashboard/tenant", label: "Go to your tenant dashboard" },
  HUNTER: { href: "/hunter/dashboard", label: "Go to your hunter dashboard" },
  LANDLORD: { href: "/landlord/dashboard", label: "Go to your dashboard" },
};

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-NG", { dateStyle: "medium" });
}

function StatTile({ label, value, href }: { label: string; value: string | number; href: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center rounded-lg border border-[#EEEEEE] bg-white p-3 text-center transition hover:border-[#1E5A4F]"
    >
      <span className="text-xl font-bold text-[#2E2E2E]">{value}</span>
      <span className="mt-0.5 text-xs leading-tight text-[#777777]">{label}</span>
    </Link>
  );
}

function QuickAction({ icon, label, href }: { icon: string; label: string; href: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-2 rounded-lg border border-[#EEEEEE] bg-white p-3 text-center transition hover:border-[#1E5A4F] hover:bg-[#F1F7F5]"
    >
      <span className="text-2xl" aria-hidden>{icon}</span>
      <span className="text-xs font-medium text-[#2E2E2E]">{label}</span>
    </Link>
  );
}

function CouldntLoad({ what }: { what: string }) {
  return <p className="text-sm text-[#C99A20]">Couldn&apos;t load {what}.</p>;
}

export default function LandlordDashboardPage() {
  const session = useAuthSession();
  const isLandlord = session?.role === "LANDLORD";

  const [loading, setLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);

  // null means "this one failed to load" (never filled with fake data)
  const [listings, setListings] = useState<Property[] | null>(null);
  const [verifications, setVerifications] = useState<VerificationRow[] | null>(null);
  const [inspections, setInspections] = useState<Booking[] | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[] | null>(null);
  const [memberSince, setMemberSince] = useState<string | null>(null);

  useEffect(() => {
    if (!isLandlord) return;
    let cancelled = false;
    setLoading(true);

    (async () => {
      const [mine, vers, insp, notes, me] = await Promise.allSettled([
        propertyService.getMine(),
        verificationService.getMine(),
        inspectionService.getLandlord(),
        apiFetch<NotificationItem[]>("/api/notifications", {}, true),
        apiFetch<MeResponse>("/api/users/me", {}, true),
      ]);
      if (cancelled) return;

      setListings(mine.status === "fulfilled" && Array.isArray(mine.value) ? mine.value : null);
      setVerifications(
        vers.status === "fulfilled" && Array.isArray(vers.value)
          ? (vers.value as VerificationRow[])
          : null,
      );
      setInspections(insp.status === "fulfilled" && Array.isArray(insp.value) ? insp.value : null);
      setNotifications(
        notes.status === "fulfilled" && Array.isArray(notes.value) ? notes.value : null,
      );

      let since: string | null = null;
      if (me.status === "fulfilled") {
        const raw = me.value?.user?.createdAt ?? me.value?.createdAt;
        if (raw && !Number.isNaN(new Date(raw).getTime())) {
          since = new Date(raw).toLocaleDateString("en-NG", { dateStyle: "long" });
        }
      }
      setMemberSince(since);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [isLandlord, reloadCount]);

  if (!session) return <LoadingState title="Loading dashboard" />;

  if (!isLandlord) {
    const other = OTHER_HOME[session.role];
    return (
      <Surface className="max-w-xl">
        <p className="font-semibold text-[#2E2E2E]">This page is for landlord accounts</p>
        <p className="mt-1 text-sm text-[#777777]">
          You&apos;re signed in as a {session.role.toLowerCase()} ({session.email}).
        </p>
        <Link href={other.href}>
          <Button variant="primary" className="mt-4">{other.label}</Button>
        </Link>
      </Surface>
    );
  }

  if (loading) return <LoadingState title="Loading dashboard" />;

  // ── derived values ────────────────────────────────────────────────────────
  const firstName = session.fullName?.split(" ")[0] ?? "Landlord";
  const myListings = listings ?? [];
  const vers = verifications ?? [];

  const live = myListings.filter((p) => p.status === "VERIFIED").length;
  const inReview = myListings.filter((p) => p.status === "PENDING_VERIFICATION").length;

  const upcoming = (inspections ?? [])
    .filter((b) => b.status === "REQUESTED" || b.status === "CONFIRMED" || b.status === "RESCHEDULED")
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 5);

  const unread = (notifications ?? []).filter((n) => !n.isRead).length;
  const recent = [...(notifications ?? [])]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const idChecks = vers.filter((v) => v.type === "LANDLORD_ID");
  const identityApproved = idChecks.some((v) => v.status === "APPROVED");
  const identityPending = idChecks.some((v) => v.status === "PENDING");
  const identityRejected = idChecks
    .filter((v) => v.status === "REJECTED")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

  const trustLabel =
    verifications === null
      ? "Unavailable"
      : identityApproved
        ? "Identity verified"
        : identityPending
          ? "Identity under review"
          : identityRejected
            ? "More information needed"
            : "Not verified";

  const anyFailed =
    listings === null || verifications === null || inspections === null || notifications === null;

  const dash = (failed: boolean, value: number) => (failed ? "—" : value);

  return (
    <div className="space-y-6">
      {anyFailed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0D9A8] bg-[#FFF6D9] px-4 py-3 text-sm text-[#C99A20]">
          <span>
            <strong>Some information couldn&apos;t be loaded.</strong> What you see is real, but
            incomplete.
          </span>
          <Button variant="secondary" onClick={() => setReloadCount((n) => n + 1)}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* ── LEFT ─────────────────────────────────────────────────────────── */}
        <div className="space-y-5">
          <div className="rounded-lg border border-[#EEEEEE] bg-[#FAFAF8] px-4 py-4 sm:px-5">
            <p className="text-sm text-[#777777]">Here&apos;s what&apos;s happening with your account</p>
            <h1 className="mt-0.5 text-lg font-bold text-[#2E2E2E]">Welcome back, {firstName}!</h1>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5 sm:gap-3">
              <StatTile label="Listings" value={dash(listings === null, myListings.length)} href="/landlord/listings" />
              <StatTile label="Live" value={dash(listings === null, live)} href="/landlord/listings" />
              <StatTile label="In review" value={dash(listings === null, inReview)} href="/landlord/listings" />
              <StatTile label="Inspections" value={dash(inspections === null, upcoming.length)} href="/landlord/inspections" />
              <StatTile label="Unread updates" value={dash(notifications === null, unread)} href="/landlord/notifications" />
            </div>
          </div>

          {/* my listings */}
          <Surface>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-[#2E2E2E]">My Listings</h2>
              <Link
                href="/landlord/listings/new"
                className="rounded-[5px] bg-[#F4B942] px-3 py-1.5 text-sm font-semibold text-[#1E5A4F] hover:brightness-95"
              >
                + New Listing
              </Link>
            </div>

            {listings === null ? (
              <CouldntLoad what="your listings" />
            ) : myListings.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#777777]">
                No listings yet.{" "}
                <Link href="/landlord/listings/new" className="text-[#1E5A4F] underline">
                  Create your first
                </Link>
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#EEEEEE] text-xs text-[#777777]">
                        <th className="pb-2 pr-3 font-medium">Property</th>
                        <th className="pb-2 pr-3 font-medium">Price</th>
                        <th className="pb-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myListings.slice(0, 5).map((p) => (
                        <tr key={p.id} className="border-b border-[#EEEEEE] last:border-0">
                          <td className="py-3 pr-3">
                            <p className="font-medium text-[#2E2E2E]">{p.title}</p>
                            <p className="text-xs text-[#777777]">{p.city}, {p.state}</p>
                          </td>
                          <td className="py-3 pr-3 text-[#2E2E2E]">
                            {formatNaira(p.price)}
                            <span className="text-xs text-[#999999]">{formatPeriod(p.pricePeriod)}</span>
                          </td>
                          <td className="py-3"><PropertyStatusBadge status={p.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Link href="/landlord/listings" className="mt-3 inline-block text-sm font-medium text-[#1E5A4F] hover:underline">
                  View all listings →
                </Link>
              </>
            )}
          </Surface>

          {/* upcoming inspections */}
          <Surface>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-[#2E2E2E]">Upcoming Inspections</h2>
              <Link href="/landlord/inspections" className="text-sm font-medium text-[#1E5A4F] hover:underline">
                Manage →
              </Link>
            </div>
            {inspections === null ? (
              <CouldntLoad what="inspections" />
            ) : upcoming.length === 0 ? (
              <p className="text-sm text-[#777777]">No inspections scheduled.</p>
            ) : (
              <ul className="space-y-2.5">
                {upcoming.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 rounded-md bg-white px-3 py-2 text-sm">
                    <div>
                      <p className="font-medium text-[#2E2E2E]">{b.property?.title ?? "Property"}</p>
                      <p className="text-xs text-[#777777]">
                        {new Date(b.scheduledAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </div>
                    <InspectionStatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            )}
          </Surface>
        </div>

        {/* ── RIGHT ────────────────────────────────────────────────────────── */}
        <div className="space-y-5">
          <Surface>
            <p className="mb-3 font-semibold text-[#2E2E2E]">Account Overview</p>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[#777777]">Account Status</span>
                <span
                  className={`rounded-[5px] px-2.5 py-1 text-xs font-semibold ${
                    identityApproved ? "bg-[#DDF2E4] text-[#117E25]" : "bg-[#FFF6D9] text-[#C99A20]"
                  }`}
                >
                  {identityApproved ? "Verified" : "Unverified"}
                </span>
              </div>
              {memberSince && (
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[#777777]">Member Since</span>
                  <span className="text-[#2E2E2E]">{memberSince}</span>
                </div>
              )}
              <div className="flex items-start justify-between gap-2">
                <span className="text-[#777777]">Email</span>
                <span className="max-w-35 truncate text-[#2E2E2E]">{session.email}</span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[#777777]">Trust Status</span>
                <span className="flex items-center gap-1.5 text-[#2E2E2E]">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${identityApproved ? "bg-[#117E25]" : "bg-[#C58D16]"}`}
                  />
                  {trustLabel}
                </span>
              </div>
            </div>
            <Link
              href="/landlord/profile"
              className="mt-4 flex items-center justify-center rounded-md border border-[#DDDDDD] py-2 text-sm font-medium text-[#444444] transition hover:border-[#1E5A4F] hover:text-[#1E5A4F]"
            >
              Edit Profile
            </Link>
          </Surface>

          {/* verification */}
          {verifications !== null && !identityApproved && (
            <div className="rounded-lg border border-[#F0D9A8] bg-[#FFF6D9] p-4">
              {identityPending ? (
                <>
                  <p className="text-sm font-semibold text-[#C99A20]">Identity check under review</p>
                  <p className="mt-1 text-sm text-[#777777]">
                    We&apos;ll notify you as soon as there is an update.
                  </p>
                </>
              ) : identityRejected ? (
                <>
                  <p className="text-sm font-semibold text-[#C99A20]">We need more information</p>
                  <p className="mt-1 text-sm text-[#555555]">
                    {identityRejected.reviewNotes ?? "Please resubmit your identity details."}
                  </p>
                  <Link href="/landlord/verification/resubmit">
                    <Button variant="amber" className="mt-3 w-full text-sm">Resubmit</Button>
                  </Link>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-[#C99A20]">Complete Verification</p>
                  <p className="mt-1 text-sm text-[#777777]">
                    Verify your identity to submit listings and earn the Verified badge.
                  </p>
                  <Link href="/landlord/verification">
                    <Button variant="amber" className="mt-3 w-full text-sm">Start Verification</Button>
                  </Link>
                </>
              )}
            </div>
          )}

          <Surface>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-[#2E2E2E]">Verification Status</h2>
              <Link href="/landlord/verification/status" className="text-sm font-medium text-[#1E5A4F] hover:underline">
                Manage →
              </Link>
            </div>
            {verifications === null ? (
              <CouldntLoad what="verification status" />
            ) : vers.length === 0 ? (
              <p className="text-sm text-[#777777]">Nothing submitted yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {vers.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-2 rounded-md bg-white px-3 py-2 text-sm">
                    <span className="min-w-0 truncate text-[#2E2E2E]">
                      {v.type === "LANDLORD_ID"
                        ? "Identity"
                        : `Listing: ${v.property?.title ?? "Property"}`}
                    </span>
                    <VerificationStatusBadge status={v.status} />
                  </li>
                ))}
              </ul>
            )}
          </Surface>

          {/* recent activity (real notifications) */}
          <Surface>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-[#2E2E2E]">Recent Activity</h2>
              <Link href="/landlord/notifications" className="text-sm font-medium text-[#1E5A4F] hover:underline">
                View all
              </Link>
            </div>
            {notifications === null ? (
              <CouldntLoad what="your updates" />
            ) : recent.length === 0 ? (
              <p className="text-sm text-[#777777]">
                Updates about your listings and verification will appear here.
              </p>
            ) : (
              <ul>
                {recent.map((n) => (
                  <li key={n.id} className="flex items-start gap-3 border-b border-[#F0F0F0] py-2.5 last:border-0">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? "bg-[#DDDDDD]" : "bg-[#1E5A4F]"}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[#2E2E2E]">{n.message}</p>
                      <p className="text-xs text-[#999999]">{timeAgo(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Surface>

          <Surface>
            <p className="mb-3 font-semibold text-[#2E2E2E]">Quick Actions</p>
            <div className="grid grid-cols-2 gap-2">
              <QuickAction icon="➕" label="Add listing" href="/landlord/listings/new" />
              <QuickAction icon="🔍" label="Inspections" href="/landlord/inspections" />
              <QuickAction icon="💬" label="Messages" href="/landlord/messages" />
              <QuickAction icon="✅" label="Verification" href="/landlord/verification/status" />
            </div>
          </Surface>
        </div>
      </div>
    </div>
  );
}