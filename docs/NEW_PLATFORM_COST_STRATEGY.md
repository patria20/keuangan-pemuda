# NEW PLATFORM COST STRATEGY
## Church Finance Intelligence Platform

---

## 1. Prinsip Efisiensi Biaya

Platform dirancang agar **100% dapat dikembangkan, diuji, dan dijalankan secara lokal atau self-hosted tanpa biaya lisensi perangkat lunak**.

---

## 2. Klasifikasi Komponen & Biaya

| Komponen | Teknologi | Status Biaya | Keterangan & Batasan |
|---|---|---|---|
| **Framework & UI** | Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Lucide, Recharts | **Gratis & Open-Source** | Lisensi MIT/Apache; tanpa biaya per pengguna. |
| **Backend Validation & Auth** | Zod, React Hook Form, Prisma ORM, Argon2/Bcrypt | **Gratis & Open-Source** | Berjalan di Node.js LTS tanpa layanan pihak ketiga berbayar. |
| **Database Utama** | PostgreSQL (via Docker Compose di lokal / self-hosted) | **Gratis & Open-Source** | Memerlukan perangkat keras lokal atau VPS jika di-hosting online. |
| **Background Jobs** | PostgreSQL-backed Job Queue | **Gratis** | Tidak memerlukan Redis atau layanan antrean cloud berbayar. |
| **Testing & QA** | Vitest, Testing Library, Playwright | **Gratis & Open-Source** | Berjalan lokal dan di CI. |
| **Telegram Bot** | Telegram Bot API resmi | **Gratis** | Menggunakan API resmi Telegram tanpa platform bot pihak ketiga berbayar. |
| **AI Financial Assistant** | Ollama (Model lokal, opsional) | **Gratis & Opsional** | Memerlukan RAM/CPU/GPU lokal yang memadai. Jika AI mati/tidak tersedia, aplikasi inti tetap berjalan 100% normal. |
| **Google Sheets & Drive** | Google Sheets API / Drive API | **Gratis dengan Kuota** | Memerlukan kredensial Google Cloud Project (Service Account/OAuth). Tunduk pada kuota API Google. |
| **Hosting & Domain (Produksi)** | VPS Self-Hosted / Cloud | **Berpotensi Berbayar** | Pengembangan lokal gratis; deployment online publik memerlukan domain/server yang biayanya bergantung pada penyedia. |

---

## 3. Komitmen Anti-Lock-In

- Tidak ada layanan AI berbayar (OpenAI/Anthropic/Gemini berbayar) yang dijadikan dependensi wajib.
- Fitur ekspor CSV/XLSX lokal selalu tersedia meskipun kredensial Google Sheets belum dikonfigurasi.
