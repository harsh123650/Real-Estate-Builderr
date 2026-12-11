import Link from "next/link";
import { UserCircle, BookmarkCheck, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { requireBuyerPage } from "@/lib/auth/guards";
import { getBuyerHolds } from "@/lib/inventory/queries";

export const dynamic = "force-dynamic";

export default async function BuyerProfilePage() {
  const user = await requireBuyerPage();
  const holds = await getBuyerHolds(user.userId);
  const activeCount = holds.filter((h) => h.holdStatus === "ACTIVE").length;

  return (
    <AppShell
      user={user}
      title="Buyer Profile"
      subtitle="Account details and active unit hold allowance"
    >
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <UserCircle className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{user.name}</h2>
              <p className="text-sm text-slate-500">{user.email}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Account Role</dt>
              <dd className="font-semibold text-emerald-700">{user.role}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">User ID</dt>
              <dd className="font-mono text-xs text-slate-700">{user.userId}</dd>
            </div>
          </dl>
        </section>

        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <BookmarkCheck className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-bold">Hold Quota</h2>
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {activeCount} <span className="text-base font-medium text-slate-500">/ 2 Active</span>
            </p>
            <p className="mt-2 flex items-start gap-2 text-xs text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              Hold limits are strictly enforced in PostgreSQL transactions. Release an existing hold to reserve a different unit.
            </p>
          </div>

          <div className="mt-6 flex gap-3">
            <Link
              href="/buyer/my-holds"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Manage My Holds
            </Link>
            <Link
              href="/buyer/projects"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse Projects
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
