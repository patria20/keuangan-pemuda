# Pengelolaan Persembahan Ibadah (Terpisah dari Kas Pemuda)

- **Prinsip Akuntansi:** Persembahan ibadah **tidak pernah** ditambahkan ke saldo Kas Pemuda (`CashBankService`).
- **Service & API:** `src/modules/offerings/offering-service.ts` (`OfferingService`), `src/app/api/persembahan/route.ts`, dan UI `src/app/keuangan/persembahan/page.tsx`.
- **Data Tercatat:** Tanggal ibadah, lokasi ibadah, jenis ibadah, nominal persembahan, penerima, status penyerahan (`BELUM_DISERAHKAN` | `DISERAHKAN` | `TERVERIFIKASI`), bukti, dan nama pencatat.
- **Laporan:** `OfferingService.getOfferingsReport()` memisahkan total terkumpul, sudah diserahkan, dan menunggu penyerahan.
