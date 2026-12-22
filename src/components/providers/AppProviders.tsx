"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";

export type ThemeMode = "light" | "dark";

export interface SessionUser {
  userId: string;
  username: string;
  fullName: string;
  role: string;
  department: string;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "warning" | "info";
  message: string;
}

interface AppContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (t: ThemeMode) => void;
  user: SessionUser | null;
  authenticated: boolean;
  devWorkspaceMode: boolean;
  permissions: string[];
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  showToast: (type: ToastMessage["type"], message: string) => void;
}

const AppContext = React.createContext<AppContextValue | undefined>(undefined);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = React.useState<ThemeMode>("light");
  const [user, setUser] = React.useState<SessionUser | null>({
    userId: "USR-TREASURER-01",
    username: "bendahara",
    fullName: "Bendahara Jemaat",
    role: "TREASURER",
    department: "KEUANGAN",
  });
  const [authenticated, setAuthenticated] = React.useState(false);
  const [devWorkspaceMode, setDevWorkspaceMode] = React.useState(true);
  const [permissions, setPermissions] = React.useState<string[]>([]);
  const [toasts, setToasts] = React.useState<ToastMessage[]>([]);

  const applyTheme = React.useCallback((next: ThemeMode) => {
    setThemeState(next);
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      if (next === "dark") {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
      try {
        localStorage.setItem("cf_theme", next);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem("cf_theme") as ThemeMode | null;
      if (saved === "dark" || saved === "light") {
        applyTheme(saved);
      } else {
        applyTheme("light");
      }
    } catch {
      applyTheme("light");
    }
  }, [applyTheme]);

  const refreshSession = React.useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setAuthenticated(Boolean(data.authenticated));
        setDevWorkspaceMode(Boolean(data.devWorkspaceMode));
        setUser(data.user || null);
        setPermissions(Array.isArray(data.permissions) ? data.permissions : []);
      }
    } catch {
      // Offline or unmounted
    }
  }, []);

  React.useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const logout = React.useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await refreshSession();
    } catch {
      // Ignore
    }
  }, [refreshSession]);

  const showToast = React.useCallback((type: ToastMessage["type"], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme: () => applyTheme(theme === "light" ? "dark" : "light"),
        setTheme: applyTheme,
        user,
        authenticated,
        devWorkspaceMode,
        permissions,
        refreshSession,
        logout,
        showToast,
      }}
    >
      {children}

      {/* Enterprise Non-Blocking Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => {
          const styleMap = {
            success:
              "bg-[var(--surface-card)] border-[#19B99A]/60 text-[var(--text-primary)]",
            error:
              "bg-[var(--surface-card)] border-[#F15B78]/60 text-[var(--text-primary)]",
            warning:
              "bg-[var(--surface-card)] border-[#F2B544]/60 text-[var(--text-primary)]",
            info: "bg-[var(--surface-card)] border-blue-500/60 text-[var(--text-primary)]",
          };
          const Icon =
            t.type === "success"
              ? CheckCircle2
              : t.type === "error"
              ? AlertCircle
              : t.type === "warning"
              ? AlertTriangle
              : Info;
          const iconColor =
            t.type === "success"
              ? "text-[#19B99A]"
              : t.type === "error"
              ? "text-[#F15B78]"
              : t.type === "warning"
              ? "text-[#F2B544]"
              : "text-blue-500";

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-elevated transition-all ${styleMap[t.type]}`}
            >
              <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${iconColor}`} />
              <p className="text-xs font-medium flex-1 leading-relaxed">{t.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Tutup notifikasi"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = React.useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp harus digunakan di dalam AppProviders");
  }
  return ctx;
}
