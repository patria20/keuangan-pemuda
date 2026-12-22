import { z } from "zod";

export const IncomeInputSchema = z.object({
  txDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  sourceName: z.string().min(2, "Nama sumber/penyetor minimal 2 karakter"),
  categoryId: z.string().min(1, "Kategori pemasukan wajib dipilih"),
  fundId: z.string().min(1, "Pos dana wajib dipilih"),
  cashBankId: z.string().min(1, "Rekening penerima kas/bank wajib dipilih"),
  amount: z.number().positive("Nominal pemasukan harus bernilai lebih dari 0"),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "QRIS", "DIGITAL"]),
  referenceNumber: z.string().optional().default(""),
  description: z.string().min(3, "Keterangan transaksi minimal 3 karakter"),
  receiptUrl: z.string().url("Tautan bukti harus berupa URL yang valid").or(z.literal("")).optional(),
  internalNotes: z.string().optional().default(""),
  idempotencyKey: z.string().min(8, "Kunci idempoten minimal 8 karakter"),
});

export const ExpenseInputSchema = z.object({
  txDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  payeeName: z.string().min(2, "Nama penerima pembayaran minimal 2 karakter"),
  categoryId: z.string().min(1, "Kategori pengeluaran wajib dipilih"),
  fundId: z.string().min(1, "Pos dana wajib dipilih"),
  programId: z.string().optional().default("UMUM"),
  cashBankId: z.string().min(1, "Rekening kas/bank sumber wajib dipilih"),
  amount: z.number().positive("Nominal pengeluaran harus bernilai lebih dari 0"),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "QRIS", "DIGITAL"]),
  invoiceNumber: z.string().optional().default(""),
  description: z.string().min(3, "Deskripsi kebutuhan pengeluaran minimal 3 karakter"),
  receiptUrl: z.string().url("Tautan kuitansi/invoice harus valid").or(z.literal("")).optional(),
  idempotencyKey: z.string().min(8, "Kunci idempoten minimal 8 karakter"),
});

export const TransferInputSchema = z.object({
  txDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  sourceCashBankId: z.string().min(1, "Rekening sumber wajib dipilih"),
  destinationCashBankId: z.string().min(1, "Rekening tujuan wajib dipilih"),
  amount: z.number().positive("Nominal transfer harus bernilai lebih dari 0"),
  adminFee: z.number().min(0, "Biaya administrasi tidak boleh negatif").default(0),
  referenceNumber: z.string().optional().default(""),
  description: z.string().min(3, "Keterangan mutasi transfer minimal 3 karakter"),
  idempotencyKey: z.string().min(8, "Kunci idempoten minimal 8 karakter"),
}).refine((data) => data.sourceCashBankId !== data.destinationCashBankId, {
  message: "Rekening sumber dan rekening tujuan tidak boleh sama",
  path: ["destinationCashBankId"],
});

export const ApprovalActionSchema = z.object({
  txId: z.string().min(1, "ID Transaksi wajib diisi"),
  action: z.enum(["APPROVE", "REJECT"]),
  comments: z.string().optional().default(""),
  rejectionReason: z.string().optional(),
}).refine(
  (data) => {
    if (data.action === "REJECT") {
      return !!data.rejectionReason && data.rejectionReason.trim().length >= 5;
    }
    return true;
  },
  {
    message: "Alasan penolakan wajib diisi minimal 5 karakter",
    path: ["rejectionReason"],
  }
);

export const ReversalActionSchema = z.object({
  txId: z.string().min(1, "ID Transaksi wajib diisi"),
  reversalReason: z.string().min(5, "Alasan reversal wajib diisi minimal 5 karakter untuk jejak audit"),
});

export type IncomeInput = z.infer<typeof IncomeInputSchema>;
export type ExpenseInput = z.infer<typeof ExpenseInputSchema>;
export type TransferInput = z.infer<typeof TransferInputSchema>;
export type ApprovalActionInput = z.infer<typeof ApprovalActionSchema>;
export type ReversalActionInput = z.infer<typeof ReversalActionSchema>;
