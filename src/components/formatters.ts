import type { HousingOption } from "@/lib/gradbuddy-types";

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatCompactCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(value) >= 1000) {
    return `$${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  }
  return formatCurrency(value);
}

export function formatMonthsToYears(months: number): string {
  if (months <= 0) return "0 yrs";
  const yrs = months / 12;
  return `${yrs.toFixed(1)} yrs`;
}

export function formatHousingLabel(housing: HousingOption): string {
  switch (housing) {
    case "on_campus":
      return "On-campus dorm";
    case "off_campus_with_family":
      return "Living with family";
    case "off_campus_not_with_family":
      return "Off-campus apartment";
  }
}
