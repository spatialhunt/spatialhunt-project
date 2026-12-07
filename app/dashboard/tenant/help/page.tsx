import Link from "next/link";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { PageHeader, Surface } from "@/component/ui/Primitives";
import { CONTACT_EMAIL } from "@/lib/site-config";

const helpLinks = [
  {
    title: "How SpatialHunt works",
    description: "Learn how listings are verified and how you connect directly with landlords.",
    href: "/how-it-works",
  },
  {
    title: "Browse help articles",
    description: "Guides for tenants on searching, messaging and renting safely.",
    href: "/resources",
  },
  {
    title: "Contact support",
    description: `Email ${CONTACT_EMAIL} and we'll get back to you.`,
    href: `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("SpatialHunt support")}`,
  },
  {
    title: "Report a problem",
    description: "Flag a listing that looks wrong, or a safety concern, for our team to review.",
    href: `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Report a problem")}`,
  },
];

export default function HelpPage() {
  return (
    <TenantDashboardLayout>
      <PageHeader
        title="Help & Support"
        description="Answers and resources for your tenant journey."
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {helpLinks.map((link) => {
          const card = (
            <Surface className="h-full !bg-white transition hover:border-[#1E5A4F]/40">
              <h2 className="text-base font-bold text-[#2E2E2E]">{link.title}</h2>
              <p className="mt-1 text-sm text-[#777777]">{link.description}</p>
              <span className="mt-3 inline-block text-sm font-semibold text-[#1E5A4F]">Open →</span>
            </Surface>
          );
          return link.href.startsWith("mailto:") ? (
            <a key={link.title} href={link.href}>
              {card}
            </a>
          ) : (
            <Link key={link.title} href={link.href}>
              {card}
            </Link>
          );
        })}
      </div>

      <Surface className="mt-6">
        <h2 className="text-base font-bold text-[#2E2E2E]">Staying safe</h2>
        <ul className="mt-3 space-y-2 text-sm text-[#777777]">
          <li>• Inspect a property in person before you pay anyone.</li>
          <li>• Keep your conversations inside SpatialHunt until you trust the landlord.</li>
          <li>• Look for the Verified badge on listings and landlords.</li>
          <li>• Report anything that looks wrong using the link above.</li>
        </ul>
      </Surface>
    </TenantDashboardLayout>
  );
}