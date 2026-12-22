/**
 * Financial Decision Simulation & What-If Engine (Section 9)
 * Strictly READ-ONLY against actual accounting ledger — simulations NEVER mutate actual transactions.
 */

import { ApprovalStatus, TransactionType } from "@prisma/client";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";

export interface SimulationInput {
  name: string;
  description: string;
  horizonMonths: number; // 3 | 6 | 12
  incomeChangePct: number; // e.g., -10, +15
  expenseChangePct: number; // e.g., +15, -5
  extraCapitalOutflow: number; // e.g., Rp 50jt pembangunan
  extraMonthlyMinistryCost: number; // e.g., tambahan pelayanan
  reserveFundUsage: number; // penggunaan dana cadangan
  budgetReductionPct: number; // efisiensi anggaran %
}

export interface SavedSimulationScenario {
  id: string;
  createdAt: string;
  createdBy: string;
  input: SimulationInput;
  baseline: {
    monthlyIncome: number;
    monthlyExpense: number;
    currentCashBank: number;
    restrictedBalance: number;
    unrestrictedBalance: number;
  };
  assumptions: string[];
  changedVariables: Array<{ variable: string; value: string }>;
  projected: {
    totalIncome: number;
    totalExpense: number;
    netSurplus: number;
    endingCashBalance: number;
    endingUnrestrictedBalance: number;
    minMonthlyCash: number;
    uncertaintyBandPct: number;
  };
  monthlyTimeline: Array<{
    monthIndex: number;
    label: string;
    baselineBalance: number;
    simulatedBalance: number;
    projectedIncome: number;
    projectedExpense: number;
  }>;
  waterfallSteps: Array<{
    step: string;
    delta: number;
    runningBalance: number;
  }>;
  fundImpacts: Array<{
    fundId: string;
    fundName: string;
    currentBalance: number;
    projectedDelta: number;
    projectedEnding: number;
    riskStatus: "AMAN" | "WASPADA" | "DEFISIT";
  }>;
  sensitivityMatrix: Array<{
    shockLabel: string;
    endingBalance: number;
    netImpact: number;
  }>;
  riskLevel: "RENDAH" | "SEDANG" | "TINGGI" | "KRITIS";
  recommendations: string[];
}

const globalSim = globalThis as unknown as {
  __cfSavedScenarios?: SavedSimulationScenario[];
};

const savedScenarios: SavedSimulationScenario[] =
  globalSim.__cfSavedScenarios ?? [];

globalSim.__cfSavedScenarios = savedScenarios;

export class SimulationEngine {
  static getBaseline() {
    TransactionService.ensureDemoLedgerSeeded();
    const txs = TransactionService.getTransactions({}, 1, 999999).data.filter(
      (t) =>
        !t.isReversed &&
        !t.reversalTxId &&
        (t.approvalStatus === ApprovalStatus.APPROVED ||
          t.approvalStatus === ApprovalStatus.AUTO_APPROVED)
    );

    const monthsSet = new Set(txs.map((t) => t.txDate.slice(0, 7)));
    const monthDivisor = Math.max(1, monthsSet.size);

    const totalInc = txs
      .filter((t) => t.txType === TransactionType.INCOME)
      .reduce((s, t) => s + t.amount, 0);
    const totalExp = txs
      .filter((t) => t.txType === TransactionType.EXPENSE)
      .reduce((s, t) => s + t.amount, 0);

    const monthlyIncome = Math.round(totalInc / monthDivisor);
    const monthlyExpense = Math.round(totalExp / monthDivisor);

    const accounts = CashBankService.getAllAccounts();
    const funds = CashBankService.getAllFunds();
    const currentCashBank = accounts.reduce((s, a) => s + a.currentBalance, 0);
    const restrictedBalance = funds
      .filter((f) => f.type !== "UNRESTRICTED")
      .reduce((s, f) => s + f.currentBalance, 0);
    const unrestrictedBalance = Math.max(0, currentCashBank - restrictedBalance);

    return {
      monthlyIncome,
      monthlyExpense,
      currentCashBank,
      restrictedBalance,
      unrestrictedBalance,
      funds,
    };
  }

