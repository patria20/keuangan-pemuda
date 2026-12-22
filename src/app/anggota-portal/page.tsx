"use client";

import * as React from "react";
import { Phone, PiggyBank, Receipt, Target, ShieldCheck, LogOut } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatRupiah } from "@/lib/formatters";

export default function AnggotaPortalPage() {
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [portalData, setPortalData] = React.useState<any>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/anggota-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memuat data anggota.");
      }
      setPortalData(json);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat portal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F5FA] text-[#241B2D] p-4 sm:p-6 md:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between bg-white border border-[#E9E3EF] rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src="/images/logo-pemuda-gmim.png"
              alt="Logo Pemuda GMIM"
              className="w-10 h-10 rounded-xl object-contain bg-white border border-[#E9E3EF] p-0.5"
            />
            <div>
              <h1 className="text-base font-bold text-[#43236B]">Portal Anggota Pemuda GMIM</h1>
              <p className="text-xs text-[#746B7D]">
                Transparansi Tabungan, Iuran &amp; Pencarian Dana
              </p>
            </div>
          </div>
          {portalData && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<LogOut className="w-3.5 h-3.5" />}
              onClick={() => {
                setPortalData(null);
                setPhoneNumber("");
              }}
            >
              Keluar
            </Button>
          )}
        </div>

        {!portalData ? (
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>Masuk dengan Nomor Telepon</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLookup} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#241B2D] mb-1.5">
                    Nomor Telepon Terdaftar
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#746B7D] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Contoh: 0812-8801-1122"
                      required
                      className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-[#D8C8EC] bg-white focus:outline-none focus:ring-2 focus:ring-[#43236B]/30"
                    />
                  </div>
                </div>
                {error && (
                  <p className="text-xs text-[#DC2626] bg-[#DC2626]/10 p-2.5 rounded-lg">{error}</p>
                )}
                <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
                  Lihat Informasi Saya
                </Button>
                <div className="flex items-center gap-2 text-[11px] text-[#746B7D] pt-1">
                  <ShieldCheck className="w-4 h-4 text-[#16866A] flex-shrink-0" />
                  <span>
                    Privasi terjaga: Anda hanya dapat melihat data tabungan &amp; iuran pribadi Anda sendiri.
                  </span>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-5">
            {/* Ringkasan Pribadi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl p-5 bg-gradient-to-br from-[#43236B] to-[#68449A] text-white">
                <p className="text-xs text-white/80">Saldo Tabungan Pribadi</p>
                <p className="text-2xl font-bold mt-1 tabular-nums">
                  {formatRupiah(portalData.member.savingsBalance)}
                </p>
                <p className="text-xs text-white/80 mt-2">
                  {portalData.member.fullName} • {portalData.member.phoneNumber}
                </p>
              </div>

              <Card className="rounded-2xl">
                <CardContent className="p-5 flex flex-col justify-between h-full">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#746B7D]">Status Keanggotaan</span>
                    <Badge variant="income" size="sm">
                      Aktif
                    </Badge>
                  </div>
                  <div className="my-2">
                    <p className="text-xs text-[#746B7D]">Total Tagihan Iuran</p>
                    <p className="text-xl font-bold text-[#241B2D] tabular-nums">
                      {formatRupiah(
                        portalData.obligations.reduce(
                          (s: number, o: any) => s + Math.max(0, o.targetAmount - o.paidAmount),
                          0
                        )
                      )}
                    </p>
                  </div>
                  <p className="text-[11px] text-[#746B7D]">
                    {portalData.obligations.length} program iuran tercatat
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Iuran Pribadi */}
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Receipt className="w-4 h-4 text-[#43236B]" />
                  Iuran &amp; Kewajiban Pribadi
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                {portalData.obligations.length === 0 ? (
                  <p className="text-[#746B7D]">Tidak ada tagihan iuran saat ini.</p>
                ) : (
                  portalData.obligations.map((ob: any) => (
                    <div
                      key={ob.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-[#E9E3EF] bg-[#F7F5FA]/50"
                    >
                      <div>
                        <p className="font-semibold text-[#241B2D]">{ob.title}</p>
                        <p className="text-[11px] text-[#746B7D]">
                          Dibayar: {formatRupiah(ob.paidAmount)} / {formatRupiah(ob.targetAmount)}
                        </p>
                      </div>
                      <Badge variant={ob.status === "LUNAS" ? "income" : "warning"} size="sm">
                        {ob.status}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Riwayat Pembayaran Pribadi */}
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <PiggyBank className="w-4 h-4 text-[#16866A]" />
                  Riwayat Tabungan &amp; Pembayaran Pribadi
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {portalData.history.length === 0 ? (
                  <p className="text-[#746B7D]">Belum ada riwayat transaksi pribadi.</p>
                ) : (
                  portalData.history.map((h: any) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between py-2 border-b border-[#E9E3EF] last:border-0"
                    >
                      <div>
                        <p className="font-medium text-[#241B2D]">{h.description}</p>
                        <p className="text-[11px] text-[#746B7D]">{h.txDate}</p>
                      </div>
                      <span className="font-semibold tabular-nums text-[#43236B]">
                        {formatRupiah(h.amount)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Pencarian Dana Publik */}
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Target className="w-4 h-4 text-[#68449A]" />
                  Informasi Pencarian Dana Pemuda
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {portalData.publicFundraising.length === 0 ? (
                  <p className="text-[#746B7D]">Belum ada tagihan pencarian dana aktif.</p>
                ) : (
                  portalData.publicFundraising.map((f: any) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-[#E9E3EF]"
                    >
                      <div>
                        <p className="font-semibold">{f.programName}</p>
                        <p className="text-[11px] text-[#746B7D]">
                          Penanggung Jawab: {f.responsibleName} • Sisa: {formatRupiah(f.remainingBill)}
                        </p>
                      </div>
                      <Badge variant={f.status === "LUNAS" ? "income" : "warning"} size="sm">
                        {f.status}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
