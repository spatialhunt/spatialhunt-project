import TenantDashboardLayout from "@/component/layout/TenantDashboardLayout";
import AccountOverview from "@/component/tenant-dashboard/AccountOverview";
import DashboardStats from "@/component/tenant-dashboard/DashboardStats";
import MyEnquiry from "@/component/tenant-dashboard/MyEnquiry";
import QuickActions from "@/component/tenant-dashboard/QuickActions";
import Recommended from "@/component/tenant-dashboard/Recommended";
import RecentActivity from "@/component/tenant-dashboard/RecentActivity";

export default function TenantDashboardPage() {
  return (
    <TenantDashboardLayout>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-5">
          <DashboardStats />
          <Recommended />
          <MyEnquiry />
        </div>
        <div className="flex flex-col gap-4">
          <AccountOverview />
          <RecentActivity />
          <QuickActions />
        </div>
      </div>
    </TenantDashboardLayout>
  );
}