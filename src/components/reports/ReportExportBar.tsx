"use client";

import * as React from "react";
import { Printer, FileSpreadsheet, Download } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface ReportExportBarProps {
  excelHref?: string;
  onExportCsv?: () => void;
}

export const ReportExportBar: React.FC<ReportExportBarProps> = ({
  excelHref,
  onExportCsv,
}) => {
  return (
    <div className="flex items-center gap-2 flex-wrap no-print">
      <Button
        variant="outline"
        size="sm"
        onClick={() => window.print()}
        leftIcon={<Printer className="w-3.5 h-3.5" />}
      >
        Cetak / PDF
      </Button>
      {excelHref && (
        <a href={excelHref}>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}
          >
            Ekspor Excel
          </Button>
        </a>
      )}
      {onExportCsv && (
        <Button
          variant="primary"
          size="sm"
          onClick={onExportCsv}
          leftIcon={<Download className="w-3.5 h-3.5" />}
        >
          Ekspor CSV
        </Button>
      )}
    </div>
  );
};
