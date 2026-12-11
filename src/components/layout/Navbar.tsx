"use client";

import React from "react";
import { Menu } from "lucide-react";
import type { AuthUser } from "@/types";

interface NavbarProps {
  user: AuthUser;
  title: string;
  subtitle?: string;
  onOpenMobileMenu: () => void;
  actions?: React.ReactNode;
}

export function Navbar({
  user,
  title,
  subtitle,
  onOpenMobileMenu,
  actions,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="text-xs text-slate-500 sm:text-sm">{subtitle}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {actions}
          <span
            className={`hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${
              user.role === "BUILDER"
                ? "bg-blue-50 text-blue-700 border border-blue-200"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
            }`}
          >
            {user.role}
          </span>
        </div>
      </div>
    </header>
  );
}
