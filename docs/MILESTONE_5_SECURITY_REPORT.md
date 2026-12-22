# MILESTONE 5 — SECURITY REPORT
## Enterprise Financial Transaction Engine
### Church Finance Intelligence Platform

---

## 1. ANCAMAN YANG DIMITIGASI

### 1.1 Duplikasi Transaksi (Idempotency)
- **Ancaman:** Retry dari frontend/API menyebabkan pencatatan transaksi ganda.
- **Mitigasi:** Setiap transaksi wajib menyertakan `idempotencyKey` unik (min. 8 karakter). `TransactionService` menolak transaksi kedua dengan kunci yang sama dengan error eksplisit.

### 1.2 Approval Diri Sendiri (Two-Person Rule)
- **Ancaman:** Pembuat transaksi dapat menyetujui pengeluarannya sendiri untuk menghindari pengawasan.
- **Mitigasi:** `ApprovalService.validateApproverAuthority()` membandingkan `approverUserId` dan `requesterUserId`. Jika sama pada Tier 2/3, persetujuan diblokir dan event `UNAUTHORIZED_APPROVAL_ATTEMPT` dikirim ke audit log.

### 1.3 Path Traversal pada Attachment
- **Ancaman:** Penyerang menyisipkan `../` dalam nama file untuk mengakses direktori sistem.
- **Mitigasi:** `AttachmentService.validateAttachment()` dan `validateAttachmentUrl()` menolak URL/nama file yang mengandung `..`.

### 1.4 Ekstensi File Berbahaya
- **Ancaman:** Upload file executable (.exe, .sh, .php) melalui field bukti transaksi.
- **Mitigasi:** Whitelist ekstensi ketat: `jpg, jpeg, png, pdf, webp, doc, docx, xlsx`. Semua format lain ditolak dengan pesan error.

### 1.5 Transaksi Besar Tanpa Pengawasan
- **Ancaman:** Pengeluaran besar tidak terdeteksi oleh pimpinan.
- **Mitigasi:** `FinancialEventService.checkLargeTransaction()` mengirim event `LARGE_TRANSACTION_DETECTED` untuk transaksi ≥ Rp 10.000.000. Event ini dapat memicu notifikasi Telegram otomatis ke Gembala Sidang.

### 1.6 Hard Delete Data Keuangan
- **Ancaman:** Penghapusan permanen data transaksi oleh insider untuk menyembunyikan kecurangan.
- **Mitigasi:** Zero Hard Delete — tidak ada metode `delete` di `TransactionService`. Koreksi hanya melalui Reversal (counter-entry).

### 1.7 Pelanggaran Dana Terikat
- **Ancaman:** Dana khusus (Pembangunan, Misi, Diakonia) digunakan untuk operasional umum.
- **Mitigasi:** `FinancialEventService` mengirim event `RESTRICTED_FUND_DEFICIT`. Dapat dikonfigurasi untuk memblokir otomatis.

---

## 2. RBAC ENFORCEMENT

| Aksi | Izin Diperlukan |
|------|----------------|
| Catat Pemasukan | `CREATE_INCOME` |
| Catat Pengeluaran Draft | `CREATE_EXPENSE_DRAFT` |
| Posting Otomatis Tier 1 | `POST_EXPENSE_TIER1` |
| Setujui Tier 2 | `APPROVE_EXPENSE_TIER2` |
| Setujui Tier 3 | `APPROVE_EXPENSE_TIER3` |
| Transfer Kas/Bank | `TRANSFER_CASH_BANK` |
| Reversal | `REVERSE_TRANSACTION` |
| Lihat Transaksi | `VIEW_TRANSACTIONS` |
| Ekspor CSV | `EXPORT_REPORTS` |

---

## 3. CATATAN PRODUKSI

- Semua endpoint API wajib memanggil `assertPermission(session.role, Permission.xxx)` sebelum eksekusi.
- Session token menggunakan sliding window expiry (default 24 jam).
- Rate limiter aktif: max 60 request/menit per IP.
- Audit log tidak boleh dimodifikasi — tabel `audit_logs` hanya mendukung INSERT, bukan UPDATE/DELETE.
