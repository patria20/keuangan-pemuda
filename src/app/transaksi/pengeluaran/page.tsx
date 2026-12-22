"use client";

/**
 * Form Pengeluaran — Real Backend-Integrated Expense Recording Form
 */

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, CheckCircle, Info } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageFrame } from "@/components/ui/PageFrame";
import { useApp } from "@/components/providers/AppProviders";

interface FormData {
  txDate: string;
  payeeName: string;
  categoryId: string;
  fundId: string;
  programId: string;
  cashBankId: string;
  amount: string;
  paymentMethod: "CASH" | "BANK_TRANSFER" | "QRIS" | "DIGITAL";
  invoiceNumber: string;
  description: string;
  receiptUrl: string;
}

const EXPENSE_CATEGORIES = [
  { id: "CAT-HON", name: "Honor Staf & Pelayan" },
  { id: "CAT-UTL", name: "Utilitas (Listrik, Air, Internet)" },
  { id: "CAT-ATK", name: "Alat Tulis & Keperluan Kantor" },
  { id: "CAT-SND", name: "Peralatan Sound & Multimedia" },
  { id: "CAT-KGT", name: "Biaya Kegiatan & Program" },
  { id: "CAT-RNV", name: "Renovasi & Pemeliharaan Gedung" },
  { id: "CAT-ADM", name: "Biaya Administrasi & Perizinan" },
  { id: "CAT-EXP-DIA", name: "Bantuan Diakonia Jemaat" },
  { id: "CAT-EXP-MIS", name: "Dana Misi & Penginjilan" },
  { id: "CAT-EXT", name: "Pengeluaran Lain-lain" },
];

const FUNDS = [
  { id: "FND-GEN", name: "Dana Umum / Operasional" },
  { id: "FND-BLD", name: "Dana Pembangunan" },
  { id: "FND-DIA", name: "Dana Diakonia" },
  { id: "FND-MIS", name: "Dana Misi" },
  { id: "FND-OPS", name: "Dana Operasional Khusus" },
  { id: "FND-ACT", name: "Dana Kegiatan & Program" },
];

const CASH_BANK_ACCOUNTS = [
  { id: "CB-CASH-01", name: "Kas Kecil (Brankas Gereja)" },
  { id: "CB-BANK-BCA", name: "Bank BCA — Rekening Operasional" },
  { id: "CB-BANK-BNI", name: "Bank BNI — Rekening Pembangunan" },
  { id: "CB-BANK-BRI", name: "Bank BRI — Rekening Dana Misi" },
  { id: "CB-EWALLET-01", name: "E-Wallet / QRIS Pemuda" },
];

const LIMIT_TIER1 = 500000;
const LIMIT_TIER2 = 5000000;

function getApprovalTier(amount: number) {
  if (amount <= LIMIT_TIER1) {
    return {
      tier: 1 as const,
      label: "Tier 1 — Disetujui Otomatis",
      info: "Pengeluaran ≤ Rp 500.000 disetujui otomatis dan langsung diposting.",
    };
  }
  if (amount <= LIMIT_TIER2) {
    return {
      tier: 2 as const,
      label: "Tier 2 — Persetujuan Bendahara",
      info: "Pengeluaran Rp 500.001 — Rp 5.000.000 masuk antrean persetujuan Bendahara.",
    };
  }
  return {
    tier: 3 as const,
    label: "Tier 3 — Persetujuan Gembala Sidang",
    info: "Pengeluaran > Rp 5.000.000 wajib mendapat persetujuan Gembala Sidang / Majelis.",
  };
}

