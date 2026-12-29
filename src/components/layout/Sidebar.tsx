"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { YOUTH_NAVIGATION } from "@/config/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Landmark,
  PiggyBank,
  ReceiptText,
  HandCoins,
  Store,
  CheckCircle2,
  Scale,
  Lock,
  CalendarRange,
  FolderKanban,
  SlidersHorizontal,
  FileSpreadsheet,
  BookOpenCheck,
  BarChart3,
  History,
  Users,
  UserCog,
  Bot,
  Sheet,
  DatabaseBackup,
  Activity,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const ITEM_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  "y-dashboard": LayoutDashboard,
  "y-tx": ArrowLeftRight,
  "y-cashbank": Landmark,
  "y-savings": PiggyBank,
  "y-dues": ReceiptText,
  "y-offerings": HandCoins,
  "y-fundraising": Store,
  "y-approvals": CheckCircle2,
  "y-debt": Scale,
  "y-internal-debt": Lock,
  "y-planning": CalendarRange,
  "y-activity-budget": FolderKanban,
  "y-simulation": SlidersHorizontal,
  "y-reports": FileSpreadsheet,
  "y-report-savings": BookOpenCheck,
  "y-report-budget": BarChart3,
  "y-change-history": History,
  "y-members": Users,
  "y-staff": UserCog,
  "y-telegram": Bot,
  "y-sheets": Sheet,
  "y-backup": DatabaseBackup,
  "y-health": Activity,
  "y-settings": Settings,
};

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) => {
  const pathname = usePathname();

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--sidebar-bg)] text-[var(--sidebar-text)] border-r border-[var(--sidebar-border)] select-none transition-colors">
      {/* Brand Header — Official Pemuda GMIM Logo */}
      <div className="flex items-center justify-between gap-2 px-3.5 h-16 border-b border-[var(--sidebar-border)]">
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <img
            src="/images/logo-pemuda-gmim.png"
            alt="Logo Pemuda GMIM"
            className="w-9 h-9 rounded-full object-contain bg-white border border-[#D8C8EC] p-0.5 shadow-sm flex-shrink-0"
          />
          {!isCollapsed && (
            <div className="overflow-hidden">
              <h1 className="text-sm font-bold text-[#43236B] dark:text-[#D8C8EC] tracking-tight leading-tight truncate">
                Pemuda GMIM
              </h1>
              <p className="text-[11px] text-[var(--sidebar-muted)] font-medium truncate">
                Finance Platform
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex p-1.5 rounded-lg text-[var(--sidebar-muted)] hover:text-[#43236B] dark:hover:text-[#D8C8EC] hover:bg-[var(--sidebar-elevated)] transition"
          aria-label={isCollapsed ? "Perluas Sidebar" : "Perkecil Sidebar"}
          title={isCollapsed ? "Perluas Sidebar" : "Perkecil Sidebar"}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Navigation Sections */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-4 space-y-4"
        aria-label="Navigasi Utama"
      >
        {YOUTH_NAVIGATION.map((group) => (
          <div key={group.id} className="space-y-1">
            {!isCollapsed && (
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--sidebar-muted)]">
                {group.title}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    item.href !== "/transaksi" &&
                    pathname.startsWith(item.href + "/"));
                const ItemIcon = ITEM_ICON_MAP[item.id] || LayoutDashboard;

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onCloseMobile}
                    title={isCollapsed ? item.title : undefined}
                    className={`group flex items-center gap-2.5 px-3 py-2 text-[13px] rounded-xl transition-all ${
                      isActive
                        ? "bg-[#43236B] text-white font-semibold shadow-sm"
                        : "text-[var(--text-secondary)] hover:text-[#43236B] dark:hover:text-white hover:bg-[var(--sidebar-elevated)] font-medium"
                    } ${isCollapsed ? "justify-center px-2" : ""}`}
                  >
                    <ItemIcon
                      className={`w-4 h-4 flex-shrink-0 transition-colors ${
                        isActive
                          ? "text-white"
                          : "text-[var(--sidebar-muted)] group-hover:text-[#68449A] dark:group-hover:text-[#D8C8EC]"
                      }`}
                    />
                    {!isCollapsed && <span className="truncate">{item.title}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Info */}
      <div className="p-3 border-t border-[var(--sidebar-border)]">
        {!isCollapsed ? (
          <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] px-3 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-[#43236B] dark:text-[#D8C8EC]">
                Single-Owner Mode
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">
                WITA (Asia/Makassar) • IDR
              </p>
            </div>
            <span className="inline-flex h-2 w-2 rounded-full bg-[#68449A]" title="Pemuda GMIM Finance" />
          </div>
        ) : (
          <div className="flex justify-center">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#68449A]" title="Single-Owner Mode" />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block transition-all duration-200 flex-shrink-0 z-30 no-print ${
          isCollapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div
          className={`fixed top-0 bottom-0 left-0 overflow-hidden transition-all duration-200 ${
            isCollapsed ? "w-[72px]" : "w-64"
          }`}
        >
          {sidebarContent}
        </div>
      </aside>

      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex no-print">
          <div
            className="fixed inset-0 bg-[#302047]/60 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
