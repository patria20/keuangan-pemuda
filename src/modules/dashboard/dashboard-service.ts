import { Role, FundType } from "@prisma/client";
import { assertPermission, Permission } from "@/modules/auth/rbac";

export type PeriodFilter =
  | "TODAY"
  | "LAST_7_DAYS"
  | "THIS_MONTH"
  | "LAST_MONTH"
  | "THIS_YEAR"
  | "CUSTOM";

export interface DashboardFilterParams {
  period?: PeriodFilter;
  startDate?: string;
  endDate?: string;
  fundId?: string;
  cashBankId?: string;
}

export interface TransactionRecord {
  id: string;
  txDate: string;
  txType: "INCOME" | "EXPENSE" | "TRANSFER" | "SAVINGS_DEPOSIT" | "SAVINGS_WITHDRAWAL";
  debitAccountCode: string;
  creditAccountCode: string;
  cashBankId?: string | null;
  fundId: string;
  amount: number;
  description: string;
  isReversed: boolean;
  approvalStatus?: string;
  reversalTxId?: string;
  categoryId?: string | null;
}

export interface FundRecord {
  id: string;
  name: string;
  type: FundType;
  currentBalance: number;
}

export interface CashBankRecord {
  id: string;
  name: string;
  code: string;
  accountNumber?: string | null;
  accountHolder?: string | null;
  currentBalance: number;
}

export interface BudgetRecord {
  id: string;
  period: string;
  categoryId: string;
  categoryName: string;
  fundId: string;
  plannedAmount: number;
  approvedAmount: number;
}

export interface FinancialInsight {
  id: string;
  title: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  explanation: string;
  supportingData: string;
  period: string;
  recommendedAction: string;
}

export interface KPICardData {
  title: string;
  amount: number;
  periodLabel: string;
  changePercentage: number | null;
  changeDirection: "UP" | "DOWN" | "NEUTRAL";
  isPositiveChange: boolean;
  tooltipText: string;
}

export interface DashboardOverviewResult {
  periodLabel: string;
  dateRange: { start: string; end: string };
  kpis: {
    income: KPICardData;
    expense: KPICardData;
    surplus: KPICardData;
    cashBank: KPICardData;
    restrictedFunds: KPICardData;
    budgetRealization: KPICardData;
  };
  trendChart: Array<{
    date: string;
    label: string;
    income: number;
    expense: number;
    net: number;
  }>;
  incomeByCategory: Array<{
    categoryId: string;
    categoryName: string;
    amount: number;
    percentage: number;
  }>;
  expenseByCategory: Array<{
    categoryId: string;
    categoryName: string;
    amount: number;
    percentage: number;
  }>;
  fundDistribution: Array<{
    id: string;
    name: string;
    type: FundType;
    amount: number;
    percentage: number;
  }>;
  budgetComparison: Array<{
    categoryName: string;
    budgeted: number;
    actual: number;
    variance: number;
    percentageUsed: number;
  }>;
  cashBankBalances: CashBankRecord[];
  recentTransactions: TransactionRecord[];
  insights: FinancialInsight[];
}

export class DashboardService {
  static resolveDateRange(
    filter: DashboardFilterParams,
    refDate = new Date()
  ): { start: string; end: string; label: string } {
    const pad = (n: number) => String(n).padStart(2, "0");
    const formatYMD = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    const now = new Date(refDate);
    const period = filter.period || "THIS_MONTH";

    if (period === "CUSTOM" && filter.startDate && filter.endDate) {
      return {
        start: filter.startDate,
        end: filter.endDate,
        label: `${filter.startDate} s.d. ${filter.endDate}`,
      };
    }

    if (period === "TODAY") {
      const todayStr = formatYMD(now);
      return { start: todayStr, end: todayStr, label: "Hari Ini" };
    }

    if (period === "LAST_7_DAYS") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      return { start: formatYMD(start), end: formatYMD(now), label: "7 Hari Terakhir" };
    }

