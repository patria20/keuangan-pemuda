import { NextRequest, NextResponse } from "next/server";
import { MemberService } from "@/modules/members/member-service";
import { FundraisingService } from "@/modules/fundraising/fundraising-service";
import { MemberPortalTokenService } from "@/modules/members/member-portal-token";
import { checkRateLimit } from "@/modules/auth/rate-limiter";
import { authorizeOwnerRequest, getHttpErrorStatus } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

function maskBuyerName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "Peserta";
  return parts
    .map((p) => (p.length <= 2 ? `${p[0]}*` : `${p.slice(0, 2)}${"*".repeat(Math.min(4, p.length - 2))}`))
    .join(" ");
}

function buildIsolatedMemberResponse(memberId: string) {
  const member = MemberService.listMembers().find((m) => m.id === memberId);
  if (!member) {
    return NextResponse.json(
      { success: false, error: "Data anggota tidak ditemukan." },
      { status: 404 }
    );
  }
  if (!member.isActive) {
    return NextResponse.json(
      { success: false, error: "Status keanggotaan Anda saat ini nonaktif. Hubungi OWNER Pemuda GMIM." },
      { status: 403 }
    );
  }

  const obligations = MemberService.listObligations().filter((o) => o.memberId === member.id);
  const history = MemberService.listHistory().filter((h) => h.memberId === member.id);

  const fundraising = FundraisingService.getFundraisingReport();
  const publicFundraising = fundraising.pledges.map((p) => ({
    id: p.id,
    programName: p.programName,
    responsibleName: p.donorName.toLowerCase().includes(member.fullName.toLowerCase())
      ? p.donorName
      : maskBuyerName(p.donorName),
    totalBill: p.pledgedAmount,
    paidAmount: p.receivedAmount,
    remainingBill: p.remainingReceivable,
    dueDate: p.dueDate,
    status: p.status,
  }));

  return NextResponse.json({
    success: true,
    member: {
      id: member.id,
      fullName: member.fullName,
      phoneNumber: member.phoneNumber,
      isActive: member.isActive,
      savingsBalance: member.savingsBalance,
      joinedAt: member.joinedAt,
    },
    obligations,
    history,
    publicFundraising,
  });
}

/**
 * Portal Anggota Pemuda GMIM
 * - Primary: private revocable, expiring `portalToken` (QR / link / code) — no account login required.
 * - OWNER actions: `ISSUE_TOKEN` and `REVOKE_TOKEN`.
 * - Rate-limited per IP against brute force & enumeration.
 * - Zero access to internal OWNER debt, org cash/bank balances, or other members' private data.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // OWNER-only token management
    if (body.action === "ISSUE_TOKEN") {
      try {
        const session = authorizeOwnerRequest(req);
        const issued = MemberPortalTokenService.issueToken({
          memberId: String(body.memberId || ""),
          issuedBy: session.userId,
          ttlDays: body.ttlDays ? Number(body.ttlDays) : 30,
        });
        return NextResponse.json({ success: true, data: issued }, { status: 201 });
      } catch (err) {
        return NextResponse.json(
          { success: false, error: err instanceof Error ? err.message : "Akses ditolak." },
          { status: getHttpErrorStatus(err) }
        );
      }
    }

    if (body.action === "REVOKE_TOKEN") {
      try {
        authorizeOwnerRequest(req);
        const revoked = MemberPortalTokenService.revokeTokensForMember(String(body.memberId || ""));
        return NextResponse.json({ success: true, revokedCount: revoked });
      } catch (err) {
        return NextResponse.json(
          { success: false, error: err instanceof Error ? err.message : "Akses ditolak." },
          { status: getHttpErrorStatus(err) }
        );
      }
    }

    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const rate = checkRateLimit(`member-portal:${clientIp}`, {
      maxAttempts: 10,
      windowSeconds: 300,
      blockSeconds: 300,
    });
    if (!rate.success) {
      return NextResponse.json(
        { success: false, error: "Terlalu banyak percobaan akses portal. Silakan coba lagi dalam 5 menit." },
        { status: 429 }
      );
    }

    // 1. Secure private token verification (preferred production mode)
    if (body.portalToken) {
      const check = MemberPortalTokenService.verifyToken(String(body.portalToken));
      if (!check.valid || !check.memberId) {
        return NextResponse.json(
          { success: false, error: check.reason || "Token akses portal tidak valid." },
          { status: 401 }
        );
      }
      return buildIsolatedMemberResponse(check.memberId);
    }

    // 2. Fallback phone lookup (rate-limited + masked names for backward compatibility)
    const rawPhone = String(body.phoneNumber || "").trim();
    const normalizedInput = normalizePhone(rawPhone);
    if (normalizedInput.length < 8) {
      return NextResponse.json(
        { success: false, error: "Masukkan token akses portal atau nomor telepon yang valid." },
        { status: 400 }
      );
    }

    const member = MemberService.listMembers().find(
      (m) => normalizePhone(m.phoneNumber) === normalizedInput
    );
    if (!member) {
      return NextResponse.json(
        { success: false, error: "Identitas tidak terdaftar sebagai anggota Pemuda GMIM." },
        { status: 404 }
      );
    }

    return buildIsolatedMemberResponse(member.id);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Gagal memuat portal anggota.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
