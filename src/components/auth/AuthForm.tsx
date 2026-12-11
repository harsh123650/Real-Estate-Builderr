"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building, Lock, Mail, User } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }

      showToast(
        mode === "login"
          ? `Welcome back, ${data.user.name}!`
          : `Account created for ${data.user.name}!`,
        "success"
      );

      const destination =
        data.user.role === "BUILDER" ? "/builder/dashboard" : "/buyer/projects";
      router.push(destination);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string, demoPass: string) {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Building className="h-6 w-6" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              PropStack Inventory
            </span>
          </Link>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
            {mode === "login" ? "Sign in to your account" : "Create a buyer account"}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {mode === "login"
              ? "Access builder project controls or browse and hold available units."
              : "Register as a buyer to explore projects and hold residential units."}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
              >
                {error}
              </div>
            ) : null}

            {mode === "register" ? (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Kulkarni"
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === "register" ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "register" ? "Minimum 8 characters" : "Enter password"}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Buyer Account"}
            </button>
          </form>

          {mode === "login" ? (
            <div className="mt-6 border-t border-slate-200 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Demo Accounts (Development Seed)
              </p>
              <div className="mt-2.5 grid gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo("builder@greenvalley.in", "Builder@123")}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100"
                >
                  <div>
                    <span className="font-semibold text-slate-900">Builder Admin</span>
                    <span className="block text-slate-500">builder@greenvalley.in</span>
                  </div>
                  <span className="rounded bg-blue-100 px-2 py-0.5 font-semibold text-blue-700">
                    Use
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("aarav.buyer@example.com", "Buyer@123")}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100"
                >
                  <div>
                    <span className="font-semibold text-slate-900">Buyer 1 (Aarav)</span>
                    <span className="block text-slate-500">aarav.buyer@example.com</span>
                  </div>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">
                    Use
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("priya.buyer@example.com", "Buyer@123")}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100"
                >
                  <div>
                    <span className="font-semibold text-slate-900">Buyer 2 (Priya · 2 holds)</span>
                    <span className="block text-slate-500">priya.buyer@example.com</span>
                  </div>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">
                    Use
                  </span>
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <p className="text-center text-sm text-slate-600">
          {mode === "login" ? (
            <>
              New buyer?{" "}
              <Link href="/register" className="font-semibold text-blue-600 hover:underline">
                Register an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-blue-600 hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
