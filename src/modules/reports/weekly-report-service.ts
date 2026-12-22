/**
 * Weekly Financial Report & Archivable PDF Generator (Section J)
 * Mencakup seluruh 14 komponen wajib laporan mingguan Pemuda GMIM.
 */

import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { MemberService } from "@/modules/members/member-service";
import { FundraisingService } from "@/modules/fundraising/fundraising-service";
import { DebtService } from "@/modules/debt/debt-service";
import { OfferingService } from "@/modules/offerings/offering-service";
import { BudgetService } from "@/modules/budgets/budget-service";
import { TelegramBotService } from "@/modules/telegram/telegram-bot-service";
import { formatRupiah } from "@/lib/formatters";

export interface WeeklyFinancialReportData {
  generatedAt: string;
  periodLabel: string;
  saldoKas: number;
  saldoBank: number;
  saldoEWallet: number;
  totalPemasukan: number;
  totalPengeluaran: number;
  rincianBelanja: Array<{ description: string; amount: number; txDate: string }>;
  tabunganAnggotaTotal: number;
  iuranAnggotaTerkumpul: number;
  piutangTotal: number;
  utangTotal: number;
  persembahanTerpisahTotal: number;
  anggaranKegiatanTotal: number;
  saldoAkhir: number;
  transaksiBelumLengkapCount: number;
}

export class WeeklyReportService {
  static generateWeeklyReport(periodLabel = "Minggu Berjalan"): WeeklyFinancialReportData {
    const accounts = CashBankService.getAllAccounts();
    const saldoKas = accounts
      .filter((a) => a.id.includes("CASH"))
      .reduce((s, a) => s + a.currentBalance, 0);
    const saldoBank = accounts
      .filter((a) => a.id.includes("BANK"))
      .reduce((s, a) => s + a.currentBalance, 0);
    const saldoEWallet = accounts
      .filter((a) => a.id.includes("EWALLET"))
      .reduce((s, a) => s + a.currentBalance, 0);

    const summary = TransactionService.getTransactionSummary({});
    const expenses = TransactionService.getTransactions({ txType: "EXPENSE" as any }, 1, 50).data.filter(
      (t) => !t.isReversed && !t.reversalTxId
    );

    const members = MemberService.listMembers();
    const tabunganAnggotaTotal = members.reduce((s, m) => s + m.savingsBalance, 0);
    const obligations = MemberService.listObligations();
    const iuranAnggotaTerkumpul = obligations.reduce((s, o) => s + o.paidAmount, 0);

    const fundraising = FundraisingService.getFundraisingReport();
    const debts = DebtService.getDebtSummary();
    const offerings = OfferingService.getOfferingsReport();
    const budgets = BudgetService.getAllBudgets();
    const anggaranKegiatanTotal = budgets.reduce((s, b) => s + b.approvedAmount, 0);

    const incompleteDrafts = TelegramBotService.listDrafts().filter(
      (d) => d.status === "NEEDS_INFO" || d.status === "AWAITING_CONFIRMATION"
    );

    const saldoAkhir = saldoKas + saldoBank + saldoEWallet;

    return {
      generatedAt: new Date().toISOString(),
      periodLabel,
      saldoKas,
      saldoBank,
      saldoEWallet,
      totalPemasukan: summary.totalIncome,
      totalPengeluaran: summary.totalExpense,
      rincianBelanja: expenses.slice(0, 10).map((e) => ({
        description: e.description,
        amount: e.amount,
        txDate: e.txDate,
      })),
      tabunganAnggotaTotal,
      iuranAnggotaTerkumpul,
      piutangTotal: fundraising.totalReceivable,
      utangTotal: debts.totalRemaining,
      persembahanTerpisahTotal: offerings.totalCollected,
      anggaranKegiatanTotal,
      saldoAkhir,
      transaksiBelumLengkapCount: incompleteDrafts.length,
    };
  }

