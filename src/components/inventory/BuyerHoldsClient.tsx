"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookmarkCheck, BookmarkMinus, ExternalLink } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";
import { formatDate, formatINR } from "@/lib/utils/format";
import type { MyHoldItem } from "@/types";

interface BuyerHoldsClientProps {
  initialHolds: MyHoldItem[];
}

export function BuyerHoldsClient({ initialHolds }: BuyerHoldsClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [holds, setHolds] = useState<MyHoldItem[]>(initialHolds);
  const [releaseTarget, setReleaseTarget] = useState<MyHoldItem | null>(null);
  const [releasing, setReleasing] = useState(false);

  const activeHolds = holds.filter((h) => h.holdStatus === "ACTIVE");
  const pastHolds = holds.filter((h) => h.holdStatus === "RELEASED");

  async function refreshHolds() {
    const res = await fetch("/api/my-holds", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setHolds(data.holds);
    }
  }

  async function handleConfirmRelease() {
    if (!releaseTarget) return;
    setReleasing(true);
    try {
      const res = await fetch(`/api/units/${releaseTarget.unitId}/hold`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Failed to release hold.", "error");
        return;
      }

      showToast(data.message, "success");
      setReleaseTarget(null);
      await refreshHolds();
      router.refresh();
    } catch {
      showToast("Network error while releasing hold.", "error");
    } finally {
      setReleasing(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Quota Summary */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <BookmarkCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Active Unit Holds: {activeHolds.length} / 2
            </h2>
            <p className="text-xs text-slate-500">
              You may hold up to 2 available units simultaneously across all projects.
            </p>
          </div>
        </div>
        <Link
          href="/buyer/projects"
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Browse More Projects
        </Link>
      </section>

      {/* Active Holds */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700">
          Active Holds ({activeHolds.length})
        </h3>

        {activeHolds.length === 0 ? (
          <EmptyState
            title="You have no active unit holds"
            description="Browse projects and click an Available (green) unit in the inventory grid to place a hold."
            action={
              <Link
                href="/buyer/projects"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Explore Projects
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {activeHolds.map((hold) => (
              <article
                key={hold.id}
                className="flex flex-col justify-between rounded-xl border border-amber-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-lg font-bold text-slate-900">
                        Unit {hold.unitNumber}
                      </span>
                      <p className="text-sm font-medium text-slate-700">
                        {hold.projectName} · {hold.towerName}
                      </p>
                    </div>
                    <StatusBadge status={hold.holdStatus} size="md" />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
                    <div>
                      <span className="text-slate-500">Configuration</span>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {hold.configuration} · {hold.carpetArea} sq ft
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Total Price</span>
                      <p className="mt-0.5 font-bold text-slate-900">
                        {formatINR(hold.price)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Hold Date</span>
                      <p className="mt-0.5 font-medium text-slate-800">
                        {formatDate(hold.heldAt)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Expires</span>
                      <p className="mt-0.5 font-medium text-slate-800">
                        {hold.expiresAt ? formatDate(hold.expiresAt) : "No expiry"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <Link
                    href={`/buyer/projects/${hold.projectId}?towerId=${hold.towerId}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
                  >
                    <span>View in Tower Grid</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setReleaseTarget(hold)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <BookmarkMinus className="h-3.5 w-3.5" />
                    Release Hold
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Past Released Holds */}
      {pastHolds.length > 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">
              Hold History ({pastHolds.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Unit</th>
                  <th className="px-5 py-3">Project / Tower</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Held On</th>
                  <th className="px-5 py-3">Released On</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pastHolds.map((hold) => (
                  <tr key={hold.id}>
                    <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                      {hold.unitNumber}
                    </td>
                    <td className="px-5 py-3 text-slate-700">
                      {hold.projectName} · {hold.towerName}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {formatINR(hold.price)}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {formatDate(hold.heldAt)}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {hold.releasedAt ? formatDate(hold.releasedAt) : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={hold.holdStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(releaseTarget)}
        title={`Release hold on Unit ${releaseTarget?.unitNumber ?? ""}?`}
        description="This unit will immediately become Available for other buyers to hold or book."
        confirmLabel="Confirm Release"
        variant="danger"
        loading={releasing}
        onConfirm={handleConfirmRelease}
        onCancel={() => setReleaseTarget(null)}
      />
    </div>
  );
}
