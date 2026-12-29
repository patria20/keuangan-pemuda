/**
 * Canonical Church Finance Master Data & Governance Registry
 * Shared across Accounting, Transactions, Dashboard, Reports, and Governance.
 */

import { AccountCategory, NormalBalance } from "@prisma/client";
import { CHURCH_BRAND } from "@/config/brand";

export interface ChartAccount {
  code: string;
  name: string;
  category: AccountCategory;
  normalBalance: NormalBalance;
  description: string;
  isActive: boolean;
}

export interface TransactionCategoryItem {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  accountCode: string;
  description: string;
  isActive: boolean;
}

export interface ChurchSettings {
  churchName: string;
  regionName: string;
  legalEntityNumber: string;
  address: string;
  pastorName: string;
  secretaryName: string;
  youthChairName: string;
  youthTreasurerName: string;
  fiscalYear: number;
  currency: "IDR";
  timezone: "Asia/Makassar" | "Asia/Jakarta";
  tier1AutoMax: number;
  tier2TreasurerMax: number;
  largeTxAlertThreshold: number;
  closedPeriods: string[]; // YYYY-MM periods locked against posting/reversal
  accountingPolicyNotes: string;
}

export const INITIAL_COA: ChartAccount[] = [
  // 1xxx Aset
  { code: "1101", name: "Kas Kecil Tunai (Brankas Gereja)", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Kas fisik tunai di bendahara", isActive: true },
  { code: "1102", name: "Bank BCA — Rekening Operasional", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Rekening operasional harian gereja", isActive: true },
  { code: "1103", name: "Bank BNI — Rekening Pembangunan", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Rekening khusus dana pembangunan", isActive: true },
  { code: "1104", name: "Bank BRI — Rekening Dana Misi", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Rekening khusus misi dan diakonia", isActive: true },
  { code: "1105", name: "Deposito Dana Cadangan Abadi", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Simpanan berjangka cadangan gereja", isActive: true },
  { code: "1201", name: "Piutang Panitia / Talangan Kegiatan", category: AccountCategory.ASSET, normalBalance: NormalBalance.DEBIT, description: "Uang muka kegiatan menunggu LPJ", isActive: true },

  // 2xxx Liabilitas
  { code: "2101", name: "Titipan Tabungan Anggota (Kustodian)", category: AccountCategory.LIABILITY, normalBalance: NormalBalance.CREDIT, description: "Tabungan jemaat (Liabilitas, bukan pendapatan)", isActive: true },
  { code: "2102", name: "Hutang Vendor & Tagihan Pihak Ketiga", category: AccountCategory.LIABILITY, normalBalance: NormalBalance.CREDIT, description: "Kewajiban jangka pendek vendor", isActive: true },
  { code: "2103", name: "Titipan Iuran Komisi Pemuda & Kategorial", category: AccountCategory.LIABILITY, normalBalance: NormalBalance.CREDIT, description: "Kas titipan komisi pemuda/kategorial", isActive: true },

  // 3xxx Aset Neto
  { code: "3101", name: "Aset Neto Tidak Terikat (Umum)", category: AccountCategory.EQUITY, normalBalance: NormalBalance.CREDIT, description: "Akumulasi saldo dana bebas", isActive: true },
  { code: "3201", name: "Aset Neto Terikat Pembangunan", category: AccountCategory.EQUITY, normalBalance: NormalBalance.CREDIT, description: "Akumulasi saldo dana pembangunan", isActive: true },
  { code: "3202", name: "Aset Neto Terikat Diakonia & Misi", category: AccountCategory.EQUITY, normalBalance: NormalBalance.CREDIT, description: "Akumulasi dana sosial dan misi", isActive: true },
  { code: "3301", name: "Aset Neto Terikat Permanen (Abadi)", category: AccountCategory.EQUITY, normalBalance: NormalBalance.CREDIT, description: "Dana abadi gereja", isActive: true },

  // 4xxx Pendapatan
  { code: "4101", name: "Persembahan Kolekte Ibadah Umum", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Kolekte ibadah minggu dan raya", isActive: true },
  { code: "4102", name: "Persembahan Persepuluhan Jemaat", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Perpuluhan rutin jemaat", isActive: true },
  { code: "4103", name: "Persembahan Syukur & Buah Sulung", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Ucapan syukur khusus", isActive: true },
  { code: "4201", name: "Donasi Khusus Pembangunan Gedung", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Sumbangan terikat pembangunan", isActive: true },
  { code: "4202", name: "Donasi Aksi Sosial & Diakonia", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Donasi bantuan sosial & bencana", isActive: true },
  { code: "4203", name: "Persembahan Misi & Penginjilan", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Dukungan misi gereja", isActive: true },
  { code: "4301", name: "Pendapatan Jasa Giro & Lainnya", category: AccountCategory.REVENUE, normalBalance: NormalBalance.CREDIT, description: "Bunga bank dan lain-lain", isActive: true },

  // 5xxx Beban
  { code: "5101", name: "Honorarium Pelayan & Pembicara", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Tali kasih dan honor pengkhotbah", isActive: true },
  { code: "5102", name: "Tunjangan Staf & Karyawan Gereja", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Gaji koster dan staf administrasi", isActive: true },
  { code: "5201", name: "Beban Utilitas (Listrik, Air, Internet)", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "PLN, PAM, internet gedung", isActive: true },
  { code: "5202", name: "Perlengkapan Kantor & Ibadah", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "ATK dan perlengkapan ibadah", isActive: true },
  { code: "5204", name: "Peralatan Sound & Multimedia", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Audio, proyektor, livestream", isActive: true },
  { code: "5205", name: "Pemeliharaan & Renovasi Gedung", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Renovasi dan perawatan bangunan", isActive: true },
  { code: "5301", name: "Bantuan Kasih Diakonia Jemaat", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Santunan sakit, duka, sosial", isActive: true },
  { code: "5302", name: "Dukungan Misi & Pos Pelayanan", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Pembiayaan pos PI dan misi", isActive: true },
  { code: "5401", name: "Beban Administrasi Bank & Perizinan", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Biaya admin bank dan perizinan", isActive: true },
  { code: "5501", name: "Beban Kegiatan & Program Jemaat", category: AccountCategory.EXPENSE, normalBalance: NormalBalance.DEBIT, description: "Pembiayaan kegiatan komisi/panitia", isActive: true },
];

export const INITIAL_CATEGORIES: TransactionCategoryItem[] = [
  { id: "CAT-KLK", name: "Kolekte Ibadah Minggu", type: "INCOME", accountCode: "4101", description: "Kolekte ibadah umum", isActive: true },
  { id: "CAT-PPL", name: "Persembahan Perpuluhan", type: "INCOME", accountCode: "4102", description: "Persepuluhan jemaat", isActive: true },
  { id: "CAT-DON", name: "Donasi / Sumbangan", type: "INCOME", accountCode: "4103", description: "Ucapan syukur dan donasi umum", isActive: true },
  { id: "CAT-MIS", name: "Persembahan Misi", type: "INCOME", accountCode: "4203", description: "Penerimaan dana misi", isActive: true },
  { id: "CAT-DIA", name: "Dana Diakonia", type: "INCOME", accountCode: "4202", description: "Donasi sosial dan diakonia", isActive: true },
  { id: "CAT-BLD", name: "Dana Pembangunan", type: "INCOME", accountCode: "4201", description: "Donasi khusus pembangunan gedung", isActive: true },
  { id: "CAT-LIN", name: "Pemasukan Lain-lain", type: "INCOME", accountCode: "4301", description: "Jasa giro dan penerimaan sah lain", isActive: true },

  { id: "CAT-HON", name: "Honor Staf & Pelayan", type: "EXPENSE", accountCode: "5101", description: "Honor pengkhotbah dan pelayan", isActive: true },
  { id: "CAT-UTL", name: "Utilitas (Listrik, Air, Internet)", type: "EXPENSE", accountCode: "5201", description: "Tagihan rutin utilitas", isActive: true },
  { id: "CAT-ATK", name: "Alat Tulis & Keperluan Kantor", type: "EXPENSE", accountCode: "5202", description: "ATK dan supplies ibadah", isActive: true },
  { id: "CAT-SND", name: "Peralatan Sound & Multimedia", type: "EXPENSE", accountCode: "5204", description: "Peralatan audio dan proyektor", isActive: true },
  { id: "CAT-KGT", name: "Biaya Kegiatan & Program", type: "EXPENSE", accountCode: "5501", description: "Belanja kegiatan gereja", isActive: true },
  { id: "CAT-RNV", name: "Renovasi & Pemeliharaan Gedung", type: "EXPENSE", accountCode: "5205", description: "Pemeliharaan fisik gedung", isActive: true },
  { id: "CAT-ADM", name: "Biaya Administrasi & Perizinan", type: "EXPENSE", accountCode: "5401", description: "Biaya administrasi bank/kantor", isActive: true },
  { id: "CAT-EXP-DIA", name: "Bantuan Diakonia Jemaat", type: "EXPENSE", accountCode: "5301", description: "Bantuan kasih warga jemaat", isActive: true },
  { id: "CAT-EXP-MIS", name: "Dana Misi & Penginjilan", type: "EXPENSE", accountCode: "5302", description: "Pengeluaran dukungan misi", isActive: true },
  { id: "CAT-EXT", name: "Pengeluaran Lain-lain", type: "EXPENSE", accountCode: "5401", description: "Pengeluaran insidental operasional", isActive: true },
  { id: "CAT-TRANSFER", name: "Transfer Antar Kas/Bank", type: "TRANSFER", accountCode: "1102", description: "Pemindahan saldo internal aset", isActive: true },
];

const globalMaster = globalThis as unknown as {
  __cfCoaStore?: Map<string, ChartAccount>;
  __cfCategoriesStore?: Map<string, TransactionCategoryItem>;
  __cfChurchSettings?: ChurchSettings;
};

const coaStore: Map<string, ChartAccount> =
  globalMaster.__cfCoaStore ?? new Map(INITIAL_COA.map((a) => [a.code, { ...a }]));
const categoriesStore: Map<string, TransactionCategoryItem> =
  globalMaster.__cfCategoriesStore ??
  new Map(INITIAL_CATEGORIES.map((c) => [c.id, { ...c }]));

globalMaster.__cfCoaStore = coaStore;
globalMaster.__cfCategoriesStore = categoriesStore;

if (!globalMaster.__cfChurchSettings) {
  globalMaster.__cfChurchSettings = {
    churchName: CHURCH_BRAND.officialName,
    regionName: CHURCH_BRAND.regionName,
    legalEntityNumber: "",
    address: CHURCH_BRAND.defaults.address,
    pastorName: CHURCH_BRAND.defaults.pastorName,
    secretaryName: CHURCH_BRAND.defaults.secretaryName,
    youthChairName: CHURCH_BRAND.defaults.youthChairName,
    youthTreasurerName: CHURCH_BRAND.defaults.youthTreasurerName,
    fiscalYear: 2026,
    currency: "IDR",
    timezone: "Asia/Makassar",
    tier1AutoMax: 500000,
    tier2TreasurerMax: 5000000,
    largeTxAlertThreshold: 10000000,
    closedPeriods: ["2025-12", "2026-01", "2026-02", "2026-03"],
    accountingPolicyNotes:
      "Pencatatan keuangan Komisi Pelayanan Pemuda Jemaat GMIM Bukit Hermon Kinaleosan dengan pemisahan Dana Umum, Dana Terikat, Tabungan Anggota (Liabilitas 2101), serta Persembahan Ibadah terpisah. Zona waktu resmi: Asia/Makassar (WITA).",
  };
}

export class MasterDataService {
  static getCoa(): ChartAccount[] {
    return Array.from(coaStore.values()).sort((a, b) => a.code.localeCompare(b.code));
  }

  static getAccountByCode(code: string): ChartAccount | undefined {
    return coaStore.get(code);
  }

  static upsertAccount(acc: ChartAccount): ChartAccount {
    coaStore.set(acc.code, { ...acc });
    return acc;
  }

  static getCategories(type?: "INCOME" | "EXPENSE" | "TRANSFER"): TransactionCategoryItem[] {
    const list = Array.from(categoriesStore.values());
    return type ? list.filter((c) => c.type === type) : list;
  }

  static getCategoryById(id: string): TransactionCategoryItem | undefined {
    return categoriesStore.get(id);
  }

  static getCategoryNameMap(): Record<string, string> {
    const map: Record<string, string> = {};
    for (const c of categoriesStore.values()) {
      map[c.id] = c.name;
    }
    return map;
  }

  static upsertCategory(cat: TransactionCategoryItem): TransactionCategoryItem {
    categoriesStore.set(cat.id, { ...cat });
    return cat;
  }

  static getSettings(): ChurchSettings {
    return {
      ...globalMaster.__cfChurchSettings!,
      closedPeriods: [...globalMaster.__cfChurchSettings!.closedPeriods],
    };
  }

  static updateSettings(patch: Partial<ChurchSettings>): ChurchSettings {
    globalMaster.__cfChurchSettings = {
      ...globalMaster.__cfChurchSettings!,
      ...patch,
      closedPeriods: patch.closedPeriods
        ? Array.from(new Set(patch.closedPeriods)).sort()
        : globalMaster.__cfChurchSettings!.closedPeriods,
    };
    return this.getSettings();
  }

  static isPeriodClosed(txDate: string): boolean {
    const periodYm = txDate.slice(0, 7);
    return globalMaster.__cfChurchSettings!.closedPeriods.includes(periodYm);
  }

  static toggleClosedPeriod(periodYm: string, close: boolean): string[] {
    const current = new Set(globalMaster.__cfChurchSettings!.closedPeriods);
    if (close) {
      current.add(periodYm);
    } else {
      current.delete(periodYm);
    }
    globalMaster.__cfChurchSettings!.closedPeriods = Array.from(current).sort();
    return [...globalMaster.__cfChurchSettings!.closedPeriods];
  }
}
