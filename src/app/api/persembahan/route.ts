import { NextRequest, NextResponse } from "next/server";
import { Permission } from "@/modules/auth/rbac";
import { authorizeApiRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { OfferingService } from "@/modules/offerings/offering-service";
import { ReportingService } from "@/modules/reports/reporting-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeApiRequest(req, Permission.VIEW_TRANSACTIONS);
    return NextResponse.json({
      success: true,
      report: OfferingService.getOfferingsReport(),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat laporan persembahan.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeApiRequest(req, Permission.CREATE_INCOME);
    const body = await req.json();

    if (body.action === "UPDATE_HANDOVER") {
      const updated = OfferingService.updateHandoverStatus(
        body.id,
        body.handoverStatus,
        body.receiptUrl
      );
      ReportingService.recordAuditEvent({
        actorUserId: session.userId,
        actionType: "UPDATE_OFFERING_HANDOVER",
        targetTable: "worship_offerings",
        targetId: updated.id,
        executionStatus: "SUCCESS",
        summary: `Status penyerahan persembahan ${updated.id} diubah menjadi ${updated.handoverStatus}`,
      });
      return NextResponse.json({ success: true, data: updated });
    }

    const record = OfferingService.recordOffering({
      serviceDate: body.serviceDate || new Date().toISOString().slice(0, 10),
      location: body.location,
      serviceType: body.serviceType,
      amount: Number(body.amount || 0),
      recipient: body.recipient,
      handoverStatus: body.handoverStatus || "BELUM_DISERAHKAN",
      receiptUrl: body.receiptUrl,
      recordedBy: session.fullName,
      notes: body.notes,
    });

    ReportingService.recordAuditEvent({
      actorUserId: session.userId,
      actionType: "RECORD_SEPARATED_OFFERING",
      targetTable: "worship_offerings",
      targetId: record.id,
      executionStatus: "SUCCESS",
      summary: `Persembahan ibadah terpisah dicatat: ${record.serviceType} (${record.location}) Rp ${record.amount.toLocaleString("id-ID")}`,
    });

    return NextResponse.json({ success: true, data: record }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal menyimpan catatan persembahan.";
    return NextResponse.json({ success: false, error: message }, { status: getHttpErrorStatus(error) });
  }
}
