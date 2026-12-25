"use client";

import React from "react";
import {
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Loader2,
  Play,
  Sparkles,
} from "lucide-react";
import type { BreakEvenResponse } from "@/lib/gradbuddy-types";
import { formatCurrency } from "./formatters";

interface BreakEvenPanelProps {
  result: BreakEvenResponse | null;
  loading: boolean;
  error: string | null;
  onRun: () => void;
}

export function BreakEvenPanel({
  result,
  loading,
  error,
  onRun,
}: BreakEvenPanelProps) {
  return (
    <section
      aria-labelledby="breakeven-heading"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 flex flex-col justify-between gap-4"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="breakeven-heading"
              className="text-base font-bold text-[var(--ink-primary)] flex items-center gap-1.5"
            >
              <Crosshair className="w-4 h-4 text-[var(--accent-signal)]" aria-hidden="true" />
              Scholarship break-even finder
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Runs a live binary search against GradBuddy&apos;s solver to pinpoint the exact
              annual scholarship or aid appeal needed to make this school feasible or remove all
              private loans.
            </p>
          </div>
          <button
            type="button"
            onClick={onRun}
            disabled={loading}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent-signal)] hover:bg-[var(--accent-signal-hover)] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                Searching...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                {result ? "Re-run search" : "Find threshold"}
              </>
            )}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 p-3 rounded-lg bg-[var(--status-infeasible-bg)] border border-[var(--status-infeasible-border)] text-xs text-[var(--status-infeasible)]"
          >
            {error}
          </div>
        )}

        {!result && !loading && !error && (
          <div className="mt-4 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
              <Sparkles className="w-4 h-4 text-[var(--accent-signal)]" aria-hidden="true" />
              Exact appeal target in ~6 live solver probes
            </div>
            <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
              Instead of guessing how much outside aid to apply for, Fulcrum preserves your
              estimated federal &amp; institutional grants and bisects the scholarship space to ±$250/yr
              precision.
            </p>
          </div>
        )}

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 flex items-center gap-3"
          >
            <Loader2 className="w-5 h-5 text-[var(--accent-signal)] animate-spin shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                Running bounded binary search on GradBuddy HiGHS...
              </p>
              <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
                Testing grant brackets while keeping native Pell and institutional aid intact.
              </p>
            </div>
          </div>
        )}

        {result && !loading && (
          <div className="mt-4 space-y-3">
            {/* Golden number callout */}
            <div className="rounded-lg border border-[var(--status-feasible-border)] bg-[var(--status-feasible-bg)] p-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-[var(--status-feasible)]">
                    {result.mode === "feasibility"
                      ? "Minimum grant to flip Infeasible to Feasible"
                      : result.mode === "zero_private"
                      ? "Minimum grant to eliminate 100% of private loans"
                      : "Already clear of private loans"}
                  </div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--ink-primary)] mt-0.5">
                    {result.thresholdPerYear !== null
                      ? `${formatCurrency(result.thresholdPerYear)}/yr`
                      : "Above bracket"}
                  </div>
                </div>
                {result.thresholdFourYearTotal !== null && result.thresholdFourYearTotal > 0 && (
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-[11px] text-[var(--ink-secondary)]">4-yr target</div>
                    <div className="text-sm font-bold text-[var(--ink-primary)]">
                      {formatCurrency(result.thresholdFourYearTotal)}
                    </div>
                  </div>
                )}
              </div>
              <p className="text-xs text-[var(--ink-primary)] mt-2 leading-relaxed">
                {result.summary}
              </p>
              {result.resultingGradBuddyUrl && result.thresholdPerYear !== null && result.thresholdPerYear > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200/80">
                  <span className="text-[11px] font-mono tabular-nums text-[var(--ink-secondary)]">
                    Resulting plan: {formatCurrency(result.resultingTotalRepaid)} repaid (
                    {formatCurrency(result.resultingMonthlyPayment)}/mo)
                  </span>
                  <a
                    href={result.resultingGradBuddyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--status-feasible)] hover:underline"
                  >
                    Open signed rescue plan
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>

            {/* Algorithmic convergence trace */}
            <div>
              <div className="text-[11px] font-semibold text-[var(--ink-secondary)] mb-1.5">
                Live solver convergence trace ({result.probes.length} evaluations)
              </div>
              <div className="max-h-36 overflow-y-auto border border-[var(--border-hairline)] rounded-lg">
                <table className="w-full text-[11px] font-mono tabular-nums">
                  <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)] sticky top-0">
                    <tr>
                      <th className="py-1.5 px-2.5 text-left font-sans font-semibold">Step</th>
                      <th className="py-1.5 px-2.5 text-right font-sans font-semibold">
                        Extra aid/yr
                      </th>
                      <th className="py-1.5 px-2.5 text-right font-sans font-semibold">
                        Private loans
                      </th>
                      <th className="py-1.5 px-2.5 text-right font-sans font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {result.probes.map((p) => (
                      <tr key={p.iteration}>
                        <td className="py-1.5 px-2.5 text-[var(--ink-muted)]">
                          {p.iteration === 0 ? "Base" : `#${p.iteration}`}
                        </td>
                        <td className="py-1.5 px-2.5 text-right font-semibold text-[var(--ink-primary)]">
                          +{formatCurrency(p.extraScholarshipPerYear)}
                        </td>
                        <td className="py-1.5 px-2.5 text-right">
                          {p.status === "no-plan" ? "—" : formatCurrency(p.privateLoans)}
                        </td>
                        <td className="py-1.5 px-2.5 text-right font-sans">
                          {p.status === "no-plan" ? (
                            <span className="text-[var(--status-infeasible)] font-semibold">
                              Infeasible
                            </span>
                          ) : (
                            <span className="text-[var(--status-feasible)] font-semibold inline-flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              {p.status === "no-loans" ? "Debt-free" : "Feasible"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
