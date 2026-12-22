import { describe, it, expect } from "vitest";
import { Role } from "@prisma/client";
import { NextRequest } from "next/server";
import { assertPermission, hasPermission, Permission } from "@/modules/auth/rbac";
import { AuthService } from "@/modules/auth/auth-service";
import { GET as getAnggota } from "@/app/api/anggota/route";
import { TelegramBotService } from "@/modules/telegram/telegram-bot-service";

describe("RBAC Permission & Ownership Isolation Tests", () => {
  it("OWNER (SUPER_ADMIN) has full access to all permissions", () => {
    for (const perm of Object.values(Permission)) {
      expect(hasPermission(Role.SUPER_ADMIN, perm)).toBe(true);
    }
  });

  it("TREASURER has VIEW_MEMBER_FINANCE_SELF and MANAGE_MEMBER_SAVINGS without becoming SUPER_ADMIN", () => {
    expect(hasPermission(Role.TREASURER, Permission.VIEW_MEMBER_FINANCE_SELF)).toBe(true);
    expect(hasPermission(Role.TREASURER, Permission.MANAGE_MEMBER_SAVINGS)).toBe(true);
    expect(() => assertPermission(Role.TREASURER, Permission.VIEW_MEMBER_FINANCE_SELF)).not.toThrow();
    expect(hasPermission(Role.TREASURER, Permission.MANAGE_SYSTEM)).toBe(false);
  });

  it("denies unauthorized roles from restricted permissions", () => {
    expect(() => assertPermission(Role.MEMBER, Permission.MANAGE_MEMBER_SAVINGS)).toThrow(/Akses Ditolak/);
    expect(() => assertPermission(Role.AUDITOR, Permission.MANAGE_MEMBER_SAVINGS)).toThrow(/Akses Ditolak/);
    expect(() => assertPermission(Role.RECORDER, Permission.APPROVE_EXPENSE_TIER2)).toThrow(/Akses Ditolak/);
  });

  it("enforces ownership isolation on GET /api/anggota for MEMBER role (no cross-member leakage)", async () => {
    const loginRes = await AuthService.authenticate({
      username: "anggota",
      password: process.env.DEFAULT_SEED_PASSWORD || "GerejaAman2026!",
      clientIp: "127.0.0.1",
    });
    expect(loginRes.success).toBe(true);

    const req = new NextRequest("http://localhost:3000/api/anggota", {
      headers: {
        cookie: `cf_session=${loginRes.signedToken}`,
      },
    });

    const res = await getAnggota(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.accounts).toHaveLength(0);
    // Tidak boleh melihat data anggota lain (e.g. MBR-001 Yohanes Santoso)
    expect(json.members.some((m: any) => m.id === "MBR-001")).toBe(false);
    expect(json.obligations.some((o: any) => o.memberId === "MBR-001")).toBe(false);
    expect(json.history.some((h: any) => h.memberId === "MBR-001")).toBe(false);
  });

  it("prevents non-OWNER Telegram sender from confirming official transactions", async () => {
    const draft = await TelegramBotService.handleIncomingMessage({
      telegramUserId: "TG-8812032", // Wakil Bendahara (bukan OWNER)
      ocrText: "TOKO BUKU\n2026-12-06\nATK Pemuda\nTotal: Rp 50.000\nKas Kecil",
    });
    expect(draft.ok).toBe(true);

    const confirmAttempt = await TelegramBotService.handleAction({
      telegramUserId: "TG-8812032",
      action: "CONFIRM",
      draftId: draft.draft!.id,
    });
    expect(confirmAttempt.ok).toBe(false);
    expect(confirmAttempt.text).toContain("Hanya OWNER");
  });
});
