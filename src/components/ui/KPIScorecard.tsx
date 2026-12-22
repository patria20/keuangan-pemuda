"use client";

import * as React from "react";
import { Card, CardContent } from "./Card";
import { Badge } from "./Badge";
import { ArrowUpRight, ArrowDownRight, Minus, Info } from "lucide-react";

export interface KPIScorecardProps {
  title: string;
  valueFormatted: string;
  unit?: string;
  period: string;
  comparisonLabel?: string;
  deltaPercentage?: number | null;
  direction?: "UP" | "DOWN" | "NEUTRAL";
  isFavorable?: boolean;
  targetFormatted?: string;
  statusLabel?: string;
  statusVariant?: "income" | "expense" | "warning" | "info" | "neutral";
  tooltip: string;
  icon: React.ReactNode;
  accentColor?: "mint" | "amber" | "rose" | "navy";
  isHero?: boolean;
  sparkline?: number[];
}

export const KPIScorecard: React.FC<KPIScorecardProps> = ({
  title,
  valueFormatted,
  unit = "IDR",
  period,
  comparisonLabel = "vs periode lalu",
  deltaPercentage = null,
  direction = "NEUTRAL",
  isFavorable = true,
  targetFormatted,
  statusLabel,
  statusVariant = "neutral",
  tooltip,
  icon,
  accentColor = "mint",
  isHero = false,
  sparkline,
}) => {
  const accentStyles = {
    mint: "bg-[#19B99A]/15 text-[#19B99A] border-[#19B99A]/30",
    amber: "bg-[#F2B544]/15 text-[#F2B544] border-[#F2B544]/30",
    rose: "bg-[#F15B78]/15 text-[#F15B78] border-[#F15B78]/30",
    navy: "bg-[#172A45]/15 dark:bg-blue-500/15 text-[#172A45] dark:text-blue-400 border-[#172A45]/25 dark:border-blue-500/30",
  };

  // Render crisp SVG sparkline (lightweight, zero lag)
  const renderSparkline = () => {
    if (!sparkline || sparkline.length < 2) return null;
    const min = Math.min(...sparkline);
    const max = Math.max(...sparkline);
    const range = max - min || 1;
    const width = 72;
    const height = 24;
    const points = sparkline
      .map((val, i) => {
        const x = (i / (sparkline.length - 1)) * width;
        const y = height - ((val - min) / range) * (height - 4) - 2;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

    const stroke =
      accentColor === "rose"
        ? "#F15B78"
        : accentColor === "amber"
        ? "#F2B544"
        : "#19B99A";

    return (
      <svg width={width} height={height} className="overflow-visible flex-shrink-0" aria-hidden="true">
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    );
  };

  return (
    <Card
      elevated={isHero}
      className={
        isHero
          ? "border-[#19B99A]/50 bg-gradient-to-br from-[#10182B] to-[#172A45] text-white"
          : "hover:border-[#19B99A]/40 transition-colors"
      }
    >
      <CardContent className="p-5 flex flex-col justify-between h-full">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span
                className={`text-xs font-medium ${
                  isHero ? "text-slate-300" : "text-[var(--text-secondary)]"
                }`}
              >
                {title}
              </span>
              <span
                title={tooltip}
                className={`cursor-help ${
                  isHero ? "text-slate-400 hover:text-white" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Info className="w-3.5 h-3.5" />
              </span>
            </div>
            <span
              className={`text-[10px] font-mono uppercase tracking-wider ${
                isHero ? "text-[#19B99A]" : "text-[var(--text-muted)]"
              }`}
            >
              {period} • {unit}
            </span>
          </div>
          <div className={`p-2 rounded-lg border flex-shrink-0 ${accentStyles[accentColor]}`}>
            {icon}
          </div>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p
              className={`font-bold tabular-nums tracking-tight truncate ${
                isHero ? "text-2xl text-white" : "text-xl text-[var(--text-primary)]"
              }`}
            >
              {valueFormatted}
            </p>
            {targetFormatted && (
              <p
                className={`text-[11px] mt-0.5 tabular-nums ${
                  isHero ? "text-slate-300" : "text-[var(--text-muted)]"
                }`}
              >
                Target: {targetFormatted}
              </p>
            )}
          </div>
          {renderSparkline()}
        </div>

        <div className="mt-3 pt-2.5 border-t border-[var(--surface-border)]/60 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 text-xs">
            {deltaPercentage !== null ? (
              <>
                {direction === "UP" ? (
                  <ArrowUpRight
                    className={`w-3.5 h-3.5 ${isFavorable ? "text-[#19B99A]" : "text-[#F15B78]"}`}
                  />
                ) : direction === "DOWN" ? (
                  <ArrowDownRight
                    className={`w-3.5 h-3.5 ${isFavorable ? "text-[#19B99A]" : "text-[#F15B78]"}`}
                  />
                ) : (
                  <Minus className="w-3.5 h-3.5 text-[#8290A8]" />
                )}
                <span
                  className={`font-semibold tabular-nums ${
                    direction === "NEUTRAL"
                      ? "text-[#8290A8]"
                      : isFavorable
                      ? "text-[#19B99A]"
                      : "text-[#F15B78]"
                  }`}
                >
                  {Math.abs(deltaPercentage).toFixed(1).replace(".", ",")}%
                </span>
                <span className={isHero ? "text-slate-400" : "text-[var(--text-muted)]"}>
                  {comparisonLabel}
                </span>
              </>
            ) : (
              <span className={isHero ? "text-slate-400" : "text-[var(--text-muted)]"}>
                {comparisonLabel}
              </span>
            )}
          </div>

          {statusLabel && (
            <Badge variant={statusVariant} size="sm">
              {statusLabel}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
