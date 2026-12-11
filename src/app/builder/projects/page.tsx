import { AppShell } from "@/components/layout/AppShell";
import { BuilderProjectsClient } from "@/components/projects/BuilderProjectsClient";
import { requireBuilderPage } from "@/lib/auth/guards";
import { listProjectsWithStats } from "@/lib/inventory/queries";

export const dynamic = "force-dynamic";

export default async function BuilderProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const user = await requireBuilderPage();
  const params = await searchParams;
  const projects = await listProjectsWithStats();

  return (
    <AppShell
      user={user}
      title="Projects"
      subtitle="Create developments, manage project metadata, and inspect inventory"
    >
      <BuilderProjectsClient
        initialProjects={projects}
        defaultOpenCreate={params.new === "1"}
      />
    </AppShell>
  );
}
