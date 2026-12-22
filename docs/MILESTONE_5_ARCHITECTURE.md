# MILESTONE 5 — ARCHITECTURE DOCUMENT
## Enterprise Financial Transaction Engine
### Church Finance Intelligence Platform

---

## 1. TUJUAN ARSITEKTUR

Milestone 5 membangun mesin transaksi keuangan yang modular, aman, dan sesuai prinsip akuntansi ganda (double-entry bookkeeping) untuk platform keuangan gereja.

---

## 2. KOMPONEN UTAMA

### 2.1 Validation Layer (`validation.ts`)
- `IncomeInputSchema` — Validasi pemasukan dengan Zod
- `ExpenseInputSchema` — Validasi pengeluaran dengan Zod
- `TransferInputSchema` — Validasi transfer antar rekening
- `ApprovalActionSchema` — Validasi aksi persetujuan / penolakan
- `ReversalActionSchema` — Validasi reversal dengan alasan wajib

### 2.2 Journal Service (`journal-service.ts`)
- `buildIncomeJournal()` — Dr Cash/Bank, Cr Revenue
- `buildExpenseJournal()` — Dr Expense, Cr Cash/Bank
- `buildTransferJournal()` — Dr Dest Asset, Cr Source Asset (zero revenue/expense impact)
- `buildReversalJournal()` — Inversi baris debit/kredit dari entri asli
- `createBalancedEntry()` — Validasi keseimbangan: `ΣDebit = ΣKredit`

### 2.3 Approval Service (`approval-service.ts`)
- `evaluateExpenseTier()` — Evaluasi tier persetujuan berdasarkan nominal
- `validateApproverAuthority()` — Penegakan Two-Person Rule + pemeriksaan izin RBAC

### 2.4 Attachment Service (`attachment-service.ts`)
- `validateAttachmentUrl()` — Validasi ekstensi file dan path traversal
- Whitelist ekstensi: `jpg, jpeg, png, pdf, doc, docx, xlsx`
- Batas ukuran: 5 MB (via URL metadata check)

### 2.5 Financial Event Service (`financial-event-service.ts`)
- Event bus in-memory untuk Automation, Audit, dan AI
- Event types: TRANSACTION_CREATED, POSTED, PENDING_APPROVAL, APPROVED, REJECTED, REVERSED, LARGE_TRANSACTION_DETECTED, BUDGET_LIMIT_EXCEEDED, RESTRICTED_FUND_DEFICIT, UNAUTHORIZED_APPROVAL_ATTEMPT
- `checkLargeTransaction()` — Alert otomatis untuk transaksi ≥ Rp 10.000.000

### 2.6 Transaction Service (`transaction-service.ts`)
- `recordIncome()` — Catat pemasukan dengan jurnal ganda
- `recordExpense()` — Catat pengeluaran + evaluasi tier approval
- `recordTransfer()` — Transfer antar rekening (zero P&L impact)
- `processApproval()` — Proses persetujuan / penolakan (Two-Person Rule)
- `reverseTransaction()` — Reversal dengan counter-entry (zero hard delete)
- `getTransactions()` — Query dengan filter dan paginasi
- `getTransactionSummary()` — Ringkasan pendapatan/pengeluaran
- `exportTransactionsCSV()` — Ekspor data CSV

---

## 3. ALUR TRANSAKSI

```
Input Form → Zod Validation → Idempotency Check
     ↓
Journal Service (Build Balanced Entry)
     ↓
Approval Service (Evaluate Tier)
     ↓
Transaction Service (Store + Emit Events)
     ↓
Financial Event Bus → [Audit Log] [Telegram Alert] [AI Insight]
```

---

## 4. TIER PERSETUJUAN PENGELUARAN

| Tier | Batas Nominal | Status Awal | Approver |
|------|--------------|-------------|----------|
| 1 | ≤ Rp 500.000 | AUTO_APPROVED | Otomatis |
| 2 | Rp 500.001 — Rp 5.000.000 | PENDING_APPROVAL | Bendahara |
| 3 | > Rp 5.000.000 | PENDING_APPROVAL | Gembala Sidang / Majelis |

---

## 5. PRINSIP AKUNTANSI YANG DITEGAKKAN

| Aturan | Implementasi |
|--------|-------------|
| Double-Entry Balance | `JournalService.createBalancedEntry()` melempar error jika tidak seimbang |
| Transfer Neutrality | Transfer hanya menyentuh akun aset (1xxx), tidak memengaruhi 4xxx/5xxx |
| Simpanan Anggota = Liabilitas | Dikategorikan ke akun 2101 (LIABILITY), bukan pendapatan |
| Zero Hard Delete | Reversal membuat counter-entry baru, record asli ditandai `isReversed=true` |
| Two-Person Rule | Pembuat transaksi tidak dapat menyetujui pengajuannya sendiri |
| Idempotency | Kunci unik per transaksi mencegah duplikasi akibat retry |
| Monetary Precision | Gunakan integer (sen) atau Decimal(19,2) — tidak pernah float |

---

## 6. UI PAGES

| Path | Halaman |
|------|---------|
| `/transaksi` | Pusat Transaksi (daftar, filter, ekspor CSV) |
| `/transaksi/pemasukan` | Form Catat Pemasukan |
| `/transaksi/pengeluaran` | Form Catat Pengeluaran + Tier Indicator |
| `/transaksi/transfer` | Form Transfer Dana |
| `/transaksi/persetujuan` | Antrean Persetujuan (Approve/Reject) |
