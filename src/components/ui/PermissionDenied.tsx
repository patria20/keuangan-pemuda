"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface PermissionDeniedProps {
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
}

export const PermissionDenied: React.FC<PermissionDeniedProps> = ({
  title = "AKSES DIBATASI",
  description = "Anda tidak memiliki izin untuk membuka halaman ini. Percobaan akses telah dicatat pada log audit sistem.",
  backHref = "/dashboard",
  backLabel = "Kembali",
}) => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <Card elevated className="max-w-md w-full border-[#C74747]/30">
        <CardContent className="p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#C74747]/10 text-[#C74747] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {description}
            </p>
          </div>
          <div className="pt-2">
            <Link href={backHref}>
              <Button variant="outline" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                {backLabel}
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
