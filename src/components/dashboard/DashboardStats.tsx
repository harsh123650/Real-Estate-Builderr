"use client";

import React from "react";
import Link from "next/link";
import {
  BookmarkCheck,
  Building2,
  CheckCircle2,
  Clock,
  Grid3X3,
  Layers,
  Lock,
} from "lucide-react";
import { formatDate, formatINR } from "@/lib/utils/format";

export interface DashboardData {
  summary: {
    totalProjects: number;
    totalTowers: number;
    totalUnits: number;
    availableUnits: number;
    onHoldUnits: number;
    bookedUnits: number;
    availableValue: number;
    bookedValue: number;
  };
  projects: Array<{
    id: string;
    name: string;
    city: string;
    area: string;
    possessionDate: string;
    towerCount: number;
    totalUnits: number;
    availableUnits: number;
    onHoldUnits: number;
    bookedUnits: number;
    towers: Array<{
      id: string;
      name: string;
      numberOfFloors: number;
      unitsPerFloor: number;
      totalUnits: number;
      availableUnits: number;
      onHoldUnits: number;
      bookedUnits: number;
    }>;
  }>;
  activeHolds: Array<{
    id: string;
    heldAt: string;
    expiresAt: string | null;
    buyerName: string;
    buyerEmail: string;
    unitId: string;
    unitNumber: string;
    configuration: string;
    price: number;
    towerName: string;
    projectId: string;
    projectName: string;
  }>;
}

export function DashboardStats({ data }: { data: DashboardData }) {
  const { summary, projects, activeHolds } = data;

  const cards = [
    {
      label: "Total Projects",
      value: summary.totalProjects,
      icon: Building2,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Total Towers",
      value: summary.totalTowers,
      icon: Layers,
      tone: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "Total Units",
      value: summary.totalUnits,
      icon: Grid3X3,
      tone: "bg-slate-100 text-slate-700",
    },
    {
      label: "Available Units",
      value: summary.availableUnits,
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Units On Hold",
      value: summary.onHoldUnits,
      icon: Clock,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Booked Units",
      value: summary.bookedUnits,
      icon: Lock,
      tone: "bg-rose-50 text-rose-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <section aria-label="Inventory summary metrics">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    {card.label}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Portfolio Value + Inventory Distribution Chart */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Inventory Distribution by Project
              </h2>
              <p className="text-xs text-slate-500">
                Live proportion of Available, On Hold, and Booked units from PostgreSQL
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Available
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                On Hold
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Booked
              </span>
            </div>
          </div>

          {projects.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No projects created yet.
            </p>
          ) : (
            <div className="space-y-4">
              {projects.map((project) => {
                const total = project.totalUnits || 1;
                const availPct = Math.round((project.availableUnits / total) * 100);
                const holdPct = Math.round((project.onHoldUnits / total) * 100);
                const bookedPct = Math.max(0, 100 - availPct - holdPct);

                return (
                  <div key={project.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <Link
                        href={`/builder/projects/${project.id}`}
                        className="font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {project.name}
                      </Link>
                      <span className="text-xs text-slate-500">
                        {project.availableUnits} avail · {project.onHoldUnits} hold ·{" "}
                        {project.bookedUnits} booked ({project.totalUnits} total)
                      </span>
                    </div>
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      {project.totalUnits > 0 ? (
                        <>
                          <div
                            style={{ width: `${availPct}%` }}
                            className="bg-emerald-500 transition-all"
                            title={`Available: ${project.availableUnits}`}
                          />
                          <div
                            style={{ width: `${holdPct}%` }}
                            className="bg-amber-400 transition-all"
                            title={`On Hold: ${project.onHoldUnits}`}
                          />
                          <div
                            style={{ width: `${bookedPct}%` }}
                            className="bg-rose-500 transition-all"
                            title={`Booked: ${project.bookedUnits}`}
                          />
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Inventory Valuation
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Calculated from active unit pricing
            </p>

            <div className="mt-5 space-y-4">
              <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-3.5">
                <span className="text-xs font-medium text-emerald-800">
                  Available Inventory Value
                </span>
                <p className="mt-1 text-xl font-bold text-emerald-950">
                  {formatINR(summary.availableValue)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <span className="text-xs font-medium text-slate-600">
                  Booked Sales Value
                </span>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {formatINR(summary.bookedValue)}
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/builder/projects"
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Manage Projects & Units
          </Link>
        </div>
      </div>

      {/* Tower-Wise Inventory Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Project & Tower-Wise Inventory Breakdown
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Project</th>
                <th className="px-5 py-3">Tower</th>
                <th className="px-5 py-3">Layout</th>
                <th className="px-5 py-3 text-right">Available</th>
                <th className="px-5 py-3 text-right">On Hold</th>
                <th className="px-5 py-3 text-right">Booked</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {projects.flatMap((project) =>
                project.towers.length > 0 ? (
                  project.towers.map((tower) => (
                    <tr key={tower.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        <div>{project.name}</div>
                        <div className="text-xs font-normal text-slate-500">
                          {project.city}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800">
                        {tower.name}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {tower.numberOfFloors} floors × {tower.unitsPerFloor} units
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-emerald-700">
                        {tower.availableUnits}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-amber-700">
                        {tower.onHoldUnits}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-rose-700">
                        {tower.bookedUnits}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-slate-900">
                        {tower.totalUnits}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/builder/projects/${project.id}?towerId=${tower.id}`}
                          className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                        >
                          Open Grid
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr key={project.id}>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {project.name}
                    </td>
                    <td colSpan={6} className="px-5 py-3.5 text-xs text-slate-500">
                      No towers added yet.
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/builder/projects/${project.id}`}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        Add Tower
                      </Link>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Buyer Holds */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-amber-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Active Buyer Holds ({activeHolds.length})
            </h2>
          </div>
        </div>
        {activeHolds.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            No units are currently held by buyers.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Unit</th>
                  <th className="px-5 py-3">Project / Tower</th>
                  <th className="px-5 py-3">Buyer</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Held On</th>
                  <th className="px-5 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {activeHolds.map((hold) => (
                  <tr key={hold.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {hold.unitNumber}{" "}
                      <span className="ml-1 text-xs font-normal text-slate-500">
                        ({hold.configuration})
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {hold.projectName} · {hold.towerName}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{hold.buyerName}</div>
                      <div className="text-xs text-slate-500">{hold.buyerEmail}</div>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {formatINR(hold.price)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatDate(hold.heldAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/builder/projects/${hold.projectId}`}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        Inspect Unit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
