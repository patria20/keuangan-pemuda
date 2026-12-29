"use client";

import * as React from "react";
import Link from "next/link";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MobileBottomNav } from "./MobileBottomNav";
import { useApp } from "@/components/providers/AppProviders";
import { Lock } from "lucide-react";

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);
  const { authenticated, devWorkspaceMode, user } = useApp();

  return (
    <div className="min-h-screen bg-[var(--surface-base)] text-[var(--text-primary)] flex flex-col antialiased">
      <div className="flex flex-1">
        {/* Sidebar Navigation */}
        <Sidebar
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          <Header
            onToggleMobileMenu={() => setIsMobileOpen((prev) => !prev)}
            activeRole={user?.role || "TREASURER"}
            userName={user?.fullName || "Bendahara Jemaat"}
          />

          {!authenticated && !devWorkspaceMode && (
            <div className="bg-[#F2B544]/15 border-b border-[#F2B544]/40 px-4 py-2 text-xs flex items-center justify-between gap-2 no-print">
              <div className="flex items-center gap-2 text-[var(--text-primary)]">
                <Lock className="w-3.5 h-3.5 text-[#F2B544]" />
                <span>
                  Mode produksi aktif memerlukan sesi terotentikasi untuk operasi tulis & persetujuan.
                </span>
              </div>
              <Link
                href="/login"
                className="font-semibold text-[#19B99A] hover:underline whitespace-nowrap"
              >
                Masuk Sekarang &rarr;
              </Link>
            </div>
          )}

          <main className="flex-1 p-4 sm:p-6 md:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav onOpenMenu={() => setIsMobileOpen(true)} />
    </div>
  );
};
