import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { OfficialReportHeader } from "@/components/reports/OfficialReportHeader";

export default function LaporanLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      <div className="space-y-4">
        <OfficialReportHeader />
        {children}
      </div>
    </AppShell>
  );
}
