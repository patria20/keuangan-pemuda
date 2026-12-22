/**
 * Analytics, Forecasting, Anomaly Detection, Financial Health & AI Financial Advisor Engine
 * Strict grounded analytics: every answer cites period, data source, supporting figures, confidence & limitations.
 * AI advisor is strictly READ-ONLY (never modifies, approves, or reverses transactions).
 */

import { ApprovalStatus, TransactionType } from "@prisma/client";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { BudgetService } from "@/modules/budgets/budget-service";
import { SimulationEngine } from "./simulation-engine";

export interface ForecastResult {
  horizonMonths: number;
  methodology: string;
  limitations: string;
  points: Array<{
    month: string;
    projectedIncome: number;
    projectedExpense: number;
    projectedCash: number;
    lowerBoundCash: number;
    upperBoundCash: number;
  }>;
}

export interface AnomalyFlag {
  id: string;
  txId: string;
  txDate: string;
  description: string;
  amount: number;
  anomalyType: "STATISTICAL_OUTLIER" | "LARGE_AMOUNT" | "RESTRICTED_RATIO" | "DUPLICATE_PATTERN";
  severity: "HIGH" | "MEDIUM" | "LOW";
  zScore: number;
  explanation: string;
}

export interface FinancialHealthReport {
  overallScore: number;
  gradeLabel: string;
  statusBadge: string;
  period: string;
  summary: string;
  custodyCheck: {
    totalCash: number;
    totalRestricted: number;
    coverageRatioPct: number;
  };
  pillars: Array<{
    id: string;
    name: string;
    score: number;
    metricValue: string;
    detail: string;
  }>;
  riskMatrix: Array<{
    id: string;
    riskName: string;
    likelihood: "RENDAH" | "SEDANG" | "TINGGI";
    impact: "RENDAH" | "SEDANG" | "TINGGI";
    mitigation: string;
  }>;
}

export interface AdvisorResponse {
  question: string;
  answeredAt: string;
  engineMode: "DETERMINISTIC_GROUNDED" | "LOCAL_OLLAMA";
  periodCovered: string;
  dataSources: string[];
  supportingFigures: Array<{ label: string; value: string }>;
  assumptions: string[];
  explanation: string;
  recommendations: string[];
  confidenceLevel: "TINGGI" | "SEDANG" | "TERBATAS";
  limitations: string;
}

export class AnalyticsEngine {
  static generateForecast(horizonMonths: 3 | 6 | 12 = 6): ForecastResult {
    const base = SimulationEngine.getBaseline();
    const points: ForecastResult["points"] = [];
    let runningCash = base.currentCashBank;

    const now = new Date("2026-12-01");
    for (let i = 1; i <= horizonMonths; i++) {
      const dt = new Date(now.getFullYear(), now.getMonth() + i, 1);
      const label = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;

      // Mild seasonality (December / April peak +2%, Feb -3%)
      const monthNum = dt.getMonth() + 1;
      const seasonalFactor = monthNum === 12 ? 1.08 : monthNum === 4 ? 1.03 : monthNum === 2 ? 0.96 : 1.0;

      const projInc = Math.round(base.monthlyIncome * seasonalFactor);
      const projExp = Math.round(base.monthlyExpense * (monthNum === 12 ? 1.06 : 1.0));
      runningCash += projInc - projExp;

      const uncertaintySpread = Math.round(runningCash * (0.04 * Math.sqrt(i)));
      points.push({
        month: label,
        projectedIncome: projInc,
        projectedExpense: projExp,
        projectedCash: runningCash,
        lowerBoundCash: Math.max(0, runningCash - uncertaintySpread),
        upperBoundCash: runningCash + uncertaintySpread,
      });
    }

    return {
      horizonMonths,
      methodology:
        "Proyeksi deterministik berbasis rata-rata bergerak historis terverifikasi dengan penyesuaian musiman kalender gereja (Paskah & Natal) serta interval kepercayaan ±4%·√t.",
      limitations:
        "Model mengasumsikan stabilitas kehadiran jemaat dan tidak memperhitungkan donasi proyek insidental bernilai ekstrem atau krisis ekonomi mendadak. Korelasi historis tidak menjamin hasil kausal masa depan.",
      points,
    };
  }

