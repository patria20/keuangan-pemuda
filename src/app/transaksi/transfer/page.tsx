"use client";

/**
 * Form Transfer Dana — Real Backend-Integrated Inter-Account Transfer Form
 */

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, CheckCircle, ArrowLeftRight, Info } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageFrame } from "@/components/ui/PageFrame";
import { formatRupiah } from "@/lib/formatters";
import { useApp } from "@/components/providers/AppProviders";

const CASH_BANK_ACCOUNTS = [
  { id: "CB-CASH-01", name: "Kas Kecil (Brankas Gereja)" },
  { id: "CB-BANK-BCA", name: "Bank BCA — Rekening Operasional" },
  { id: "CB-BANK-BNI", name: "Bank BNI — Rekening Pembangunan" },
  { id: "CB-BANK-BRI", name: "Bank BRI — Rekening Dana Misi" },
  { id: "CB-EWALLET-01", name: "E-Wallet / QRIS Pemuda" },
];

export default function FormTransferPage() {
  const { showToast } = useApp();
  const today = new Date().toISOString().slice(0, 10);

  const [formData, setFormData] = useState({
    txDate: today,
    sourceCashBankId: "",
    destinationCashBankId: "",
    amount: "",
    adminFee: "",
    referenceNumber: "",
    description: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const amountNumber = parseInt(formData.amount.replace(/\D/g, "") || "0", 10);
  const adminFeeNumber = parseInt(formData.adminFee.replace(/\D/g, "") || "0", 10);
  const totalDeducted = amountNumber + adminFeeNumber;

  const sourceAccount = CASH_BANK_ACCOUNTS.find((a) => a.id === formData.sourceCashBankId);
  const destAccount = CASH_BANK_ACCOUNTS.find((a) => a.id === formData.destinationCashBankId);

  function validate(): Record<string, string> {
    const errs: Record<string, string> = {};
    if (!formData.txDate) errs.txDate = "Tanggal transfer wajib diisi";
    if (!formData.sourceCashBankId) errs.sourceCashBankId = "Rekening sumber wajib dipilih";
    if (!formData.destinationCashBankId)
      errs.destinationCashBankId = "Rekening tujuan wajib dipilih";
    if (
      formData.sourceCashBankId &&
      formData.sourceCashBankId === formData.destinationCashBankId
    ) {
      errs.destinationCashBankId = "Rekening sumber dan tujuan tidak boleh sama";
    }
    if (amountNumber <= 0) errs.amount = "Nominal transfer harus lebih dari Rp 0";
    if (!formData.description || formData.description.trim().length < 3)
      errs.description = "Keterangan transfer minimal 3 karakter";
    return errs;
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    if (name === "amount" || name === "adminFee") {
      setFormData((prev) => ({ ...prev, [name]: value.replace(/\D/g, "") }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setIsSubmitting(true);
    setSubmitResult(null);

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "TRANSFER",
          txDate: formData.txDate,
          sourceCashBankId: formData.sourceCashBankId,
          destinationCashBankId: formData.destinationCashBankId,
          amount: amountNumber,
          adminFee: adminFeeNumber,
          referenceNumber: formData.referenceNumber.trim(),
          description: formData.description.trim(),
          idempotencyKey: `TRF-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan transfer.");
      }

      const msg = `Transfer antar rekening ${data.data.id} berhasil diposting (Netral terhadap Pendapatan & Beban).`;
      setSubmitResult({ success: true, message: msg });
      showToast("success", msg);

      setFormData({
        txDate: today,
        sourceCashBankId: "",
        destinationCashBankId: "",
        amount: "",
        adminFee: "",
        referenceNumber: "",
        description: "",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan transfer.";
      setSubmitResult({ success: false, message: msg });
      showToast("error", msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass =
    "w-full px-3 py-2 text-sm border border-[var(--input-border)] rounded-lg bg-[var(--input-bg)] text-[var(--text-primary)] focus:outline-none focus:border-[#19B99A]";

  return (
    <PageFrame
      title="Transfer Antar Kas & Bank"
      description="Pemindahan likuiditas internal antar rekening resmi gereja dengan netralitas akuntansi (hanya akun aset 1xxx)."
      actions={
        <Link href="/transaksi">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />}>
            Kembali ke Pusat Transaksi
          </Button>
        </Link>
      }
    >
      <div className="max-w-2xl mx-auto space-y-6">
        {submitResult && (
          <div
            className={`flex items-start gap-3 p-4 rounded-xl border ${
              submitResult.success
                ? "bg-[#19B99A]/10 border-[#19B99A]/40"
                : "bg-[#F15B78]/10 border-[#F15B78]/40"
            }`}
          >
            {submitResult.success ? (
              <CheckCircle className="w-5 h-5 text-[#19B99A] mt-0.5 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#F15B78] mt-0.5 flex-shrink-0" />
            )}
            <p className="text-sm text-[var(--text-primary)]">{submitResult.message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <Card className="p-6 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Tanggal Transfer <span className="text-[#F15B78]">*</span>
              </label>
              <input
                type="date"
                name="txDate"
                value={formData.txDate}
                onChange={handleChange}
                max={today}
                className={inputClass}
              />
              {errors.txDate && <p className="mt-1 text-xs text-[#F15B78]">{errors.txDate}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Rekening Sumber <span className="text-[#F15B78]">*</span>
                </label>
                <select
                  name="sourceCashBankId"
                  value={formData.sourceCashBankId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Pilih Rekening Sumber</option>
                  {CASH_BANK_ACCOUNTS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                {errors.sourceCashBankId && (
                  <p className="mt-1 text-xs text-[#F15B78]">{errors.sourceCashBankId}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Rekening Tujuan <span className="text-[#F15B78]">*</span>
                </label>
                <select
                  name="destinationCashBankId"
                  value={formData.destinationCashBankId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Pilih Rekening Tujuan</option>
                  {CASH_BANK_ACCOUNTS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                {errors.destinationCashBankId && (
                  <p className="mt-1 text-xs text-[#F15B78]">{errors.destinationCashBankId}</p>
                )}
              </div>
            </div>

            {sourceAccount && destAccount && (
              <div className="flex items-center justify-center gap-3 py-2.5 px-4 bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-lg text-xs">
                <span className="font-semibold truncate">{sourceAccount.name}</span>
                <ArrowLeftRight className="w-4 h-4 text-[#19B99A] flex-shrink-0" />
                <span className="font-semibold truncate">{destAccount.name}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Nominal Transfer (Rp) <span className="text-[#F15B78]">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-muted)]">
                    Rp
                  </span>
                  <input
                    type="text"
                    name="amount"
                    value={formData.amount ? parseInt(formData.amount, 10).toLocaleString("id-ID") : ""}
                    onChange={handleChange}
                    placeholder="0"
                    className={`${inputClass} pl-10 tabular-nums font-semibold`}
                  />
                </div>
                {errors.amount && <p className="mt-1 text-xs text-[#F15B78]">{errors.amount}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Biaya Admin Bank (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-muted)]">
                    Rp
                  </span>
                  <input
                    type="text"
                    name="adminFee"
                    value={formData.adminFee ? parseInt(formData.adminFee, 10).toLocaleString("id-ID") : ""}
                    onChange={handleChange}
                    placeholder="0"
                    className={`${inputClass} pl-10 tabular-nums`}
                  />
                </div>
              </div>
            </div>

            {totalDeducted > 0 && (
              <div className="bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-lg p-3 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Nominal Diterima Tujuan:</span>
                  <span className="font-semibold tabular-nums">{formatRupiah(amountNumber)}</span>
                </div>
                {adminFeeNumber > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Biaya Administrasi (Akun 5401):</span>
                    <span className="font-semibold tabular-nums text-[#F15B78]">
                      {formatRupiah(adminFeeNumber)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[var(--surface-border)] pt-1.5 mt-1 font-bold">
                  <span>Total Keluar dari Sumber:</span>
                  <span className="tabular-nums">{formatRupiah(totalDeducted)}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Nomor Referensi Slip / Transfer
              </label>
              <input
                type="text"
                name="referenceNumber"
                value={formData.referenceNumber}
                onChange={handleChange}
                placeholder="Nomor bukti setor atau kode transfer bank"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Keterangan Transfer <span className="text-[#F15B78]">*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={2}
                placeholder="Contoh: Setoran tunai kolekte minggu ke rekening Bank BCA"
                className={`${inputClass} resize-none`}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-[#F15B78]">{errors.description}</p>
              )}
            </div>

            <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg text-xs text-[var(--text-secondary)]">
              <Info className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
              <p>
                Transfer antar kas/bank bersaldo netral: tidak menambah pendapatan gereja dan tidak dihitung sebagai pengeluaran operasional.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/transaksi" className="flex-1">
                <Button type="button" variant="outline" size="lg" className="w-full">
                  Batal
                </Button>
              </Link>
              <Button
                type="submit"
                variant="secondary"
                size="lg"
                isLoading={isSubmitting}
                className="flex-1"
                leftIcon={<Save className="w-4 h-4" />}
              >
                Proses Transfer
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </PageFrame>
  );
}
