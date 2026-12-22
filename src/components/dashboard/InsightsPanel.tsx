import * as React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { FinancialInsight } from "@/modules/dashboard/dashboard-service";
import { AlertCircle, AlertTriangle, Info, Lightbulb } from "lucide-react";

interface InsightsPanelProps {
  insights: FinancialInsight[];
}

export const InsightsPanel: React.FC<InsightsPanelProps> = ({ insights }) => {
  return (
    <Card elevated>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#19B99A]/15 text-[#19B99A] border border-[#19B99A]/30">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <CardTitle>Financial Intelligence &amp; Peringatan Dini</CardTitle>
              <CardDescription>
                Deteksi anomali, pengeluaran terbesar, rasio likuiditas, dan perlindungan dana terikat berbasis data riil
              </CardDescription>
            </div>
          </div>
          <Badge variant="info" size="sm" className="font-mono">
            RULES ENGINE
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {insights.map((item) => {
          const isHigh = item.priority === "HIGH";
          const isMed = item.priority === "MEDIUM";

          const borderBg = isHigh
            ? "border-[#F15B78]/40 bg-[#F15B78]/5"
            : isMed
            ? "border-[#F2B544]/40 bg-[#F2B544]/5"
            : "border-[#19B99A]/30 bg-[#19B99A]/5";

          const Icon = isHigh ? AlertCircle : isMed ? AlertTriangle : Info;
          const iconColor = isHigh
            ? "text-[#F15B78]"
            : isMed
            ? "text-[#F2B544]"
            : "text-[#19B99A]";

          return (
            <div key={item.id} className={`p-4 rounded-xl border ${borderBg} space-y-2`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 flex-shrink-0 ${iconColor}`} />
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">{item.title}</h4>
                </div>
                <Badge
                  variant={isHigh ? "expense" : isMed ? "warning" : "income"}
                  size="sm"
                  className="text-[10px] uppercase font-mono"
                >
                  {item.priority}
                </Badge>
              </div>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed pl-6">
                {item.explanation}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-[var(--text-muted)] pl-6 pt-1.5 border-t border-[var(--surface-border)]/70 gap-1">
                <span>
                  Rekomendasi:{" "}
                  <strong className="text-[var(--text-primary)]">{item.recommendedAction}</strong>
                </span>
                <span className="font-mono text-[10px] flex-shrink-0">{item.supportingData}</span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};
