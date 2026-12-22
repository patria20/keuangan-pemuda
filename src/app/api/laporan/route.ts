import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { ReportingService } from "@/modules/reports/reporting-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "summary";
    const format = searchParams.get("format") || "json";

    if (type === "audit") {
      authorizeApiRequest(req, Permission.VIEW_AUDIT_LOGS);
      const auditRows = ReportingService.getAuditTrail();
      if (format === "excel") {
        authorizeApiRequest(req, Permission.EXPORT_REPORTS);
        const xml = ReportingService.buildExcelXml(
          "Audit_Trail",
          ["ID Audit", "Waktu", "Aktor", "Aksi", "Tabel", "Target ID", "Status", "Ringkasan"],
          auditRows.map((a) => [
            a.id,
            a.timestamp,
            a.actorUserId,
            a.actionType,
            a.targetTable,
            a.targetId,
            a.executionStatus,
            a.summary,
          ])
        );
        return new NextResponse(xml, {
          headers: {
            "Content-Type": "application/vnd.ms-excel; charset=utf-8",
            "Content-Disposition": 'attachment; filename="audit-trail-gereja.xls"',
          },
        });
      }
      return NextResponse.json({ success: true, data: auditRows });
    }

    authorizeApiRequest(req, Permission.VIEW_FINANCIAL_REPORTS);

    if (type === "ledger") {
      const accountCode = searchParams.get("accountCode") || undefined;
      const rows = ReportingService.getGeneralLedger(accountCode);
      if (format === "excel") {
        authorizeApiRequest(req, Permission.EXPORT_REPORTS);
        const xml = ReportingService.buildExcelXml(
          "Buku_Besar",
          ["Tanggal", "ID Tx", "Batch", "Kode Akun", "Nama Akun", "Keterangan", "Debit", "Kredit", "Saldo"],
          rows.map((r) => [
            r.txDate,
            r.txId,
            r.batchId,
            r.accountCode,
            r.accountName,
            r.description,
            r.debit,
            r.credit,
            r.runningBalance,
          ])
        );
        return new NextResponse(xml, {
          headers: {
            "Content-Type": "application/vnd.ms-excel; charset=utf-8",
            "Content-Disposition": 'attachment; filename="buku-besar-gereja.xls"',
          },
        });
      }
      return NextResponse.json({ success: true, data: rows });
    }

    if (type === "trialbalance") {
      const tb = ReportingService.getTrialBalance();
      if (format === "excel") {
        authorizeApiRequest(req, Permission.EXPORT_REPORTS);
        const xml = ReportingService.buildExcelXml(
          "Neraca_Saldo",
          ["Kode Akun", "Nama Akun", "Kategori", "Total Debit", "Total Kredit", "Saldo Akhir"],
          tb.rows.map((r) => [
            r.accountCode,
            r.accountName,
            r.category,
            r.totalDebit,
            r.totalCredit,
            r.endingBalance,
          ])
        );
        return new NextResponse(xml, {
          headers: {
            "Content-Type": "application/vnd.ms-excel; charset=utf-8",
            "Content-Disposition": 'attachment; filename="neraca-saldo-gereja.xls"',
          },
        });
      }
      return NextResponse.json({ success: true, data: tb });
    }

    const report = ReportingService.getActivityAndBalanceReport();
    if (format === "excel") {
      authorizeApiRequest(req, Permission.EXPORT_REPORTS);
      const xml = ReportingService.buildExcelXml(
        "Laporan_Keuangan",
        ["Tanggal", "ID", "Tipe", "Pos Dana", "Deskripsi", "Nominal (Rp)"],
        report.netTransactions.map((t) => [
          t.txDate,
          t.id,
          t.txType,
          t.fundId,
          t.description,
          t.amount,
        ])
      );
      return new NextResponse(xml, {
        headers: {
          "Content-Type": "application/vnd.ms-excel; charset=utf-8",
          "Content-Disposition": 'attachment; filename="laporan-keuangan-gereja.xls"',
        },
      });
    }

    return NextResponse.json({ success: true, data: report });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat laporan.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}