  static formatTelegramSummary(report: WeeklyFinancialReportData): string {
    const belanjaLines =
      report.rincianBelanja.length > 0
        ? report.rincianBelanja
            .slice(0, 5)
            .map((b) => `   - ${b.description}: ${formatRupiah(b.amount)}`)
            .join("\n")
        : "   - Belum ada pengeluaran minggu ini";

    return [
      `📊 LAPORAN KEUANGAN MINGGUAN PEMUDA GMIM (${report.periodLabel})`,
      `1. Saldo Kas: ${formatRupiah(report.saldoKas)}`,
      `2. Saldo Bank: ${formatRupiah(report.saldoBank)}`,
      `3. Saldo E-Wallet: ${formatRupiah(report.saldoEWallet)}`,
      `4. Total Pemasukan: ${formatRupiah(report.totalPemasukan)}`,
      `5. Total Pengeluaran: ${formatRupiah(report.totalPengeluaran)}`,
      `6. Rincian Belanja:\n${belanjaLines}`,
      `7. Tabungan Anggota (Kewajiban): ${formatRupiah(report.tabunganAnggotaTotal)}`,
      `8. Iuran Anggota Terkumpul: ${formatRupiah(report.iuranAnggotaTerkumpul)}`,
      `9. Piutang Pencarian Dana: ${formatRupiah(report.piutangTotal)}`,
      `10. Utang Berjalan: ${formatRupiah(report.utangTotal)}`,
      `11. Persembahan Ibadah (Terpisah): ${formatRupiah(report.persembahanTerpisahTotal)}`,
      `12. Anggaran Kegiatan: ${formatRupiah(report.anggaranKegiatanTotal)}`,
      `13. Saldo Akhir Likuiditas: ${formatRupiah(report.saldoAkhir)}`,
      `14. Transaksi Belum Lengkap: ${report.transaksiBelumLengkapCount} item`,
    ].join("\n");
  }

  static buildPrintablePdfDocument(report: WeeklyFinancialReportData): {
    fileName: string;
    mimeType: string;
    htmlContent: string;
  } {
    const fileName = `Laporan_Mingguan_Pemuda_GMIM_${report.generatedAt.slice(0, 10)}.html`;
    const htmlContent = `<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><title>Laporan Keuangan Mingguan Pemuda GMIM</title></head>
<body style="font-family:Inter,Arial,sans-serif;color:#12243A;padding:24px;">
  <h1>Laporan Keuangan Mingguan Pemuda GMIM</h1>
  <p>Periode: ${report.periodLabel} | Dicetak: ${report.generatedAt}</p>
  <table border="1" cellspacing="0" cellpadding="8" style="width:100%;border-collapse:collapse;">
    <tr><td>Saldo Kas</td><td>${formatRupiah(report.saldoKas)}</td></tr>
    <tr><td>Saldo Bank</td><td>${formatRupiah(report.saldoBank)}</td></tr>
    <tr><td>Saldo E-Wallet</td><td>${formatRupiah(report.saldoEWallet)}</td></tr>
    <tr><td>Total Pemasukan</td><td>${formatRupiah(report.totalPemasukan)}</td></tr>
    <tr><td>Total Pengeluaran</td><td>${formatRupiah(report.totalPengeluaran)}</td></tr>
    <tr><td>Tabungan Anggota</td><td>${formatRupiah(report.tabunganAnggotaTotal)}</td></tr>
    <tr><td>Iuran Anggota</td><td>${formatRupiah(report.iuranAnggotaTerkumpul)}</td></tr>
    <tr><td>Piutang Pencarian Dana</td><td>${formatRupiah(report.piutangTotal)}</td></tr>
    <tr><td>Utang</td><td>${formatRupiah(report.utangTotal)}</td></tr>
    <tr><td>Persembahan Terpisah</td><td>${formatRupiah(report.persembahanTerpisahTotal)}</td></tr>
    <tr><td>Anggaran Kegiatan</td><td>${formatRupiah(report.anggaranKegiatanTotal)}</td></tr>
    <tr><td><strong>Saldo Akhir</strong></td><td><strong>${formatRupiah(report.saldoAkhir)}</strong></td></tr>
    <tr><td>Transaksi Belum Lengkap</td><td>${report.transaksiBelumLengkapCount}</td></tr>
  </table>
</body>
</html>`;
    return { fileName, mimeType: "text/html", htmlContent };
  }
}
