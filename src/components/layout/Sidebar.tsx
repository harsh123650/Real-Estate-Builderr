"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookmarkCheck,
  Building,
  Building2,
  Grid3X3,
  Layers,
  LayoutDashboard,
  LogOut,
  UserCircle,
  X,
} from "lucide-react";
import type { AuthUser } from "@/types";
import { useToast } from "@/components/ui/ToastProvider";

interface SidebarProps {
  user: AuthUser;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ user, mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();

  const builderLinks = [
    { href: "/builder/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/builder/projects", label: "Projects", icon: Building2 },
    { href: "/builder/towers", label: "Manage Towers", icon: Layers },
    { href: "/builder/inventory", label: "Inventory", icon: Grid3X3 },
  ];

  const buyerLinks = [
    { href: "/buyer/projects", label: "Browse Projects", icon: Building2 },
    { href: "/buyer/my-holds", label: "My Holds", icon: BookmarkCheck },
    { href: "/buyer/profile", label: "Profile", icon: UserCircle },
  ];

  const links = user.role === "BUILDER" ? builderLinks : buyerLinks;

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast("Signed out successfully.", "success");
      router.push("/login");
      router.refresh();
    } catch {
      showToast("Failed to sign out.", "error");
    }
  }

  const navContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <Link
          href={user.role === "BUILDER" ? "/builder/dashboard" : "/buyer/projects"}
          className="flex items-center gap-2.5"
          onClick={onCloseMobile}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Building className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-white">
              PropStack
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {user.role === "BUILDER" ? "Builder Console" : "Buyer Portal"}
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-4">
        {links.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/builder/dashboard" && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 rounded-lg bg-slate-800/70 px-3 py-2.5">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs text-slate-400">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[85vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
