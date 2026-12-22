# MILESTONE 4 — DASHBOARD SPECIFICATION
## Church Finance Intelligence Platform

---

## 1. Definisi Indikator Kinerja Utama (KPI Cards)

### A. Total Pemasukan
- **Definisi:** Total penerimaan kas dari persembahan kantong, perpuluhan transfer, dan donasi sah non-reversal dalam batas periode filter terpilih.
- **Formula:** $\sum \text{Amount } (\text{txType} = \text{INCOME} \land \neg \text{isReversed})$
- **Perbandingan:** Dihitung terhadap periode yang sama pada bulan sebelumnya (MoM % diff).

### B. Total Pengeluaran
- **Definisi:** Total belanja operasional gereja, gaji/tunjangan staf, pemeliharaan gedung, dan bantuan sosial diakonia yang disetujui.
- **Formula:** $\sum \text{Amount } (\text{txType} = \text{EXPENSE} \land \neg \text{isReversed})$
- **Perbandingan:** Persentase perubahan terhadap pengeluaran periode sebelumnya.

### C. Surplus / (Defisit)
- **Definisi:** Selisih bersih antara total pemasukan kas dan total pengeluaran kas berjalan.
- **Formula:** $\text{Total Pemasukan} - \text{Total Pengeluaran}$
- **Indikator:** Status `SURPLUS BERJALAN` (Hijau Emerald jika $\ge 0$) atau `DEFISIT OPERASIONAL` (Merah Rose jika $< 0$).

### D. Saldo Kas & Bank
- **Definisi:** Total nilai aset likuid gereja yang tersimpan di brankas fisik tunai (Kasir) dan seluruh rekening bank resmi.
- **Formula:** $\sum \text{CashBankAccount.currentBalance}$

---

## 2. Filter Global Multi-Dimensi

1. **Periode:**
   - `THIS_MONTH`: Tanggal 1 s.d. akhir bulan berjalan.
   - `LAST_MONTH`: Tanggal 1 s.d. akhir bulan lalu.
   - `LAST_7_DAYS`: 7 hari ke belakang dari tanggal hari ini.
   - `TODAY`: Hari ini saja.
   - `THIS_YEAR`: 1 Januari s.d. 31 Desember tahun berjalan.
   - `CUSTOM`: Rentang tanggal fleksibel (`startDate` dan `endDate`).
2. **Pos Kelompok Dana:**
   - `ALL` (Semua Pos Dana), `FND-GEN` (Dana Bebas), `FND-BLD` (Dana Pembangunan), `FND-DIA` (Dana Diakonia), `FND-MBR` (Dana Titipan).
3. **Rekening Kas & Bank:**
   - `ALL` (Semua Akun), `CB-CASH-01` (Kas Tunai), `CB-BANK-BCA`, `CB-BANK-MANDIRI`, `CB-QRIS-01`.

---

## 3. Aturan Analitik Financial Insights (Rules Engine)

1. **Aturan Defisit (Prioritas HIGH):**
   Terpicu jika Pengeluaran > Pemasukan pada periode aktif.
2. **Aturan Pelanggaran Dana Terikat (Prioritas HIGH):**
   Terpicu jika saldo dana terikat berada pada posisi negatif ($< 0$).
3. **Aturan Ambang Batas Anggaran (Prioritas HIGH / MEDIUM):**
   - Terpicu HIGH jika realisasi belanja $\ge 100\%$ dari plafon anggaran.
   - Terpicu MEDIUM jika realisasi belanja $\ge 85\%$ dari plafon anggaran.
