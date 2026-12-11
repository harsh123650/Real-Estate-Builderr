import { AppShell } from "@/components/layout/AppShell";
import { BuyerProjectsClient } from "@/components/projects/BuyerProjectsClient";
import { requireAuthenticatedPage } from "@/lib/auth/guards";
import { listDistinctCities, listProjectsWithStats } from "@/lib/inventory/queries";

export const dynamic = "force-dynamic";

export default async function BuyerProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const user = await requireAuthenticatedPage();
  const query = await searchParams;
  const [projects, cities] = await Promise.all([
    listProjectsWithStats(),
    listDistinctCities(),
  ]);

  return (
    <AppShell
      user={user}
      title="Browse Projects"
      subtitle="Explore verified residential developments and inspect real-time unit availability"
    >
      <BuyerProjectsClient
        initialProjects={projects}
        cities={cities}
        accessDeniedMessage={query.denied === "builder"}
      />
    </AppShell>
  );
}
