# MILESTONE 5 — FINANCIAL RULES DOCUMENT
## Eight Golden Accounting Rules — Implementation Reference
### Church Finance Intelligence Platform

---

## 1. ATURAN 1: PEMASUKAN GEREJA BUKAN LABA

Gereja adalah lembaga nirlaba (ISAK 35 / PSAK 45).

- Semua pemasukan (kolekte, perpuluhan, donasi) dicatat sebagai **Pendapatan Tidak Terikat** (kode 4xxx).
- Tidak ada laba (profit) — hanya surplus/defisit operasional.
- **Implementasi:** `JournalService.buildIncomeJournal()` — Dr Asset 1xxx, Cr Revenue 4xxx.

---

## 2. ATURAN 2: DOUBLE-ENTRY WAJIB SEIMBANG

Setiap entri jurnal wajib memenuhi: **ΣDebit = ΣKredit**

- **Implementasi:** `JournalService.createBalancedEntry()` melempar `FATAL` error jika tidak seimbang.
- Semua service (income, expense, transfer, reversal) menggunakan metode ini.

---

## 3. ATURAN 3: TRANSFER ANTAR REKENING BUKAN PENDAPATAN / PENGELUARAN

Transfer kas ke bank (atau sebaliknya) hanya memindahkan aset.

- **Debit:** Rekening tujuan (1102 Bank BCA)
- **Kredit:** Rekening sumber (1101 Kas Kecil)
- Tidak ada dampak pada akun 4xxx (Pendapatan) atau 5xxx (Beban).
- Biaya administrasi transfer dicatat sebagai Beban Administrasi Bank (5401).
- **Implementasi:** `JournalService.buildTransferJournal()` + validasi di `JournalService` bahwa kode akun hanya 1xxx.

---

## 4. ATURAN 4: SIMPANAN ANGGOTA ADALAH LIABILITAS

Dana simpanan anggota jemaat bukan pendapatan gereja.

- Dikategorikan sebagai **Dana Pihak Ketiga / Liabilitas** (kode 2101).
- Harus dicatat sebagai: Dr Cash/Bank, Cr Simpanan Anggota (2101).
- **Kategori Fund:** `FND-MBR` (Dana Simpanan Anggota).

---

## 5. ATURAN 5: ZERO HARD DELETE

Transaksi yang sudah diposting tidak boleh dihapus secara fisik dari database.

- **Reversal:** Membuat jurnal balik (counter-entry) yang menginversi semua baris debit/kredit.
- Record asli: ditandai `isReversed = true`, `reversalTxId` berisi ID reversal, `reversalReason` berisi alasan.
- **Implementasi:** `TransactionService.reverseTransaction()` + `JournalService.buildReversalJournal()`.

---

## 6. ATURAN 6: DANA TERIKAT TIDAK BOLEH DIGUNAKAN UNTUK TUJUAN LAIN

- Dana terikat sementara (`RESTRICTED_TEMPORARY`): Hanya untuk tujuan yang ditetapkan donor (Pembangunan, Misi, Diakonia).
- Dana terikat permanen (`RESTRICTED_PERMANENT`): Tidak dapat digunakan operasional.
- **Event:** `FinancialEventService` mengirim event `RESTRICTED_FUND_DEFICIT` jika terjadi pelanggaran.

---

## 7. ATURAN 7: PERSETUJUAN BERJENJANG + TWO-PERSON RULE

| Tier | Nominal | Approver | Two-Person Rule |
|------|---------|----------|----------------|
| 1 | ≤ Rp 500.000 | AUTO | Tidak berlaku (auto) |
| 2 | Rp 500.001 — Rp 5jt | Bendahara | Berlaku: pembuat ≠ approver |
| 3 | > Rp 5jt | Gembala Sidang | Berlaku: pembuat ≠ approver |

- **Implementasi:** `ApprovalService.validateApproverAuthority()` melempar error jika `approverUserId === requesterUserId` pada Tier 2/3.

---

## 8. ATURAN 8: JEJAK AUDIT TIDAK BOLEH DIMODIFIKASI

- Semua aksi keuangan menghasilkan entry di `AuditLog`.
- Kolom: timestamp, actorUserId, actionType, targetTable, targetId, previousState, newState, executionStatus, clientIp.
- **Implementasi:** `recordAuditLog()` di `src/modules/audit/`.
- **Financial Events:** `FinancialEventService` mengamati dan mencatat semua perubahan state transaksi.
