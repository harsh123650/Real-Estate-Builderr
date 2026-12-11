"use client";

import React, { useMemo, useState } from "react";
import { Search, SlidersHorizontal, ShieldAlert } from "lucide-react";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { EmptyState } from "@/components/ui/States";
import type { ProjectSummary } from "@/types";

interface BuyerProjectsClientProps {
  initialProjects: ProjectSummary[];
  cities: string[];
  accessDeniedMessage?: boolean;
}

export function BuyerProjectsClient({
  initialProjects,
  cities,
  accessDeniedMessage = false,
}: BuyerProjectsClientProps) {
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc">("newest");

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = initialProjects.filter((p) => {
      const matchesName =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q);
      const matchesCity =
        cityFilter === "ALL" || p.city.toLowerCase() === cityFilter.toLowerCase();
      return matchesName && matchesCity;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => {
        if (a.startingPrice === null && b.startingPrice === null) return 0;
        if (a.startingPrice === null) return 1;
        if (b.startingPrice === null) return -1;
        return a.startingPrice - b.startingPrice;
      });
    }

    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => {
        if (a.startingPrice === null && b.startingPrice === null) return 0;
        if (a.startingPrice === null) return 1;
        if (b.startingPrice === null) return -1;
        return b.startingPrice - a.startingPrice;
      });
    }

    return list;
  }, [initialProjects, search, cityFilter, sortBy]);

  return (
    <div className="space-y-6">
      {accessDeniedMessage ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            Builder console routes are restricted to Builder accounts. Redirected to Buyer Portal.
          </span>
        </div>
      ) : null}

      {/* Search, City Filter & Price Sort Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              aria-label="Search projects by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by name or locality..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <select
              aria-label="Filter by city"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="ALL">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              aria-label="Sort by price"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "newest" | "price_asc" | "price_desc")
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="newest">Sort: Featured</option>
              <option value="price_asc">Starting Price: Low to High</option>
              <option value="price_desc">Starting Price: High to Low</option>
            </select>
          </div>
        </div>
      </section>

      {/* Project Grid */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          title="No matching projects found"
          description="Try clearing your search term or selecting a different city filter."
          action={
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCityFilter("ALL");
                setSortBy("newest");
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              href={`/buyer/projects/${project.id}`}
              ctaLabel="View Details"
            />
          ))}
        </div>
      )}
    </div>
  );
}
