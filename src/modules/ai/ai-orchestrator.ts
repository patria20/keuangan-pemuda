/**
 * Central AI Orchestration Layer — GMIM FINANCE AI
 * Single authoritative reasoning & formatting layer shared by Website AI Chat and Telegram Bot.
 *
 * Principles:
 * - Deterministic backend calculations only (never lets an LLM invent numbers).
 * - Clearly labels data source (DATA AKTUAL / SIMULASI / REKOMENDASI).
 * - Strictly excludes confidential OWNER Internal Debt from general/public contexts.
 * - Asks for clarification whenever a question is ambiguous or lacks sufficient data.
 */

import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { MemberService } from "@/modules/members/member-service";
import { FundraisingService } from "@/modules/fundraising/fundraising-service";
import { DebtService } from "@/modules/debt/debt-service";
import { OfferingService } from "@/modules/offerings/offering-service";
import { WeeklyReportService } from "@/modules/reports/weekly-report-service";
import { formatRupiah, formatWaktuWITA } from "@/lib/formatters";
import { CHURCH_BRAND } from "@/config/brand";

export type AIIntent =
  | "SALDO"
  | "TRANSAKSI"
  | "PIUTANG"
  | "UTANG"
  | "PERSEMBAHAN"
  | "TABUNGAN"
  | "IURAN"
  | "LAPORAN"
  | "SIMULASI"
  | "PENGINGAT"
  | "CLARIFICATION";

export interface AIOrchestratorResponse {
  intent: AIIntent;
  dataLabel: "DATA AKTUAL" | "SIMULASI" | "KLARIFIKASI";
  answer: string;
  generatedAt: string;
  suggestedQuestions: string[];
}

export class AIIntentRouter {
  static route(question: string): AIIntent {
    const q = question.toLowerCase();
    if (q.includes("simulasi") || q.includes("bagaimana jika") || q.includes("what-if") || q.includes("what if")) {
      return "SIMULASI";
    }
    if (q.includes("saldo") || q.includes("kas") || q.includes("bank") || q.includes("e-wallet") || q.includes("uang")) {
      return "SALDO";
    }
    if (q.includes("persembahan")) return "PERSEMBAHAN";
    if (q.includes("piutang") || q.includes("pencarian dana") || q.includes("belum bayar")) return "PIUTANG";
    if (q.includes("utang") || q.includes("kewajiban")) return "UTANG";
    if (q.includes("tabungan")) return "TABUNGAN";
    if (q.includes("iuran")) return "IURAN";
    if (q.includes("pengingat") || q.includes("minggu ini") || q.includes("belum dicatat")) return "PENGINGAT";
    if (q.includes("laporan") || q.includes("ringkasan") || q.includes("analisis") || q.includes("kondisi")) return "LAPORAN";
    if (q.includes("transaksi") || q.includes("pemasukan") || q.includes("pengeluaran")) return "TRANSAKSI";
    return "CLARIFICATION";
  }
}

export class FinancialContextService {
  static getSnapshot() {
    const accounts = CashBankService.getAllAccounts();
    const totalLiquidity = accounts.reduce((s, a) => s + a.currentBalance, 0);
    const txSummary = TransactionService.getTransactionSummary({});
    const members = MemberService.listMembers();
    const obligations = MemberService.listObligations();
    const fundraising = FundraisingService.getFundraisingReport();
    const debts = DebtService.getDebtSummary();
    const offerings = OfferingService.getOfferingsReport();

    return {
      accounts,
      totalLiquidity,
      txSummary,
      totalSavings: members.reduce((s, m) => s + m.savingsBalance, 0),
      duesTarget: obligations.reduce((s, o) => s + o.targetAmount, 0),
      duesPaid: obligations.reduce((s, o) => s + o.paidAmount, 0),
      fundraising,
      debts,
      offerings,
    };
  }
}

const DEFAULT_SUGGESTIONS = [
  "Berapa saldo kas saat ini?",
  "Analisis keuangan bulan ini",
  "Berapa sisa piutang pencarian dana?",
  "Bagaimana status persembahan ibadah?",
  "Berapa total tabungan anggota?",
];

