"use client";

import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { EmptyState } from "@/components/ui/States";
import type { ProjectSummary } from "@/types";

interface BuilderProjectsClientProps {
  initialProjects: ProjectSummary[];
  defaultOpenCreate?: boolean;
}

export function BuilderProjectsClient({
  initialProjects,
  defaultOpenCreate = false,
}: BuilderProjectsClientProps) {
  const [showCreate, setShowCreate] = useState(defaultOpenCreate);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600">
            Showing {initialProjects.length} project
            {initialProjects.length === 1 ? "" : "s"} in your portfolio
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
        >
          {showCreate ? (
            <>
              <X className="h-4 w-4" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Create Project
            </>
          )}
        </button>
      </div>

      {showCreate ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            Create New Real Estate Project
          </h2>
          <ProjectForm mode="create" />
        </section>
      ) : null}

      {initialProjects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create your first residential or commercial project to add towers and generate unit inventory."
          action={
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Create First Project
            </button>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {initialProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              href={`/builder/projects/${project.id}`}
              ctaLabel="Manage Project"
            />
          ))}
        </div>
      )}
    </div>
  );
}
