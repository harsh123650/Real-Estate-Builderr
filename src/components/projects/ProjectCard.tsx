import React from "react";
import Link from "next/link";
import { ArrowRight, Building2, Calendar, MapPin } from "lucide-react";
import { formatDate, formatINR } from "@/lib/utils/format";
import type { ProjectSummary } from "@/types";

interface ProjectCardProps {
  project: ProjectSummary;
  href: string;
  ctaLabel?: string;
}

export function ProjectCard({
  project,
  href,
  ctaLabel = "View Details",
}: ProjectCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        {project.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={project.coverImage}
            alt={project.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400">
            <Building2 className="h-12 w-12" />
          </div>
        )}
        <div className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-emerald-700 shadow-xs">
          {project.availableUnits} Available
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">{project.name}</h2>
        </div>

        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
          <span>
            {project.area}, {project.city}
          </span>
        </p>

        <p className="mt-2 line-clamp-2 text-sm text-slate-600">
          {project.description}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
          <div>
            <span className="block text-slate-500">Starting Price</span>
            <span className="mt-0.5 block text-sm font-bold text-slate-900">
              {project.startingPrice !== null
                ? formatINR(project.startingPrice)
                : "Sold Out"}
            </span>
          </div>
          <div>
            <span className="block text-slate-500">Possession</span>
            <span className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {formatDate(project.possessionDate)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>
            {project.towerCount} Tower{project.towerCount === 1 ? "" : "s"} ·{" "}
            {project.totalUnits} Units
          </span>
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
