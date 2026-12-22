# MILESTONE 5 — API REFERENCE
## Enterprise Financial Transaction Engine
### Church Finance Intelligence Platform

Dokumentasi lengkap REST API Next.js App Router untuk seluruh modul transaksi, otorisasi persetujuan, dan pembatalan (reversal).

---

## 1. ENDPOINTS OVERVIEW

| Method | Endpoint | Izin Diperlukan | Deskripsi |
|---|---|---|---|
| `GET` | `/api/transactions` | `VIEW_TRANSACTIONS` | Mengambil daftar transaksi terpaginasi & terfilter |
| `POST` | `/api/transactions` | `CREATE_INCOME` / `CREATE_EXPENSE_DRAFT` / `TRANSFER_CASH_BANK` | Mencatat transaksi baru |
| `GET` | `/api/transactions/approvals` | `VIEW_TRANSACTIONS` | Mengambil antrean transaksi menunggu persetujuan |
| `POST` | `/api/transactions/approvals` | `APPROVE_EXPENSE_TIER2` / `APPROVE_EXPENSE_TIER3` | Menyetujui atau menolak transaksi |
| `POST` | `/api/transactions/reversals` | `REVERSE_TRANSACTION` | Membuat jurnal pembalik (counter-entry) transaksi sah |

---

## 2. DETAIL ENDPOINT

### 2.1 GET `/api/transactions`
Mengambil data transaksi terpaginasi, statistik ringkasan finansial bersih, dan status.

**Query Parameters:**
- `page` (number, default: 1)
- `perPage` (number, default: 20)
- `startDate` (string, YYYY-MM-DD)
- `endDate` (string, YYYY-MM-DD)
- `txType` (enum: `INCOME`, `EXPENSE`, `TRANSFER`)
- `categoryId` (string)
- `fundId` (string)
- `cashBankId` (string)
- `approvalStatus` (enum: `AUTO_APPROVED`, `APPROVED`, `PENDING_APPROVAL`, `REJECTED`)
- `search` (string)

**Contoh Response Sukses (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "TX-2026-000001",
      "batchId": "BTCH-2026-00001",
      "txDate": "2026-12-01",
      "txType": "INCOME",
      "amount": 4750000,
      "description": "Kolekte Ibadah Minggu I",
      "categoryId": "CAT-KLK",
      "fundId": "FND-GEN",
      "cashBankId": "CB-CASH-01",
      "approvalStatus": "AUTO_APPROVED",
      "isReversed": false
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "perPage": 20,
    "totalPages": 1
  },
  "summary": {
    "totalIncome": 4750000,
    "totalExpense": 0,
    "totalTransferIn": 0,
    "totalTransferOut": 0,
    "txCount": 1,
    "pendingApprovalCount": 0
  }
}
```

---

### 2.2 POST `/api/transactions`
Mencatat transaksi baru berdasarkan tipe.

#### A. Pemasukan (type: "INCOME")
```json
{
  "type": "INCOME",
  "txDate": "2026-12-01",
  "sourceName": "Jemaat Yohanes",
  "categoryId": "CAT-KLK",
  "fundId": "FND-GEN",
  "cashBankId": "CB-CASH-01",
  "amount": 500000,
  "paymentMethod": "CASH",
  "description": "Kolekte Ibadah Pagi",
  "idempotencyKey": "IDEM-INC-20261201-001"
}
```

#### B. Pengeluaran (type: "EXPENSE")
```json
{
  "type": "EXPENSE",
  "txDate": "2026-12-01",
  "payeeName": "CV Berkah ATK",
  "categoryId": "CAT-ATK",
  "fundId": "FND-GEN",
  "cashBankId": "CB-CASH-01",
  "amount": 250000,
  "paymentMethod": "CASH",
  "description": "Pembelian Kertas HVS & Tinta Printer",
  "idempotencyKey": "IDEM-EXP-20261201-002"
}
```

#### C. Transfer Dana (type: "TRANSFER")
```json
{
  "type": "TRANSFER",
  "txDate": "2026-12-01",
  "sourceCashBankId": "CB-CASH-01",
  "destinationCashBankId": "CB-BANK-BCA",
  "amount": 5000000,
  "adminFee": 0,
  "description": "Setor uang tunai ke rekening operasional",
  "idempotencyKey": "IDEM-TRF-20261201-003"
}
```

---

### 2.3 POST `/api/transactions/approvals`
Memproses persetujuan atau penolakan pengeluaran.

**Persetujuan (APPROVE):**
```json
{
  "txId": "TX-2026-000004",
  "action": "APPROVE",
  "comments": "Sesuai pagu anggaran renovasi sound"
}
```

**Penolakan (REJECT):**
```json
{
  "txId": "TX-2026-000004",
  "action": "REJECT",
  "rejectionReason": "Kuitansi pendukung tidak terlampir secara valid"
}
```

---

### 2.4 POST `/api/transactions/reversals`
Membuat koreksi jurnal pembalik.

```json
{
  "txId": "TX-2026-000001",
  "reversalReason": "Salah memilih pos dana rekening tujuan"
}
```

**Response Sukses (200 OK):**
```json
{
  "success": true,
  "message": "Reversal transaksi TX-2026-000001 berhasil dibuat dengan nomor pembalik TX-2026-881920.",
  "data": {
    "original": {
      "id": "TX-2026-000001",
      "isReversed": true,
      "reversalTxId": "TX-2026-881920",
      "reversalReason": "Salah memilih pos dana rekening tujuan"
    },
    "reversal": {
      "id": "TX-2026-881920",
      "reversalTxId": "TX-2026-000001",
      "amount": 4750000,
      "journal": { "isBalanced": true }
    }
  }
}
```
