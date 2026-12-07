"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession } from "@/lib/auth-client";
import { useTenantSummary } from "@/component/tenant-dashboard/TenantSummary";

// `later: true` hides an item until its page is built. To see everything while developing,
// set NEXT_PUBLIC_SHOW_UNFINISHED=true in .env.local.
type Item = {
  name: string;
  href: string;
  icon: string;
  later?: boolean;
  badge?: "messages" | "notifications";
};

const SHOW_UNFINISHED = process.env.NEXT_PUBLIC_SHOW_UNFINISHED === "true";

const sidebarItems: Item[] = [
  { name: "Dashboard", href: "/dashboard/tenant", icon: "/dashboardlogo.svg" },
  { name: "Saved Properties", href: "/dashboard/tenant/saved-properties", icon: "/savedproperties.svg" },
  { name: "Saved Searches", href: "/dashboard/tenant/saved-searches", icon: "/searchicon.svg", later: true },
  { name: "My Enquiries", href: "/dashboard/tenant/enquiries", icon: "/myenquiries.svg" },
  { name: "Inspections", href: "/dashboard/tenant/inspections", icon: "/akar-icons_schedule.svg" },
  { name: "Applications", href: "/dashboard/tenant/applications", icon: "/application.svg", later: true },
  { name: "Messages", href: "/dashboard/tenant/messages", icon: "/myenquiries.svg", badge: "messages" },
  { name: "Rent Payments", href: "/dashboard/tenant/payments", icon: "/payment.svg", later: true },
  { name: "Notifications", href: "/dashboard/tenant/notifications", icon: "/notification.svg", badge: "notifications" },
  { name: "My Documents", href: "/dashboard/tenant/documents", icon: "/document.svg", later: true },
  { name: "Profile Settings", href: "/dashboard/tenant/profile", icon: "/settings.svg" },
  { name: "Help & Support", href: "/dashboard/tenant/help", icon: "/help.svg" },
];

export default function TenantSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { summary } = useTenantSummary();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const visible = sidebarItems.filter((item) => SHOW_UNFINISHED || !item.later);

  // Highlight only the most specific match, so "Dashboard" isn't lit up on every page.
  const activeHref = visible
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const count = (badge?: Item["badge"]): number => {
    if (!summary || !badge) return 0;
    return (badge === "messages" ? summary.unreadMessages : summary.unreadNotifications) ?? 0;
  };

  function logout() {
    closeMobileMenu();
    clearSession();
    router.push("/");
  }

  return (
    <>
      {/* Mobile menu button */}
      <div className="mb-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-expanded={mobileMenuOpen}
          className="flex w-full items-center justify-between rounded-lg bg-[#1E5A4F] px-5 py-4 text-white transition-all duration-200 hover:bg-[#17483F]"
        >
          <span className="text-base font-bold">Tenant Dashboard</span>
          <span className="text-2xl leading-none">{mobileMenuOpen ? "✕" : "☰"}</span>
        </button>
      </div>

      <aside
        className={`w-full overflow-hidden rounded-[8px] bg-[#1E5A4F] transition-all duration-300 md:w-[220px] md:min-w-[220px] lg:w-[230px] lg:min-w-[230px] ${
          mobileMenuOpen
            ? "max-h-[1200px] opacity-100"
            : "max-h-0 opacity-0 lg:max-h-none lg:opacity-100"
        }`}
      >
        <div className="flex min-h-full flex-col px-3 py-4 md:px-4 md:py-5 lg:min-h-[680px]">
          <nav className="flex flex-col gap-1" aria-label="Tenant dashboard">
            {visible.map((item) => {
              const isActive = item.href === activeHref;
              const n = count(item.badge);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={closeMobileMenu}
                  aria-current={isActive ? "page" : undefined}
                  className={`group flex items-center gap-3 rounded-[6px] px-3 py-3 transition-all duration-200 ${
                    isActive ? "bg-[#117E2540]" : "hover:bg-[#117E2540]"
                  }`}
                >
                  <Image
                    src={item.icon}
                    alt=""
                    width={22}
                    height={22}
                    className="h-[22px] w-[22px] shrink-0 transition-transform duration-200 group-hover:scale-105"
                  />
                  <span
                    className={`flex-1 whitespace-nowrap text-[15px] font-medium transition-colors ${
                      isActive ? "text-white" : "text-[#D8E4E1]"
                    }`}
                  >
                    {item.name}
                  </span>
                  {n > 0 && (
                    <span className="min-w-5 shrink-0 rounded-full bg-[#F4B942] px-1.5 text-center text-xs font-bold leading-5 text-[#1E5A4F]">
                      {n > 99 ? "99+" : n}
                    </span>
                  )}
                </Link>
              );
            })}

            <button
              type="button"
              onClick={logout}
              className="group flex items-center gap-3 rounded-[6px] px-3 py-3 text-left transition-all duration-200 hover:bg-[#117E2540]"
            >
              <Image src="/logout.svg" alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0" />
              <span className="whitespace-nowrap text-[15px] font-medium text-[#D8E4E1]">Log Out</span>
            </button>
          </nav>

          <div className="flex-1" />

          {/* Trust card */}
          <div className="mt-6 rounded-[8px] bg-[#1B6345] px-4 py-5 md:px-5">
            <div className="mb-4 flex w-full items-center justify-center">
              <Image src="/gicon.svg" alt="" width={30} height={30} className="h-[30px] w-[30px]" />
            </div>
            <h3 className="text-center text-[17px] font-semibold leading-[23px] text-white">
              Verified listings.
              <br />
              Direct to landlord.
            </h3>
            <p className="mt-3 text-center text-sm leading-5 text-[#C9D8D4]">
              Every listing is reviewed by our team, and every landlord&apos;s identity is checked.
            </p>
            <Link
              href="/how-it-works"
              onClick={closeMobileMenu}
              className="mt-5 flex h-10 w-full items-center justify-center rounded-[5px] bg-[#F4B942] text-sm font-semibold text-[#1E5A4F] transition-all duration-200 hover:brightness-95"
            >
              How it works
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}