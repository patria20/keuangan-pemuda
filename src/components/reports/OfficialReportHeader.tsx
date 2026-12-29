"use client";

import * as React from "react";
import { formatTanggalWITA } from "@/lib/formatters";
import { CHURCH_BRAND } from "@/config/brand";

interface OfficialReportHeaderProps {
  title?: string;
  periodLabel?: string;
  congregationName?: string;
  regionName?: string;
  documentNumber?: string;
  printedAt?: Date | string;
}

/**
 * Kop Surat Resmi Laporan Keuangan Pemuda GMIM
 * - Kiri: Logo Resmi GMIM (`/images/logo-gmim.jpg`)
 * - Tengah: Identitas kelembagaan GMIM & Komisi Pelayanan Pemuda Jemaat
 * - Kanan: Logo Resmi Pemuda GMIM (`/images/logo-pemuda-gmim.png`)
 * Tampil rapi di layar dan saat dicetak / ekspor PDF.
 */
export const OfficialReportHeader: React.FC<OfficialReportHeaderProps> = ({
  title = "LAPORAN KEUANGAN RESMI PEMUDA GMIM",
  periodLabel,
  congregationName = CHURCH_BRAND.officialNameUpper,
  regionName = CHURCH_BRAND.regionName,
  documentNumber,
  printedAt = new Date(),
}) => {
  return (
    <div className="w-full bg-white text-[#241B2D] rounded-xl border border-[#E9E3EF] p-5 sm:p-6 print:border-0 print:rounded-none print:p-0 print:mb-4">
      <div className="flex items-center justify-between gap-4">
        {/* Kiri: Logo Resmi GMIM */}
        <div className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
          <img
            src={CHURCH_BRAND.logos.gmim}
            alt="Logo Resmi GMIM"
            className="w-full h-full object-contain"
          />
        </div>

        {/* Tengah: Kop Surat Kelembagaan */}
        <div className="flex-1 text-center space-y-0.5 min-w-0">
          <p className="text-[11px] sm:text-xs font-bold tracking-wider uppercase text-[#43236B]">
            {CHURCH_BRAND.synodName}
          </p>
          <p className="text-[10px] sm:text-[11px] font-semibold tracking-wide uppercase text-[#52485C]">
            {regionName} • {congregationName}
          </p>
          <h2 className="text-xs sm:text-sm font-extrabold tracking-wide uppercase text-[#241B2D] pt-0.5">
            {CHURCH_BRAND.ministryName}
          </h2>
          <p className="text-xs sm:text-sm font-bold text-[#43236B] uppercase tracking-tight pt-1">
            {title}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#746B7D]">
            {periodLabel ? `Periode: ${periodLabel} • ` : ""}
            Dicetak: {formatTanggalWITA(printedAt)} ({CHURCH_BRAND.timezoneLabel}) • Mata Uang: Rupiah ({CHURCH_BRAND.currency})
            {documentNumber ? ` • No. Dok: ${documentNumber}` : ""}
          </p>
        </div>

        {/* Kanan: Logo Resmi Pemuda GMIM */}
        <div className="flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
          <img
            src={CHURCH_BRAND.logos.pemudaGmim}
            alt="Logo Resmi Pemuda GMIM"
            className="w-full h-full object-contain"
          />
        </div>
      </div>

      {/* Garis ganda khas kop surat resmi gereja */}
      <div className="mt-4 border-t-[2.5px] border-[#43236B]" />
      <div className="mt-[2px] border-t border-[#43236B]" />
    </div>
  );
};
