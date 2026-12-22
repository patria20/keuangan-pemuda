"use client";

import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatRupiah } from "@/lib/formatters";
import { Calendar, User, FileText, RefreshCw } from "lucide-react";

export interface TransactionDetailData {
  id: string;
  txDate: string;
  txType: "INCOME" | "EXPENSE" | "TRANSFER" | "SAVINGS_DEPOSIT" | "SAVINGS_WITHDRAWAL";
  description: string;
  amount: number;
  categoryId: string;
  fundId: string;
  cashBankId: string;
  approvalStatus: string;
  createdBy: string;
  approvedBy?: string;
  isReversed: boolean;
  reversalTxId?: string;
  reversalReason?: string;
  referenceNumber?: string;
  receiptUrl?: string;
  journal?: {
    batchId: string;
    lines: Array<{
      accountCode: string;
      accountName: string;
      debit: number;
      credit: number;
      description: string;
    }>;
  };
}

interface TransactionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  tx: TransactionDetailData | null;
  onOpenReversal?: (txId: string) => void;
}

export function TransactionDetailModal({
  isOpen,
  onClose,
  tx,
  onOpenReversal,
}: TransactionDetailModalProps) {
  if (!tx) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Detail Transaksi Keuangan" maxWidth="lg">
      <div className="space-y-5 text-sm">
        <div className="bg-[var(--surface-subtle)] border border-[var(--surface-border)] p-4 rounded-xl flex items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs text-[#19B99A] font-semibold">{tx.id}</span>
            <h4 className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              {tx.description}
            </h4>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <Badge
                variant={
                  tx.txType === "INCOME"
                    ? "income"
                    : tx.txType === "EXPENSE"
                    ? "expense"
                    : "info"
                }
              >
                {tx.txType}
              </Badge>
              {tx.isReversed ? (
                <Badge variant="warning">Sudah Reversal</Badge>
              ) : (
                <Badge variant={tx.approvalStatus.includes("APPROVED") ? "income" : "warning"}>
                  {tx.approvalStatus}
                </Badge>
              )}
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-[var(--text-muted)]">Total Nominal</span>
            <p
              className={`text-xl font-bold tabular-nums ${
                tx.txType === "INCOME"
                  ? "text-[#19B99A]"
                  : tx.txType === "EXPENSE"
                  ? "text-[#F15B78]"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {formatRupiah(tx.amount)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-lg space-y-1">
            <span className="text-[var(--text-muted)] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Tanggal Transaksi
            </span>
            <p className="font-semibold text-[var(--text-primary)]">{tx.txDate}</p>
          </div>
          <div className="p-3 bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-lg space-y-1">
            <span className="text-[var(--text-muted)] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" /> Dibuat Oleh
            </span>
            <p className="font-semibold text-[var(--text-primary)]">{tx.createdBy}</p>
          </div>
          <div className="p-3 bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-lg space-y-1">
            <span className="text-[var(--text-muted)]">Pos Dana &amp; Rekening</span>
            <p className="font-semibold text-[var(--text-primary)]">
              {tx.fundId} • {tx.cashBankId}
            </p>
          </div>
          <div className="p-3 bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-lg space-y-1">
            <span className="text-[var(--text-muted)]">Nomor Referensi / Bukti</span>
            <p className="font-mono text-[var(--text-primary)]">{tx.referenceNumber || "-"}</p>
          </div>
        </div>

        {tx.isReversed && (
          <div className="p-3 bg-[#F2B544]/10 border border-[#F2B544]/30 rounded-lg text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[#F2B544]">
              <RefreshCw className="w-3.5 h-3.5" /> Transaksi telah dibalik (Reversed)
            </div>
            <p>
              Nomor Transaksi Pembalik: <span className="font-mono">{tx.reversalTxId}</span>
            </p>
            <p>Alasan Reversal: {tx.reversalReason}</p>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-semibold uppercase text-[var(--text-secondary)] tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#19B99A]" /> Jurnal Akuntansi Double-Entry
            </h5>
            <span className="text-[11px] text-[var(--text-muted)] font-mono">
              Batch: {tx.journal?.batchId || "-"}
            </span>
          </div>

          <div className="border border-[var(--surface-border)] rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-b border-[var(--surface-border)]">
                <tr>
                  <th className="text-left px-3 py-2">Akun</th>
                  <th className="text-left px-3 py-2">Keterangan Baris</th>
                  <th className="text-right px-3 py-2">Debit</th>
                  <th className="text-right px-3 py-2">Kredit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {tx.journal?.lines.map((l, idx) => (
                  <tr key={idx} className="hover:bg-[var(--surface-hover)]">
                    <td className="px-3 py-2 font-mono text-[#19B99A]">
                      {l.accountCode} - {l.accountName}
                    </td>
                    <td className="px-3 py-2 text-[var(--text-secondary)]">{l.description}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {l.debit > 0 ? formatRupiah(l.debit) : "-"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {l.credit > 0 ? formatRupiah(l.credit) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--surface-border)]">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
          {!tx.isReversed &&
            !tx.reversalTxId &&
            (tx.approvalStatus === "APPROVED" || tx.approvalStatus === "AUTO_APPROVED") &&
            onOpenReversal && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenReversal(tx.id);
                }}
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1" />
                Koreksi / Reversal
              </Button>
            )}
        </div>
      </div>
    </Modal>
  );
}
