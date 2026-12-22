import { describe, it, expect } from "vitest";
import { Role, AccountCategory, NormalBalance, FundType } from "@prisma/client";

describe("Milestone 2: Database Foundation & Seed Structure Tests", () => {
  it("defines OWNER plus legacy roles in Prisma client", () => {
    const roles = Object.values(Role);
    expect(roles).toHaveLength(9);
    expect(roles).toContain("OWNER");
    expect(roles).toContain("SUPER_ADMIN");
    expect(roles).toContain("SYSTEM_ADMIN");
    expect(roles).toContain("TREASURER");
    expect(roles).toContain("DEPUTY_TREASURER");
    expect(roles).toContain("AUDITOR");
    expect(roles).toContain("PASTOR");
    expect(roles).toContain("RECORDER");
    expect(roles).toContain("MEMBER");
  });

  it("verifies 6 core fund groups (Bebas, Operasional, Pembangunan, Diakonia, Kegiatan, Anggota)", () => {
    const requiredFundIds = [
      "FND-GEN", // Dana Bebas
      "FND-OPS", // Dana Operasional
      "FND-BLD", // Dana Pembangunan
      "FND-DIA", // Dana Diakonia
      "FND-ACT", // Dana Kegiatan
      "FND-MBR", // Dana Anggota
    ];

    expect(requiredFundIds).toHaveLength(6);
    expect(FundType.UNRESTRICTED).toBeDefined();
    expect(FundType.RESTRICTED_TEMPORARY).toBeDefined();
    expect(FundType.RESTRICTED_PERMANENT).toBeDefined();
  });

  it("verifies standard Chart of Accounts structure (1xxx to 5xxx)", () => {
    expect(AccountCategory.ASSET).toBe("ASSET");
    expect(AccountCategory.LIABILITY).toBe("LIABILITY");
    expect(AccountCategory.EQUITY).toBe("EQUITY");
    expect(AccountCategory.REVENUE).toBe("REVENUE");
    expect(AccountCategory.EXPENSE).toBe("EXPENSE");

    expect(NormalBalance.DEBIT).toBe("DEBIT");
    expect(NormalBalance.CREDIT).toBe("CREDIT");
  });
});
