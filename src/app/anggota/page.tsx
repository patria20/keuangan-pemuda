"use client";

import * as React from "react";
import { Users, Plus, Search, PiggyBank } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function DataAnggotaPage() {
  const { showToast } = useApp();
  const [members, setMembers] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [form, setForm] = React.useState({
    fullName: "",
    wilayah: "Wilayah Pusat",
    phoneNumber: "",
    email: "",
    commission: "UMUM",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/anggota", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setMembers(json.members || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data anggota.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/anggota", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CREATE_MEMBER", ...form }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Anggota '${json.data.fullName}' berhasil didaftarkan.`);
      setModalOpen(false);
      setForm({ fullName: "", wilayah: "Wilayah Pusat", phoneNumber: "", email: "", commission: "UMUM" });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal mendaftarkan anggota.");
    }
  }

  const filtered = members.filter(
    (m) =>
      !search.trim() ||
      m.fullName.toLowerCase().includes(search.toLowerCase()) ||
      m.memberCode.toLowerCase().includes(search.toLowerCase()) ||
      m.wilayah.toLowerCase().includes(search.toLowerCase())
  );

  const totalSavings = members.reduce((s, m) => s + m.savingsBalance, 0);
  const totalDues = members.reduce((s, m) => s + m.duesBalance, 0);

  return (
    <PageFrame
      title="Data & Profil Keuangan Anggota Jemaat"
      description="Direktori jemaat terdaftar beserta posisi saldo tabungan kustodian (Akun 2101) dan iuran komisi (Akun 2103)."
      actions={
        <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
          Tambah Anggota Jemaat
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          title="Total Anggota Terdaftar"
          valueFormatted={String(members.length)}
          unit="JEMAAT"
          period="Aktif"
          comparisonLabel="Terhubung ke buku pembantu anggota"
          tooltip="Jumlah jemaat dengan profil keuangan aktif."
          icon={<Users className="w-4 h-4" />}
          accentColor="navy"
        />
        <KPIScorecard
          title="Total Titipan Tabungan (2101)"
          valueFormatted={formatRupiah(totalSavings)}
          period="Liabilitas Kustodian"
          comparisonLabel="Bukan pendapatan gereja"
          tooltip="Seluruh saldo tabungan anggota diklasifikasikan sebagai kewajiban titipan."
          icon={<PiggyBank className="w-4 h-4" />}
          accentColor="amber"
        />
        <KPIScorecard
          title="Total Iuran Komisi (2103)"
          valueFormatted={formatRupiah(totalDues)}
          period="Titipan Komisi"
          comparisonLabel="Iuran pemuda & kategorial"
          tooltip="Akumulasi saldo titipan iuran komisi."
          icon={<Users className="w-4 h-4" />}
          accentColor="mint"
        />
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama jemaat, kode anggota, atau wilayah..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--text-primary)]"
          />
        </div>
      </Card>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] text-[var(--text-secondary)]">
                  <th className="text-left px-4 py-3">Kode &amp; Nama</th>
                  <th className="text-left px-4 py-3">Wilayah &amp; Komisi</th>
                  <th className="text-left px-4 py-3">Kontak</th>
                  <th className="text-right px-4 py-3">Saldo Tabungan (2101)</th>
                  <th className="text-right px-4 py-3">Iuran Komisi (2103)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--surface-hover)]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[var(--text-primary)]">{m.fullName}</p>
                      <p className="font-mono text-[11px] text-[#19B99A]">{m.memberCode}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{m.wilayah}</p>
                      <Badge variant="info" size="sm">{m.commission}</Badge>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">
                      <p>{m.phoneNumber}</p>
                      <p>{m.email}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[var(--text-primary)]">
                      {formatRupiah(m.savingsBalance)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#19B99A]">
                      {formatRupiah(m.duesBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Registrasi Anggota Jemaat Baru">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Nama Lengkap *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Wilayah Pelayanan</label>
              <input
                type="text"
                value={form.wilayah}
                onChange={(e) => setForm({ ...form, wilayah: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Komisi</label>
              <select
                value={form.commission}
                onChange={(e) => setForm({ ...form, commission: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              >
                <option value="UMUM">UMUM</option>
                <option value="PEMUDA">PEMUDA</option>
                <option value="WANITA">WANITA</option>
                <option value="PRIA">PRIA</option>
                <option value="LANSIA">LANSIA</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">No. Telepon</label>
              <input
                type="text"
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Daftarkan Anggota</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}
