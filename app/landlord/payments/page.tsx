"use client";

import { PageHeader, Surface } from "@/component/ui/Primitives";
import { PaymentStatusBadge } from "@/component/verification/StatusBadges";
import { LoadingState, EmptyState } from "@/component/shared/AppStates";
import { LoadError } from "@/component/shared/LoadError";
import { paymentService } from "@/lib/services/payment.service";
import { formatNaira } from "@/lib/property-display";
import { useLoad } from "@/lib/use-load";

const loadPayments = () => paymentService.getMine();

export default function LandlordPaymentsPage() {
  const { data, loading, error, reload } = useLoad(loadPayments);

  if (loading) return <LoadingState title="Loading payments" />;
  if (error) return <LoadError title="Couldn't load your payments" message={error} onRetry={reload} />;

  const escrows = data ?? [];

  return (
    <div>
      <PageHeader title="Payments" description="Escrow and release history for your properties." />

      {escrows.length === 0 ? (
        <EmptyState
          title="No payment activity"
          description="When a tenant pays for one of your listings, the transaction appears here."
        />
      ) : (
        <Surface className="overflow-x-auto p-0">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#EEEEEE] bg-white text-xs text-[#777777]">
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Funded</th>
              </tr>
            </thead>
            <tbody>
              {escrows.map((e) => (
                <tr key={e.id} className="border-b border-[#EEEEEE]">
                  <td className="px-4 py-3">{e.property?.title ?? "Property"}</td>
                  <td className="px-4 py-3">{formatNaira(e.amount)}</td>
                  <td className="px-4 py-3">
                    <PaymentStatusBadge status={e.status} />
                  </td>
                  <td className="px-4 py-3">
                    {e.fundedAt ? new Date(e.fundedAt).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}
    </div>
  );
}