import { PrismaClient, Role, AccountCategory, NormalBalance, FundType } from "@prisma/client";
import * as crypto from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function seedDatabase() {
  console.log("Starting idempotent database seed for Pemuda GMIM Finance (Single-Owner)...");

  // 1. SYSTEM CONFIGURATIONS
  const configs = [
    { configKey: "SCHEMA_VERSION", category: "SYSTEM", paramName: "Schema Version", paramValue: "3.0.0", dataType: "STRING", description: "Versi skema Pemuda GMIM Finance" },
    { configKey: "TIMEZONE", category: "SYSTEM", paramName: "Zona Waktu Resmi", paramValue: "Asia/Makassar", dataType: "STRING", description: "WITA (UTC+8)" },
    { configKey: "CURRENCY", category: "SYSTEM", paramName: "Mata Uang Utama", paramValue: "IDR", dataType: "STRING", description: "Rupiah Indonesia" },
    { configKey: "TELEGRAM_ACCESS_MODE", category: "TELEGRAM", paramName: "Mode Akses Bot", paramValue: "ANYONE_DRAFT", dataType: "STRING", description: "Semua pengirim membuat draft; konfirmasi hanya OWNER" },
    { configKey: "AI_STRATEGY", category: "AI", paramName: "Strategi AI", paramValue: "HYBRID", dataType: "STRING", description: "Rules engine + AI" },
    { configKey: "FINANCIAL_YEAR", category: "FINANCIAL_PERIOD", paramName: "Tahun Buku Aktif", paramValue: "2026", dataType: "NUMBER", description: "Tahun anggaran berjalan" },
  ];

  for (const cfg of configs) {
    await prisma.systemConfig.upsert({
      where: { configKey: cfg.configKey },
      update: { paramValue: cfg.paramValue, updatedAt: new Date() },
      create: { ...cfg, updatedBy: "SYSTEM_SEED" },
    });
  }

  // 2. CHART OF ACCOUNTS (Pemuda GMIM)
  const accounts = [
    { code: "1101", name: "Kas Tunai Pemuda GMIM", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Kas fisik tunai di tangan bendahara" },
    { code: "1102", name: "Rekening Bank BCA Pemuda", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Rekening bank operasional Pemuda GMIM" },
    { code: "1103", name: "Rekening Bank BNI / Lainnya", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Rekening bank cadangan/kegiatan" },
    { code: "1104", name: "E-Wallet / QRIS Pemuda", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Saldo e-wallet dan QRIS Pemuda GMIM" },
    { code: "1201", name: "Piutang Pencarian Dana", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Piutang penjualan/pencarian dana belum dibayar" },
    { code: "1202", name: "Piutang Internal (Rahasia)", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Pinjaman internal OWNER - rahasia" },
    { code: "2101", name: "Titipan Tabungan Anggota", category: AccountCategory.LIABILITY, normalBalance: NormalBalance.CREDIT, description: "Tabungan anggota (bukan pendapatan organisasi)" },
    { code: "2102", name: "Utang Organisasi / Vendor", category: AccountCategory.LIABILITY, normalBalance: NormalBalance.CREDIT, description: "Kewajiban pembayaran kepada vendor/pihak ketiga" },
    { code: "3101", name: "Aset Neto Tidak Terikat", category: AccountCategory.EQUITY, normalBalance: NormalBalance.CREDIT, description: "Saldo bersih dana umum Pemuda GMIM" },
    { code: "3201", name: "Aset Neto Terikat Kegiatan", category: AccountCategory.EQUITY, normalBalance: NormalBalance.CREDIT, description: "Saldo bersih dana terikat kegiatan" },
    { code: "4101", name: "Pemasukan Iuran Anggota", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Penerimaan iuran rutin/khusus pemuda" },
    { code: "4102", name: "Pemasukan Donasi & Sumbangan", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Donasi dan sumbangan untuk Pemuda GMIM" },
    { code: "4103", name: "Pemasukan Pencarian Dana", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Penerimaan kas aktual dari penjualan/fundraising" },
    { code: "4199", name: "Pemasukan Lainnya", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Pemasukan lain yang sah" },
    { code: "5101", name: "Beban Konsumsi Kegiatan", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Konsumsi rapat, ibadah, dan kegiatan" },
    { code: "5102", name: "Beban Transportasi", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Transportasi kegiatan pemuda" },
    { code: "5103", name: "Beban Perlengkapan & ATK", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Perlengkapan ibadah, kegiatan, dan alat tulis" },
    { code: "5104", name: "Beban Modal Pencarian Dana", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Modal bahan/barang pencarian dana" },
    { code: "5105", name: "Beban Utilitas & Komunikasi", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Listrik, air, internet, pulsa" },
    { code: "5106", name: "Beban Sosial & Diakonia", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Bantuan kasih/diakonia pemuda" },
    { code: "5199", name: "Beban Lainnya", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Pengeluaran operasional lainnya" },
  ];

  for (const acc of accounts) {
    await prisma.account.upsert({
      where: { code: acc.code },
      update: { name: acc.name, category: acc.category, normalBalance: acc.normalBalance, description: acc.description },
      create: { ...acc, initialBalance: 0, currentBalance: 0 },
    });
  }

  // 3. FUNDS
  const funds = [
    { id: "FND-GEN", name: "Dana Umum Pemuda GMIM", type: FundType.UNRESTRICTED, description: "Dana operasional umum Pemuda GMIM" },
    { id: "FND-ACT", name: "Dana Kegiatan", type: FundType.RESTRICTED_TEMPORARY, description: "Dana terikat untuk kegiatan khusus (Natal, Retreat, dll)" },
    { id: "FND-DIA", name: "Dana Sosial & Diakonia", type: FundType.RESTRICTED_TEMPORARY, description: "Dana bantuan sosial & diakonia" },
    { id: "FND-MBR", name: "Titipan Tabungan Anggota", type: FundType.RESTRICTED_PERMANENT, description: "Liabilitas tabungan anggota (bukan kas operasional)" },
  ];

  for (const f of funds) {
    await prisma.fund.upsert({
      where: { id: f.id },
      update: { name: f.name, type: f.type, description: f.description },
      create: { ...f, openingBalance: 0, currentBalance: 0 },
    });
  }

  // 4. FINANCIAL ACCOUNTS (Kas, Bank, E-Wallet)
  const cashBanks = [
    { id: "CB-CASH-01", accountCode: "1101", bankName: "Kas Tunai Pemuda", accountNumber: "-", accountHolder: "Bendahara Pemuda GMIM" },
    { id: "CB-BANK-BCA", accountCode: "1102", bankName: "Bank BCA", accountNumber: "-", accountHolder: "Pemuda GMIM" },
    { id: "CB-EWALLET-01", accountCode: "1104", bankName: "E-Wallet / QRIS", accountNumber: "-", accountHolder: "Pemuda GMIM" },
  ];

  for (const cb of cashBanks) {
    await prisma.cashBankAccount.upsert({
      where: { id: cb.id },
      update: { bankName: cb.bankName },
      create: { ...cb, openingBalance: 0, currentBalance: 0 },
    });
  }

  // 5. TRANSACTION CATEGORIES
  const categories = [
    { id: "CAT-IUR", name: "Iuran Anggota", type: "INCOME", accountCode: "4101" },
    { id: "CAT-DON", name: "Donasi & Sumbangan", type: "INCOME", accountCode: "4102" },
    { id: "CAT-FND", name: "Pencarian Dana", type: "INCOME", accountCode: "4103" },
    { id: "CAT-KGT", name: "Konsumsi Kegiatan", type: "EXPENSE", accountCode: "5101" },
    { id: "CAT-TRN", name: "Transportasi", type: "EXPENSE", accountCode: "5102" },
    { id: "CAT-ATK", name: "Perlengkapan & ATK", type: "EXPENSE", accountCode: "5103" },
    { id: "CAT-MDL", name: "Modal Pencarian Dana", type: "EXPENSE", accountCode: "5104" },
    { id: "CAT-UTL", name: "Utilitas & Komunikasi", type: "EXPENSE", accountCode: "5105" },
    { id: "CAT-EXP-DIA", name: "Sosial & Diakonia", type: "EXPENSE", accountCode: "5106" },
    { id: "CAT-TRF", name: "Transfer Antar Akun", type: "TRANSFER", accountCode: "1102" },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { id: cat.id },
      update: { name: cat.name, type: cat.type, accountCode: cat.accountCode },
      create: { ...cat },
    });
  }

  // 6. DEFAULT WITA SCHEDULES
  const schedules = [
    { key: "SABTU_19_KELENGKAPAN", title: "Sabtu 19.00 WITA — Kelengkapan Catatan & Pemeriksaan Persembahan", timezone: "Asia/Makassar", dayOfWeek: "SABTU", timeWita: "19:00", isEnabled: true, maxFollowUpReminders: 2 },
    { key: "MINGGU_PERSEMBAHAN", title: "Minggu Setelah Ibadah — Pengingat Pencatatan Persembahan Aktual", timezone: "Asia/Makassar", dayOfWeek: "MINGGU", timeWita: "12:30", isEnabled: true, maxFollowUpReminders: 3 },
    { key: "SABTU_MALAM_BACKUP_LAPORAN", title: "Sabtu Malam — Backup Mingguan, Sync Sheets & Laporan Mingguan", timezone: "Asia/Makassar", dayOfWeek: "SABTU", timeWita: "22:00", isEnabled: true, maxFollowUpReminders: 2 },
  ];

  for (const s of schedules) {
    await prisma.scheduleConfig.upsert({
      where: { key: s.key },
      update: { title: s.title, timezone: s.timezone },
      create: s,
    });
  }

  // 7. SINGLE OWNER ACCOUNT (requires OWNER_INITIAL_PASSWORD env var — never hardcoded!)
  const ownerUsername = (process.env.OWNER_USERNAME || "owner").trim();
  const ownerFullName = (process.env.OWNER_FULL_NAME || "Bendahara Pemuda GMIM").trim();
  const ownerPassword = process.env.OWNER_INITIAL_PASSWORD;
  const ownerTelegramId = process.env.OWNER_TELEGRAM_ID?.trim() || null;

  if (!ownerPassword || ownerPassword.length < 10) {
    console.warn("WARNING: OWNER_INITIAL_PASSWORD not set or < 10 chars. Skipping OWNER account creation.");
  } else {
    await prisma.user.upsert({
      where: { username: ownerUsername },
      update: {
        fullName: ownerFullName,
        role: Role.OWNER,
        telegramUserId: ownerTelegramId,
      },
      create: {
        username: ownerUsername,
        passwordHash: hashPassword(ownerPassword),
        fullName: ownerFullName,
        role: Role.OWNER,
        department: "PEMUDA GMIM",
        telegramUserId: ownerTelegramId,
        isActive: true,
        mustChangePassword: true,
      },
    });
    console.log(`OWNER account '${ownerUsername}' ensured (mustChangePassword=true).`);
  }

  console.log("Seed completed successfully (COA, Funds, Cash/Bank/E-Wallet, Categories, WITA Schedules).");
}

if (require.main === module) {
  seedDatabase()
    .catch((e) => {
      console.error("Seed error:", e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
