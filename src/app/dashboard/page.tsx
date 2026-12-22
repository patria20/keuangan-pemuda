import * as React from "react";
import Link from "next/link";
import { Role, FundType } from "@prisma/client";
import { DashboardContainer } from "@/components/dashboard/DashboardContainer";
import { PageFrame } from "@/components/ui/PageFrame";
import { Button } from "@/components/ui/Button";
import { formatTanggalWIB } from "@/lib/formatters";
import { TransactionService } from "@/modules/transactions/transaction-service";
import { CashBankService } from "@/modules/transactions/cash-bank-service";
import { BudgetService } from "@/modules/budgets/budget-service";
import { MasterDataService } from "@/modules/finance/master-data";
import { ArrowDownCircle, ArrowUpCircle, ArrowLeftRight, FileSpreadsheet } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard Keuangan Pemuda - Church Youth Finance",
  description:
    "Ringkasan saldo kas, bank, e-wallet, arus kas, tabungan anggota, dan realisasi anggaran pemuda",
};

export default function DashboardPage() {
  TransactionService.ensureDemoLedgerSeeded();
  const currentDateFormatted = formatTanggalWIB(new Date());

  const transactions = TransactionService.getTransactions({}, 1, 999999).data.map((r) => ({
    id: r.id,
    txDate: r.txDate,
    txType: r.txType as
      | "INCOME"
      | "EXPENSE"
      | "TRANSFER"
      | "SAVINGS_DEPOSIT"
      | "SAVINGS_WITHDRAWAL",
    debitAccountCode: r.journal.lines[0]?.accountCode || "1101",
    creditAccountCode: r.journal.lines[1]?.accountCode || "4101",
    cashBankId: r.cashBankId,
    fundId: r.fundId,
    amount: r.amount,
    description: r.description,
    isReversed: r.isReversed,
    approvalStatus: r.approvalStatus,
    reversalTxId: r.reversalTxId,
    categoryId: r.categoryId,
  }));

  const funds = CashBankService.getAllFunds().map((f) => ({
    id: f.id,
    name: f.name,
    type: f.type as FundType,
    currentBalance: f.currentBalance,
  }));

  const cashBanks = CashBankService.getAllAccounts().map((a) => ({
    id: a.id,
    name: a.bankName,
    code: a.accountCode,
    accountNumber: a.accountNumber,
    accountHolder: a.accountHolder,
    currentBalance: a.currentBalance,
  }));

  const budgets = BudgetService.getAllBudgets().map((b) => ({
    id: b.id,
    period: b.period,
    categoryId: b.categoryId,
    categoryName: b.categoryName,
    fundId: b.fundId,
    plannedAmount: b.plannedAmount,
    approvedAmount: b.approvedAmount,
  }));

  const categoryMap = MasterDataService.getCategoryNameMap();

  return (
    <PageFrame
      title="Ringkasan Keuangan Pemuda"
      description={`Pantau saldo kas, bank, e-wallet, arus kas, dan anggaran pelayanan pemuda per ${currentDateFormatted}.`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/transaksi/pemasukan">
            <Button variant="primary" size="sm" leftIcon={<ArrowDownCircle className="w-4 h-4" />}>
              Catat Pemasukan
            </Button>
          </Link>
          <Link href="/transaksi/pengeluaran">
            <Button variant="danger" size="sm" leftIcon={<ArrowUpCircle className="w-4 h-4" />}>
              Catat Pengeluaran
            </Button>
          </Link>
          <Link href="/transaksi/transfer">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeftRight className="w-4 h-4" />}>
              Transfer
            </Button>
          </Link>
          <Link href="/laporan/aktivitas">
            <Button variant="secondary" size="sm" leftIcon={<FileSpreadsheet className="w-4 h-4" />}>
              Laporan
            </Button>
          </Link>
        </div>
      }
    >
      <DashboardContainer
        initialData={{
          transactions,
          funds,
          cashBanks,
          budgets,
          categoryMap,
        }}
        userRole={Role.TREASURER}
      />
    </PageFrame>
  );
}
