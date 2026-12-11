import { AppShell } from "@/components/layout/AppShell";
import { BuilderInventoryClient } from "@/components/inventory/BuilderInventoryClient";
import { requireBuilderPage } from "@/lib/auth/guards";
import { getBuilderDashboardData } from "@/lib/inventory/queries";

export const dynamic = "force-dynamic";

export default async function BuilderInventoryPage() {
  const user = await requireBuilderPage();
  const data = await getBuilderDashboardData();

  return (
    <AppShell
      user={user}
      title="Unit Inventory Workspace"
      subtitle="Click any unit to update BHK configuration, carpet area, INR pricing, or status"
    >
      <BuilderInventoryClient projects={data.projects} />
    </AppShell>
  );
}
