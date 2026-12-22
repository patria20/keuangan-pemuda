# NEW PLATFORM ROADMAP
## Church Finance Intelligence Platform — Milestone 0–14

Setiap milestone harus diimplementasikan, diuji secara otomatis, didokumentasikan, dan diverifikasi sebelum melangkah ke milestone berikutnya.

| Milestone | Nama | Ruang Lingkup Utama | Status |
|---|---|---|---|
| **0** | Project Discovery & Migration | Inspeksi proyek legacy `C:\CHURCH-FINANCE-AI`, pemetaan risiko, arsitektur, keamanan, biaya, dan strategi migrasi. | **VERIFIED** |
| **1** | Architecture & Foundation | Setup Next.js App Router, TypeScript strict, Tailwind CSS, Docker Compose (PostgreSQL), Prisma, health check, logging, Vitest. | `NOT STARTED` |
| **2** | Database & Security Foundation | Skema PostgreSQL lengkap, migrasi Prisma, autentikasi (password hashing, sesi, lockout, RBAC 9 peran), dan infrastruktur Audit Log. | `NOT STARTED` |
| **3** | Design System & App Shell | Design tokens (Deep Navy & neutral light), shadcn/ui, Sidebar navigasi Bahasa Indonesia, header global, layout responsif (360px–1920px). | `NOT STARTED` |
| **4** | Main Financial Dashboard | 10 KPI Cards dengan definisi terukur, filter global konsisten, chart Recharts, dan panel insight berbasis data aktual. | `NOT STARTED` |
| **5** | Transaction Engine | Pusat Transaksi, Pemasukan, Pengeluaran, Transfer, Draft, Approval bertingkat, Posting atomik, Reversal/Koreksi (Zero Hard Delete). | `NOT STARTED` |
| **6** | Financial Management Modules | Kas & Bank, Pos Dana (Terikat/Bebas), Persembahan, Fundraising, Keuangan Anggota (Tabungan/Iuran), Kegiatan, Utang/Piutang. | `NOT STARTED` |
| **7** | Budget & Allocation | Anggaran tahunan/bulanan, alokasi dana, realisasi vs komitmen, varians anggaran, dan peringatan ambang batas. | `NOT STARTED` |
| **8** | Simulation & Financial Intelligence | Simulation Center (terisolasi), What-If Calculator, perbandingan skenario, Forecast 3/6/12 bulan, dan Financial Risk Engine. | `NOT STARTED` |
| **9** | Reporting & Audit | 27 jenis laporan Bahasa Indonesia, ekspor CSV/XLSX/PDF, rekonsiliasi bank, penutupan periode, dan Audit Center. | `NOT STARTED` |
| **10** | Telegram & Automation | Telegram Bot terautentikasi (notifikasi, ringkasan, perintah RBAC) & Automation Engine berbasis job queue PostgreSQL. | `NOT STARTED` |
| **11** | Google Sheets Integration | Template spreadsheet 27 sheet Bahasa Indonesia, ekspor terkontrol, validasi impor, dan sinkronisasi satu arah dari PostgreSQL. | `NOT STARTED` |
| **12** | AI Financial Assistant | Integrasi opsional Ollama (lokal), analisis laporan agregat tanpa PII, proteksi prompt injection, mode read-only mutlak. | `NOT STARTED` |
| **13** | Backup & Disaster Recovery | Backup otomatis/manual terenkripsi, verifikasi integritas checksum, retensi, dan uji coba restore sesuai runbook. | `NOT STARTED` |
| **14** | Final QA & Hardening | Uji regresi penuh, uji akuntansi, uji keamanan (OWASP), uji responsif lintas viewport, dan laporan kesiapan produksi. | `NOT STARTED` |
