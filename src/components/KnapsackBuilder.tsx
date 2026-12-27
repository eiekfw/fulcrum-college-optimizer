"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Backpack,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Pin,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type {
  BreakEvenResponse,
  FederalRepaymentPlan,
  HousingOption,
  KnapsackResponse,
  PathwayStrategyResult,
  StudentProfileInput,
} from "@/lib/gradbuddy-types";
import { formatCurrency, formatMonthsToYears } from "./formatters";

interface KnapsackBuilderProps {
  profile: StudentProfileInput;
  collegeName: string;
  baseline: PathwayStrategyResult;
  breakEven: BreakEvenResponse | null;
  onPinPathway: (pw: PathwayStrategyResult, customLabel?: string) => void;
  onInspectPathway: (pw: PathwayStrategyResult) => void;
}

export function KnapsackBuilder({
  profile,
  collegeName,
  baseline,
  breakEven,
  onPinPathway,
  onInspectPathway,
}: KnapsackBuilderProps) {
  const [pace, setPace] = useState<"standard_4yr" | "fast_3yr" | "transfer_2_2">(
    "transfer_2_2"
  );
  const [housing, setHousing] = useState<HousingOption>(profile.housing);
  const [workPerYear, setWorkPerYear] = useState<number>(
    Math.max(4500, profile.workContribution)
  );
  const [outsideSchol, setOutsideSchol] = useState<number>(2500);
  const [repaymentPlan, setRepaymentPlan] = useState<FederalRepaymentPlan>("standard");
  const [enableParentPlus, setEnableParentPlus] = useState<boolean>(false);
  const [parentMonthlyBudget, setParentMonthlyBudget] = useState<number>(300);

  const [result, setResult] = useState<KnapsackResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHousing(profile.housing);
    setWorkPerYear(Math.max(4500, profile.workContribution));
    setResult(null);
    setError(null);
  }, [profile.collegeId, profile.major, profile.homeState, profile.housing, profile.workContribution]);

  async function solveCustomKnapsack() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/knapsack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          pace,
          housing,
          workPerYear,
          outsideScholarshipPerYear: outsideSchol,
          repaymentPlan,
          enableParentPlus,
          parentMonthlyBudget,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Knapsack solver failed");
      setResult(json as KnapsackResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to solve custom knapsack");
    } finally {
      setLoading(false);
    }
  }

  function applyBreakEvenAmount() {
    if (breakEven?.thresholdPerYear && breakEven.thresholdPerYear > 0) {
      setOutsideSchol(Math.min(25000, breakEven.thresholdPerYear));
    }
  }

  const pw = result?.pathway ?? null;

  return (
    <section
      aria-labelledby="knapsack-heading"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-rail)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="knapsack-heading"
            className="text-base font-bold text-[var(--ink-primary)] flex items-center gap-2"
          >
            <Backpack className="w-4 h-4 text-[var(--accent-signal)]" aria-hidden="true" />
            Pack your knapsack: stack multiple levers for {collegeName}
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Combine degree pace, housing, campus work, outside scholarships, and optional Parent
            PLUS family co-pay to test custom rescue bundles live on GradBuddy&apos;s HiGHS solver.
          </p>
        </div>
        {breakEven?.thresholdPerYear && breakEven.thresholdPerYear > 0 && (
          <button
            type="button"
            onClick={applyBreakEvenAmount}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-900 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Apply {formatCurrency(breakEven.thresholdPerYear)}/yr break-even target
          </button>
        )}
      </div>

      <div className="p-5 grid lg:grid-cols-[1.15fr_0.85fr] gap-5 items-start">
        {/* Interactive lever controls */}
        <div className="space-y-4">
          {/* Pace & Housing */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="knapsack-pace"
                className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
              >
                Degree pathway pace
              </label>
              <select
                id="knapsack-pace"
                value={pace}
                onChange={(e) =>
                  setPace(e.target.value as "standard_4yr" | "fast_3yr" | "transfer_2_2")
                }
                className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
              >
                <option value="standard_4yr">4-Year Standard at dream school</option>
                <option value="fast_3yr">3-Year Fast-Track (AP / summer)</option>
                <option value="transfer_2_2">2+2 Community College Transfer</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="knapsack-housing"
                className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
              >
                Housing choice
              </label>
              <select
                id="knapsack-housing"
                value={housing}
                onChange={(e) => setHousing(e.target.value as HousingOption)}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
              >
                <option value="on_campus">On-campus dorm</option>
                <option value="off_campus_not_with_family">Off-campus shared apartment</option>
                <option value="off_campus_with_family">Commute from family home</option>
              </select>
            </div>
          </div>

          {/* Sliders: Work-study & Outside Scholarships */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="knapsack-work" className="font-semibold text-[var(--ink-secondary)]">
                  Campus work + summer/yr
                </label>
                <span className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                  {formatCurrency(workPerYear)}/yr
                </span>
              </div>
              <input
                id="knapsack-work"
                type="range"
                min={0}
                max={9000}
                step={500}
                value={workPerYear}
                onChange={(e) => setWorkPerYear(Number(e.target.value))}
                className="w-full accent-[var(--accent-signal)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="knapsack-schol" className="font-semibold text-[var(--ink-secondary)]">
                  Extra outside scholarships/yr
                </label>
                <span className="font-mono font-bold text-[var(--status-feasible)] tabular-nums">
                  +{formatCurrency(outsideSchol)}/yr
                </span>
              </div>
              <input
                id="knapsack-schol"
                type="range"
                min={0}
                max={20000}
                step={500}
                value={outsideSchol}
                onChange={(e) => setOutsideSchol(Number(e.target.value))}
                className="w-full accent-[var(--status-feasible)]"
              />
            </div>
          </div>

          {/* Repayment plan & Parent PLUS Family Co-Pay */}
          <div className="grid sm:grid-cols-2 gap-3 items-center pt-1">
            <div>
              <label
                htmlFor="knapsack-rep"
                className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
              >
                Federal repayment plan
              </label>
              <select
                id="knapsack-rep"
                value={repaymentPlan}
                onChange={(e) => setRepaymentPlan(e.target.value as FederalRepaymentPlan)}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
              >
                <option value="standard">Standard repayment</option>
                <option value="rap">RAP (Income-driven)</option>
                <option value="rap_forgiveness">RAP + 30-yr forgiveness</option>
              </select>
            </div>

            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
              <label className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableParentPlus}
                  onChange={(e) => setEnableParentPlus(e.target.checked)}
                  className="accent-[var(--accent-signal)] w-4 h-4"
                />
                <Users className="w-3.5 h-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
                Model Parent PLUS family co-pay
              </label>
              {enableParentPlus && (
                <div className="mt-2">
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="text-[var(--ink-secondary)]">Parent monthly budget</span>
                    <span className="font-mono font-bold text-[var(--ink-primary)]">
                      {formatCurrency(parentMonthlyBudget)}/mo
                    </span>
                  </div>
                  <input
                    aria-label="Parent monthly budget for Parent PLUS"
                    type="range"
                    min={0}
                    max={1200}
                    step={50}
                    value={parentMonthlyBudget}
                    onChange={(e) => setParentMonthlyBudget(Number(e.target.value))}
                    className="w-full accent-[var(--accent-signal)]"
                  />
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={solveCustomKnapsack}
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[var(--accent-signal)] hover:bg-[var(--accent-signal-hover)] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Solving stacked knapsack live on HiGHS...
              </>
            ) : (
              <>
                <Backpack className="w-4 h-4" aria-hidden="true" />
                Solve custom stacked knapsack
              </>
            )}
          </button>
        </div>

        {/* Live Knapsack Output Card */}
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 min-h-[215px] flex flex-col justify-between">
          {error ? (
            <div role="alert" className="text-xs text-[var(--status-infeasible)] space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Knapsack solve error
              </div>
              <p>{error}</p>
            </div>
          ) : !pw ? (
            <div className="my-auto text-center py-6 px-3 space-y-2">
              <div className="text-xs font-bold text-[var(--ink-primary)]">
                Stack levers to beat your baseline
              </div>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                Pick any combination on the left and click{" "}
                <span className="font-semibold text-[var(--ink-primary)]">
                  Solve custom stacked knapsack
                </span>{" "}
                to compute exact borrowing, 10-year net wealth, private-loan reduction, and a
                signed GradBuddy plan link.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    {pw.status === "no-plan" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--status-infeasible-bg)] text-[var(--status-infeasible)] border border-[var(--status-infeasible-border)]">
                        <AlertTriangle className="w-3 h-3" />
                        Still infeasible
                      </span>
                    ) : pw.status === "no-loans" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--status-feasible-bg)] text-[var(--status-feasible)] border border-[var(--status-feasible-border)]">
                        <ShieldCheck className="w-3 h-3" />
                        Debt-free bundle
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--status-feasible-bg)] text-[var(--status-feasible)] border border-[var(--status-feasible-border)]">
                        <CheckCircle2 className="w-3 h-3" />
                        Feasible rescue
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-[var(--ink-muted)]">
                      {(result!.elapsedMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--ink-primary)] mt-1">
                    {pw.status === "no-plan"
                      ? "Exceeds cap"
                      : `${formatCurrency(pw.totalRepaid)} repaid`}
                  </div>
                </div>
                {pw.status !== "no-plan" && (
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-[11px] text-[var(--ink-muted)]">10-yr net wealth</div>
                    <div className="text-sm font-bold text-[var(--status-feasible)]">
                      {formatCurrency(pw.tenYearNetWealth)}
                    </div>
                  </div>
                )}
              </div>

              {pw.status !== "no-plan" && (
                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="bg-white rounded-lg border border-[var(--border-hairline)] p-2">
                    <div className="font-sans text-[10px] text-[var(--ink-muted)]">Monthly</div>
                    <div className="font-bold text-[var(--ink-primary)]">
                      {formatCurrency(pw.monthlyPayment)}/mo
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-[var(--border-hairline)] p-2">
                    <div className="font-sans text-[10px] text-[var(--ink-muted)]">Private</div>
                    <div
                      className={`font-bold ${
                        pw.privateLoanAmount === 0
                          ? "text-[var(--status-feasible)]"
                          : "text-[var(--status-caution)]"
                      }`}
                    >
                      {formatCurrency(pw.privateLoanAmount)}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-[var(--border-hairline)] p-2">
                    <div className="font-sans text-[10px] text-[var(--ink-muted)]">Payoff</div>
                    <div className="font-bold text-[var(--ink-primary)]">
                      {formatMonthsToYears(pw.repaymentMonths)}
                    </div>
                  </div>
                </div>
              )}

              {pw.parentPlusSummary && (
                <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-[11px] text-blue-950 font-mono tabular-nums">
                  Family Split — Student: {formatCurrency(pw.parentPlusSummary.studentFirstMonthly)}/mo
                  {" | "}Parent PLUS: {formatCurrency(pw.parentPlusSummary.parentFirstMonthly)}/mo
                </div>
              )}

              {baseline.status === "plan" &&
                pw.status !== "no-plan" &&
                baseline.totalRepaid > pw.totalRepaid && (
                  <p className="text-xs font-semibold text-[var(--status-feasible)]">
                    Saves {formatCurrency(baseline.totalRepaid - pw.totalRepaid)} vs. your baseline
                    plan!
                  </p>
                )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() =>
                    onPinPathway(pw, `Custom Knapsack (${result!.activeLevers.slice(0, 2).join(" + ")})`)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[var(--ink-primary)] hover:bg-[#16365e] text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Pin className="w-3 h-3" aria-hidden="true" />
                  Pin to compare
                </button>
                <button
                  type="button"
                  onClick={() => onInspectPathway(pw)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] bg-white hover:border-[var(--border-strong)] text-[11px] font-semibold text-[var(--ink-primary)] cursor-pointer"
                >
                  Inspect deep dive
                </button>
                {pw.gradBuddyUrl && (
                  <a
                    href={pw.gradBuddyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-signal)] hover:underline"
                  >
                    Signed link
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
