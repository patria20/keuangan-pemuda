"use client";

import * as React from "react";
import { Sparkles, Send, ShieldCheck } from "lucide-react";
import { PageFrame } from "@/components/ui/PageFrame";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const PRESET_QUESTIONS = [
  "Bagaimana kondisi keuangan gereja saat ini?",
  "Bagaimana kinerja penyerapan anggaran tahun berjalan?",
  "Apakah ada anomali atau risiko transaksi yang perlu diperhatikan?",
  "Bagaimana proyeksi saldo kas 6 bulan ke depan?",
];

export default function RekomendasiAiPage() {
  const [question, setQuestion] = React.useState(PRESET_QUESTIONS[0]);
  const [response, setResponse] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);

  const ask = React.useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ASK_AI", question: q }),
      });
      const json = await res.json();
      if (json.success) setResponse(json.data);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void ask(PRESET_QUESTIONS[0]);
  }, [ask]);

  return (
    <PageFrame
      title="AI Financial Advisor (Penasihat Finansial Read-Only)"
      description="Analisis berbasis agregasi ledger aktual dengan transparansi periode, sumber data, asumsi, tingkat keyakinan, dan batasan."
    >
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs text-[var(--text-secondary)]">
        <ShieldCheck className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
        <p>
          <strong>Tata Kelola AI Bertanggung Jawab:</strong> AI Advisor bersifat <em>read-only</em>, tidak memerlukan API berbayar untuk beroperasi, dan <strong>tidak dapat</strong> membuat, menyetujui, atau membalikkan transaksi tanpa otorisasi manusia.
        </p>
      </div>

      <Card elevated className="p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {PRESET_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q);
                void ask(q);
              }}
              className="px-3 py-1.5 text-xs rounded-full border border-[var(--surface-border)] bg-[var(--surface-subtle)] hover:border-[#19B99A] transition"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(question);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ajukan pertanyaan analisis keuangan gereja..."
            className="flex-1 px-3 py-2 text-sm rounded-lg border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--text-primary)]"
          />
          <Button type="submit" variant="primary" size="md" isLoading={loading} leftIcon={<Send className="w-4 h-4" />}>
            Analisis
          </Button>
        </form>
      </Card>

      {response && (
        <Card elevated>
          <CardHeader>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#19B99A]" />
                <CardTitle>Hasil Analisis Penasihat Keuangan</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="income" size="sm">Keyakinan: {response.confidenceLevel}</Badge>
                <Badge variant="info" size="sm">{response.engineMode}</Badge>
              </div>
            </div>
            <CardDescription>Periode Data: {response.periodCovered}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--surface-border)] leading-relaxed text-sm text-[var(--text-primary)]">
              {response.explanation}
            </div>

            <div>
              <h4 className="font-bold text-[var(--text-primary)] mb-2">Angka Pendukung Terverifikasi:</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {response.supportingFigures.map((f: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--surface-border)]">
                    <span className="text-[11px] text-[var(--text-muted)]">{f.label}</span>
                    <p className="font-mono font-bold text-sm text-[var(--text-primary)] mt-0.5 tabular-nums">{f.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--surface-border)]">
              <div>
                <h4 className="font-bold text-[var(--text-primary)] mb-1">Rekomendasi Tindakan:</h4>
                <ul className="list-disc list-inside space-y-1 text-[var(--text-secondary)]">
                  {response.recommendations.map((r: string, i: number) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-bold text-[var(--text-primary)] mb-1">Sumber Data &amp; Asumsi:</h4>
                <ul className="list-disc list-inside space-y-1 text-[var(--text-muted)]">
                  {response.dataSources.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--surface-border)]">
              <strong>Keterbatasan:</strong> {response.limitations}
            </p>
          </CardContent>
        </Card>
      )}
    </PageFrame>
  );
}
