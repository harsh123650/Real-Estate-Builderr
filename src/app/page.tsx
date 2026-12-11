import Link from "next/link";
import { redirect } from "next/navigation";
import { Building, CheckCircle2, Grid3X3, Layers, ShieldCheck } from "lucide-react";
import { getSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    redirect(user.role === "BUILDER" ? "/builder/dashboard" : "/buyer/projects");
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Building className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              PropStack Inventory
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
            >
              Register as Buyer
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Commercial Real Estate Inventory Platform
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Project Stacking Plans &amp; Real-Time Unit Inventory Management
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">
            Manage residential developments, multi-tower unit generation, pricing per square foot, and concurrency-safe buyer unit holds backed by PostgreSQL transactions.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              Open Demo Console
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Create Buyer Account
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">
              Automated Tower Unit Generation
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Generate floor-by-floor inventory matrices (<code className="font-mono text-xs">A-101</code> to <code className="font-mono text-xs">A-1504</code>) inside atomic transactions without duplicate collisions.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Grid3X3 className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">
              Interactive Visual Stacking Grid
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Browse floor-wise availability with color-coded Green (Available), Amber (On Hold), and Red (Booked) tiles plus live INR pricing per sq ft.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">
              Concurrency-Safe Unit Holds
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Row-level PostgreSQL locks and database constraints prevent double-holds and strictly enforce the 2-unit active hold limit per buyer.
            </p>
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Role-Based Capabilities
          </h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Builder Admin</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  Create &amp; manage projects, towers, and unit generation
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  Edit BHK configuration, carpet area, INR pricing &amp; facing
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  Mark units booked with hold-resolution safeguards
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Buyer Portal</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Search projects by name, filter by city, sort by starting price
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Inspect tower-wise unit inventory &amp; price per sq ft
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Place up to 2 simultaneous holds &amp; release own holds
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