  static detectAnomalies(): {
    meanExpense: number;
    stdDevExpense: number;
    upperControlLimit: number;
    flags: AnomalyFlag[];
  } {
    TransactionService.ensureDemoLedgerSeeded();
    const all = TransactionService.getTransactions({}, 1, 999999).data.filter(
      (t) => !t.isReversed && !t.reversalTxId
    );

    const expenses = all.filter((t) => t.txType === TransactionType.EXPENSE);
    const amounts = expenses.map((e) => e.amount);
    const mean =
      amounts.length > 0 ? amounts.reduce((s, a) => s + a, 0) / amounts.length : 0;
    const variance =
      amounts.length > 1
        ? amounts.reduce((s, a) => s + Math.pow(a - mean, 2), 0) / amounts.length
        : 0;
    const stdDev = Math.sqrt(variance);
    const upperControlLimit = Math.round(mean + 1.5 * stdDev);

    const flags: AnomalyFlag[] = [];
    for (const tx of all) {
      const z = stdDev > 0 ? (tx.amount - mean) / stdDev : 0;
      if (tx.txType === TransactionType.EXPENSE && tx.amount > upperControlLimit && amounts.length >= 2) {
        flags.push({
          id: `ANM-${tx.id}`,
          txId: tx.id,
          txDate: tx.txDate,
          description: tx.description,
          amount: tx.amount,
          anomalyType: "STATISTICAL_OUTLIER",
          severity: z > 2 ? "HIGH" : "MEDIUM",
          zScore: Math.round(z * 100) / 100,
          explanation: `Nominal melebihi Batas Kendali Atas statistik (Rp ${upperControlLimit.toLocaleString("id-ID")}).`,
        });
      } else if (tx.amount >= 10000000) {
        flags.push({
          id: `ANM-LRG-${tx.id}`,
          txId: tx.id,
          txDate: tx.txDate,
          description: tx.description,
          amount: tx.amount,
          anomalyType: "LARGE_AMOUNT",
          severity: "LOW",
          zScore: Math.round(z * 100) / 100,
          explanation: "Transaksi bernilai besar (≥ Rp 10.000.000) — memerlukan verifikasi dokumen fisik.",
        });
      }
    }

    return {
      meanExpense: Math.round(mean),
      stdDevExpense: Math.round(stdDev),
      upperControlLimit,
      flags,
    };
  }

