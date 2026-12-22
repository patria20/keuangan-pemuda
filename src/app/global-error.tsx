"use client";

import * as React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen flex items-center justify-center p-6 bg-[#F4F7FA] text-[#10182B]">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white border border-[#E3E9F0] shadow-lg text-center space-y-4">
          <h2 className="text-xl font-bold">Terjadi Kesalahan Sistem</h2>
          <p className="text-xs text-slate-600">
            {error?.message || "Kesalahan internal yang tidak terduga."}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#19B99A] text-white hover:bg-[#15a085]"
            >
              Muat Ulang
            </button>
            <Link
              href="/dashboard"
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E3E9F0] text-[#10182B] hover:bg-slate-50"
            >
              Ke Dashboard
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
