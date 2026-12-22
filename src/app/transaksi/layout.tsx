import * as React from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function TransaksiLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
