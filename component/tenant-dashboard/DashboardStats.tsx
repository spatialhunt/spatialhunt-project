"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuthSession } from "@/lib/use-auth-session";
import { useTenantSummary } from "@/component/tenant-dashboard/TenantSummary";

export default function DashboardStats() {
  const session = useAuthSession();
  const { summary } = useTenantSummary();

  const firstName = session?.fullName?.trim().split(/\s+/)[0] || "there";
  const show = (n: number | null | undefined) => (n === null || n === undefined ? "—" : n);

  const stats = [
    {
      label: "Saved properties",
      value: show(summary?.savedProperties),
      icon: "/savedproperties2.svg",
      href: "/dashboard/tenant/saved-properties",
    },
    {
      label: "Enquiries",
      value: show(summary?.enquiries),
      icon: "/enquiries.svg",
      href: "/dashboard/tenant/enquiries",
    },
    {
      label: "Upcoming inspections",
      value: show(summary?.upcomingInspections),
      icon: "/akar-icons_schedule.svg",
      href: "/dashboard/tenant/inspections",
    },
    {
      label: "Unread messages",
      value: show(summary?.unreadMessages),
      icon: "/message2.svg",
      href: "/dashboard/tenant/messages",
    },
  ];

  return (
    <section className="rounded-[8px] border border-[#EEEEEE] bg-[#FAFAF8] px-4 py-4 sm:px-5">
      <h1 className="text-lg font-bold text-[#2E2E2E] sm:text-xl">Welcome back, {firstName}!</h1>
      <p className="mt-1 text-sm text-[#555555]">Here&apos;s what&apos;s happening with your account.</p>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="flex items-center gap-3 rounded-[8px] border border-[#EEEEEE] bg-white px-3 py-3 transition hover:border-[#1E5A4F]"
          >
            <Image src={s.icon} alt="" width={28} height={28} className="h-7 w-7 shrink-0" />
            <span className="min-w-0">
              <span className="block text-xl font-bold leading-6 text-[#2E2E2E]">{s.value}</span>
              <span className="block text-xs leading-4 text-[#777777]">{s.label}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}