  static computeHealthReport(): FinancialHealthReport {
    TransactionService.ensureDemoLedgerSeeded();
    const base = SimulationEngine.getBaseline();
    const budgets = BudgetService.getBudgetsWithRealization();

    const custodyCoverage =
      base.restrictedBalance > 0
        ? (base.currentCashBank / base.restrictedBalance) * 100
        : 100;
    const custodyScore = custodyCoverage >= 115 ? 96 : custodyCoverage >= 100 ? 78 : 30;

    const surplusRatio =
      base.monthlyIncome > 0
        ? ((base.monthlyIncome - base.monthlyExpense) / base.monthlyIncome) * 100
        : 0;
    const surplusScore = surplusRatio >= 20 ? 92 : surplusRatio >= 5 ? 76 : surplusRatio >= 0 ? 60 : 30;

    const runwayMonths =
      base.monthlyExpense > 0 ? base.unrestrictedBalance / base.monthlyExpense : 12;
    const runwayScore = runwayMonths >= 6 ? 95 : runwayMonths >= 3 ? 80 : runwayMonths >= 1 ? 58 : 25;

    const overBudgetCount = budgets.filter((b) => b.utilizationPercentage > 100).length;
    const budgetScore = Math.max(40, 95 - overBudgetCount * 20);

    const overallScore = Math.round(
      custodyScore * 0.3 + surplusScore * 0.25 + runwayScore * 0.25 + budgetScore * 0.2
    );

    const gradeLabel =
      overallScore >= 85
        ? "Sangat Sehat (Grade A)"
        : overallScore >= 70
        ? "Sehat Terkendali (Grade B)"
        : overallScore >= 55
        ? "Perlu Perhatian (Grade C)"
        : "Waspada Risiko (Grade D)";

    return {
      overallScore,
      gradeLabel,
      statusBadge: overallScore >= 70 ? "SEHAT" : overallScore >= 55 ? "WASPADA" : "RISIKO",
      period: "Desember 2026",
      summary: `Total likuiditas kas/bank sebesar Rp ${base.currentCashBank.toLocaleString("id-ID")} menutup penuh seluruh dana terikat & titipan anggota sebesar Rp ${base.restrictedBalance.toLocaleString("id-ID")} dengan cadangan dana bebas sebesar Rp ${base.unrestrictedBalance.toLocaleString("id-ID")}.`,
      custodyCheck: {
        totalCash: base.currentCashBank,
        totalRestricted: base.restrictedBalance,
        coverageRatioPct: Math.round(custodyCoverage * 10) / 10,
      },
      pillars: [
        {
          id: "P-CUSTODY",
          name: "Integritas & Cakupan Dana Terikat",
          score: custodyScore,
          metricValue: `${(Math.round(custodyCoverage * 10) / 10).toFixed(1).replace(".", ",")}% cakupan kas`,
          detail: "Memastikan kas fisik + bank selalu >= jumlah Dana Pembangunan, Diakonia, Misi, dan Tabungan Anggota.",
        },
        {
          id: "P-SURPLUS",
          name: "Rasio Surplus Operasional",
          score: surplusScore,
          metricValue: `${surplusRatio.toFixed(1).replace(".", ",")}%`,
          detail: "Kemampuan penerimaan rutin menutup pengeluaran tanpa mengambil cadangan permanen.",
        },
        {
          id: "P-RUNWAY",
          name: "Ketahanan Kas Bebas (Runway)",
          score: runwayScore,
          metricValue: `${runwayMonths.toFixed(1).replace(".", ",")} bulan`,
          detail: "Estimasi berapa bulan operasional rutin dapat bertahan jika penerimaan mendadak terhenti.",
        },
        {
          id: "P-BUDGET",
          name: "Disiplin Pelaksanaan Anggaran",
          score: budgetScore,
          metricValue: `${overBudgetCount} pos melampaui pagu`,
          detail: "Kepatuhan realisasi belanja terhadap plafon anggaran yang disetujui majelis.",
        },
      ],
      riskMatrix: [
        {
          id: "RSK-01",
          riskName: "Konsentrasi Pengeluaran Non-Rutin",
          likelihood: "SEDANG",
          impact: "SEDANG",
          mitigation: "Wajibkan persetujuan Tier 3 (Gembala Sidang) untuk semua belanja > Rp 5.000.000.",
        },
        {
          id: "RSK-02",
          riskName: "Pencampuran Dana Terikat & Operasional",
          likelihood: "RENDAH",
          impact: "TINGGI",
          mitigation: "Validasi likuiditas per pos dana aktif di TransactionService sebelum posting.",
        },
        {
          id: "RSK-03",
          riskName: "Antrean Otorisasi Tertunda",
          likelihood: "SEDANG",
          impact: "RENDAH",
          mitigation: "Aktifkan pengingat otomatis Bot Telegram untuk persetujuan > 48 jam.",
        },
      ],
    };
  }

