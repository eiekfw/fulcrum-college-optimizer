"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  AreaChart as AreaChartIcon,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  BreakEvenResponse,
  FederalRepaymentPlan,
  OptimizeResponse,
  PathwayStrategyResult,
  StressTestResponse,
} from "@/lib/gradbuddy-types";
import { generateFinancialAidAppeal } from "@/lib/appeal-generator";
import {
  formatCompactCurrency,
  formatCurrency,
  formatHousingLabel,
  formatMonthsToYears,
} from "./formatters";

interface PathwayDeepDiveProps {
  data: OptimizeResponse;
  pathway: PathwayStrategyResult;
  breakEven: BreakEvenResponse | null;
  onSwitchMajor: (majorName: string) => void;
}

type TabId = "amortization" | "stress" | "majors" | "appeal";

export function PathwayDeepDive({
  data,
  pathway,
  breakEven,
  onSwitchMajor,
}: PathwayDeepDiveProps) {
  const [activeTab, setActiveTab] = useState<TabId>("amortization");
  const [chartMode, setChartMode] = useState<"amortization" | "wealth">("amortization");

  // Stress test state
  const [salaryDeltaPct, setSalaryDeltaPct] = useState(-15);
  const [gradYears, setGradYears] = useState(
    Math.min(5, Math.max(3, pathway.requestSnapshot.graduation_time ?? 4))
  );
  const [parentDelta, setParentDelta] = useState(0);
  const [repaymentPlan, setRepaymentPlan] = useState<FederalRepaymentPlan>("standard");
  const [stressResult, setStressResult] = useState<StressTestResponse | null>(null);
  const [stressLoading, setStressLoading] = useState(false);
  const [stressError, setStressError] = useState<string | null>(null);

  // Appeal letter state
  const [studentName, setStudentName] = useState("");
  const [copiedAppeal, setCopiedAppeal] = useState(false);

  // Reset stress test when selected pathway changes
  useEffect(() => {
    setStressResult(null);
    setStressError(null);
    setGradYears(Math.min(5, Math.max(2, pathway.requestSnapshot.graduation_time ?? 4)));
  }, [pathway.id, pathway.collegeId, pathway.requestSnapshot.graduation_time]);

  const appealText = useMemo(
    () =>
      generateFinancialAidAppeal({
        studentName,
        data,
        selectedPathway: pathway,
        breakEven,
      }),
    [studentName, data, pathway, breakEven]
  );

  async function runLiveStressTest() {
    setStressLoading(true);
    setStressError(null);
    try {
      const res = await fetch("/api/stress-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseRequest: pathway.requestSnapshot,
          salaryDeltaPct,
          graduationYears: gradYears,
          parentDelta,
          repaymentPlan,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Stress test failed");
      setStressResult(json as StressTestResponse);
    } catch (err) {
      setStressError(err instanceof Error ? err.message : "Stress test failed");
    } finally {
      setStressLoading(false);
    }
  }

  async function copyAppeal() {
    try {
      await navigator.clipboard.writeText(appealText);
      setCopiedAppeal(true);
      setTimeout(() => setCopiedAppeal(false), 2000);
    } catch {
      // Fallback ignored if clipboard denied
    }
  }

  // Compute Metro Paycheck Reality numbers from GradBuddy's real payment_limit & startingIncome
  const monthlyGross = Math.round(pathway.startingIncome / 12);
  const practicalShare = pathway.paymentLimit?.practical_share ?? 0.25;
  // Taxes + Metro Living Wage Floor = (1 - practical_share) * gross monthly (capped cleanly)
  const clampedPractical = Math.max(0, Math.min(0.6, practicalShare));
  const taxesAndLivingFloor = Math.round(monthlyGross * (1 - clampedPractical));
  const loanMonthly = pathway.status === "no-plan" ? 0 : pathway.monthlyPayment;
  const trueLifeBuffer = monthlyGross - taxesAndLivingFloor - loanMonthly;

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    {
      id: "amortization",
      label: "Amortization & 10-yr ROI",
      icon: <AreaChartIcon className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      id: "stress",
      label: "Metro reality & stress test",
      icon: <Activity className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      id: "majors",
      label: "Adjacent major radar",
      icon: <Compass className="w-3.5 h-3.5" aria-hidden="true" />,
    },
    {
      id: "appeal",
      label: "Aid appeal & counselor brief",
      icon: <FileText className="w-3.5 h-3.5" aria-hidden="true" />,
    },
  ];

  return (
    <section
      aria-labelledby="deepdive-heading"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl overflow-hidden"
    >
      {/* Header strip for active selected pathway */}
      <div className="px-5 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-rail)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="deepdive-heading" className="text-base font-bold text-[var(--ink-primary)]">
              Inspecting: {pathway.name}
            </h2>
            <span className="text-xs px-2 py-0.5 rounded bg-white border border-[var(--border-hairline)] text-[var(--ink-secondary)]">
              {pathway.collegeName}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-white border border-[var(--border-hairline)] text-[var(--ink-secondary)]">
              {formatHousingLabel(pathway.housing)}
            </span>
          </div>
          {pathway.explanation && (
            <p className="text-xs text-[var(--ink-secondary)] mt-1">
              {pathway.explanation.title} {pathway.explanation.lead}
            </p>
          )}
        </div>
        {pathway.gradBuddyUrl && (
          <a
            href={pathway.gradBuddyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--ink-primary)] hover:bg-[#16365e] text-white text-xs font-semibold transition-colors"
          >
            Open signed GradBuddy plan
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      {/* Accessible tab bar */}
      <div
        role="tablist"
        aria-label="Pathway deep dive views"
        className="flex flex-wrap border-b border-[var(--border-hairline)] px-3 pt-2 gap-1 bg-[var(--bg-surface)]"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                active
                  ? "border-[var(--accent-signal)] text-[var(--accent-signal)]"
                  : "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: AMORTIZATION & COST LEDGER */}
      {activeTab === "amortization" && (
        <div className="p-5 space-y-6">
          {pathway.status === "no-plan" ? (
            <div className="rounded-xl border border-[var(--status-infeasible-border)] bg-[var(--status-infeasible-bg)] p-5 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-5 h-5 text-[var(--status-infeasible)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-bold text-[var(--status-infeasible)]">
                    Why this pathway is infeasible ({pathway.explanation?.title})
                  </h3>
                  <p className="text-xs text-[var(--ink-primary)] mt-1 leading-relaxed">
                    {pathway.explanation?.reason || pathway.explanation?.lead}
                  </p>
                </div>
              </div>
              {pathway.explanation?.fixes && pathway.explanation.fixes.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-2.5 pt-2">
                  {pathway.explanation.fixes.map((fix, idx) => (
                    <div
                      key={`${fix.key}-${idx}`}
                      className="bg-white rounded-lg border border-red-200/80 p-3"
                    >
                      <div className="text-xs font-bold text-[var(--ink-primary)]">
                        {fix.title}
                      </div>
                      <p className="text-xs text-[var(--ink-secondary)] mt-1">{fix.body}</p>
                      {fix.amount && (
                        <p className="text-xs font-semibold text-[var(--status-infeasible)] mt-1">
                          {fix.amount}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : pathway.status === "no-loans" ? (
            <div className="rounded-xl border border-[var(--status-feasible-border)] bg-[var(--status-feasible-bg)] p-5 flex items-start gap-3">
              <ShieldCheck
                className="w-6 h-6 text-[var(--status-feasible)] shrink-0"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-bold text-[var(--status-feasible)]">
                  Zero borrowing required — Debt-free graduation
                </h3>
                <p className="text-xs text-[var(--ink-primary)] mt-1">
                  Grants, family support, and work earnings completely cover tuition, housing, and
                  expenses across all {pathway.graduationYears} years.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid lg:grid-cols-3 gap-5">
              {/* Amortization & 10-Year Net Wealth ROI Chart */}
              <div className="lg:col-span-2 border border-[var(--border-hairline)] rounded-xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                      {chartMode === "amortization"
                        ? "Loan balance trajectory: Optimal vs. Minimum-only"
                        : "10-year post-graduation cumulative net wealth ROI"}
                    </h3>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {chartMode === "amortization" ? (
                        <>
                          GradBuddy&apos;s recommended schedule pays off debt in{" "}
                          <span className="font-mono font-semibold text-[var(--ink-primary)]">
                            {formatMonthsToYears(pathway.repaymentMonths)}
                          </span>
                          {pathway.interestSavedVsMinimum > 0 && (
                            <>
                              {" "}
                              and saves{" "}
                              <span className="font-mono font-semibold text-[var(--status-feasible)]">
                                {formatCurrency(pathway.interestSavedVsMinimum)}
                              </span>{" "}
                              compared to paying only minimums.
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          Projected 10-year cumulative earnings minus all real loan payments:{" "}
                          <span className="font-mono font-bold text-[var(--status-feasible)]">
                            {formatCurrency(pathway.tenYearNetWealth)}
                          </span>{" "}
                          net surplus.
                        </>
                      )}
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setChartMode("amortization")}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        chartMode === "amortization"
                          ? "bg-white text-[var(--ink-primary)] shadow-xs"
                          : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      Debt payoff
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode("wealth")}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        chartMode === "wealth"
                          ? "bg-white text-[var(--status-feasible)] shadow-xs"
                          : "text-[var(--ink-secondary)]"
                      }`}
                    >
                      10-yr net wealth
                    </button>
                  </div>
                </div>

                {chartMode === "amortization" ? (
                  pathway.amortization.length > 0 ? (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={pathway.amortization}
                          margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis
                            dataKey="yearLabel"
                            tick={{ fontSize: 11, fill: "#475569" }}
                          />
                          <YAxis
                            tickFormatter={(v) => formatCompactCurrency(Number(v))}
                            tick={{ fontSize: 11, fill: "#475569" }}
                            width={56}
                          />
                          <Tooltip
                            formatter={(value, name) => [
                              formatCurrency(Number(value)),
                              name === "recommendedBalance"
                                ? "Recommended balance"
                                : "Minimum-only balance",
                            ]}
                            contentStyle={{
                              backgroundColor: "#0C2340",
                              border: "none",
                              borderRadius: "8px",
                              color: "#FFFFFF",
                              fontSize: "12px",
                            }}
                          />
                          <Legend
                            wrapperStyle={{ fontSize: "11px" }}
                            formatter={(val) =>
                              val === "recommendedBalance"
                                ? "Fulcrum / GradBuddy optimal"
                                : "Minimum-only repayment"
                            }
                          />
                          <Area
                            type="monotone"
                            dataKey="minimumBalance"
                            stroke="#94A3B8"
                            strokeDasharray="4 4"
                            fill="#CBD5E1"
                            fillOpacity={0.25}
                            strokeWidth={2}
                          />
                          <Area
                            type="monotone"
                            dataKey="recommendedBalance"
                            stroke="#1D4ED8"
                            fill="#1D4ED8"
                            fillOpacity={0.14}
                            strokeWidth={2.5}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--ink-muted)] py-12 text-center">
                      Monthly schedule data unavailable for this plan.
                    </p>
                  )
                ) : pathway.netWealthCurve.length > 0 ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={pathway.netWealthCurve}
                        margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="yearLabel" tick={{ fontSize: 11, fill: "#475569" }} />
                        <YAxis
                          tickFormatter={(v) => formatCompactCurrency(Number(v))}
                          tick={{ fontSize: 11, fill: "#475569" }}
                          width={58}
                        />
                        <Tooltip
                          formatter={(value, name) => [
                            formatCurrency(Number(value)),
                            name === "netWealthAfterLoans"
                              ? "Net wealth after loans"
                              : "Cumulative gross earnings",
                          ]}
                          contentStyle={{
                            backgroundColor: "#0C2340",
                            border: "none",
                            borderRadius: "8px",
                            color: "#FFFFFF",
                            fontSize: "12px",
                          }}
                        />
                        <Legend
                          wrapperStyle={{ fontSize: "11px" }}
                          formatter={(val) =>
                            val === "netWealthAfterLoans"
                              ? "Net wealth after loan payments"
                              : "Cumulative gross salary"
                          }
                        />
                        <Area
                          type="monotone"
                          dataKey="cumulativeEarnings"
                          stroke="#94A3B8"
                          strokeDasharray="4 4"
                          fill="#CBD5E1"
                          fillOpacity={0.2}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="netWealthAfterLoans"
                          stroke="#047857"
                          fill="#10B981"
                          fillOpacity={0.18}
                          strokeWidth={2.5}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--ink-muted)] py-12 text-center">
                    Net wealth trajectory unavailable for infeasible plans.
                  </p>
                )}
              </div>

              {/* Loan stack breakdown */}
              <div className="border border-[var(--border-hairline)] rounded-xl p-4 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                    Optimal loan stack
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                    Federal subsidized loans are maximized first before higher-rate credit.
                  </p>
                  <div className="mt-4 space-y-2.5">
                    {pathway.loans.map((loan) => {
                      const pct =
                        pathway.totalBorrowed > 0
                          ? Math.round((loan.borrowed / pathway.totalBorrowed) * 100)
                          : 0;
                      const isPrivate = !loan.name.toLowerCase().includes("federal");
                      return (
                        <div key={loan.key}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium text-[var(--ink-primary)] truncate pr-2">
                              {loan.name}
                            </span>
                            <span className="font-mono tabular-nums font-semibold">
                              {formatCurrency(loan.borrowed)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isPrivate ? "bg-[var(--status-caution)]" : "bg-[var(--accent-signal)]"
                              }`}
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
                  <div>
                    <div className="font-sans text-[11px] text-[var(--ink-muted)]">
                      Lowest fixed mo.
                    </div>
                    <div className="font-bold text-[var(--ink-primary)] mt-0.5">
                      {pathway.lowestFixedMonthly
                        ? `${formatCurrency(pathway.lowestFixedMonthly)}/mo`
                        : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[11px] text-[var(--ink-muted)]">
                      Year-1 salary
                    </div>
                    <div className="font-bold text-[var(--ink-primary)] mt-0.5">
                      {formatCurrency(pathway.startingIncome)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Principal vs. Interest Drag + 3-Mode Repayment Comparison Strip */}
          {pathway.status === "plan" && pathway.totalRepaid > 0 && (
            <div className="grid lg:grid-cols-2 gap-4">
              {/* Interest Drag Bar */}
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2.5">
                {(() => {
                  const totalInterest = Math.max(
                    0,
                    pathway.interestBeforeGrad + pathway.interestAfterGrad ||
                      pathway.totalRepaid - pathway.totalBorrowed
                  );
                  const interestPct =
                    pathway.totalRepaid > 0
                      ? Math.round((totalInterest / pathway.totalRepaid) * 100)
                      : 0;
                  const principalPct = Math.max(0, 100 - interestPct);
                  const preGradPct =
                    pathway.totalRepaid > 0
                      ? Math.round((pathway.interestBeforeGrad / pathway.totalRepaid) * 100)
                      : 0;
                  const postGradPct = Math.max(0, interestPct - preGradPct);

                  return (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                          Principal vs. compounding interest drag
                        </h3>
                        <span className="text-xs font-mono font-bold text-[var(--status-caution)]">
                          {interestPct}% goes to interest ({formatCurrency(totalInterest)})
                        </span>
                      </div>
                      <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-200">
                        <div
                          className="bg-[var(--ink-primary)] h-full"
                          style={{ width: `${principalPct}%` }}
                          title={`Principal borrowed: ${formatCurrency(pathway.totalBorrowed)}`}
                        />
                        <div
                          className="bg-amber-500 h-full"
                          style={{ width: `${preGradPct}%` }}
                          title={`In-school interest: ${formatCurrency(pathway.interestBeforeGrad)}`}
                        />
                        <div
                          className="bg-[var(--status-infeasible)] h-full"
                          style={{ width: `${postGradPct}%` }}
                          title={`Post-grad interest: ${formatCurrency(pathway.interestAfterGrad)}`}
                        />
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] text-[var(--ink-secondary)] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[var(--ink-primary)]" />
                          Principal: {formatCurrency(pathway.totalBorrowed)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
                          Before grad: {formatCurrency(pathway.interestBeforeGrad)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-xs bg-[var(--status-infeasible)]" />
                          After grad: {formatCurrency(pathway.interestAfterGrad)}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* 3-Way Repayment Strategy Strip */}
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <h3 className="text-xs font-bold text-[var(--ink-primary)] mb-2">
                  3 official GradBuddy repayment strategies compared
                </h3>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="rounded-lg bg-[var(--status-feasible-bg)] border border-[var(--status-feasible-border)] p-2.5">
                    <div className="font-sans text-[10px] font-bold text-[var(--status-feasible)]">
                      Optimal faster
                    </div>
                    <div className="font-extrabold text-[var(--ink-primary)] mt-0.5">
                      {formatCurrency(pathway.totalRepaid)}
                    </div>
                    <div className="text-[10px] text-[var(--ink-secondary)] mt-0.5">
                      {formatCurrency(pathway.monthlyPayment)}/mo
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                    <div className="font-sans text-[10px] font-semibold text-[var(--ink-secondary)]">
                      Lowest fixed
                    </div>
                    <div className="font-bold text-[var(--ink-primary)] mt-0.5">
                      {pathway.lowestFixedTotalRepaid
                        ? formatCurrency(pathway.lowestFixedTotalRepaid)
                        : "—"}
                    </div>
                    <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">
                      {pathway.lowestFixedMonthly
                        ? `${formatCurrency(pathway.lowestFixedMonthly)}/mo`
                        : "—"}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[var(--border-hairline)] p-2.5">
                    <div className="font-sans text-[10px] font-semibold text-[var(--ink-secondary)]">
                      Minimum-only
                    </div>
                    <div className="font-bold text-[var(--status-infeasible)] mt-0.5">
                      {formatCurrency(pathway.minimumTotalRepaid)}
                    </div>
                    <div className="text-[10px] text-[var(--status-infeasible)] mt-0.5">
                      {pathway.interestSavedVsMinimum > 0
                        ? `+${formatCurrency(pathway.interestSavedVsMinimum)} more`
                        : "Same cost"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Year-by-year college cost ledger */}
          {pathway.collegeYears.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-[var(--ink-primary)] mb-2">
                Year-by-year attendance ledger
              </h3>
              <div className="ledger-table-wrap border border-[var(--border-hairline)] rounded-lg">
                <table className="ledger-table text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-sans">
                      <th scope="col" className="py-2 px-3 text-left font-semibold">
                        Year
                      </th>
                      <th scope="col" className="py-2 px-3 text-right font-semibold">
                        Tuition
                      </th>
                      <th scope="col" className="py-2 px-3 text-right font-semibold">
                        Housing
                      </th>
                      <th scope="col" className="py-2 px-3 text-right font-semibold">
                        Grants &amp; aid
                      </th>
                      <th scope="col" className="py-2 px-3 text-right font-semibold">
                        Family + Work
                      </th>
                      <th scope="col" className="py-2 px-3 text-right font-semibold">
                        Borrowed
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {pathway.collegeYears.map((yr, i) => (
                      <tr key={i}>
                        <th scope="row" className="py-2 px-3 text-left font-sans font-semibold">
                          Year {i + 1}
                        </th>
                        <td className="py-2 px-3 text-right">{formatCurrency(yr.tuition)}</td>
                        <td className="py-2 px-3 text-right">{formatCurrency(yr.housing)}</td>
                        <td className="py-2 px-3 text-right text-[var(--status-feasible)] font-semibold">
                          -{formatCurrency(yr.grants)}
                        </td>
                        <td className="py-2 px-3 text-right">
                          {formatCurrency(yr.family + yr.work)}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-[var(--ink-primary)]">
                          {formatCurrency(yr.borrowed)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: METRO REALITY & SHOCK STRESS TESTER */}
      {activeTab === "stress" && (
        <div className="p-5 grid lg:grid-cols-2 gap-6">
          {/* Post-grad metro living reality */}
          <div className="border border-[var(--border-hairline)] rounded-xl p-4 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                First-year paycheck reality in{" "}
                {pathway.paymentLimit?.living_metro ?? "local metro"}
              </h3>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                GradBuddy models state taxes plus a basic metro living-wage budget (half a 2BR
                apartment, groceries, essentials) to cap payments at what graduates can actually
                afford.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between font-mono tabular-nums">
                <span className="font-sans text-[var(--ink-secondary)]">
                  Gross monthly salary (Year 1)
                </span>
                <span className="font-bold text-[var(--ink-primary)]">
                  {formatCurrency(monthlyGross)}/mo
                </span>
              </div>

              {/* Stacked paycheck bar */}
              {monthlyGross > 0 && (
                <div className="h-5 w-full rounded-md overflow-hidden flex bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                  <div
                    className="bg-slate-400 h-full"
                    style={{
                      width: `${Math.min(100, (taxesAndLivingFloor / monthlyGross) * 100)}%`,
                    }}
                    title="State taxes + Metro basic living wage"
                  />
                  <div
                    className="bg-[var(--accent-signal)] h-full"
                    style={{
                      width: `${Math.min(100, (loanMonthly / monthlyGross) * 100)}%`,
                    }}
                    title="Monthly loan payment"
                  />
                  {trueLifeBuffer > 0 && (
                    <div
                      className="bg-[var(--status-feasible)] h-full"
                      style={{
                        width: `${Math.min(100, (trueLifeBuffer / monthlyGross) * 100)}%`,
                      }}
                      title="Monthly disposable life buffer"
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-1 font-mono tabular-nums">
                <div className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)]">
                  <div className="font-sans text-[11px] text-[var(--ink-muted)]">
                    Taxes + Living
                  </div>
                  <div className="font-bold text-[var(--ink-primary)] mt-0.5">
                    {formatCurrency(taxesAndLivingFloor)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--accent-soft)] border border-blue-200">
                  <div className="font-sans text-[11px] text-blue-900">Loan payment</div>
                  <div className="font-bold text-blue-950 mt-0.5">
                    {pathway.status === "no-plan" ? "Over cap" : formatCurrency(loanMonthly)}
                  </div>
                </div>
                <div
                  className={`p-2.5 rounded-lg border ${
                    trueLifeBuffer >= 300
                      ? "bg-[var(--status-feasible-bg)] border-[var(--status-feasible-border)]"
                      : "bg-[var(--status-caution-bg)] border-[var(--status-caution-border)]"
                  }`}
                >
                  <div className="font-sans text-[11px] text-[var(--ink-secondary)]">
                    Monthly buffer
                  </div>
                  <div className="font-bold text-[var(--ink-primary)] mt-0.5">
                    {pathway.status === "no-plan" ? "Negative" : formatCurrency(trueLifeBuffer)}
                  </div>
                </div>
              </div>

              {pathway.paymentLimit && (
                <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                  Practical payment ceiling:{" "}
                  <span className="font-mono font-semibold text-[var(--ink-primary)]">
                    {pathway.paymentLimit.practical_share !== null
                      ? `${Math.round(pathway.paymentLimit.practical_share * 100)}%`
                      : "N/A"}
                  </span>{" "}
                  of gross income (vs. standard 20% guideline).{" "}
                  {pathway.paymentLimit.applied
                    ? "Local living costs were tighter than 20%, so the solver automatically lowered the payment cap."
                    : "Standard 20% guideline applied."}
                </p>
              )}
            </div>
          </div>

          {/* Live Shock Stress-Tester */}
          <div className="border border-[var(--border-hairline)] rounded-xl p-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                  Real-world shock stress test
                </h3>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  Test whether this strategy survives a recession starting salary, a 5th college
                  year, or switching federal repayment plans.
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <label htmlFor="shock-salary" className="font-semibold text-[var(--ink-secondary)]">
                    Starting salary shock
                  </label>
                  <span className="font-mono font-bold text-[var(--ink-primary)]">
                    {salaryDeltaPct > 0 ? `+${salaryDeltaPct}%` : `${salaryDeltaPct}%`} (
                    {formatCurrency(Math.round(pathway.startingIncome * (1 + salaryDeltaPct / 100)))})
                  </span>
                </div>
                <input
                  id="shock-salary"
                  type="range"
                  min={-25}
                  max={15}
                  step={5}
                  value={salaryDeltaPct}
                  onChange={(e) => setSalaryDeltaPct(Number(e.target.value))}
                  className="w-full accent-[var(--accent-signal)]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="shock-years" className="block font-semibold text-[var(--ink-secondary)] mb-1">
                    Years to grad
                  </label>
                  <select
                    id="shock-years"
                    value={gradYears}
                    onChange={(e) => setGradYears(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs"
                  >
                    <option value={2}>2 years</option>
                    <option value={3}>3 years</option>
                    <option value={4}>4 years</option>
                    <option value={5}>5 years (+1 yr)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="shock-parent" className="block font-semibold text-[var(--ink-secondary)] mb-1">
                    Family support
                  </label>
                  <select
                    id="shock-parent"
                    value={parentDelta}
                    onChange={(e) => setParentDelta(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs"
                  >
                    <option value={0}>Unchanged</option>
                    <option value={-2000}>-$2,000/yr</option>
                    <option value={-4000}>-$4,000/yr</option>
                    <option value={2000}>+$2,000/yr</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="shock-fedplan" className="block font-semibold text-[var(--ink-secondary)] mb-1">
                    Federal plan
                  </label>
                  <select
                    id="shock-fedplan"
                    value={repaymentPlan}
                    onChange={(e) => setRepaymentPlan(e.target.value as FederalRepaymentPlan)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs"
                  >
                    <option value="standard">Standard</option>
                    <option value="rap">RAP (Income)</option>
                    <option value="rap_forgiveness">RAP + Forgive</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={runLiveStressTest}
                disabled={stressLoading}
                className="w-full py-2.5 px-3 rounded-lg bg-[var(--ink-primary)] hover:bg-[#16365e] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {stressLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    Re-solving shocked plan...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Run live shock test
                  </>
                )}
              </button>

              {stressError && (
                <div role="alert" className="p-2.5 rounded-lg bg-red-50 text-red-800 text-xs">
                  {stressError}
                </div>
              )}

              {stressResult && (
                <div
                  className={`p-3.5 rounded-lg border ${
                    stressResult.resilience === "resilient"
                      ? "bg-[var(--status-feasible-bg)] border-[var(--status-feasible-border)]"
                      : stressResult.resilience === "strained"
                      ? "bg-[var(--status-caution-bg)] border-[var(--status-caution-border)]"
                      : "bg-[var(--status-infeasible-bg)] border-[var(--status-infeasible-border)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-xs text-[var(--ink-primary)]">
                      {stressResult.resilience === "resilient" ? (
                        <CheckCircle2 className="w-4 h-4 text-[var(--status-feasible)]" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-[var(--status-infeasible)]" />
                      )}
                      Verdict:{" "}
                      {stressResult.resilience === "resilient"
                        ? "Survives shock cleanly"
                        : stressResult.resilience === "strained"
                        ? "Survives, but stretched"
                        : "Plan breaks under shock"}
                    </span>
                    <a
                      href={stressResult.gradBuddyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-signal)] hover:underline"
                    >
                      Verify
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-1">
                    {stressResult.explanation.title}
                  </p>
                  {stressResult.status !== "no-plan" && (
                    <div className="mt-2 flex flex-wrap gap-3 font-mono tabular-nums text-[11px] text-[var(--ink-primary)]">
                      <span>Repaid: {formatCurrency(stressResult.totalRepaid)}</span>
                      <span>Monthly: {formatCurrency(stressResult.monthlyPayment)}/mo</span>
                      <span>DTI: {stressResult.incomeSharePct}%</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ADJACENT MAJOR PAY RADAR */}
      {activeTab === "majors" && (
        <div className="p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">
              Adjacent &amp; high-ROI majors at {data.targetCollege.name}
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Real College Scorecard first-year earnings projected to graduation for majors offered
              at this exact campus. Click any major to immediately re-run the 6-lever optimizer.
            </p>
          </div>

          {data.adjacentMajors.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-6">
              No additional major salary records found for this campus.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {data.adjacentMajors.map((maj) => (
                <div
                  key={maj.cip_code}
                  className="border border-[var(--border-hairline)] rounded-lg p-3.5 flex items-center justify-between gap-3 hover:border-[var(--border-strong)] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--ink-primary)] truncate">
                      {maj.name}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 flex items-center gap-2">
                      <span>CIP {maj.cip_code}</span>
                      {maj.familyName && <span>{maj.familyName}</span>}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 font-mono tabular-nums text-xs">
                      <span className="font-bold text-[var(--ink-primary)]">
                        {formatCurrency(maj.pay)}/yr
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          maj.deltaPay >= 0
                            ? "text-[var(--status-feasible)]"
                            : "text-[var(--status-caution)]"
                        }`}
                      >
                        {maj.deltaPay >= 0 ? "+" : ""}
                        {formatCurrency(maj.deltaPay)} vs current
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSwitchMajor(maj.name)}
                    className="shrink-0 px-2.5 py-1.5 rounded-md border border-[var(--border-hairline)] hover:border-[var(--accent-signal)] hover:text-[var(--accent-signal)] text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
                  >
                    Simulate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: FINANCIAL AID APPEAL & COUNSELOR EXPORT */}
      {activeTab === "appeal" && (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-xl">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Data-backed financial aid appeal letter
              </h3>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Auto-populated with live GradBuddy cost figures, your in-state benchmark, and your
                exact Break-Even threshold so first-generation families and school counselors can
                advocate with verified numbers.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyAppeal}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent-signal)] hover:bg-[var(--accent-signal-hover)] text-white text-xs font-semibold cursor-pointer"
              >
                {copiedAppeal ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Copied letter
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy appeal letter
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                Print counselor brief
              </button>
            </div>
          </div>

          <div className="max-w-xs">
            <label
              htmlFor="appeal-student-name"
              className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1"
            >
              Student name (optional, local only)
            </label>
            <input
              id="appeal-student-name"
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="e.g. Jordan Rivera"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            />
          </div>

          <textarea
            aria-label="Generated financial aid appeal letter"
            readOnly
            rows={15}
            value={appealText}
            className="w-full p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-mono leading-relaxed text-[var(--ink-primary)]"
          />
        </div>
      )}
    </section>
  );
}
