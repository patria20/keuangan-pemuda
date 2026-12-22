# MILESTONE 2 — ROLE-BASED ACCESS CONTROL (RBAC) MATRIX
## Church Finance Intelligence Platform

Sistem mendefinisikan **8 Peran Eksplisit** yang ditegakkan di sisi server:

| No | Peran | Kode Enum | Deskripsi Pelayanan |
|:---|:---|:---|:---|
| 1 | **Super Admin** | `SUPER_ADMIN` | Administrator tertinggi dengan hak akses penuh ke seluruh modul, tata kelola sistem, peran, dan backup. |
| 2 | **Administrator Sistem** | `SYSTEM_ADMIN` | Pengelola teknis infrastruktur, akun pengguna, kesehatan database, dan log audit. |
| 3 | **Bendahara** | `TREASURER` | Bendahara 1 / Utama: Pengelola kas/bank, otorisasi belanja Tier 2 (< Rp 5jt), rekonsiliasi, reversal, dan laporan. |
| 4 | **Wakil Bendahara** | `DEPUTY_TREASURER` | Bendahara 2 / Pembantu: Pencatatan persembahan, pembuatan draft belanja, pencatatan iuran/tabungan jemaat. |
| 5 | **Pemeriksa / Auditor** | `AUDITOR` | Badan Pemeriksa Keuangan Gereja: Akses baca (*Read-Only*) penuh ke seluruh buku besar, transaksi, anggaran, dan log audit forensik. |
| 6 | **Pengurus / Pimpinan** | `PASTOR` | Pendeta / Gembala Sidang / Majelis: Otorisasi belanja besar Tier 3 (> Rp 5jt) dan pengesahan RAPB / anggaran tahunan. |
| 7 | **Petugas Pencatatan** | `RECORDER` | Kasir / Bookkeeper: Mencatat pemasukan kolekte dan membuat draft pengajuan belanja tanpa hak posting langsung. |
| 8 | **Pengguna Akses Terbatas** | `MEMBER` | Anggota Jemaat: Hanya dapat melihat saldo tabungan, iuran, dan warta keuangan publik miliknya sendiri. |

---

## Matriks Hak Akses Izin (Permission Matrix)

| Izin Sistem (*Permission*) | SUPER_ADMIN | SYSTEM_ADMIN | TREASURER | DEPUTY_TREASURER | AUDITOR | PASTOR | RECORDER | MEMBER |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `MANAGE_SYSTEM` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `MANAGE_USERS` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `MANAGE_ROLES` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `VIEW_AUDIT_LOGS` | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| `MANAGE_BACKUP` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `MANAGE_COA` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `MANAGE_FUNDS` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `MANAGE_ACCOUNTS` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `CREATE_INCOME` | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| `CREATE_EXPENSE_DRAFT` | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| `POST_EXPENSE_TIER1` (< Rp 500rb) | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `APPROVE_EXPENSE_TIER2` (< Rp 5jt) | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `APPROVE_EXPENSE_TIER3` (> Rp 5jt) | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `TRANSFER_CASH_BANK` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `REVERSE_TRANSACTION` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `VIEW_TRANSACTIONS` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| `MANAGE_BUDGET` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `APPROVE_BUDGET` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `VIEW_BUDGET` | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `VIEW_FINANCIAL_REPORTS` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `EXPORT_REPORTS` | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `ACCESS_INTELLIGENCE` | ✅ | ❌ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| `VIEW_MEMBER_FINANCE_SELF` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| `MANAGE_MEMBER_SAVINGS` | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
