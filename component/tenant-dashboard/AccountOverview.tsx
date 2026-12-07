"use client";

import Link from "next/link";
import { useAuthSession } from "@/lib/use-auth-session";
import { formatDate } from "@/lib/time";
import { useTenantSummary } from "@/component/tenant-dashboard/TenantSummary";

export default function AccountOverview() {
  const session = useAuthSession();
  const { summary } = useTenantSummary();

  const rows: { label: string; value: string }[] = [
    { label: "Email", value: session?.email ?? "—" },
    {
      label: "Member since",
      value: summary?.memberSince ? formatDate(summary.memberSince) : "—",
    },
    { label: "Phone", value: summary?.phone || "Not added yet" },
  ];

  return (
    <section className="rounded-[8px] border border-[#EEEEEE] bg-[#FAFAF8] p-4">
      <h2 className="text-base font-bold text-[#2E2E2E]">Account overview</h2>

      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#777777]">Account status</dt>
          <dd className="rounded-[5px] bg-[#DDF2E4] px-2.5 py-1 text-xs font-semibold text-[#117E25]">Active</dd>
        </div>
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3">
            <dt className="shrink-0 text-[#777777]">{row.label}</dt>
            <dd className="min-w-0 break-all text-right font-medium text-[#2E2E2E]">{row.value}</dd>
          </div>
        ))}
      </dl>

      <Link
        href="/dashboard/tenant/profile"
        className="mt-5 flex h-10 w-full items-center justify-center rounded-md border border-[#D9D9D9] bg-white text-sm font-medium text-[#2E2E2E] transition hover:border-[#1E5A4F] hover:text-[#1E5A4F]"
      >
        Edit profile
      </Link>
    </section>
  );
}