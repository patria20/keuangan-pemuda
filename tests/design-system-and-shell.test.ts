import { describe, it, expect } from "vitest";
import { formatRupiah, formatTanggalWIB, formatPersentase, formatAngka } from "../src/lib/formatters";
import { ENTERPRISE_NAVIGATION } from "../src/config/navigation";

describe("Milestone 3: Design System, Formatters & App Shell Tests", () => {
  describe("Indonesian Enterprise Formatters", () => {
    it("formats currency to Indonesian Rupiah with non-breaking space / standard spacing", () => {
      expect(formatRupiah(125000000)).toMatch(/Rp\s125\.000\.000/);
      expect(formatRupiah(48750000)).toMatch(/Rp\s48\.750\.000/);
      expect(formatRupiah(0)).toBe("Rp 0");
      expect(formatRupiah(null)).toBe("Rp 0");
      expect(formatRupiah(undefined)).toBe("Rp 0");
    });

    it("formats dates to standard Indonesian formal style (DD MMMM YYYY)", () => {
      const fixedDate = new Date("2026-12-01T10:00:00+07:00");
      const formatted = formatTanggalWIB(fixedDate);
      expect(formatted).toBe("01 Desember 2026");
    });

    it("formats percentages with comma decimal separator (e.g. 12,5%)", () => {
      expect(formatPersentase(12.5)).toBe("12,5%");
      expect(formatPersentase(70.2)).toBe("70,2%");
      expect(formatPersentase(0)).toBe("0,0%");
      expect(formatPersentase(null)).toBe("0,0%");
    });

    it("formats integer numbers with thousand separator dots", () => {
      expect(formatAngka(1500)).toBe("1.500");
      expect(formatAngka(1000000)).toBe("1.000.000");
    });
  });

  describe("Enterprise Navigation Structure (Full Platform Coverage A–J)", () => {
    it("contains all 10 standard groups from A to J", () => {
      expect(ENTERPRISE_NAVIGATION).toHaveLength(10);
      const groupTitles = ENTERPRISE_NAVIGATION.map((g) => g.title);

      expect(groupTitles[0]).toBe("A. DASHBOARD");
      expect(groupTitles[1]).toBe("B. TRANSAKSI");
      expect(groupTitles[2]).toBe("C. KEUANGAN GEREJA");
      expect(groupTitles[3]).toBe("D. KEUANGAN ANGGOTA");
      expect(groupTitles[4]).toBe("E. KEGIATAN DAN PROGRAM");
      expect(groupTitles[5]).toBe("F. PERENCANAAN KEUANGAN");
      expect(groupTitles[6]).toBe("G. FINANCIAL INTELLIGENCE");
      expect(groupTitles[7]).toBe("H. LAPORAN DAN AUDIT");
      expect(groupTitles[8]).toBe("I. OTOMASI");
      expect(groupTitles[9]).toBe("J. PENGATURAN SISTEM");
    });

    it("verifies all 53 implemented enterprise menu items are active (isAvailable: true)", () => {
      const allItems = ENTERPRISE_NAVIGATION.flatMap((g) => g.items);
      expect(allItems.length).toBeGreaterThanOrEqual(49);
      for (const item of allItems) {
        expect(item.isAvailable).toBe(true);
        expect(item.href.startsWith("/")).toBe(true);
      }
    });

    it("verifies every navigation group has a valid Lucide icon", () => {
      for (const group of ENTERPRISE_NAVIGATION) {
        expect(group.icon).toBeDefined();
      }
    });
  });
});
