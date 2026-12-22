"use client";

/**
 * Antrean Persetujuan — Real Backend-Integrated Approval Queue
 * Terhubung penuh ke GET & POST /api/transactions/approvals (Two-Person Rule Enforced)
 */

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  User,
  Calendar,
  Banknote,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/EmptyState";
import { PageFrame } from "@/components/ui/PageFrame";
import { Modal } from "@/components/ui/Modal";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

interface PendingTx {
  id: string;
  txDate: string;
  description: string;
  amount: number;
  categoryId: string;
  fundId: string;
  cashBankId: string;
  createdBy: string;
}

function getTierBadge(amount: number) {
  if (amount <= 500000) return <Badge variant="income">Tier 1</Badge>;
  if (amount <= 5000000) return <Badge variant="warning">Tier 2 — Bendahara</Badge>;
  return <Badge variant="expense">Tier 3 — Gembala Sidang</Badge>;
}

export default function PersetujuanPage() {
  const { showToast } = useApp();
  const [pending, setPending] = useState<PendingTx[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [stats, setStats] = useState({ approved: 0, rejected: 0 });

  const loadPending = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/transactions/approvals", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal mengambil antrean persetujuan.");
      }
      setPending(data.data || []);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal mengambil antrean.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPending();
  }, [loadPending]);

  async function handleApprove(txId: string) {
    setBusyId(txId);
    try {
      const res = await fetch("/api/transactions/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          txId,
          action: "APPROVE",
          comments: "Disetujui melalui Antrean Persetujuan",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyetujui transaksi.");
      }
      showToast("success", data.message || `Transaksi ${txId} disetujui.`);
      setStats((s) => ({ ...s, approved: s.approved + 1 }));
      await loadPending();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Persetujuan ditolak sistem.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmReject() {
    if (!rejectTarget || rejectReason.trim().length < 5) return;
    setBusyId(rejectTarget);
    try {
      const res = await fetch("/api/transactions/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          txId: rejectTarget,
          action: "REJECT",
          comments: "",
          rejectionReason: rejectReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menolak transaksi.");
      }
      showToast("warning", `Transaksi ${rejectTarget} ditolak.`);
      setStats((s) => ({ ...s, rejected: s.rejected + 1 }));
      setRejectTarget(null);
      setRejectReason("");
      await loadPending();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Gagal menolak transaksi.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PageFrame
      title="Antrean Persetujuan Transaksi"
      description="Otorisasi pengeluaran Tier 2 (Bendahara) & Tier 3 (Gembala Sidang) dengan proteksi Two-Person Rule di server."
      actions={
        <Link href="/transaksi">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Kembali ke Pusat Transaksi
          </Button>
        </Link>
      }
    >
      <div className="flex items-start gap-3 p-3.5 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-[var(--text-secondary)]">
        <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
        <p>
          <strong>Prinsip Pemisahan Tugas (Two-Person Rule):</strong> Pembuat transaksi tidak dapat
          menyetujui pengajuannya sendiri. Selain itu, akun dengan peran{" "}
          <code>TREASURER</code> tidak dapat mengesahkan pengajuan Tier 3 (&gt; Rp 5.000.000) yang
          menjadi wewenang <code>PASTOR</code> / Majelis.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-[#F2B544]" />
            <span className="text-xs text-[var(--text-muted)]">Menunggu Persetujuan</span>
          </div>
          <p className="text-2xl font-bold text-[#F2B544] tabular-nums">{pending.length}</p>
        </Card>
        <Card className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <CheckCircle className="w-4 h-4 text-[#19B99A]" />
            <span className="text-xs text-[var(--text-muted)]">Disetujui Sesi Ini</span>
          </div>
          <p className="text-2xl font-bold text-[#19B99A] tabular-nums">{stats.approved}</p>
        </Card>
        <Card className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <XCircle className="w-4 h-4 text-[#F15B78]" />
            <span className="text-xs text-[var(--text-muted)]">Ditolak Sesi Ini</span>
          </div>
          <p className="text-2xl font-bold text-[#F15B78] tabular-nums">{stats.rejected}</p>
        </Card>
      </div>

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadPending} />
      ) : isLoading ? (
        <Card className="p-6 space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </Card>
      ) : pending.length === 0 ? (
        <Card className="p-10">
          <EmptyState
            title="Tidak ada transaksi menunggu persetujuan"
            description="Semua pengajuan pengeluaran yang memerlukan otorisasi telah diproses."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {pending.map((tx) => (
            <Card key={tx.id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-2.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-semibold text-[#19B99A]">{tx.id}</span>
                    {getTierBadge(tx.amount)}
                  </div>
                  <p className="text-base font-semibold text-[var(--text-primary)]">
                    {tx.description}
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-[var(--text-muted)]">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> {tx.txDate}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" /> Pengaju: {tx.createdBy}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Banknote className="w-3.5 h-3.5" /> {tx.fundId} • {tx.cashBankId}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-3">
                  <div className="sm:text-right">
                    <p className="text-xs text-[var(--text-muted)]">Nominal Pengajuan</p>
                    <p className="text-xl font-bold text-[#F15B78] tabular-nums">
                      {formatRupiah(tx.amount)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyId === tx.id}
                      onClick={() => setRejectTarget(tx.id)}
                      className="border-[#F15B78]/40 text-[#F15B78]"
                      leftIcon={<XCircle className="w-4 h-4" />}
                    >
                      Tolak
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={busyId === tx.id}
                      onClick={() => handleApprove(tx.id)}
                      leftIcon={<CheckCircle className="w-4 h-4" />}
                    >
                      Setujui
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason("");
        }}
        title="Tolak Pengajuan Transaksi"
        description={rejectTarget ? `ID Transaksi: ${rejectTarget}` : ""}
        maxWidth="sm"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={rejectReason.trim().length < 5}
              isLoading={busyId === rejectTarget}
              onClick={handleConfirmReject}
            >
              Tolak Transaksi
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Alasan Penolakan (minimal 5 karakter) <span className="text-[#F15B78]">*</span>
          </label>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            placeholder="Jelaskan alasan penolakan untuk jejak audit..."
            className="w-full px-3 py-2 text-sm border border-[var(--input-border)] rounded-lg bg-[var(--input-bg)] text-[var(--text-primary)] resize-none"
          />
        </div>
      </Modal>
    </PageFrame>
  );
}
