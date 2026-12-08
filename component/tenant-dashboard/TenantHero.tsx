"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearSession } from "@/lib/auth-client";
import { useAuthSession } from "@/lib/use-auth-session";
import { useTenantSummary } from "@/component/tenant-dashboard/TenantSummary";

function Badge({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#F4B942] px-1 text-center text-[11px] font-bold leading-[18px] text-[#1E5A4F]">
      {n > 99 ? "99+" : n}
    </span>
  );
}

export default function TenantHero() {
  const router = useRouter();
  const session = useAuthSession();
  const { summary } = useTenantSummary();

  const name = session?.fullName?.trim() || session?.email || "";
  const firstName = name.split(/\s+/)[0] || "Tenant";
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "T";

  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const term = search.trim();
    router.push(term ? `/properties?location=${encodeURIComponent(term)}` : "/properties");
  }

  function logout() {
    setMenuOpen(false);
    clearSession();
    router.push("/");
  }

  const iconButton =
    "relative flex h-10 w-10 items-center justify-center rounded-full transition duration-200 hover:bg-[#F7F7F7] active:scale-95";

  return (
    <header className="relative z-30 w-full border-b border-[#EAEAEA] bg-white">
      <div className="mx-auto flex min-h-[72px] w-full items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:gap-5 lg:px-8 xl:px-10">
        {/* Logo: back to the public site */}
        <Link href="/" className="flex shrink-0 items-center gap-1" title="Back to the SpatialHunt website">
          <Image
            src="/SH-LOGO.svg"
            alt="SpatialHunt"
            width={130}
            height={45}
            priority
            className="h-auto w-[75px] sm:w-[100px] lg:w-[120px]"
          />
          <span className="hidden font-manrope text-base font-bold sm:block">
            <span className="text-[#F4B942]">SPATIAL</span>
            <span className="text-[#1E5A4F]">HUNT</span>
          </span>
        </Link>

        {/* Search */}
        <div className="flex min-w-0 flex-1 justify-center">
          <form
            onSubmit={handleSearch}
            role="search"
            className="flex h-11 w-full min-w-0 max-w-130 items-center rounded-md border border-[#E5E5E5] bg-white px-3 shadow-sm transition duration-200 focus-within:border-[#1E5A4F] focus-within:shadow-md"
          >
            <Image src="/akar-icons_search.svg" alt="" width={16} height={16} className="mr-2 h-4 w-4 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search properties by area"
              placeholder="Search by area, e.g. Lekki"
              className="min-w-0 flex-1 border-none bg-transparent text-sm text-[#2E2E2E] outline-none placeholder:text-[#8A8A8A]"
            />
            <button
              type="submit"
              className="ml-2 shrink-0 rounded-md bg-[#1E5A4F] px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-[#17483F]"
            >
              Search
            </button>
          </form>
        </div>

        {/* Right side */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2 md:gap-3">
          <Link href="/dashboard/tenant/messages" aria-label="Messages" className={iconButton}>
            <Image src="/tenantmessage.svg" alt="" width={24} height={24} className="h-6 w-6" />
            <Badge n={summary?.unreadMessages ?? 0} />
          </Link>

          <Link href="/dashboard/tenant/notifications" aria-label="Notifications" className={iconButton}>
            <Image src="/notification.svg" alt="" width={24} height={24} className="h-6 w-6" />
            <Badge n={summary?.unreadNotifications ?? 0} />
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex items-center gap-2 rounded-lg py-1 transition duration-200 hover:opacity-80"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1E5A4F] text-sm font-bold text-white">
                {initials}
              </span>
              <span className="hidden flex-col items-start lg:flex">
                <span className="max-w-[140px] truncate text-sm font-semibold text-[#2E2E2E]">{firstName}</span>
                <span className="text-xs font-medium text-[#1E5A4F]">Tenant</span>
              </span>
              <Image
                src="/dropdown.svg"
                alt=""
                width={12}
                height={12}
                className={`hidden h-[10px] w-[10px] transition-transform duration-200 lg:block ${menuOpen ? "rotate-180" : ""}`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 rounded-xl border border-[#EEEEEE] bg-white py-2 shadow-lg"
              >
                <div className="border-b border-[#F5F5F5] px-4 py-3">
                  <p className="truncate text-sm font-bold text-[#2E2E2E]">{name || "My account"}</p>
                  {session?.email && <p className="truncate text-xs text-[#777777]">{session.email}</p>}
                </div>
                <Link
                  href="/dashboard/tenant/profile"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2.5 text-sm font-semibold text-[#1E5A4F] transition hover:bg-[#F1F7F5]"
                >
                  My profile
                </Link>
                <Link
                  href="/"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2.5 text-sm font-semibold text-[#1E5A4F] transition hover:bg-[#F1F7F5]"
                >
                  Back to website
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={logout}
                  className="block w-full px-4 py-2.5 text-left text-sm font-semibold text-[#B42318] transition hover:bg-[#FBEAE9]"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}