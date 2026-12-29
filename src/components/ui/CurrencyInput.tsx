"use client";

import * as React from "react";

interface CurrencyInputProps {
  id?: string;
  name?: string;
  value: number | "";
  onValueChange: (value: number | "") => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Formulir Nominal Cerdas (IDR)
 * - Menampilkan keyboard angka otomatis di HP (`inputMode="numeric"`).
 * - Format pemisah ribuan otomatis (contoh: 1000000 -> 1.000.000).
 * - Menangani paste dari WhatsApp/Excel dan menolak angka negatif.
 * - Mengembalikan nilai numerik bersih ke state/form (bukan string berformat).
 */
export function parseRupiahInput(raw: string): number | "" {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  const num = Number(digits);
  if (!Number.isFinite(num) || num < 0) return "";
  return num;
}

export function formatNumberId(val: number | ""): string {
  if (val === "" || !Number.isFinite(val)) return "";
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(val);
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  id,
  name,
  value,
  onValueChange,
  placeholder = "0",
  required = false,
  disabled = false,
  className = "",
  ariaLabel = "Nominal Rupiah",
}) => {
  const displayValue = formatNumberId(value);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    onValueChange(parseRupiahInput(e.target.value));
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text");
    if (pasted) {
      e.preventDefault();
      onValueChange(parseRupiahInput(pasted));
    }
  }

  return (
    <div className="relative flex items-center">
      <span className="absolute left-3 text-sm font-semibold text-[var(--text-muted)] select-none pointer-events-none">
        Rp
      </span>
      <input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={displayValue}
        onChange={handleChange}
        onPaste={handlePaste}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-label={ariaLabel}
        className={`w-full h-11 pl-10 pr-3 text-sm font-semibold tabular-nums rounded-xl border border-[var(--input-border)] bg-[var(--input-bg)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#43236B] transition ${className}`}
      />
    </div>
  );
};
