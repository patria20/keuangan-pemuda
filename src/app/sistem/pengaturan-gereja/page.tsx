"use client";

import * as React from "react";
import { Lock, Unlock, Save } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { useApp } from "@/components/providers/AppProviders";

export default function PengaturanGerejaPage() {
  const { showToast } = useApp();
  const [settings, setSettings] = React.useState<any>(null);
  const [newPeriod, setNewPeriod] = React.useState("2026-11");
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sistem?section=settings", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setSettings(json.settings);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat pengaturan.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/sistem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_SETTINGS", ...settings }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", "Pengaturan profil gereja & kebijakan otorisasi diperbarui.");
      setSettings(json.data);
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Akses ditolak.");
    }
  }

  async function handleTogglePeriod(periodYm: string, close: boolean) {
    try {
      const res = await fetch("/api/sistem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "TOGGLE_CLOSED_PERIOD", periodYm, close }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Periode ${periodYm} ${close ? "ditutup (terkunci)" : "dibuka kembali"}.`);
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Akses ditolak.");
    }
  }

  return (
    <PageFrame
      title="Pengaturan Gereja & Tutup Buku (Closed-Period Protection)"
      description="Konfigurasi identitas gereja, kebijakan batas persetujuan, catatan akuntansi ISAK 35, dan penguncian periode tutup buku."
    >
      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading || !settings ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Profil &amp; Kebijakan Keuangan Gereja</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Nama Organisasi Gereja</label>
                  <input type="text" value={settings.churchName || ""} onChange={(e) => setSettings({ ...settings, churchName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Wilayah GMIM</label>
                  <input type="text" value={settings.regionName || ""} onChange={(e) => setSettings({ ...settings, regionName: e.target.value })} placeholder="Contoh: WILAYAH BITUNG 8/VIII" className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Alamat Resmi</label>
                  <input type="text" value={settings.address || ""} onChange={(e) => setSettings({ ...settings, address: e.target.value })} placeholder="Masukkan alamat lengkap jemaat" className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Nama Pendeta / Ketua BPMJ</label>
                    <input type="text" value={settings.pastorName || ""} onChange={(e) => setSettings({ ...settings, pastorName: e.target.value })} placeholder="Opsional" className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Nama Sekretaris Jemaat</label>
                    <input type="text" value={settings.secretaryName || ""} onChange={(e) => setSettings({ ...settings, secretaryName: e.target.value })} placeholder="Opsional" className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Ketua Pemuda</label>
                    <input type="text" value={settings.youthChairName || ""} onChange={(e) => setSettings({ ...settings, youthChairName: e.target.value })} placeholder="Opsional" className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Bendahara Pemuda</label>
                    <input type="text" value={settings.youthTreasurerName || ""} onChange={(e) => setSettings({ ...settings, youthTreasurerName: e.target.value })} placeholder="Opsional" className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Batas Tier 1 Auto (Rp)</label>
                    <input type="number" value={settings.tier1AutoMax} onChange={(e) => setSettings({ ...settings, tier1AutoMax: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] tabular-nums" />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Batas Tier 2 Bendahara (Rp)</label>
                    <input type="number" value={settings.tier2TreasurerMax} onChange={(e) => setSettings({ ...settings, tier2TreasurerMax: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] tabular-nums" />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Catatan Kebijakan Akuntansi</label>
                  <textarea rows={3} value={settings.accountingPolicyNotes} onChange={(e) => setSettings({ ...settings, accountingPolicyNotes: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]" />
                </div>
                <Button type="submit" variant="primary" size="md" leftIcon={<Save className="w-4 h-4" />}>
                  Simpan Pengaturan
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Proteksi Tutup Buku (Closed-Period Protection)</CardTitle>
              <CardDescription>
                Periode yang ditutup akan memblokir seluruh pencatatan atau reversal transaksi pada bulan tersebut.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="flex gap-2">
                <input
                  type="month"
                  value={newPeriod}
                  onChange={(e) => setNewPeriod(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
                />
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleTogglePeriod(newPeriod, true)}
                  leftIcon={<Lock className="w-3.5 h-3.5" />}
                >
                  Tutup Periode
                </Button>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-[var(--text-secondary)]">Daftar Periode Terkunci:</p>
                {settings.closedPeriods.map((p: string) => (
                  <div key={p} className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 text-[#E11D48]" />
                      <span className="font-mono font-bold">{p}</span>
                      <Badge variant="expense" size="sm">TERKUNCI</Badge>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTogglePeriod(p, false)}
                      leftIcon={<Unlock className="w-3 h-3" />}
                    >
                      Buka
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </PageFrame>
  );
}
