# AI Receipt Processing & OCR Categorization

- **Service:** `src/modules/telegram/receipt-ocr-service.ts` (`ReceiptOcrService`).
- **Ekstraksi:** Mengambil nama toko/merchant, tanggal (`YYYY-MM-DD`), daftar item, total nominal IDR, klasifikasi `INCOME` / `EXPENSE`, rekomendasi kategori dari `MasterDataService`, dan sumber dana (`Kas`, `Bank`, `E-Wallet`).
- **Integrasi Gemini Vision:** Mendukung pemrosesan gambar struk via `GEMINI_API_KEY` dengan fallback parser teks terstruktur yang deterministik.
- **Anti-Asumsi:** Setiap kolom yang tidak terbaca dicatat ke `missingFields[]` sehingga bot wajib bertanya kepada pencatat sebelum membuat konfirmasi.
