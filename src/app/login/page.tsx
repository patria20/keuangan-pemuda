"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, User, ShieldCheck, ArrowRight, AlertCircle, Eye, EyeOff } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession, showToast } = useApp();

  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Login gagal. Periksa kembali username dan kata sandi Anda.");
        return;
      }

      await refreshSession();
      showToast("success", `Selamat datang, ${data.user.fullName}`);
      router.push("/dashboard");
    } catch {
      setError("Gagal terhubung ke server autentikasi.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--surface-base)] text-[var(--text-primary)]">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 rounded-2xl overflow-hidden border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-elevated">
        {/* Left Brand Panel — Official GMIM Purple Identity */}
        <div className="lg:col-span-2 bg-[#43236B] text-white p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <img
                src="/images/logo-pemuda-gmim.png"
                alt="Logo Pemuda GMIM"
                className="w-11 h-11 rounded-full object-contain bg-white border-2 border-[#D8C8EC] p-0.5 flex-shrink-0"
              />
              <div>
                <h1 className="text-base font-bold tracking-tight">Pemuda GMIM</h1>
                <p className="text-[11px] text-[#D8C8EC] uppercase tracking-wider">Finance Platform</p>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <h2 className="text-xl font-bold leading-snug">
                Pengelolaan Keuangan Pemuda GMIM yang Transparan & Akuntabel
              </h2>
              <p className="text-xs text-[#E9E3EF] leading-relaxed">
                Kendali penuh Single-Owner untuk pencatatan kas, bank, e-wallet, tabungan & iuran anggota, pencarian dana, persembahan ibadah terpisah, dan otomasi Telegram AI.
              </p>
            </div>
          </div>

          <div className="pt-8 space-y-2 border-t border-[#68449A] text-xs text-[#E9E3EF]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D8C8EC]" />
              <span>Single-Owner • Sesi Terenkripsi HttpOnly</span>
            </div>
            <p className="text-[11px] text-[#D8C8EC]">
              Zona Waktu: Asia/Makassar (WITA) • Mata Uang: IDR
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-3 p-6 sm:p-8 flex flex-col justify-center space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Masuk sebagai OWNER</h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Masukkan kredensial pengelola resmi Pemuda GMIM Finance.
              </p>
            </div>
            <Link
              href="/anggota-portal"
              className="text-xs font-semibold text-[#43236B] dark:text-[#D8C8EC] hover:underline whitespace-nowrap"
            >
              Portal Anggota
            </Link>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#C74747]/10 border border-[#C74747]/30 text-xs text-[#C74747]">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoComplete="username"
                  className="w-full h-10 pl-9 pr-3 text-sm rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] focus:outline-none focus:border-[#43236B]"
                  placeholder="Masukkan username OWNER"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full h-10 pl-9 pr-10 text-sm rounded-lg bg-[var(--input-bg)] border border-[var(--input-border)] text-[var(--text-primary)] focus:outline-none focus:border-[#43236B]"
                  placeholder="Masukkan kata sandi"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Tampilkan kata sandi"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className="w-full !bg-[#43236B] hover:!bg-[#302047] !text-white"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Masuk & Verifikasi Sesi
            </Button>
          </form>

          <div className="pt-4 border-t border-[var(--surface-border)] flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Akses terbatas hanya untuk 1 pengelola (OWNER).</span>
            <Link href="/" className="hover:text-[#43236B] dark:hover:text-[#D8C8EC] hover:underline">
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
