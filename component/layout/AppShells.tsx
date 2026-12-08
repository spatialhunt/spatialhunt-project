/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { clearSession } from "@/lib/auth-client";
import { useAuthSession } from "@/lib/use-auth-session";
import { ROLE_HOME } from "@/lib/role-routes";
import type { Role } from "@/lib/types";
import { UnauthorizedState } from "@/component/shared/AppStates";
import { Button } from "@/component/ui/Primitives";

// `later: true` hides an item from the menu until its page uses real data.
// Set NEXT_PUBLIC_SHOW_UNFINISHED=true in .env.local to see everything while developing.
type NavItem = { name: string; href: string; later?: boolean };

const SHOW_UNFINISHED = process.env.NEXT_PUBLIC_SHOW_UNFINISHED === "true";

function AppShell({
  title,
  nav,
  requiredRoles,
  children,
}: {
  title: string;
  nav: NavItem[];
  requiredRoles: Role[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAuthSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const loggingOut = useRef(false);

  useEffect(() => {
    // After an explicit logout we go to a clean /login, without a ?next= pointing back here
    if (!session && !loggingOut.current) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [session, pathname, router]);

  function logout() {
    loggingOut.current = true;
    clearSession();
    router.push("/login");
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[#777777]">
        Checking access…
      </div>
    );
  }

  if (!requiredRoles.includes(session.role)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <UnauthorizedState
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={() => router.push(ROLE_HOME[session.role])}>
                Go to my dashboard
              </Button>
              <Button variant="secondary" onClick={logout}>
                Log out
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const visibleNav = nav.filter((item) => SHOW_UNFINISHED || !item.later);

  // Highlight only the most specific match (so /portal/properties/bulk-upload doesn't light up two items)
  const activeHref = visibleNav
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-[#EAEAEA] bg-white">
        <div className="mx-auto flex max-w-350 items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            title="Back to the SpatialHunt homepage"
            className="flex items-center gap-2"
          >
            <img src="/SH-LOGO.svg" alt="SpatialHunt" className="h-10 w-auto" />
            <div>
              <p className="text-sm font-bold">
                <span className="text-[#F4B942]">SPATIAL</span>
                <span className="text-[#1E5A4F]">HUNT</span>
              </p>
              <p className="text-xs text-[#777777]">{title}</p>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <span className="hidden max-w-56 truncate text-sm text-[#777777] md:block">
              {session.fullName ?? session.email}
            </span>
            <button
              type="button"
              className="rounded-md bg-[#1E5A4F] px-3 py-2 text-sm font-semibold text-white lg:hidden"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
            >
              Menu
            </button>
            <button
              type="button"
              className="hidden text-sm font-medium text-[#777777] hover:text-[#1E5A4F] lg:block"
              onClick={logout}
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-350 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside
          className={`${mobileOpen ? "block" : "hidden"} self-start overflow-hidden rounded-[8px] bg-[#1E5A4F] lg:block`}
        >
          <nav className="flex flex-col gap-1 p-3">
            {visibleNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-[6px] px-3 py-3 text-sm font-medium transition-all ${
                  item.href === activeHref
                    ? "bg-[#117E2540] text-white"
                    : "text-[#D8E4E1] hover:bg-[#117E2540]"
                }`}
              >
                {item.name}
              </Link>
            ))}

            <div className="mt-2 border-t border-white/15 pt-2">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="block rounded-[6px] px-3 py-3 text-sm font-medium text-[#D8E4E1]/80 hover:bg-[#117E2540] hover:text-white"
              >
                ← Back to website
              </Link>
              <button
                type="button"
                className="block w-full rounded-[6px] px-3 py-3 text-left text-sm font-medium text-[#D8E4E1] hover:bg-[#117E2540] lg:hidden"
                onClick={logout}
              >
                Log out
              </button>
            </div>
          </nav>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

const landlordNav: NavItem[] = [
  { name: "Dashboard", href: "/landlord/dashboard" },
  { name: "Verification", href: "/landlord/verification" },
  { name: "My Listings", href: "/landlord/listings" },
  { name: "Inquiries", href: "/landlord/inquiries" },
  { name: "Inspections", href: "/landlord/inspections" },
  { name: "Messages", href: "/landlord/messages" },
  { name: "Analytics", href: "/landlord/analytics", later: true },
  { name: "Payments", href: "/landlord/payments", later: true },
  { name: "Billing", href: "/landlord/billing", later: true },
  { name: "Notifications", href: "/landlord/notifications" },
  { name: "Profile", href: "/landlord/profile" },
  { name: "Settings", href: "/landlord/settings" },
];

const adminNav: NavItem[] = [
  { name: "Dashboard", href: "/admin/dashboard" },
  { name: "Users", href: "/admin/users" },
  { name: "Properties", href: "/admin/properties" },
  { name: "Verifications", href: "/admin/verifications" },
  { name: "Disputes", href: "/admin/disputes", later: true },
  { name: "Transactions", href: "/admin/transactions", later: true },
  { name: "Reports", href: "/admin/reports", later: true },
  { name: "Audit logs", href: "/admin/audit-logs" },
  { name: "Settings", href: "/admin/settings" },
];

const portalNav: NavItem[] = [
  { name: "Dashboard", href: "/portal/dashboard" },
  { name: "Properties", href: "/portal/properties" },
  { name: "Bulk upload", href: "/portal/properties/bulk-upload" },
  { name: "Analytics", href: "/portal/analytics" },
  { name: "Team", href: "/portal/team" },
  { name: "Agreements", href: "/portal/agreements" },
  { name: "Settings", href: "/portal/settings" },
];

const hunterNav: NavItem[] = [
  { name: "Dashboard", href: "/hunter/dashboard" },
  { name: "My Leads", href: "/hunter/leads" },
  { name: "My Matches", href: "/hunter/matches" },
  { name: "Browse Listings", href: "/hunter/listings" },
  { name: "Earnings", href: "/hunter/earnings" },
  { name: "Tenants", href: "/hunter/tenants" },
  { name: "Messages", href: "/hunter/messages" },
  { name: "Notifications", href: "/hunter/notifications" },
  { name: "Profile", href: "/hunter/profile" },
  { name: "Settings", href: "/hunter/settings" },
];

export function LandlordLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Landlord" nav={landlordNav} requiredRoles={["LANDLORD"]}>
      {children}
    </AppShell>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Operations" nav={adminNav} requiredRoles={["ADMIN"]}>
      {children}
    </AppShell>
  );
}

// Still demo data, so admin-only until it's built for real
export function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Property Manager Portal" nav={portalNav} requiredRoles={["ADMIN"]}>
      {children}
    </AppShell>
  );
}

export function HunterLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell title="Hunter Portal" nav={hunterNav} requiredRoles={["HUNTER", "ADMIN"]}>
      {children}
    </AppShell>
  );
}