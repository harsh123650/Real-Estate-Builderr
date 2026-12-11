import { AppShell } from "@/components/layout/AppShell";
import { BuilderTowersClient } from "@/components/projects/BuilderTowersClient";
import { requireBuilderPage } from "@/lib/auth/guards";
import { getBuilderDashboardData } from "@/lib/inventory/queries";

export const dynamic = "force-dynamic";

export default async function BuilderTowersPage() {
  const user = await requireBuilderPage();
  const data = await getBuilderDashboardData();

  return (
    <AppShell
      user={user}
      title="Manage Towers"
      subtitle="Configure towers and generate unit inventory across your projects"
    >
      <BuilderTowersClient projects={data.projects} />
    </AppShell>
  );
}
