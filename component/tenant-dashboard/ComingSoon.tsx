import Link from "next/link";
import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import { Button, PageHeader, Surface } from "@/component/ui/Primitives";

/** An honest placeholder for a page that is not built yet, instead of showing demo data. */
export default function ComingSoon({
  title,
  description,
  note,
}: {
  title: string;
  description: string;
  note: string;
}) {
  return (
    <TenantDashboardLayout>
      <PageHeader title={title} description={description} />
      <Surface className="max-w-xl !bg-white">
        <p className="font-semibold text-[#2E2E2E]">Coming soon</p>
        <p className="mt-2 text-sm leading-6 text-[#555555]">{note}</p>
        <Link href="/dashboard/tenant">
          <Button variant="secondary" className="mt-4">
            Back to dashboard
          </Button>
        </Link>
      </Surface>
    </TenantDashboardLayout>
  );
}