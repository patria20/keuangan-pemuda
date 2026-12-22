"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ReversalModalProps {
  isOpen: boolean;
  onClose: () => void;
  txId: string | null;
  onConfirm: (txId: string, reason: string) => Promise<void>;
}

export function ReversalModal({ isOpen, onClose, txId, onConfirm }: ReversalModalProps) {
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!txId) return null;

  async function handleExecute() {
    if (reason.trim().length < 5) {
      setError("Alasan reversal wajib diisi minimal 5 karakter.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onConfirm(txId!, reason.trim());
      setReason("");
      onClose();
    } catch (err: any) {
      setError(err.message || "Gagal melakukan reversal.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Konfirmasi Reversal Transaksi" maxWidth="md">
      <div className="space-y-4 text-sm">
        <div className="p-3 bg-[#F15B78]/10 border border-[#F15B78]/30 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-[#F15B78]" />
          <div className="text-xs space-y-1 text-[var(--text-secondary)]">
            <p className="font-semibold text-[#F15B78]">Prinsip Zero Hard Delete:</p>
            <p>
              Transaksi <span className="font-mono font-bold text-[var(--text-primary)]">{txId}</span> tidak akan
              dihapus dari database, melainkan dibuatkan <strong>Jurnal Pembalik (Counter-Entry)</strong> yang
              membalik posisi debit dan kredit secara utuh untuk menjaga integritas audit.
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5 uppercase tracking-wider">
            Alasan Pembatalan / Reversal <span className="text-[#F15B78]">*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Jelaskan alasan koreksi (misal: Salah nominal pencatatan atau pembatalan invoice vendor)..."
            rows={3}
            className="w-full bg-[var(--input-bg)] border border-[var(--input-border)] rounded-lg p-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[#19B99A] resize-none"
          />
          {error && <p className="text-xs text-[#F15B78] mt-1">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--surface-border)]">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={handleExecute}
            isLoading={isSubmitting}
            disabled={isSubmitting || reason.trim().length < 5}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" />
            Eksekusi Reversal
          </Button>
        </div>
      </div>
    </Modal>
  );
}
