/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

const CONTACT_EMAIL = "hello@spatialhunt.com"; // confirm this mailbox exists before launch

const quickLinks = [
  { label: "Properties",   href: "/properties" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "About Us",     href: "/about" },
  { label: "Resources",    href: "/resources" },
];

const forLandlords = [
  { label: "List Your Property", href: "/list-property" },
  { label: "Landlord Sign up",   href: "/signup/landlord" },
];

const social = [
  { src: "/instagram.svg", href: "https://www.instagram.com/thespatialhunt", alt: "Instagram" },
  { src: "/tiktok.svg",    href: "https://www.tiktok.com/@spatialhunt",      alt: "TikTok" },
  { src: "/x.svg",         href: "https://x.com/thespatialhunt",             alt: "X" },
];

export default function Footer() {
  return (
    <footer className="bg-[#1E5A4F] text-white">
      <div className="mx-auto w-full max-w-350 px-5 py-12 md:px-10 lg:px-16 xl:px-20">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 xl:gap-12">

          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-1">
              <img src="/SH-LOGO.svg" alt="SpatialHunt" width={46} height={56} className="h-14 w-auto" />
              <span className="font-manrope text-lg font-extrabold">
                <span className="text-[#F4B940]">SPATIAL</span>HUNT
              </span>
            </Link>
            <p className="mt-4 text-sm leading-7 text-white/70">
              Verified, Direct-to-Landlord Property Marketplace. Built for a
              safer &amp; smarter way to rent in Nigeria.
            </p>
            <div className="mt-5 flex gap-3">
              {social.map((s) => (
                <a
                  key={s.alt}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.alt}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-[#F4B940]/30"
                >
                  <img src={s.src} alt="" width={18} height={18} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-white">Quick Links</h3>
            <ul className="flex flex-col gap-2.5">
              {quickLinks.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-white/70 transition hover:text-[#F4B940]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* For Landlords */}
          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-white">For Landlords</h3>
            <ul className="flex flex-col gap-2.5">
              {forLandlords.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-white/70 transition hover:text-[#F4B940]">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-white">Contact Us</h3>
            <ul className="flex flex-col gap-2.5">
              <li className="flex items-center gap-2.5 text-sm text-white/70">
                <img src="/mail.svg" alt="" width={16} height={16} className="shrink-0 opacity-80" />
                <a href={`mailto:${CONTACT_EMAIL}`} className="transition hover:text-[#F4B940]">
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-sm text-white/70">
                <img src="/icon location.svg" alt="" width={16} height={16} className="shrink-0 opacity-80" />
                Lagos, Nigeria
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-[#F4B942]/30">
        <div className="mx-auto flex w-full max-w-350 flex-col items-center gap-2 px-5 py-4 text-center text-xs text-white/50 md:flex-row md:justify-between md:text-left md:px-10 lg:px-16 xl:px-20">
          <span>© 2026 SpatialHunt. All rights reserved.</span>
          <span>Made with passion for a better renting experience in Nigeria &amp; Africa.</span>
        </div>
      </div>
    </footer>
  );
}