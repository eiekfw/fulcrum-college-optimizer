"use client";

import React from "react";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Layers,
  Pin,
  ShieldCheck,
} from "lucide-react";
import type { PathwayId, PathwayStrategyResult } from "@/lib/gradbuddy-types";
import { formatCompactCurrency, formatCurrency, formatMonthsToYears } from "./formatters";

interface PathwayMatrixProps {
  pathways: PathwayStrategyResult[];
  selectedId: PathwayId;
  recommendedId: PathwayId | null;
  pinnedKeys: Set<string>;
  onSelect: (id: PathwayId) => void;
  onPin: (pw: PathwayStrategyResult) => void;
  onExportCsv: () => void;
}

function StatusBadge({ status }: { status: PathwayStrategyResult["status"] }) {
  if (status === "no-loans") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--status-feasible-bg)] text-[var(--status-feasible)] border border-[var(--status-feasible-border)]">
        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
        Debt-free
      </span>
    );
  }
  if (status === "plan") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--status-feasible-bg)] text-[var(--status-feasible)] border border-[var(--status-feasible-border)]">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        Feasible
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--status-infeasible-bg)] text-[var(--status-infeasible)] border border-[var(--status-infeasible-border)]">
      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
      Infeasible
    </span>
  );
}

export function PathwayMatrix({
  pathways,
  selectedId,
  recommendedId,
  pinnedKeys,
  onSelect,
  onPin,
  onExportCsv,
}: PathwayMatrixProps) {
  return (
    <section
      aria-labelledby="matrix-heading"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="matrix-heading"
            className="text-base font-bold text-[var(--ink-primary)] flex items-center gap-2"
          >
            <Layers className="w-4 h-4 text-[var(--accent-signal)]" aria-hidden="true" />
            7-lever structural pathway matrix
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Every row is solved live by GradBuddy&apos;s HiGHS optimizer (including our stacked
            dream-school knapsack). Click any row to inspect or pin to the showdown arena.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-[var(--ink-muted)] font-mono tabular-nums">
            {pathways.length} strategies
          </span>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--ink-primary)] cursor-pointer no-print"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="matrix-heading"
        className="ledger-table-wrap"
      >
        <table className="ledger-table text-left">
          <caption className="sr-only">
            Comparison of baseline, stacked dream-school knapsack, and structural college
            affordability rescue pathways
          </caption>
          <thead>
            <tr className="bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--ink-secondary)] border-b border-[var(--border-hairline)]">
              <th scope="col" className="py-2.5 pl-5 pr-3 min-w-[235px]">
                Pathway strategy
              </th>
              <th scope="col" className="py-2.5 px-3">
                Status
              </th>
              <th scope="col" className="py-2.5 px-3 text-right">
                Private loans
              </th>
              <th scope="col" className="py-2.5 px-3 text-right">
                Total repaid
              </th>
              <th scope="col" className="py-2.5 px-3 text-right">
                Monthly / Payoff
              </th>
              <th scope="col" className="py-2.5 px-3 text-right">
                10-yr wealth
              </th>
              <th scope="col" className="py-2.5 pl-3 pr-5 text-right no-print">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)] text-sm">
            {pathways.map((pw) => {
              const isSelected = pw.id === selectedId;
              const isRec = pw.id === recommendedId && pw.id !== "baseline";
              const pinKey = `${pw.collegeId}:${pw.id}`;
              const isPinned = pinnedKeys.has(pinKey);

              return (
                <tr
                  key={pw.id}
                  onClick={() => onSelect(pw.id)}
                  className={`transition-colors cursor-pointer ${
                    isSelected ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--bg-canvas)]"
                  }`}
                >
                  <th scope="row" className="py-3 pl-5 pr-3 font-normal align-top">
                    <div className="flex items-start gap-2">
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                          isSelected
                            ? "bg-[var(--accent-signal)]"
                            : pw.status === "no-plan"
                            ? "bg-[var(--status-infeasible)]"
                            : "bg-[var(--status-feasible)]"
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-[var(--ink-primary)] text-sm">
                            {pw.name}
                          </span>
                          {isRec && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--ink-primary)] text-white text-[10px] font-semibold">
                              <Award className="w-3 h-3" aria-hidden="true" />
                              Best rescue
                            </span>
                          )}
                          {pw.id === "stacked_rescue" && !isRec && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 text-[10px] font-semibold">
                              Stacked combo
                            </span>
                          )}
                          {pw.isParetoOptimal && !isRec && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-semibold">
                              Pareto
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--ink-secondary)] mt-0.5 max-w-md leading-snug">
                          {pw.leverDescription}
                        </p>
                        {pw.workLeverageMultiplier && pw.workLeverageMultiplier > 1 && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-[11px] font-medium text-blue-900 font-mono tabular-nums">
                            Leverage: $1 earned saves ${pw.workLeverageMultiplier.toFixed(2)} repaid
                          </span>
                        )}
                      </div>
                    </div>
                  </th>

                  <td className="py-3 px-3 align-top whitespace-nowrap">
                    <StatusBadge status={pw.status} />
                  </td>

                  <td className="py-3 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                    {pw.status === "no-plan" ? (
                      <span className="text-xs text-[var(--ink-muted)]">—</span>
                    ) : pw.privateLoanAmount > 0 ? (
                      <span className="font-semibold text-[var(--status-caution)]">
                        {formatCurrency(pw.privateLoanAmount)}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-[var(--status-feasible)]">
                        $0 private
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                    {pw.status === "no-plan" ? (
                      <span className="text-xs text-[var(--status-infeasible)] font-sans font-medium">
                        Exceeds cap
                      </span>
                    ) : (
                      <div>
                        <div className="font-bold text-[var(--ink-primary)]">
                          {formatCurrency(pw.totalRepaid)}
                        </div>
                        {pw.savedTotalVsBaseline !== null && pw.savedTotalVsBaseline > 0 && (
                          <div className="text-[11px] font-semibold text-[var(--status-feasible)]">
                            Saves {formatCurrency(pw.savedTotalVsBaseline)}
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                    {pw.status === "no-plan" ? (
                      <span className="text-xs text-[var(--ink-muted)]">—</span>
                    ) : pw.status === "no-loans" ? (
                      <span className="text-xs font-semibold text-[var(--status-feasible)]">
                        $0/mo
                      </span>
                    ) : (
                      <div>
                        <div className="font-semibold text-[var(--ink-primary)]">
                          {formatCurrency(pw.monthlyPayment)}/mo
                        </div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          {formatMonthsToYears(pw.repaymentMonths)}
                          {pw.debtFreeYear ? ` (${pw.debtFreeYear})` : ""}
                        </div>
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                    {pw.status === "no-plan" ? (
                      <span className="text-xs text-[var(--ink-muted)]">—</span>
                    ) : (
                      <span className="font-semibold text-[var(--status-feasible)]">
                        {formatCompactCurrency(pw.tenYearNetWealth)}
                      </span>
                    )}
                  </td>

                  <td
                    className="py-3 pl-3 pr-5 align-top text-right whitespace-nowrap no-print"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPin(pw)}
                        title="Pin to Multi-Offer Showdown"
                        className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                          isPinned
                            ? "border-[var(--accent-signal)] bg-[var(--accent-soft)] text-[var(--accent-signal)]"
                            : "border-[var(--border-hairline)] bg-white hover:border-[var(--border-strong)] text-[var(--ink-secondary)]"
                        }`}
                      >
                        {isPinned ? (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            Pinned
                          </>
                        ) : (
                          <>
                            <Pin className="w-3 h-3" aria-hidden="true" />
                            Pin
                          </>
                        )}
                      </button>
                      {pw.gradBuddyUrl && (
                        <a
                          href={pw.gradBuddyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-signal)] hover:text-[var(--accent-signal)] text-[11px] font-semibold text-[var(--ink-primary)] transition-colors"
                        >
                          Plan
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
