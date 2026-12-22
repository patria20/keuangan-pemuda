"use client";

import * as React from "react";
import { Landmark, Plus, CheckCircle2, RefreshCw, AlertTriangle } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { KPIScorecard } from "@/components/ui/KPIScorecard";
import { Skeleton, ErrorState } from "@/components/ui/EmptyState";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

export default function KasBankPage() {
  const { showToast } = useApp();
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [recons, setRecons] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  const [reconModalAcc, setReconModalAcc] = React.useState<any | null>(null);
  const [statementBalance, setStatementBalance] = React.useState("");
  const [reconNotes, setReconNotes] = React.useState("");
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [newAcc, setNewAcc] = React.useState({
    accountCode: "1105",
    bankName: "",
    accountNumber: "",
    accountHolder: "Gereja Jemaat Kristus Nusantara",
    openingBalance: "",
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/keuangan", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Gagal memuat kas & bank.");
      setAccounts(data.accounts || []);
      setRecons(data.reconciliations || []);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleReconcile(e: React.FormEvent) {
    e.preventDefault();
    if (!reconModalAcc) return;
    try {
      const res = await fetch("/api/keuangan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RECONCILE_BANK",
          cashBankId: reconModalAcc.id,
          statementDate: new Date().toISOString().slice(0, 10),
          statementBalance: Number(statementBalance.replace(/\D/g, "") || 0),
          notes: reconNotes || "Rekonsiliasi rekening koran bank",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast(
        json.data.status === "MATCHED" ? "success" : "warning",
        `Rekonsiliasi dicatat: ${json.data.status} (Selisih ${formatRupiah(json.data.difference)})`
      );
      setReconModalAcc(null);
      setStatementBalance("");
      setReconNotes("");
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal merekonsiliasi.");
    }
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/keuangan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_ACCOUNT",
          ...newAcc,
          openingBalance: Number(newAcc.openingBalance.replace(/\D/g, "") || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      showToast("success", `Rekening ${json.data.bankName} berhasil ditambahkan.`);
      setAddModalOpen(false);
      setNewAcc({
        accountCode: "1105",
        bankName: "",
        accountNumber: "",
        accountHolder: "Gereja Jemaat Kristus Nusantara",
        openingBalance: "",
      });
      await loadData();
    } catch (e: unknown) {
      showToast("error", e instanceof Error ? e.message : "Gagal membuat rekening.");
    }
  }

  const totalCash = accounts.reduce((s, a) => s + a.currentBalance, 0);

  return (
    <PageFrame
      title="Kas, Rekening Bank & Rekonsiliasi"
      description="Kelola brankas kas tunai, rekening bank resmi gereja, pemantauan saldo riil, dan verifikasi rekening koran."
      actions={
        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setAddModalOpen(true)}
        >
          Tambah Rekening Kas/Bank
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIScorecard
          isHero
          title="Total Likuiditas Kas & Bank"
          valueFormatted={formatRupiah(totalCash)}
          period="Saat Ini"
          comparisonLabel={`${accounts.length} rekening terdaftar`}
          tooltip="Penjumlahan saldo buku seluruh brankas tunai dan rekening bank aktif."
          icon={<Landmark className="w-5 h-5" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Rekonsiliasi Cocok (Matched)"
          valueFormatted={String(recons.filter((r) => r.status === "MATCHED").length)}
          unit="RIWAYAT"
          period="Audit Bank"
          comparisonLabel="Selisih Rp 0 terhadap rekening koran"
          tooltip="Jumlah pencocokan rekening koran tanpa perbedaan saldo."
          icon={<CheckCircle2 className="w-4 h-4" />}
          accentColor="mint"
        />
        <KPIScorecard
          title="Temuan Selisih (Discrepancy)"
          valueFormatted={String(recons.filter((r) => r.status === "DISCREPANCY").length)}
          unit="TEMUAN"
          period="Perlu Penelusuran"
          comparisonLabel="Cek item dalam perjalanan / biaya admin"
          tooltip="Catatan selisih antara saldo buku sistem dan saldo rekening koran bank."
          icon={<AlertTriangle className="w-4 h-4" />}
          accentColor="amber"
        />
      </div>

      {err ? (
        <ErrorState message={err} onRetry={loadData} />
      ) : loading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {accounts.map((acc) => (
              <Card key={acc.id} elevated className="p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                        Akun {acc.accountCode}
                      </span>
                      <Badge variant="income" size="sm">AKTIF</Badge>
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)] mt-2">
                      {acc.bankName}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                      No. Rek: {acc.accountNumber || "-"} • {acc.accountHolder}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--surface-border)] flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-[var(--text-muted)]">Saldo Buku Sistem</p>
                    <p className="text-xl font-bold text-[#19B99A] tabular-nums">
                      {formatRupiah(acc.currentBalance)}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                      Rekonsiliasi terakhir: {acc.lastReconDate || "Belum pernah"}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReconModalAcc(acc);
                      setStatementBalance(String(acc.currentBalance));
                    }}
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  >
                    Rekonsiliasi Bank
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Riwayat Rekonsiliasi Rekening Bank</CardTitle>
              <CardDescription>
                Dokumentasi pencocokan saldo buku sistem terhadap rekening koran fisik/internet banking
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--surface-border)] text-[var(--text-secondary)]">
                    <th className="text-left px-4 py-2.5">Tanggal</th>
                    <th className="text-left px-4 py-2.5">Rekening</th>
                    <th className="text-right px-4 py-2.5">Saldo Buku</th>
                    <th className="text-right px-4 py-2.5">Saldo Koran Bank</th>
                    <th className="text-right px-4 py-2.5">Selisih</th>
                    <th className="text-left px-4 py-2.5">Status &amp; Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {recons.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5 text-[var(--text-muted)]">{r.statementDate}</td>
                      <td className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">{r.cashBankName}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(r.bookBalance)}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(r.statementBalance)}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatRupiah(r.difference)}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant={r.status === "MATCHED" ? "income" : "warning"} size="sm">
                          {r.status}
                        </Badge>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{r.notes}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Reconciliation Modal */}
      <Modal
        isOpen={Boolean(reconModalAcc)}
        onClose={() => setReconModalAcc(null)}
        title="Rekonsiliasi Saldo Bank / Kas"
        description={reconModalAcc?.bankName}
      >
        <form onSubmit={handleReconcile} className="space-y-4">
          <div className="p-3 rounded-lg bg-[var(--surface-subtle)] text-xs flex justify-between">
            <span>Saldo Buku Saat Ini:</span>
            <strong className="tabular-nums">{formatRupiah(reconModalAcc?.currentBalance)}</strong>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Saldo Menurut Rekening Koran / Kas Fisik (Rp)</label>
            <input
              type="number"
              required
              value={statementBalance}
              onChange={(e) => setStatementBalance(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Catatan Audit Rekonsiliasi</label>
            <textarea
              rows={2}
              value={reconNotes}
              onChange={(e) => setReconNotes(e.target.value)}
              placeholder="Contoh: Saldo cocok dengan e-statement BCA per akhir bulan"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setReconModalAcc(null)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan Rekonsiliasi</Button>
          </div>
        </form>
      </Modal>

      {/* Add Account Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Tambah Rekening Kas / Bank Baru"
      >
        <form onSubmit={handleCreateAccount} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Nama Rekening / Bank *</label>
            <input
              type="text"
              required
              value={newAcc.bankName}
              onChange={(e) => setNewAcc({ ...newAcc, bankName: e.target.value })}
              placeholder="Contoh: Bank Mandiri — Dana Cadangan"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Kode Akun GL</label>
              <input
                type="text"
                value={newAcc.accountCode}
                onChange={(e) => setNewAcc({ ...newAcc, accountCode: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Nomor Rekening</label>
              <input
                type="text"
                value={newAcc.accountNumber}
                onChange={(e) => setNewAcc({ ...newAcc, accountNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Saldo Awal (Rp)</label>
            <input
              type="number"
              value={newAcc.openingBalance}
              onChange={(e) => setNewAcc({ ...newAcc, openingBalance: e.target.value })}
              placeholder="0"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setAddModalOpen(false)}>Batal</Button>
            <Button type="submit" variant="primary" size="sm">Simpan Rekening</Button>
          </div>
        </form>
      </Modal>
    </PageFrame>
  );
}