  static runSimulation(
    input: SimulationInput,
    actorUserId: string,
    saveScenario = true
  ): SavedSimulationScenario {
    const base = this.getBaseline();
    const horizon = Math.max(1, Math.min(24, input.horizonMonths || 6));

    const simMonthlyIncome = Math.round(
      base.monthlyIncome * (1 + input.incomeChangePct / 100)
    );
    const effectiveExpenseMultiplier =
      (1 + input.expenseChangePct / 100) * (1 - input.budgetReductionPct / 100);
    const simMonthlyExpense = Math.max(
      0,
      Math.round(base.monthlyExpense * effectiveExpenseMultiplier) +
        input.extraMonthlyMinistryCost
    );

    const monthlyTimeline: SavedSimulationScenario["monthlyTimeline"] = [];
    let runBase = base.currentCashBank;
    let runSim = base.currentCashBank + input.reserveFundUsage;
    let minMonthlyCash = runSim;

    for (let m = 1; m <= horizon; m++) {
      runBase += base.monthlyIncome - base.monthlyExpense;
      const capexThisMonth = m === 1 ? input.extraCapitalOutflow : 0;
      runSim += simMonthlyIncome - simMonthlyExpense - capexThisMonth;
      if (runSim < minMonthlyCash) minMonthlyCash = runSim;

      monthlyTimeline.push({
        monthIndex: m,
        label: `Bulan +${m}`,
        baselineBalance: runBase,
        simulatedBalance: runSim,
        projectedIncome: simMonthlyIncome,
        projectedExpense: simMonthlyExpense + capexThisMonth,
      });
    }

    const totalProjIncome = simMonthlyIncome * horizon;
    const totalProjExpense = simMonthlyExpense * horizon + input.extraCapitalOutflow;
    const netSurplus = totalProjIncome - totalProjExpense;
    const endingCashBalance = runSim;
    const endingUnrestrictedBalance =
      endingCashBalance - base.restrictedBalance;

    const waterfallSteps = [
      { step: "Kas Awal", delta: base.currentCashBank, runningBalance: base.currentCashBank },
      {
        step: `Pendapatan (${horizon} Bln)`,
        delta: totalProjIncome,
        runningBalance: base.currentCashBank + totalProjIncome,
      },
      {
        step: `Beban Rutin (${horizon} Bln)`,
        delta: -(simMonthlyExpense * horizon),
        runningBalance: base.currentCashBank + totalProjIncome - simMonthlyExpense * horizon,
      },
      {
        step: "Belanja Modal / Proyek",
        delta: -input.extraCapitalOutflow,
        runningBalance:
          base.currentCashBank + totalProjIncome - totalProjExpense,
      },
      {
        step: "Cadangan Terpakai",
        delta: input.reserveFundUsage,
        runningBalance: endingCashBalance,
      },
    ];

    const fundImpacts = base.funds.map((f) => {
      let delta = 0;
      if (f.id === "FND-GEN") {
        delta = netSurplus + input.extraCapitalOutflow * 0.25;
      } else if (f.id === "FND-BLD" && input.extraCapitalOutflow > 0) {
        delta = -Math.round(input.extraCapitalOutflow * 0.75);
      } else if (f.id === "FND-OPS") {
        delta = -input.extraMonthlyMinistryCost * horizon;
      }

      const ending = f.currentBalance + delta;
      const riskStatus: "AMAN" | "WASPADA" | "DEFISIT" =
        ending < 0 ? "DEFISIT" : ending < 5000000 ? "WASPADA" : "AMAN";

      return {
        fundId: f.id,
        fundName: f.name,
        currentBalance: f.currentBalance,
        projectedDelta: delta,
        projectedEnding: ending,
        riskStatus,
      };
    });

    const sensitivityMatrix = [-20, -10, 0, 10, 20].map((shockPct) => {
      const altInc = Math.round(base.monthlyIncome * (1 + shockPct / 100));
      const altEnding =
        base.currentCashBank +
        input.reserveFundUsage +
        (altInc - simMonthlyExpense) * horizon -
        input.extraCapitalOutflow;
      return {
        shockLabel: `Pemasukan ${shockPct >= 0 ? "+" : ""}${shockPct}%`,
        endingBalance: altEnding,
        netImpact: altEnding - endingCashBalance,
      };
    });

    const hasRestrictedDeficit = fundImpacts.some(
      (fi) => fi.fundId !== "FND-GEN" && fi.projectedEnding < 0
    );
    const riskLevel: SavedSimulationScenario["riskLevel"] =
      endingCashBalance < base.restrictedBalance || hasRestrictedDeficit
        ? "KRITIS"
        : endingUnrestrictedBalance < base.monthlyExpense
        ? "TINGGI"
        : netSurplus < 0
        ? "SEDANG"
        : "RENDAH";

    const uncertaintyBandPct = Math.min(35, 8 + horizon * 1.5);

    const recommendations: string[] = [];
    if (riskLevel === "KRITIS" || riskLevel === "TINGGI") {
      recommendations.push(
        "Kas bebas terancam turun di bawah kewajiban dana terikat atau < 1 bulan beban operasional. Tunda belanja modal non-mendesak atau lakukan penggalangan dana terikat."
      );
    }
    if (netSurplus < 0) {
      recommendations.push(
        `Simulasi menunjukkan defisit arus kas ${horizon} bulan sebesar Rp ${Math.abs(netSurplus).toLocaleString("id-ID")}. Pertimbangkan efisiensi anggaran ${Math.max(10, Math.ceil(Math.abs(netSurplus) / Math.max(1, totalProjExpense) * 100))}%.`
      );
    }
    if (recommendations.length === 0) {
      recommendations.push(
        "Proyeksi arus kas tetap positif di seluruh horizon simulasi. Skenario layak secara likuiditas dengan tetap menjaga pemisahan dana terikat."
      );
    }

    const scenario: SavedSimulationScenario = {
      id: `SIM-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      createdBy: actorUserId,
      input,
      baseline: {
        monthlyIncome: base.monthlyIncome,
        monthlyExpense: base.monthlyExpense,
        currentCashBank: base.currentCashBank,
        restrictedBalance: base.restrictedBalance,
        unrestrictedBalance: base.unrestrictedBalance,
      },
      assumptions: [
        `Baseline dihitung dari rata-rata transaksi historis sah (non-reversal, non-transfer): Pemasukan Rp ${base.monthlyIncome.toLocaleString("id-ID")}/bln, Pengeluaran Rp ${base.monthlyExpense.toLocaleString("id-ID")}/bln.`,
        "Dana Terikat tidak boleh bersaldo negatif dan harus tetap tertutup oleh total saldo Kas & Bank.",
        `Ketidakpastian proyeksi ±${uncertaintyBandPct.toFixed(1)}% seiring horizon ${horizon} bulan.`,
      ],
      changedVariables: [
        { variable: "Perubahan Pemasukan", value: `${input.incomeChangePct >= 0 ? "+" : ""}${input.incomeChangePct}%` },
        { variable: "Perubahan Pengeluaran", value: `${input.expenseChangePct >= 0 ? "+" : ""}${input.expenseChangePct}%` },
        { variable: "Belanja Proyek / Pembangunan", value: `Rp ${input.extraCapitalOutflow.toLocaleString("id-ID")}` },
        { variable: "Tambahan Pelayanan / Bln", value: `Rp ${input.extraMonthlyMinistryCost.toLocaleString("id-ID")}` },
        { variable: "Efisiensi Anggaran", value: `${input.budgetReductionPct}%` },
      ],
      projected: {
        totalIncome: totalProjIncome,
        totalExpense: totalProjExpense,
        netSurplus,
        endingCashBalance,
        endingUnrestrictedBalance,
        minMonthlyCash,
        uncertaintyBandPct,
      },
      monthlyTimeline,
      waterfallSteps,
      fundImpacts,
      sensitivityMatrix,
      riskLevel,
      recommendations,
    };

    if (saveScenario) {
      savedScenarios.unshift(scenario);
    }
    return scenario;
  }

  static listScenarios(): SavedSimulationScenario[] {
    if (savedScenarios.length === 0) {
      // Seed 2 illustrative comparison scenarios without altering ledger
      this.runSimulation(
        {
          name: "Skenario Stres: Pemasukan Turun 10%",
          description: "Simulasi penurunan kolekte & persepuluhan 10% selama 6 bulan",
          horizonMonths: 6,
          incomeChangePct: -10,
          expenseChangePct: 0,
          extraCapitalOutflow: 0,
          extraMonthlyMinistryCost: 0,
          reserveFundUsage: 0,
          budgetReductionPct: 0,
        },
        "SYSTEM"
      );
      this.runSimulation(
        {
          name: "Skenario Ekspansi: Pembangunan Tahap II",
          description: "Pencairan Rp 80jt untuk renovasi + kenaikan beban utilitas 10%",
          horizonMonths: 6,
          incomeChangePct: 5,
          expenseChangePct: 10,
          extraCapitalOutflow: 80000000,
          extraMonthlyMinistryCost: 2500000,
          reserveFundUsage: 0,
          budgetReductionPct: 0,
        },
        "SYSTEM"
      );
    }
    return [...savedScenarios];
  }
}
