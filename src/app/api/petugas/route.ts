import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { authorizeOwnerRequest, getHttpErrorStatus } from "@/lib/api-auth";
import { AuthService } from "@/modules/auth/auth-service";
import {
  StaffAccessService,
  STAFF_PERMISSIONS_MATRIX,
  STAFF_TYPE_LABELS,
  type StaffType,
} from "@/modules/auth/staff-access";
import { recordAuditLog } from "@/modules/audit/audit-logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    authorizeOwnerRequest(req);
    return NextResponse.json({
      success: true,
      data: StaffAccessService.listStaff(),
      staffTypes: Object.entries(STAFF_TYPE_LABELS).map(([key, label]) => ({
        key,
        label,
        permissions: STAFF_PERMISSIONS_MATRIX[key as StaffType],
      })),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Akses ditolak.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = authorizeOwnerRequest(req);
    const body = await req.json();
    const action = String(body.action || "CREATE");

    if (action === "UPDATE") {
      const updated = StaffAccessService.updateStaff(String(body.staffId), {
        fullName: body.fullName,
        phoneNumber: body.phoneNumber,
        jobTitle: body.jobTitle,
        staffType: body.staffType as StaffType | undefined,
        isActive: body.isActive,
        assignedActivityIds: body.assignedActivityIds,
        assignedMemberIds: body.assignedMemberIds,
        notes: body.notes,
      });

      if (body.isActive !== undefined || body.newPassword) {
        await AuthService.updateUser(
          updated.userId,
          {
            isActive: body.isActive,
            newPassword: body.newPassword,
          },
          session.userId
        );
      }

      await recordAuditLog({
        actorUserId: session.userId,
        actionType: "UPDATE_STAFF_PROFILE",
        targetTable: "staff_profiles",
        targetId: updated.id,
        executionStatus: "SUCCESS",
        newState: {
          staffType: updated.staffType,
          isActive: updated.isActive,
          assignedActivityIds: updated.assignedActivityIds,
          assignedMemberIds: updated.assignedMemberIds,
        },
      });

      return NextResponse.json({ success: true, data: updated });
    }

    const staffType = body.staffType as StaffType;
    if (!staffType || !(staffType in STAFF_TYPE_LABELS)) {
      return NextResponse.json(
        { success: false, error: "Jenis petugas tidak valid." },
        { status: 400 }
      );
    }

    const user = await AuthService.createUser(
      {
        username: String(body.username || ""),
        email: body.email ? String(body.email) : `${String(body.username).trim()}@petugas.gmim.local`,
        fullName: String(body.fullName || ""),
        role: Role.RECORDER,
        department: "PETUGAS_PEMUDA",
        password: String(body.password || ""),
        phoneNumber: String(body.phoneNumber || ""),
      },
      session.userId
    );

    const staff = StaffAccessService.createStaff({
      userId: user.id,
      fullName: String(body.fullName || ""),
      username: user.username,
      phoneNumber: String(body.phoneNumber || ""),
      jobTitle: String(body.jobTitle || STAFF_TYPE_LABELS[staffType]),
      staffType,
      startedAt: body.startedAt,
      assignedActivityIds: Array.isArray(body.assignedActivityIds) ? body.assignedActivityIds : [],
      assignedMemberIds: Array.isArray(body.assignedMemberIds) ? body.assignedMemberIds : [],
      notes: body.notes,
      actorUserId: session.userId,
    });

    await recordAuditLog({
      actorUserId: session.userId,
      actionType: "CREATE_STAFF_ACCOUNT",
      targetTable: "staff_profiles",
      targetId: staff.id,
      executionStatus: "SUCCESS",
      newState: { username: staff.username, staffType: staff.staffType },
    });

    return NextResponse.json({ success: true, data: staff }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memproses data petugas.";
    return NextResponse.json(
      { success: false, error: message },
      { status: getHttpErrorStatus(error) }
    );
  }
}
