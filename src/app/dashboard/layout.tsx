import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";

export const metadata = {
  title: "Dashboard Keuangan - Church Finance Intelligence Platform",
  description: "Ringkasan eksekutif posisi kas, dana terikat, dan anggaran gereja",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
