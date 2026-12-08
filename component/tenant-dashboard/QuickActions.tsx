import Image from "next/image";
import Link from "next/link";

const actions = [
  { label: "Find a home", href: "/properties", icon: "/home.svg" },
  { label: "Saved properties", href: "/dashboard/tenant/saved-properties", icon: "/savedproperties2.svg" },
  { label: "Messages", href: "/dashboard/tenant/messages", icon: "/enquiries.svg" },
  { label: "Help & support", href: "/dashboard/tenant/help", icon: "/help2.svg" },
];

export default function QuickActions() {
  return (
    <section className="rounded-[8px] border border-[#EEEEEE] bg-[#FAFAF8] p-4">
      <h2 className="text-base font-bold text-[#2E2E2E]">Quick actions</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {actions.map((a) => (
          <Link
            key={a.label}
            href={a.href}
            className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-[8px] border border-[#EEEEEE] bg-white px-2 py-3 text-center transition hover:border-[#1E5A4F]"
          >
            <Image src={a.icon} alt="" width={24} height={24} className="h-6 w-6" />
            <span className="text-sm font-medium leading-4 text-[#2E2E2E]">{a.label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}