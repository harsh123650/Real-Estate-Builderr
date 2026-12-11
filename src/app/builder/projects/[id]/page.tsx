import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ProjectInventoryWorkspace } from "@/components/projects/ProjectInventoryWorkspace";
import { requireBuilderPage } from "@/lib/auth/guards";
import { getProjectDetailWithTowers } from "@/lib/inventory/queries";

export const dynamic = "force-dynamic";

export default async function BuilderProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ towerId?: string }>;
}) {
  const user = await requireBuilderPage();
  const { id } = await params;
  const query = await searchParams;
  const project = await getProjectDetailWithTowers(id);

  if (!project) {
    notFound();
  }

  return (
    <AppShell
      user={user}
      title={project.name}
      subtitle={`${project.area}, ${project.city} · Builder Management`}
      actions={
        <Link
          href="/builder/projects"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Projects
        </Link>
      }
    >
      <ProjectInventoryWorkspace
        initialProject={project}
        initialTowerId={query.towerId ?? null}
        role="BUILDER"
      />
    </AppShell>
  );
}
