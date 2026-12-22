"use client";

/**
 * Form Pemasukan — Real Backend-Integrated Income Recording Form
 */

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, AlertCircle, CheckCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageFrame } from "@/components/ui/PageFrame";
import { useApp } from "@/components/providers/AppProviders";

interface FormData {
  txDate: string;
  sourceName: string;
  categoryId: string;
  fundId: string;
  cashBankId: string;
  amount: string;
  paymentMethod: "CASH" | "BANK_TRANSFER" | "QRIS" | "DIGITAL";
  referenceNumber: string;
  description: string;
  receiptUrl: string;
  internalNotes: string;
}

const INCOME_CATEGORIES = [
  { id: "CAT-KLK", name: "Kolekte Ibadah Minggu" },
  { id: "CAT-PPL", name: "Persembahan Perpuluhan" },
  { id: "CAT-DON", name: "Donasi / Sumbangan" },
  { id: "CAT-MIS", name: "Persembahan Misi" },
  { id: "CAT-DIA", name: "Dana Diakonia" },
  { id: "CAT-BLD", name: "Dana Pembangunan" },
  { id: "CAT-LIN", name: "Pemasukan Lain-lain" },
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

export default function FormPemasukanPage() {
  const { showToast } = useApp();
  const today = new Date().toISOString().slice(0, 10);

  const [formData, setFormData] = useState<FormData>({
    txDate: today,
    sourceName: "",
    categoryId: "",
    fundId: "",
    cashBankId: "",
    amount: "",
    paymentMethod: "CASH",
    referenceNumber: "",
    description: "",
    receiptUrl: "",
    internalNotes: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const amountNumber = parseInt(formData.amount.replace(/\D/g, "") || "0", 10);

  function validate(): Record<string, string> {
    const errs: Record<string, string> = {};
    if (!formData.txDate) errs.txDate = "Tanggal transaksi wajib diisi";
    if (!formData.sourceName || formData.sourceName.trim().length < 2)
      errs.sourceName = "Nama sumber/penyetor minimal 2 karakter";
    if (!formData.categoryId) errs.categoryId = "Kategori pemasukan wajib dipilih";
    if (!formData.fundId) errs.fundId = "Pos dana wajib dipilih";
    if (!formData.cashBankId) errs.cashBankId = "Rekening penerima kas/bank wajib dipilih";
    if (amountNumber <= 0) errs.amount = "Nominal pemasukan harus lebih dari Rp 0";
    if (!formData.description || formData.description.trim().length < 3)
      errs.description = "Keterangan transaksi minimal 3 karakter";
    if (formData.receiptUrl) {
      try {
        new URL(formData.receiptUrl);
      } catch {
        errs.receiptUrl = "Tautan bukti harus berupa URL valid";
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
          type: "INCOME",
          txDate: formData.txDate,
          sourceName: formData.sourceName.trim(),
          categoryId: formData.categoryId,
          fundId: formData.fundId,
          cashBankId: formData.cashBankId,
          amount: amountNumber,
          paymentMethod: formData.paymentMethod,
          referenceNumber: formData.referenceNumber.trim(),
          description: formData.description.trim(),
          receiptUrl: formData.receiptUrl.trim(),
          internalNotes: formData.internalNotes.trim(),
          idempotencyKey: `INC-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan pemasukan.");
      }

      const msg = `Pemasukan berhasil diposting ke Buku Besar & Kas/Bank dengan ID ${data.data.id}.`;
      setSubmitResult({ success: true, message: msg });
      showToast("success", msg);

      setFormData({
        txDate: today,
        sourceName: "",
        categoryId: "",
        fundId: "",
        cashBankId: "",
        amount: "",
        paymentMethod: "CASH",
        referenceNumber: "",
        description: "",
        receiptUrl: "",
        internalNotes: "",
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Terjadi kesalahan saat menyimpan pemasukan.";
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
      title="Catat Pemasukan Gereja"
      description="Pencatatan Kolekte, Persepuluhan, Donasi Terikat, dan sumber pemasukan sah (Jurnal Otomatis Debit Kas/Bank, Kredit Akun 4xxx)."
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
                ? "bg-[#19B99A]/10 border-[#19B99A]/40 text-[var(--text-primary)]"
                : "bg-[#F15B78]/10 border-[#F15B78]/40 text-[var(--text-primary)]"
            }`}
          >
            {submitResult.success ? (
              <CheckCircle className="w-5 h-5 text-[#19B99A] mt-0.5 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-[#F15B78] mt-0.5 flex-shrink-0" />
            )}
            <p className="text-sm">{submitResult.message}</p>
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
                Nama Sumber / Penyetor <span className="text-[#F15B78]">*</span>
              </label>
              <input
                type="text"
                name="sourceName"
                value={formData.sourceName}
                onChange={handleChange}
                placeholder="Contoh: Jemaat Yohanes Santoso / Kolekte Ibadah Pagi"
                className={inputClass}
              />
              {errors.sourceName && (
                <p className="mt-1 text-xs text-[#F15B78]">{errors.sourceName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Kategori Pemasukan <span className="text-[#F15B78]">*</span>
                </label>
                <select
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Pilih Kategori</option>
                  {INCOME_CATEGORIES.map((c) => (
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
                Rekening Penerima Kas/Bank <span className="text-[#F15B78]">*</span>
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
                Nominal Pemasukan (Rp) <span className="text-[#F15B78]">*</span>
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
                  Nomor Referensi / Amplop
                </label>
                <input
                  type="text"
                  name="referenceNumber"
                  value={formData.referenceNumber}
                  onChange={handleChange}
                  placeholder="Nomor slip bank atau amplop"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Keterangan Transaksi <span className="text-[#F15B78]">*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={2}
                placeholder="Contoh: Kolekte Ibadah Minggu I Desember 2026"
                className={`${inputClass} resize-none`}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-[#F15B78]">{errors.description}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                Tautan Bukti Penerimaan (URL .jpg/.png/.pdf)
              </label>
              <input
                type="url"
                name="receiptUrl"
                value={formData.receiptUrl}
                onChange={handleChange}
                placeholder="https://files.gereja.id/bukti/slip-001.pdf"
                className={inputClass}
              />
              {errors.receiptUrl && (
                <p className="mt-1 text-xs text-[#F15B78]">{errors.receiptUrl}</p>
              )}
            </div>

            <div className="bg-[var(--surface-subtle)] border border-[var(--surface-border)] rounded-lg p-3 text-xs text-[var(--text-secondary)]">
              <p className="font-semibold mb-1">Kaidah Akuntansi Otomatis:</p>
              <ul className="space-y-0.5 list-disc list-inside">
                <li>Debit menambah rekening Kas/Bank (1xxx) dan Kredit mengakui Pendapatan (4xxx).</li>
                <li>Untuk simpanan tabungan anggota, gunakan modul <strong>Keuangan Anggota &gt; Tabungan Anggota</strong> agar tercatat sebagai Liabilitas (2101).</li>
              </ul>
            </div>

            <div className="flex gap-3 pt-2">
              <Link href="/transaksi" className="flex-1">
                <Button type="button" variant="outline" size="lg" className="w-full">
                  Batal
                </Button>
              </Link>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className="flex-1"
                leftIcon={<Save className="w-4 h-4" />}
              >
                Simpan Pemasukan
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </PageFrame>
  );
}