export class AIOrchestrator {
  static ask(question: string): AIOrchestratorResponse {
    const intent = AIIntentRouter.route(question);
    const snap = FinancialContextService.getSnapshot();
    const generatedAt = formatWaktuWITA(new Date());

    if (intent === "SALDO") {
      const lines = snap.accounts.map((a) => `• ${a.bankName}: ${formatRupiah(a.currentBalance)}`);
      return {
        intent,
        dataLabel: "DATA AKTUAL",
        generatedAt,
        answer: [
          `📊 Saldo Kas, Bank & E-Wallet — ${CHURCH_BRAND.officialName}`,
          ...lines,
          `Total Likuiditas: ${formatRupiah(snap.totalLiquidity)}`,
          `(Diperiksa pada ${generatedAt})`,
        ].join("\n"),
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    if (intent === "TRANSAKSI") {
      const recent = TransactionService.getTransactions({}, 1, 5).data;
      const lines =
        recent.length > 0
          ? recent.map((t) => `• ${t.id} | ${t.txType === "INCOME" ? "+" : "-"}${formatRupiah(t.amount)} — ${t.description}`)
          : ["• Belum ada transaksi resmi tercatat."];
      return {
        intent,
        dataLabel: "DATA AKTUAL",
        generatedAt,
        answer: [
          `📒 Ringkasan Transaksi`,
          `• Total Pemasukan Bersih: ${formatRupiah(snap.txSummary.totalIncome)}`,
          `• Total Pengeluaran Bersih: ${formatRupiah(snap.txSummary.totalExpense)}`,
          "",
          "5 Transaksi Terakhir:",
          ...lines,
        ].join("\n"),
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    if (intent === "PIUTANG") {
      return {
        intent,
        dataLabel: "DATA AKTUAL",
        generatedAt,
        answer: [
          "📌 Rekap Pencarian Dana & Piutang",
          `• Total Target: ${formatRupiah(snap.fundraising.totalTarget)}`,
          `• Dana Benar-Benar Diterima: ${formatRupiah(snap.fundraising.totalReceived)}`,
          `• Sisa Piutang (Belum Diterima): ${formatRupiah(snap.fundraising.totalReceivable)}`,
          `• Pencapaian: ${snap.fundraising.achievementPct.toFixed(1)}%`,
          "Catatan: Komitmen/piutang belum dihitung sebagai saldo kas.",
        ].join("\n"),
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    if (intent === "UTANG") {
      return {
        intent,
        dataLabel: "DATA AKTUAL",
        generatedAt,
        answer: [
          "⚖️ Rekap Utang Organisasi",
          `• Total Utang Awal: ${formatRupiah(snap.debts.totalOriginalDebt)}`,
          `• Sudah Dibayar: ${formatRupiah(snap.debts.totalPaid)}`,
          `• Sisa Kewajiban: ${formatRupiah(snap.debts.totalRemaining)}`,
          `• Item Belum Lunas: ${snap.debts.unpaidCount}`,
        ].join("\n"),
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    if (intent === "PERSEMBAHAN") {
      return {
        intent,
        dataLabel: "DATA AKTUAL",
        generatedAt,
        answer: [
          "🙏 Persembahan Ibadah (Terpisah dari Kas Pemuda)",
          `• Total Terkumpul: ${formatRupiah(snap.offerings.totalCollected)}`,
          `• Sudah Diserahkan: ${formatRupiah(snap.offerings.totalHandedOver)}`,
          `• Menunggu Penyerahan: ${formatRupiah(snap.offerings.totalPendingHandover)}`,
          `• Jumlah Catatan: ${snap.offerings.totalCount}`,
        ].join("\n"),
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    if (intent === "TABUNGAN") {
      return {
        intent,
        dataLabel: "DATA AKTUAL",
        generatedAt,
        answer: `💰 Total Tabungan Anggota (Liabilitas — terpisah dari kas operasional): ${formatRupiah(snap.totalSavings)}.`,
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    if (intent === "IURAN") {
      return {
        intent,
        dataLabel: "DATA AKTUAL",
        generatedAt,
        answer: [
          "🧾 Rekap Iuran Anggota",
          `• Total Kewajiban: ${formatRupiah(snap.duesTarget)}`,
          `• Sudah Dibayar: ${formatRupiah(snap.duesPaid)}`,
          `• Sisa Belum Dibayar: ${formatRupiah(Math.max(0, snap.duesTarget - snap.duesPaid))}`,
        ].join("\n"),
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    if (intent === "LAPORAN" || intent === "PENGINGAT") {
      const weekly = WeeklyReportService.generateWeeklyReport("Minggu Berjalan");
      return {
        intent,
        dataLabel: "DATA AKTUAL",
        generatedAt,
        answer: WeeklyReportService.formatTelegramSummary(weekly),
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    if (intent === "SIMULASI") {
      return {
        intent,
        dataLabel: "SIMULASI",
        generatedAt,
        answer: [
          "🧮 Mode Simulasi Keuangan (Tidak Mengubah Data Aktual)",
          `Baseline saldo kas, bank & e-wallet saat ini: ${formatRupiah(snap.totalLiquidity)}.`,
          "Untuk simulasi skenario What-If yang lebih detail (Hemat / Normal / Maksimal), buka menu Perencanaan → Simulasi Keuangan (/intelligence/simulasi).",
        ].join("\n"),
        suggestedQuestions: DEFAULT_SUGGESTIONS,
      };
    }

    return {
      intent: "CLARIFICATION",
      dataLabel: "KLARIFIKASI",
      generatedAt,
      answer: [
        "Saya tidak ingin menebak atau mengarang angka keuangan.",
        "Mohon perjelas pertanyaan Anda, atau pilih salah satu pertanyaan di bawah ini:",
      ].join("\n"),
      suggestedQuestions: DEFAULT_SUGGESTIONS,
    };
  }
}
