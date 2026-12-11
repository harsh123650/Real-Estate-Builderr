import { AppShell } from "@/components/layout/AppShell";
import { BuyerHoldsClient } from "@/components/inventory/BuyerHoldsClient";
import { requireBuyerPage } from "@/lib/auth/guards";
import { getBuyerHolds } from "@/lib/inventory/queries";

export const dynamic = "force-dynamic";

export default async function BuyerMyHoldsPage() {
  const user = await requireBuyerPage();
  const holds = await getBuyerHolds(user.userId);

  return (
    <AppShell
      user={user}
      title="My Holds"
      subtitle="Manage your active unit reservations and release holds at any time"
    >
      <BuyerHoldsClient initialHolds={holds} />
    </AppShell>
  );
}
