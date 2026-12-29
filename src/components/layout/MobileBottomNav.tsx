"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Store,
  FileSpreadsheet,
  Menu,
} from "lucide-react";

interface MobileBottomNavProps {
  onOpenMenu: () => void;
}

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Transaksi", href: "/transaksi", icon: ArrowLeftRight },
  { label: "Dana", href: "/keuangan/pencarian-dana", icon: Store },
  { label: "Laporan", href: "/laporan/aktivitas", icon: FileSpreadsheet },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenMenu }) => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi Cepat Mobile"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface-card)]/95 backdrop-blur-md border-t border-[var(--surface-border)] no-print"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        {NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium transition active:scale-95 ${
                isActive
                  ? "text-[#43236B] dark:text-[#D8C8EC] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span
                className={`p-1 rounded-lg transition ${
                  isActive ? "bg-[#43236B]/10 dark:bg-[#68449A]/30" : ""
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-[10px] font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition active:scale-95"
          aria-label="Buka semua menu"
        >
          <span className="p-1 rounded-lg">
            <Menu className="w-4 h-4" />
          </span>
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
};
