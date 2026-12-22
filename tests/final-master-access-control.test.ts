import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import {
  StaffAccessService,
  STAFF_PERMISSIONS_MATRIX,
  type StaffType,
} from "@/modules/auth/staff-access";
import { MemberPortalTokenService } from "@/modules/members/member-portal-token";
import { MemberService } from "@/modules/members/member-service";
import { POST as postMemberPortal } from "@/app/api/anggota-portal/route";
import { GET as getStaff } from "@/app/api/petugas/route";

describe("Final Master Access Control — Staff Tasks, Assignments & Private Member Portal", () => {
  beforeEach(() => {
    StaffAccessService._clearForTest();
    MemberPortalTokenService._clearForTest();
  });

  it("enforces granular permissions across all 6 staff types", () => {
    const types: StaffType[] = [
      "PETUGAS_PENAGIHAN",
      "PETUGAS_IURAN",
      "PETUGAS_TABUNGAN",
      "PETUGAS_ADMINISTRASI",
      "PETUGAS_KEGIATAN",
      "PETUGAS_VIEW_ONLY",
    ];
    for (const t of types) {
      expect(STAFF_PERMISSIONS_MATRIX[t].length).toBeGreaterThan(0);
    }

    // View-only cannot mutate anything
    expect(STAFF_PERMISSIONS_MATRIX.PETUGAS_VIEW_ONLY).not.toContain("RECORD_COLLECTION_PAYMENT");
    expect(STAFF_PERMISSIONS_MATRIX.PETUGAS_VIEW_ONLY).not.toContain("MANAGE_MEMBERS");
    // Savings officer cannot directly withdraw without OWNER request
    expect(STAFF_PERMISSIONS_MATRIX.PETUGAS_TABUNGAN).toContain("REQUEST_SAVINGS_WITHDRAWAL");
    expect(STAFF_PERMISSIONS_MATRIX.PETUGAS_TABUNGAN).not.toContain("MANAGE_MEMBERS");
  });

  it("restricts staff strictly to assigned fundraising activities and blocks unauthorized access", async () => {
    const staff = StaffAccessService.createStaff({
      userId: "USR-STF-1",
      fullName: "Kevin Rumondor",
      username: "kevin_penagihan",
      phoneNumber: "081234567890",
      jobTitle: "Penagih Pisang Goreng",
      staffType: "PETUGAS_PENAGIHAN",
      assignedActivityIds: ["ACT-PISANG-GORENG"],
      actorUserId: "USR-OWNER-01",
    });

    expect(StaffAccessService.canAccessActivity(staff, "ACT-PISANG-GORENG")).toBe(true);
    expect(StaffAccessService.canAccessActivity(staff, "ACT-LAINNYA")).toBe(false);
    expect(StaffAccessService.canAccessMember(staff, "MBR-001")).toBe(false);

    await expect(
      StaffAccessService.assertStaffPermission(staff, "MANAGE_MEMBERS", "MBR-001")
    ).rejects.toThrow(/AKSES DIBATASI/);

    // Deactivating staff immediately revokes all access
    const disabled = StaffAccessService.updateStaff(staff.id, { isActive: false });
    expect(StaffAccessService.canAccessActivity(disabled, "ACT-PISANG-GORENG")).toBe(false);
  });

  it("blocks unauthenticated requests to OWNER staff management API", async () => {
    const req = new NextRequest("http://localhost:3000/api/petugas");
    const res = await getStaff(req);
    expect([401, 403]).toContain(res.status);
  });

  it("issues, verifies, isolates, and revokes private Member Portal access tokens", async () => {
    const member = MemberService.listMembers()[0];
    const issued = MemberPortalTokenService.issueToken({
      memberId: member.id,
      issuedBy: "USR-OWNER-01",
      ttlDays: 7,
    });

    const req = new NextRequest("http://localhost:3000/api/anggota-portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portalToken: issued.rawToken }),
    });
    const res = await postMemberPortal(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.member.id).toBe(member.id);
    expect(json.internalDebts).toBeUndefined();

    // Revoke token and verify immediate denial
    const revokedCount = MemberPortalTokenService.revokeTokensForMember(member.id);
    expect(revokedCount).toBe(1);

    const reqAfter = new NextRequest("http://localhost:3000/api/anggota-portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portalToken: issued.rawToken }),
    });
    const resAfter = await postMemberPortal(reqAfter);
    expect(resAfter.status).toBe(401);
  });
});
