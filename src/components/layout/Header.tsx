"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Bell,
  Search,
  Calendar,
  User,
  ShieldCheck,
  ChevronRight,
  Sun,
  Moon,
  LogIn,
  LogOut,
  CheckCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatTanggalWITA } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";
import { ENTERPRISE_NAVIGATION, YOUTH_NAVIGATION } from "@/config/navigation";

interface HeaderProps {
  onToggleMobileMenu: () => void;
  activeRole?: string;
  userName?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleMobileMenu,
  activeRole,
  userName,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme, user, authenticated, logout, showToast } = useApp();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<
    Array<{ id: string; title: string; message: string; severity: string; isRead: boolean; createdAt: string }>
  >([]);

  const displayUser = user?.fullName || userName || "Pemilik Sistem (OWNER)";
  const displayRole = user?.role || activeRole || "OWNER";

  // Generate readable Indonesian breadcrumbs
  const pathParts = pathname.split("/").filter(Boolean);
  const activeNavLabel = React.useMemo(() => {
    for (const g of YOUTH_NAVIGATION) {
      const found = g.items.find((i) => i.href === pathname);
      if (found) return found.title;
    }
    for (const g of ENTERPRISE_NAVIGATION) {
      const found = g.items.find((i) => i.href === pathname);
      if (found) return `${g.title.replace(/^[A-J]\.\s*/, "")} / ${found.title}`;
    }
    return pathParts.length === 0 ? "Dashboard" : pathParts.map((p) => p.toUpperCase()).join(" / ");
  }, [pathname, pathParts]);

  const todayFormatted = formatTanggalWITA(new Date());

  // Global Quick Navigation Search
  const searchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ title: string; group: string; href: string }> = [];
    for (const g of YOUTH_NAVIGATION) {
      for (const item of g.items) {
        if (
          item.isAvailable &&
          (item.title.toLowerCase().includes(q) ||
            item.href.toLowerCase().includes(q) ||
            g.title.toLowerCase().includes(q))
        ) {
          results.push({ title: item.title, group: g.title, href: item.href });
        }
      }
    }
    return results.slice(0, 8);
  }, [searchQuery]);

  // Load notifications safely
  React.useEffect(() => {
    let active = true;
    fetch("/api/otomasi/notifikasi?limit=5")
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (active && res?.success && Array.isArray(res.data)) {
          setNotifications(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  async function handleLogout() {
    await logout();
    showToast("info", "Sesi Anda telah diakhiri.");
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-20 h-16 bg-[var(--surface-card)]/95 backdrop-blur-md border-b border-[var(--surface-border)] px-4 md:px-6 flex items-center justify-between select-none no-print">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] rounded-lg transition"
          aria-label="Buka Menu Navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] font-medium truncate">
          <span className="hidden sm:inline">Keuangan Pemuda</span>
          <ChevronRight className="w-3 h-3 hidden sm:inline flex-shrink-0" />
          <span className="text-[var(--text-primary)] font-semibold truncate">
            {activeNavLabel}
          </span>
        </div>
      </div>

      {/* Middle: Functional Global Search */}
      <div className="hidden md:flex items-center flex-1 max-w-sm mx-6 relative">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Cari menu, transaksi, laporan, anggaran..."
            className="w-full h-9 pl-9 pr-3 text-xs bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#43236B] transition"
          />
        </div>

        {searchOpen && searchQuery.trim().length > 0 && (
          <div className="absolute top-11 left-0 right-0 bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-xl shadow-elevated overflow-hidden z-50">
            {searchResults.length === 0 ? (
              <div className="p-3 text-xs text-[var(--text-muted)]">
                Tidak ada modul cocok untuk &ldquo;{searchQuery}&rdquo;. Coba cari di Pusat Transaksi.
              </div>
            ) : (
              <div className="py-1">
                {searchResults.map((res) => (
                  <button
                    key={res.href}
                    type="button"
                    onMouseDown={() => {
                      router.push(res.href);
                      setSearchQuery("");
                      setSearchOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-[var(--surface-hover)] flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-[var(--text-primary)]">{res.title}</span>
                    <span className="text-[10px] text-[var(--text-muted)]">{res.group}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: Date, Theme Switcher, Notification Center, User Profile */}
      <div className="flex items-center gap-2">
        <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-lg text-xs text-[var(--text-secondary)]">
          <Calendar className="w-3.5 h-3.5 text-[#43236B] dark:text-[#D8C8EC]" />
          <span>{todayFormatted} WITA</span>
        </div>

        {/* Light / Dark Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] rounded-lg border border-transparent hover:border-[var(--surface-border)] transition"
          aria-label={theme === "dark" ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"}
          title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
        >
          {theme === "dark" ? <Sun className="w-4 h-4 text-[#D5A64A]" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] rounded-lg transition"
            aria-label="Pusat Notifikasi"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[14px] h-[14px] px-0.5 bg-[#F15B78] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 w-80 bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-xl shadow-elevated z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--surface-border)] bg-[var(--surface-subtle)]">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  Pusat Notifikasi ({unreadCount} baru)
                </span>
                <Link
                  href="/otomasi/notifikasi"
                  onClick={() => setNotifOpen(false)}
                  className="text-[11px] font-medium text-[#19B99A] hover:underline flex items-center gap-1"
                >
                  <CheckCheck className="w-3 h-3" /> Lihat Semua
                </Link>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[var(--surface-border)]">
                {notifications.length === 0 ? (
                  <p className="p-4 text-xs text-[var(--text-muted)] text-center">
                    Tidak ada peringatan baru.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="p-3 text-xs space-y-0.5 hover:bg-[var(--surface-hover)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-primary)] truncate">
                          {n.title}
                        </span>
                        <Badge
                          variant={
                            n.severity === "HIGH"
                              ? "expense"
                              : n.severity === "MEDIUM"
                              ? "warning"
                              : "income"
                          }
                          size="sm"
                        >
                          {n.severity}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile & Auth Action */}
        <div className="flex items-center gap-2.5 pl-2.5 border-l border-[var(--surface-border)]">
          <div className="hidden sm:block text-right">
            <p className="text-xs font-semibold text-[var(--text-primary)] leading-tight">
              {displayUser}
            </p>
            <div className="flex items-center justify-end gap-1 mt-0.5">
              <ShieldCheck className="w-3 h-3 text-[#43236B] dark:text-[#D8C8EC]" />
              <Badge variant="info" size="sm" className="text-[10px] py-0 px-1.5 font-mono">
                {displayRole}
              </Badge>
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-[#43236B] text-white border border-[#68449A] flex items-center justify-center font-semibold text-xs">
            <User className="w-4 h-4" />
          </div>
          {authenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar (Logout)"
              className="p-1.5 text-[var(--text-muted)] hover:text-[#F15B78] rounded-md transition"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/login"
              title="Login Sesi Resmi"
              className="p-1.5 text-[var(--text-muted)] hover:text-[#19B99A] rounded-md transition"
              aria-label="Login"
            >
              <LogIn className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
