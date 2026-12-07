import type { ReactNode } from "react";
import { RoleGuard } from "@/component/layout/RoleGuard";
import { TenantSummaryProvider } from "@/component/tenant-dashboard/TenantSummary";

// Every page under /dashboard/tenant is for signed-in tenant accounts only,
// and shares one set of numbers (badges, stats) that stays loaded between pages.
export default function TenantAreaLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard roles={["TENANT"]}>
      <TenantSummaryProvider>{children}</TenantSummaryProvider>
    </RoleGuard>
  );
}