    if (period === "LAST_MONTH") {
      const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: formatYMD(prevMonth), end: formatYMD(lastDay), label: "Bulan Lalu" };
    }

    if (period === "THIS_YEAR") {
      const start = new Date(now.getFullYear(), 0, 1);
      const end = new Date(now.getFullYear(), 11, 31);
      return { start: formatYMD(start), end: formatYMD(end), label: `Tahun ${now.getFullYear()}` };
    }

    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start: formatYMD(startMonth), end: formatYMD(endMonth), label: "Bulan Ini" };
  }

  static filterTransactions(
    transactions: TransactionRecord[],
    dateRange: { start: string; end: string },
    fundId?: string,
    cashBankId?: string
  ): TransactionRecord[] {
    return transactions.filter((tx) => {
      if (tx.isReversed) return false;
      if (tx.reversalTxId && !tx.isReversed) return false;
      if (
        tx.approvalStatus === "REJECTED" ||
        tx.approvalStatus === "CANCELLED" ||
        tx.approvalStatus === "DRAFT"
      ) {
        return false;
      }
      if (tx.txDate < dateRange.start || tx.txDate > dateRange.end) return false;
      if (fundId && fundId !== "ALL" && tx.fundId !== fundId) return false;
      if (cashBankId && cashBankId !== "ALL" && tx.cashBankId !== cashBankId) return false;
      return true;
    });
  }

  static calculateKPIs(
    currentTxs: TransactionRecord[],
    prevTxs: TransactionRecord[],
    cashBanks: CashBankRecord[],
    periodLabel: string,
    funds: FundRecord[] = [],
    budgets: BudgetRecord[] = []
  ) {
    const currentIncome = currentTxs
      .filter((t) => t.txType === "INCOME")
      .reduce((sum, t) => sum + t.amount, 0);

    const prevIncome = prevTxs
      .filter((t) => t.txType === "INCOME")
      .reduce((sum, t) => sum + t.amount, 0);

    const currentExpense = currentTxs
      .filter((t) => t.txType === "EXPENSE")
      .reduce((sum, t) => sum + t.amount, 0);

    const prevExpense = prevTxs
      .filter((t) => t.txType === "EXPENSE")
      .reduce((sum, t) => sum + t.amount, 0);

    const currentSurplus = currentIncome - currentExpense;
    const prevSurplus = prevIncome - prevExpense;

    const totalCashBank = cashBanks.reduce((sum, cb) => sum + cb.currentBalance, 0);

    const restrictedBalance = funds
      .filter(
        (f) =>
          f.type === FundType.RESTRICTED_TEMPORARY ||
          f.type === FundType.RESTRICTED_PERMANENT
      )
      .reduce((s, f) => s + f.currentBalance, 0);

    const totalBudgeted = budgets.reduce((s, b) => s + b.approvedAmount, 0);
    const budgetPct =
      totalBudgeted > 0 ? Math.round((currentExpense / totalBudgeted) * 1000) / 10 : 0;

    const calcDiffPct = (curr: number, prev: number) => {
      if (prev === 0) return null;
      return Math.round(((curr - prev) / Math.abs(prev)) * 1000) / 10;
    };

    const incomeDiff = calcDiffPct(currentIncome, prevIncome);
    const expenseDiff = calcDiffPct(currentExpense, prevExpense);
    const surplusDiff = calcDiffPct(currentSurplus, prevSurplus);

    return {
      income: {
        title: "Total Pemasukan",
        amount: currentIncome,
        periodLabel,
        changePercentage: incomeDiff,
        changeDirection: (incomeDiff === null || incomeDiff === 0
          ? "NEUTRAL"
          : incomeDiff > 0
          ? "UP"
          : "DOWN") as "UP" | "DOWN" | "NEUTRAL",
        isPositiveChange: incomeDiff !== null && incomeDiff >= 0,
        tooltipText:
          "Total penerimaan persembahan, perpuluhan, dan donasi sah non-reversal dalam periode ini.",
      },
      expense: {
        title: "Total Pengeluaran",
        amount: currentExpense,
        periodLabel,
        changePercentage: expenseDiff,
        changeDirection: (expenseDiff === null || expenseDiff === 0
          ? "NEUTRAL"
          : expenseDiff > 0
          ? "UP"
          : "DOWN") as "UP" | "DOWN" | "NEUTRAL",
        isPositiveChange: expenseDiff !== null && expenseDiff <= 0,
        tooltipText:
          "Total belanja operasional, honorarium, pemeliharaan, dan diakonia yang disetujui.",
      },
      surplus: {
        title: "Surplus / (Defisit)",
        amount: currentSurplus,
        periodLabel,
        changePercentage: surplusDiff,
        changeDirection: (surplusDiff === null || surplusDiff === 0
          ? "NEUTRAL"
          : surplusDiff > 0
          ? "UP"
          : "DOWN") as "UP" | "DOWN" | "NEUTRAL",
        isPositiveChange: currentSurplus >= 0,
        tooltipText: "Selisih bersih antara total pemasukan dan total pengeluaran kas berjalan.",
      },
      cashBank: {
        title: "Saldo Kas & Bank",
        amount: totalCashBank,
        periodLabel: "Saat Ini",
        changePercentage: null,
        changeDirection: "NEUTRAL" as const,
        isPositiveChange: totalCashBank > 0,
        tooltipText: "Total likuiditas aset kas fisik tunai dan saldo seluruh rekening bank resmi.",
      },
      restrictedFunds: {
        title: "Saldo Dana Terikat",
        amount: restrictedBalance,
        periodLabel: "Custody Terlindung",
        changePercentage:
          totalCashBank > 0
            ? Math.round((restrictedBalance / totalCashBank) * 1000) / 10
            : null,
        changeDirection: "NEUTRAL" as const,
        isPositiveChange: restrictedBalance >= 0,
        tooltipText:
          "Akumulasi dana terikat (Pembangunan, Diakonia, Misi, Tabungan Anggota) yang tidak boleh dipakai di luar peruntukannya.",
      },
      budgetRealization: {
        title: "Realisasi Anggaran",
        amount: budgetPct,
        periodLabel,
        changePercentage: budgetPct,
        changeDirection: (budgetPct > 85 ? "UP" : "NEUTRAL") as "UP" | "DOWN" | "NEUTRAL",
        isPositiveChange: budgetPct <= 85,
        tooltipText:
          "Persentase penyerapan anggaran pengeluaran aktual dibandingkan total pagu anggaran disetujui.",
      },
    };
  }

  static generateInsights(
    kpi: ReturnType<typeof DashboardService.calculateKPIs>,
    funds: FundRecord[],
    budgets: Array<{ categoryName: string; budgeted: number; actual: number; percentageUsed: number }>,
    currentTxs: TransactionRecord[] = [],
    expenseByCategory: Array<{ categoryName: string; amount: number; percentage: number }> = []
  ): FinancialInsight[] {
    const insights: FinancialInsight[] = [];

    if (kpi.surplus.amount < 0) {
      insights.push({
        id: "INS-DEFICIT",
        title: "Defisit Operasional Periode Berjalan",
        priority: "HIGH",
        explanation: `Pengeluaran (Rp ${kpi.expense.amount.toLocaleString("id-ID")}) melampaui pemasukan kas (Rp ${kpi.income.amount.toLocaleString("id-ID")}) sebesar Rp ${Math.abs(kpi.surplus.amount).toLocaleString("id-ID")}.`,
        supportingData: `Defisit: Rp ${Math.abs(kpi.surplus.amount).toLocaleString("id-ID")}`,
        period: kpi.income.periodLabel,
        recommendedAction:
          "Evaluasi belanja non-prioritas dan tinjau ulang jadwal pencairan kegiatan.",
      });
    } else {
      insights.push({
        id: "INS-HEALTHY-SURPLUS",
        title: "Kondisi Kas Berada dalam Status Surplus",
        priority: "LOW",
        explanation: `Pemasukan kas berhasil menutup seluruh beban dengan surplus operasional sebesar Rp ${kpi.surplus.amount.toLocaleString("id-ID")}.`,
        supportingData: `Surplus: Rp ${kpi.surplus.amount.toLocaleString("id-ID")}`,
        period: kpi.income.periodLabel,
        recommendedAction:
          "Pertahankan efisiensi belanja dan prioritaskan alokasi cadangan darurat abadi.",
      });
    }

    // Income drop check
    if (kpi.income.changePercentage !== null && kpi.income.changePercentage <= -10) {
      insights.push({
        id: "INS-INCOME-DROP",
        title: "Penurunan Pemasukan Signifikan",
        priority: "HIGH",
        explanation: `Total pemasukan periode ini turun ${Math.abs(kpi.income.changePercentage)}% dibanding periode sebelumnya.`,
        supportingData: `Delta: ${kpi.income.changePercentage}%`,
        period: kpi.income.periodLabel,
        recommendedAction:
          "Tinjau tren persembahan per wilayah & aktifkan simulasi penyesuaian arus kas.",
      });
    }

    for (const b of budgets) {
      if (b.percentageUsed >= 100) {
        insights.push({
          id: `INS-BUDGET-OVER-${b.categoryName}`,
          title: `Mata Anggaran Melampaui Plafon: ${b.categoryName}`,
          priority: "HIGH",
          explanation: `Realisasi belanja (${b.actual.toLocaleString("id-ID")}) telah melewati 100% dari plafon anggaran disetujui (${b.budgeted.toLocaleString("id-ID")}).`,
          supportingData: `Realisasi: ${b.percentageUsed}%`,
          period: "Tahun Buku Berjalan",
          recommendedAction:
            "Kunci pengajuan dana baru pada pos ini hingga dilakukan revisi anggaran majelis.",
        });
      } else if (b.percentageUsed >= 85) {
        insights.push({
          id: `INS-BUDGET-WARN-${b.categoryName}`,
          title: `Anggaran Mendekati Batas: ${b.categoryName}`,
          priority: "MEDIUM",
          explanation: `Realisasi belanja telah mencapai ${b.percentageUsed}% dari pagu anggaran yang ditetapkan.`,
          supportingData: `Sisa pagu: ${(100 - b.percentageUsed).toFixed(1)}%`,
          period: "Tahun Buku Berjalan",
          recommendedAction:
            "Berikan peringatan kepada ketua komisi/panitia terkait sebelum mengajukan belanja tambahan.",
        });
      }
    }

    const restrictedFunds = funds.filter(
      (f) =>
        f.type === FundType.RESTRICTED_TEMPORARY ||
        f.type === FundType.RESTRICTED_PERMANENT
    );
    for (const rf of restrictedFunds) {
      if (rf.currentBalance < 0) {
        insights.push({
          id: `INS-RESTRICTED-DEFICIT-${rf.id}`,
          title: `Pelanggaran Integritas: Saldo Negatif Dana Terikat (${rf.name})`,
          priority: "HIGH",
          explanation: `Dana terikat ${rf.name} berada pada posisi minus (Rp ${rf.currentBalance.toLocaleString("id-ID")}). Penggunaan dana terikat tidak boleh melebihi saldonya.`,
          supportingData: `Saldo: Rp ${rf.currentBalance.toLocaleString("id-ID")}`,
          period: "Kumulatif",
          recommendedAction:
            "Segera lakukan koreksi jurnal atau talangan resmi dari Dana Bebas.",
        });
      }
    }

    // Highlight largest expense & highest expense category
    const expenses = currentTxs.filter((t) => t.txType === "EXPENSE");
    if (expenses.length > 0) {
      const largest = [...expenses].sort((a, b) => b.amount - a.amount)[0];
      if (largest.amount >= 5000000) {
        insights.push({
          id: "INS-LARGEST-EXPENSE",
          title: `Pengeluaran Terbesar: ${largest.description}`,
          priority: "MEDIUM",
          explanation: `Transaksi ${largest.id} senilai Rp ${largest.amount.toLocaleString("id-ID")} merupakan belanja terbesar pada periode ini.`,
          supportingData: `ID: ${largest.id}`,
          period: kpi.income.periodLabel,
          recommendedAction:
            "Pastikan faktur pajak/kuitansi resmi dan berita acara serah terima telah diarsipkan.",
        });
      }
    }

    if (expenseByCategory.length > 0) {
      const topCat = [...expenseByCategory].sort((a, b) => b.amount - a.amount)[0];
      insights.push({
        id: "INS-TOP-CATEGORY",
        title: `Konsentrasi Belanja Tertinggi: ${topCat.categoryName}`,
        priority: "LOW",
        explanation: `Pos ${topCat.categoryName} menyerap ${topCat.percentage}% dari seluruh pengeluaran periode berjalan.`,
        supportingData: `Rp ${topCat.amount.toLocaleString("id-ID")}`,
        period: kpi.income.periodLabel,
        recommendedAction:
          "Bandingkan tren pos ini secara historis di modul Analisis Keuangan.",
      });
    }

    return insights;
  }

  static getDashboardOverview(
    role: Role,
    filter: DashboardFilterParams,
    data: {
      transactions: TransactionRecord[];
      funds: FundRecord[];
      cashBanks: CashBankRecord[];
      budgets: BudgetRecord[];
      categoryMap: Record<string, string>;
    }
  ): DashboardOverviewResult {
    assertPermission(role, Permission.VIEW_TRANSACTIONS);

    const dateRange = this.resolveDateRange(filter);

    const startDateObj = new Date(dateRange.start);
    const prevRange = {
      start: new Date(startDateObj.getFullYear(), startDateObj.getMonth() - 1, 1)
        .toISOString()
        .substring(0, 10),
      end: new Date(startDateObj.getFullYear(), startDateObj.getMonth(), 0)
        .toISOString()
        .substring(0, 10),
    };

    const currentTxs = this.filterTransactions(
      data.transactions,
      dateRange,
      filter.fundId,
      filter.cashBankId
    );
    const prevTxs = this.filterTransactions(
      data.transactions,
      prevRange,
      filter.fundId,
      filter.cashBankId
    );

    const kpis = this.calculateKPIs(
      currentTxs,
      prevTxs,
      data.cashBanks,
      dateRange.label,
      data.funds,
      data.budgets
    );

    const trendMap = new Map<string, { income: number; expense: number }>();
    for (const tx of currentTxs) {
      const dayKey = tx.txDate;
      const current = trendMap.get(dayKey) || { income: 0, expense: 0 };
      if (tx.txType === "INCOME") current.income += tx.amount;
      if (tx.txType === "EXPENSE") current.expense += tx.amount;
      trendMap.set(dayKey, current);
    }

    const trendChart = Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({
        date,
        label: date.substring(5),
        income: val.income,
        expense: val.expense,
        net: val.income - val.expense,
      }));

    // Income composition by category
    const incomeCatMap = new Map<string, number>();
    for (const tx of currentTxs) {
      if (tx.txType === "INCOME") {
        const catId = tx.categoryId || "CAT-INC-GEN";
        incomeCatMap.set(catId, (incomeCatMap.get(catId) || 0) + tx.amount);
      }
    }
    const totalInc = kpis.income.amount;
    const incomeByCategory = Array.from(incomeCatMap.entries())
      .map(([catId, amount]) => ({
        categoryId: catId,
        categoryName: data.categoryMap[catId] || catId,
        amount,
        percentage: totalInc > 0 ? Math.round((amount / totalInc) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    // Expense composition by category
    const expenseCatMap = new Map<string, number>();
    for (const tx of currentTxs) {
      if (tx.txType === "EXPENSE") {
        const catId = tx.categoryId || "CAT-EXP-GEN";
        expenseCatMap.set(catId, (expenseCatMap.get(catId) || 0) + tx.amount);
      }
    }
    const totalExp = kpis.expense.amount;
    const expenseByCategory = Array.from(expenseCatMap.entries())
      .map(([catId, amount]) => ({
        categoryId: catId,
        categoryName: data.categoryMap[catId] || catId,
        amount,
        percentage: totalExp > 0 ? Math.round((amount / totalExp) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const totalFundBalances = data.funds.reduce((s, f) => s + f.currentBalance, 0);
    const fundDistribution = data.funds.map((f) => ({
      id: f.id,
      name: f.name,
      type: f.type,
      amount: f.currentBalance,
      percentage:
        totalFundBalances > 0
          ? Math.round((f.currentBalance / totalFundBalances) * 1000) / 10
          : 0,
    }));

    const budgetComparison = data.budgets.map((b) => {
      const actualSpent = currentTxs
        .filter((t) => t.txType === "EXPENSE" && t.categoryId === b.categoryId)
        .reduce((sum, t) => sum + t.amount, 0);

      const budgeted = b.approvedAmount;
      const pct = budgeted > 0 ? Math.round((actualSpent / budgeted) * 1000) / 10 : 0;

      return {
        categoryName: b.categoryName,
        budgeted,
        actual: actualSpent,
        variance: budgeted - actualSpent,
        percentageUsed: pct,
      };
    });

    const insights = this.generateInsights(
      kpis,
      data.funds,
      budgetComparison,
      currentTxs,
      expenseByCategory
    );

    const recentTransactions = [...currentTxs]
      .sort((a, b) => b.txDate.localeCompare(a.txDate))
      .slice(0, 12);

    return {
      periodLabel: dateRange.label,
      dateRange,
      kpis,
      trendChart,
      incomeByCategory,
      expenseByCategory,
      fundDistribution,
      budgetComparison,
      cashBankBalances: data.cashBanks,
      recentTransactions,
      insights,
    };
  }
}
