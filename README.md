# CHURCH FINANCE INTELLIGENCE PLATFORM ⛪💼
## Enterprise Financial Management, Treasury, Audit, Automation & AI

Sistem kecerdasan dan tata kelola keuangan gereja terpadu berskala enterprise berbasis **Next.js (App Router), TypeScript, PostgreSQL, Prisma, Tailwind CSS, shadcn/ui, dan Recharts**.

---

## 🏛️ Fondasi Akuntansi & Integritas
Sistem mengadopsi standar akuntansi organisasi nirlaba (ISAK 35 / PSAK 45) dengan **8 Kaidah Emas Akuntansi**:
1. **Tabungan Anggota adalah Liabilitas (Akun `2101`)**, bukan pendapatan gereja.
2. **Transfer Antar Rekening Kas/Bank adalah Netral**, bukan pemasukan atau beban.
3. **Pelunasan Pokok Hutang adalah Penurunan Liabilitas**, bukan beban operasional.
4. **Janji Iman / Komitmen Donasi adalah Non-Kas**, baru diakui saat kas riil diterima.
5. **Pemisahan Ketat Dana Terikat (*Restricted Funds*)** dari Dana Operasional Umum.
6. **Traceability Penuh**: Seluruh transaksi memiliki ID unik, batch idempoten, pembuat, approver, dan tautan bukti fisik.
7. **Zero Hard Delete**: Koreksi transaksi posted hanya melalui mekanisme *Void / Reversal* dengan alasan audit.
8. **AI Strictly Read-Only**: Asisten AI tidak memiliki akses tulis atau persetujuan transaksi finansial.

---

## 🛠️ Stack Teknologi
- **Frontend:** Next.js (App Router), TypeScript (Strict Mode), Tailwind CSS, Lucide Icons, Recharts, React Hook Form, Zod.
- **Backend:** Next.js Server Actions & API Routes, Zod Validation, Structured Logger.
- **Database:** PostgreSQL (Primary Source of Truth), Prisma ORM (`DECIMAL(19, 2)` untuk presisi moneter).
- **Pengujian:** Vitest.
- **Otomasi & Integrasi (Opsional):** Telegram Bot API resmi, Ollama (AI lokal), Google Sheets API (lapisan ekspor/sinkronisasi).

---

## 🚀 Panduan Memulai Cepat (Local Development)

### 1. Prasyarat
- Node.js LTS (`v20+` atau `v24+`)
- Docker & Docker Compose (untuk PostgreSQL lokal)
- Git

### 2. Instalasi & Setup Database
```bash
# Clone atau buka repositori
cd "c:\CHURCH FINANCE INTELLIGENCE PLATFORM"

# Install dependensi
npm install

# Jalankan PostgreSQL via Docker Compose
docker compose up -d

# Generate Prisma Client & Migrasi
npx prisma generate
npx prisma migrate dev --name init

# Jalankan pengujian otomatis
npm test

# Jalankan server development
npm run dev
```

Kunjungi `http://localhost:3000` di peramban Anda.
Endpoint health check dapat diakses di `http://localhost:3000/api/health`.

---

## 📑 Struktur Navigasi Aplikasi (Bahasa Indonesia)
- **A. DASHBOARD:** Ringkasan Keuangan, Dashboard Pengurus, Dashboard Bendahara, Dashboard Anggota, Dashboard Kegiatan.
- **B. TRANSAKSI:** Pusat Transaksi, Pemasukan, Pengeluaran, Transfer, Transaksi Draft, Persetujuan Transaksi, Reversal & Koreksi, Riwayat Transaksi.
- **C. KEUANGAN GEREJA:** Persembahan, Persepuluhan, Pencarian Dana, Donasi, Dana Khusus, Kas & Rekening Bank, Rekonsiliasi, Utang, Piutang, Kewajiban.
- **D. KEUANGAN ANGGOTA:** Data Anggota, Tabungan Anggota, Iuran Anggota, Kewajiban Anggota, Pembayaran Anggota, Riwayat Keuangan Anggota.
- **E. KEGIATAN & PROGRAM:** Kegiatan, Program, Pengelolaan Anggaran Kegiatan, Realisasi Kegiatan, Laporan Kegiatan, Pengajuan Dana.
- **F. PERENCANAAN & PENGENDALIAN:** Anggaran Tahunan, Anggaran Bulanan, Perencanaan Keuangan, Alokasi Dana, Komitmen Keuangan, Kalender Keuangan.
- **G. FINANCIAL INTELLIGENCE:** Financial Simulation, What-If Calculator, Scenario Comparison, Cash Flow Forecast, Financial Risk Analysis, Financial Health Analysis, Budget Performance, Decision Analysis, Financial Recommendations.
- **H. REPORTING & AUDIT:** 27 jenis laporan keuangan, Laporan Audit, Export Center (CSV/XLSX/PDF).
- **I. AUTOMATION:** Telegram Bot, Automation Center, Scheduled Reports, Notification Center, AI Financial Assistant.
- **J. SYSTEM & GOVERNANCE:** User Management, Role & Permission, Audit Log, Security Center, Backup & Restore, Database Health, System Settings.

---

## 📄 Lisensi
Perangkat lunak ini dikembangkan khusus untuk tata kelola keuangan gereja yang akuntabel, transparan, dan terpercaya.
