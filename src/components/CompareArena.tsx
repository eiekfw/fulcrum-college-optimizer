"use client";

import React from "react";
import {
  Award,
  ExternalLink,
  Pin,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import type { PinnedOfferItem } from "@/lib/gradbuddy-types";
import { formatCurrency, formatMonthsToYears } from "./formatters";

interface CompareArenaProps {
  pinned: PinnedOfferItem[];
  onRemove: (pinKey: string) => void;
  onClear: () => void;
  onAutoPopulate: () => void;
}

export function CompareArena({
  pinned,
  onRemove,
  onClear,
  onAutoPopulate,
}: CompareArenaProps) {
  const feasible = pinned.filter(
    (p) => p.pathway.status === "plan" || p.pathway.status === "no-loans"
  );

  const lowestDebtKey =
    feasible.length > 0
      ? [...feasible].sort((a, b) => a.pathway.totalRepaid - b.pathway.totalRepaid)[0]?.pinKey
      : null;

  const highestWealthKey =
    feasible.length > 0
      ? [...feasible].sort(
          (a, b) => b.pathway.tenYearNetWealth - a.pathway.tenYearNetWealth
        )[0]?.pinKey
      : null;

  return (
    <section
      aria-labelledby="compare-arena-heading"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="compare-arena-heading"
            className="text-base font-bold text-[var(--ink-primary)] flex items-center gap-2"
          >
            <Scale className="w-4 h-4 text-[var(--accent-signal)]" aria-hidden="true" />
            Multi-offer head-to-head showdown ({pinned.length}/3 pinned)
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Pin any pathways across different universities or custom knapsacks to compare true debt
            cost against 10-year post-graduation net wealth side-by-side.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {pinned.length < 2 && (
            <button
              type="button"
              onClick={onAutoPopulate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] border border-blue-200 hover:bg-blue-100 text-xs font-semibold text-blue-900 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Auto-pin top 3 pathways
            </button>
          )}
          {pinned.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {pinned.length === 0 ? (
        <div className="p-5 flex flex-wrap items-center justify-between gap-4 bg-[var(--bg-canvas)]">
          <div className="flex items-center gap-3">
            <Pin className="w-5 h-5 text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                Your comparison table is empty
              </p>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Click <span className="font-semibold">Pin</span> on any row in the matrix (or switch
                universities and pin another school&apos;s offer!) to compare up to 3 options
                head-to-head.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onAutoPopulate}
            className="px-3.5 py-2 rounded-lg bg-[var(--ink-primary)] hover:bg-[#16365e] text-white text-xs font-semibold cursor-pointer"
          >
            Load 3-way showdown
          </button>
        </div>
      ) : (
        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {pinned.map((item) => {
            const pw = item.pathway;
            const isLowestDebt = item.pinKey === lowestDebtKey && feasible.length > 1;
            const isTopWealth = item.pinKey === highestWealthKey && feasible.length > 1;

            return (
              <div
                key={item.pinKey}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  isTopWealth
                    ? "border-[var(--status-feasible-border)] bg-[var(--status-feasible-bg)]/40"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-1 mb-1">
                        {isLowestDebt && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--ink-primary)] text-white text-[10px] font-semibold">
                            <Award className="w-2.5 h-2.5" aria-hidden="true" />
                            Lowest debt
                          </span>
                        )}
                        {isTopWealth && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--status-feasible)] text-white text-[10px] font-semibold">
                            <TrendingUp className="w-2.5 h-2.5" aria-hidden="true" />
                            Top 10-yr ROI
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[var(--ink-primary)] leading-snug">
                        {item.label}
                      </h3>
                      <p className="text-[11px] text-[var(--ink-secondary)] truncate mt-0.5">
                        {item.collegeName} ({item.major})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(item.pinKey)}
                      aria-label={`Remove ${item.label} from comparison`}
                      className="p-1 rounded hover:bg-slate-200 text-[var(--ink-muted)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <dl className="mt-3 pt-3 border-t border-[var(--border-hairline)] space-y-2 text-xs font-mono tabular-nums">
                    <div className="flex justify-between">
                      <dt className="font-sans text-[var(--ink-secondary)]">Total repaid</dt>
                      <dd className="font-bold text-[var(--ink-primary)]">
                        {pw.status === "no-plan" ? "Infeasible" : formatCurrency(pw.totalRepaid)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="font-sans text-[var(--ink-secondary)]">Private loans</dt>
                      <dd
                        className={
                          pw.privateLoanAmount === 0
                            ? "font-bold text-[var(--status-feasible)]"
                            : "font-semibold text-[var(--status-caution)]"
                        }
                      >
                        {pw.status === "no-plan" ? "—" : formatCurrency(pw.privateLoanAmount)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="font-sans text-[var(--ink-secondary)]">Monthly / Payoff</dt>
                      <dd className="font-semibold text-[var(--ink-primary)]">
                        {pw.status === "no-plan"
                          ? "—"
                          : `${formatCurrency(pw.monthlyPayment)}/mo (${formatMonthsToYears(
                              pw.repaymentMonths
                            )})`}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="font-sans text-[var(--ink-secondary)]">Year-1 salary</dt>
                      <dd className="text-[var(--ink-primary)]">
                        {formatCurrency(pw.startingIncome)}
                      </dd>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-[var(--border-hairline)]">
                      <dt className="font-sans font-semibold text-[var(--ink-primary)]">
                        10-yr net wealth
                      </dt>
                      <dd className="font-extrabold text-[var(--status-feasible)]">
                        {pw.status === "no-plan" ? "—" : formatCurrency(pw.tenYearNetWealth)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {pw.gradBuddyUrl && (
                  <a
                    href={pw.gradBuddyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg border border-[var(--border-hairline)] bg-white hover:border-[var(--accent-signal)] hover:text-[var(--accent-signal)] text-[11px] font-semibold text-[var(--ink-primary)] transition-colors"
                  >
                    Verify on GradBuddy
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
