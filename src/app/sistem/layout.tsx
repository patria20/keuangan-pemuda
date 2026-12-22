import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function SistemLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
