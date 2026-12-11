import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { requireBuilderPage } from "@/lib/auth/guards";
import { getBuilderDashboardData } from "@/lib/inventory/queries";

export const dynamic = "force-dynamic";

export default async function BuilderDashboardPage() {
  const user = await requireBuilderPage();
  const dashboardData = await getBuilderDashboardData();

  return (
    <AppShell
      user={user}
      title="Builder Dashboard"
      subtitle="Portfolio inventory overview, tower availability, and active buyer holds"
      actions={
        <Link
          href="/builder/projects?new=1"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          New Project
        </Link>
      }
    >
      <DashboardStats data={dashboardData} />
    </AppShell>
  );
}