export default function FormPengeluaranPage() {
  const { showToast } = useApp();
  const today = new Date().toISOString().slice(0, 10);

  const [formData, setFormData] = useState<FormData>({
    txDate: today,
    payeeName: "",
    categoryId: "",
    fundId: "",
    programId: "UMUM",
    cashBankId: "",
    amount: "",
    paymentMethod: "CASH",
    invoiceNumber: "",
    description: "",
    receiptUrl: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const amountNumber = parseInt(formData.amount.replace(/\D/g, "") || "0", 10);
  const tierInfo = amountNumber > 0 ? getApprovalTier(amountNumber) : null;

  function validate(): Record<string, string> {
    const errs: Record<string, string> = {};
    if (!formData.txDate) errs.txDate = "Tanggal transaksi wajib diisi";
    if (!formData.payeeName || formData.payeeName.trim().length < 2)
      errs.payeeName = "Nama penerima pembayaran minimal 2 karakter";
    if (!formData.categoryId) errs.categoryId = "Kategori pengeluaran wajib dipilih";
    if (!formData.fundId) errs.fundId = "Pos dana wajib dipilih";
    if (!formData.cashBankId) errs.cashBankId = "Rekening sumber kas/bank wajib dipilih";
    if (amountNumber <= 0) errs.amount = "Nominal pengeluaran harus lebih dari Rp 0";
    if (!formData.description || formData.description.trim().length < 3)
      errs.description = "Deskripsi kebutuhan pengeluaran minimal 3 karakter";
    if (formData.receiptUrl) {
      try {
        new URL(formData.receiptUrl);
      } catch {
        errs.receiptUrl = "Tautan kuitansi harus berupa URL valid";
      }
    }
    return errs;
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    if (name === "amount") {
      setFormData((prev) => ({ ...prev, amount: value.replace(/\D/g, "") }));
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
          type: "EXPENSE",
          txDate: formData.txDate,
          payeeName: formData.payeeName.trim(),
          categoryId: formData.categoryId,
          fundId: formData.fundId,
          programId: formData.programId,
          cashBankId: formData.cashBankId,
          amount: amountNumber,
          paymentMethod: formData.paymentMethod,
          invoiceNumber: formData.invoiceNumber.trim(),
          description: formData.description.trim(),
          receiptUrl: formData.receiptUrl.trim(),
          directPost: true,
          idempotencyKey: `EXP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan pengeluaran.");
      }

      const tier = getApprovalTier(amountNumber);
      const msg =
        tier.tier === 1
          ? `Pengeluaran ${data.data.id} disetujui otomatis dan diposting ke Buku Besar.`
          : `Pengajuan pengeluaran ${data.data.id} dicatat (${tier.label}). Menunggu otorisasi di Antrean Persetujuan.`;

      setSubmitResult({ success: true, message: msg });
      showToast("success", msg);

      setFormData({
        txDate: today,
        payeeName: "",
        categoryId: "",
        fundId: "",
        programId: "UMUM",
        cashBankId: "",
        amount: "",
        paymentMethod: "CASH",
        invoiceNumber: "",
        description: "",
        receiptUrl: "",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan pengeluaran.";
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
      title="Catat Pengeluaran Gereja"
      description="Validasi saldo rekening & dana terikat real-time dengan persetujuan berjenjang (Tier 1–3) dan Two-Person Rule."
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
                Tanggal Transaksi <span className="text-[#F15B78]">*</span>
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

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Nama Penerima / Dibayarkan Kepada <span className="text-[#F15B78]">*</span>
              </label>
              <input
                type="text"
                name="payeeName"
                value={formData.payeeName}
                onChange={handleChange}
                placeholder="Contoh: PLN, CV Berkah Jaya, Pdt. Hendra Susanto"
                className={inputClass}
              />
              {errors.payeeName && (
                <p className="mt-1 text-xs text-[#F15B78]">{errors.payeeName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Kategori Pengeluaran <span className="text-[#F15B78]">*</span>
                </label>
                <select
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Pilih Kategori</option>
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && (
                  <p className="mt-1 text-xs text-[#F15B78]">{errors.categoryId}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Pos Dana <span className="text-[#F15B78]">*</span>
                </label>
                <select
                  name="fundId"
                  value={formData.fundId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Pilih Pos Dana</option>
                  {FUNDS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                {errors.fundId && <p className="mt-1 text-xs text-[#F15B78]">{errors.fundId}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Rekening Kas/Bank Sumber <span className="text-[#F15B78]">*</span>
              </label>
              <select
                name="cashBankId"
                value={formData.cashBankId}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Pilih Rekening</option>
                {CASH_BANK_ACCOUNTS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              {errors.cashBankId && (
                <p className="mt-1 text-xs text-[#F15B78]">{errors.cashBankId}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Nominal Pengeluaran (Rp) <span className="text-[#F15B78]">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-muted)] font-medium">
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

              {tierInfo && (
                <div
                  className={`mt-2 flex items-start gap-2 p-2.5 rounded-lg text-xs border ${
                    tierInfo.tier === 1
                      ? "bg-[#19B99A]/10 border-[#19B99A]/30"
                      : tierInfo.tier === 2
                      ? "bg-[#F2B544]/10 border-[#F2B544]/30"
                      : "bg-[#F15B78]/10 border-[#F15B78]/30"
                  }`}
                >
                  <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="font-semibold">{tierInfo.label}: </span>
                    <span className="text-[var(--text-secondary)]">{tierInfo.info}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Metode Pembayaran <span className="text-[#F15B78]">*</span>
                </label>
                <select
                  name="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="CASH">Tunai (Cash)</option>
                  <option value="BANK_TRANSFER">Transfer Bank</option>
                  <option value="QRIS">QRIS / Dompet Digital</option>
                  <option value="DIGITAL">Pembayaran Digital Lainnya</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Nomor Invoice / Kuitansi
                </label>
                <input
                  type="text"
                  name="invoiceNumber"
                  value={formData.invoiceNumber}
                  onChange={handleChange}
                  placeholder="Nomor invoice vendor"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Deskripsi Kebutuhan <span className="text-[#F15B78]">*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={2}
                placeholder="Contoh: Pembayaran tagihan listrik PLN bulan Desember 2026"
                className={`${inputClass} resize-none`}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-[#F15B78]">{errors.description}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Tautan Kuitansi / Invoice (URL .jpg/.png/.pdf)
              </label>
              <input
                type="url"
                name="receiptUrl"
                value={formData.receiptUrl}
                onChange={handleChange}
                placeholder="https://files.gereja.id/invoice/inv-001.pdf"
                className={inputClass}
              />
              {errors.receiptUrl && (
                <p className="mt-1 text-xs text-[#F15B78]">{errors.receiptUrl}</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/transaksi" className="flex-1">
                <Button type="button" variant="outline" size="lg" className="w-full">
                  Batal
                </Button>
              </Link>
              <Button
                type="submit"
                variant="danger"
                size="lg"
                isLoading={isSubmitting}
                className="flex-1"
                leftIcon={<Save className="w-4 h-4" />}
              >
                Simpan Pengeluaran
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </PageFrame>
  );
}