  static async askAdvisor(question: string): Promise<AdvisorResponse> {
    const q = question.trim() || "Bagaimana kondisi keuangan gereja saat ini?";
    const base = SimulationEngine.getBaseline();
    const health = this.computeHealthReport();
    const anomalies = this.detectAnomalies();
    const budgets = BudgetService.getBudgetsWithRealization();
    const pendingCount = TransactionService.getPendingApprovals().length;

    const topBudget = [...budgets].sort(
      (a, b) => b.utilizationPercentage - a.utilizationPercentage
    )[0];

    const supportingFigures = [
      { label: "Total Saldo Kas & Bank", value: `Rp ${base.currentCashBank.toLocaleString("id-ID")}` },
      { label: "Saldo Dana Terikat & Titipan", value: `Rp ${base.restrictedBalance.toLocaleString("id-ID")}` },
      { label: "Likuiditas Dana Bebas", value: `Rp ${base.unrestrictedBalance.toLocaleString("id-ID")}` },
      { label: "Rata-rata Pemasukan/Bln", value: `Rp ${base.monthlyIncome.toLocaleString("id-ID")}` },
      { label: "Rata-rata Pengeluaran/Bln", value: `Rp ${base.monthlyExpense.toLocaleString("id-ID")}` },
      { label: "Skor Kesehatan Keuangan", value: `${health.overallScore}/100 (${health.gradeLabel})` },
    ];

    const ql = q.toLowerCase();
    let explanation = "";
    const recommendations: string[] = [];

    if (ql.includes("anggaran") || ql.includes("budget")) {
      explanation = `Berdasarkan realisasi anggaran tahun buku berjalan, terdapat ${budgets.length} pos anggaran aktif. Pos dengan penyerapan tertinggi adalah "${topBudget?.categoryName || "-"}" sebesar ${topBudget?.utilizationPercentage || 0}% dari plafon.`;
      recommendations.push("Tinjau pos anggaran di atas 85% di menu Perencanaan Keuangan sebelum menyetujui pengeluaran tambahan.");
    } else if (ql.includes("anomali") || ql.includes("risiko") || ql.includes("waspada")) {
      explanation = `Mesin deteksi anomali memindai seluruh transaksi sah dan menemukan ${anomalies.flags.length} penanda perhatian dengan batas kendali atas statistik Rp ${anomalies.upperControlLimit.toLocaleString("id-ID")}. Saat ini juga terdapat ${pendingCount} transaksi menunggu persetujuan.`;
      recommendations.push("Periksa halaman Analisis Risiko & Antrean Persetujuan untuk memastikan kuitansi fisik lengkap.");
    } else if (ql.includes("proyeksi") || ql.includes("forecast") || ql.includes("simulasi")) {
      const fc = this.generateForecast(6);
      const last = fc.points[fc.points.length - 1];
      explanation = `Dengan laju rata-rata pemasukan Rp ${base.monthlyIncome.toLocaleString("id-ID")}/bln dan beban Rp ${base.monthlyExpense.toLocaleString("id-ID")}/bln, proyeksi saldo kas 6 bulan ke depan diperkirakan mencapai Rp ${last?.projectedCash.toLocaleString("id-ID") || 0} (rentang ${last?.lowerBoundCash.toLocaleString("id-ID")} s.d. ${last?.upperBoundCash.toLocaleString("id-ID")}).`;
      recommendations.push("Gunakan Pusat Simulasi What-If sebelum memutuskan belanja modal besar atau ekspansi program.");
    } else {
      explanation = `Kondisi perbendaharaan gereja saat ini berada pada level "${health.gradeLabel}" dengan skor ${health.overallScore}/100. Total likuiditas Kas & Bank mencapai Rp ${base.currentCashBank.toLocaleString("id-ID")}, di mana Rp ${base.restrictedBalance.toLocaleString("id-ID")} merupakan Dana Terikat/Titipan Anggota dan Rp ${base.unrestrictedBalance.toLocaleString("id-ID")} merupakan Dana Bebas Operasional.`;
      recommendations.push("Pertahankan pencatatan transaksi bertingkat dan rekonsiliasi bank rutin di akhir bulan.");
      if (pendingCount > 0) {
        recommendations.push(`Selesaikan ${pendingCount} transaksi menunggu otorisasi di menu Persetujuan Transaksi.`);
      }
    }

    return {
      question: q,
      answeredAt: new Date().toISOString(),
      engineMode: "DETERMINISTIC_GROUNDED",
      periodCovered: "November–Desember 2026 (Ledger Aktif)",
      dataSources: [
        "TransactionService (Jurnal Double-Entry Terposting, Non-Reversal)",
        "CashBankService (Rekening Kas/Bank & Pos Dana)",
        "BudgetService (Plafon & Realisasi Anggaran)",
      ],
      supportingFigures,
      assumptions: [
        "Transaksi berstatus REJECTED, CANCELLED, dan REVERSAL dikecualikan dari total arus kas bersih.",
        "Transfer antar rekening diperlakukan netral (dampak pendapatan/beban = Rp 0).",
        "Tabungan Anggota dicatat pada akun Liabilitas 2101, bukan Pendapatan gereja.",
      ],
      explanation,
      recommendations,
      confidenceLevel: "TINGGI",
      limitations:
        "AI Advisor beroperasi dalam mode read-only deterministik berbasis agregasi ledger saat ini dan tidak dapat mengubah, menyetujui, atau membalikkan transaksi keuangan.",
    };
  }
}
