import * as React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatRupiah, formatPersentase } from "@/lib/formatters";
import { Target } from "lucide-react";

interface BudgetComparisonProps {
  budgets: Array<{
    categoryName: string;
    budgeted: number;
    actual: number;
    variance: number;
    percentageUsed: number;
  }>;
}

export const BudgetComparisonWidget: React.FC<BudgetComparisonProps> = ({ budgets }) => {
  return (
    <Card elevated>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Realisasi Anggaran Belanja (Plafon vs Aktual)</CardTitle>
            <CardDescription>
              Bullet Progress — Pemantauan daya serap anggaran per mata anggaran
            </CardDescription>
          </div>
          <Target className="w-4 h-4 text-[#19B99A]" />
        </div>
      </CardHeader>
      <CardContent className="space-y-3.5">
        {budgets.map((b, idx) => {
          const isOver = b.percentageUsed >= 100;
          const isNear = b.percentageUsed >= 80 && !isOver;

          return (
            <div
              key={idx}
              className="space-y-1.5 p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--surface-border)]"
            >
              <div className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[var(--text-primary)] truncate">
                    {b.categoryName}
                  </span>
                  {isOver ? (
                    <Badge variant="expense" size="sm">
                      OVER 100%
                    </Badge>
                  ) : isNear ? (
                    <Badge variant="warning" size="sm">
                      WASPADA
                    </Badge>
                  ) : (
                    <Badge variant="income" size="sm">
                      AMAN
                    </Badge>
                  )}
                </div>
                <span className="font-mono text-[var(--text-primary)] font-bold tabular-nums flex-shrink-0">
                  {formatPersentase(b.percentageUsed)}
                </span>
              </div>

              <div className="w-full h-2 bg-[var(--surface-border)] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isOver ? "bg-[#F15B78]" : isNear ? "bg-[#F2B544]" : "bg-[#19B99A]"
                  }`}
                  style={{ width: `${Math.min(100, b.percentageUsed)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-0.5 tabular-nums">
                <span>Realisasi: {formatRupiah(b.actual)}</span>
                <span>Plafon: {formatRupiah(b.budgeted)}</span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
