"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Cpu,
  Info,
  Loader2,
  Printer,
  RefreshCw,
  Share2,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import type {
  BreakEvenGoal,
  BreakEvenResponse,
  OptimizeResponse,
  PathwayId,
  PathwayStrategyResult,
  PinnedOfferItem,
  StudentProfileInput,
} from "@/lib/gradbuddy-types";
import { STUDENT_PRESETS } from "@/lib/presets";
import { BreakEvenPanel } from "./BreakEvenPanel";
import { CompareArena } from "./CompareArena";
import { formatCompactCurrency, formatCurrency, formatMonthsToYears } from "./formatters";
import { HiddenGemScanner } from "./HiddenGemScanner";
import { KnapsackBuilder } from "./KnapsackBuilder";
import { MethodologyDialog } from "./MethodologyDialog";
import { ParetoFrontierChart } from "./ParetoFrontierChart";
import { PathwayDeepDive } from "./PathwayDeepDive";
import { PathwayMatrix } from "./PathwayMatrix";
import { ProfileSidebar } from "./ProfileSidebar";

function FulcrumLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="28" height="28" rx="6" fill="#0C2340" />
      <path d="M5 18.5L23 11.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="21.5" cy="12" r="2.6" fill="#10B981" />
      <path d="M14 15.5L9.5 22.5H18.5L14 15.5Z" fill="#60A5FA" />
    </svg>
  );
}

export function FulcrumStudio() {
  const defaultPreset = STUDENT_PRESETS[0];

  const [profile, setProfile] = useState<StudentProfileInput>(defaultPreset.profile);
  const [activePresetId, setActivePresetId] = useState<string | null>(defaultPreset.id);

  const [data, setData] = useState<OptimizeResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPathwayId, setSelectedPathwayId] = useState<PathwayId>("baseline");
  const [customInspectedPathway, setCustomInspectedPathway] =
    useState<PathwayStrategyResult | null>(null);

  const [breakEven, setBreakEven] = useState<BreakEvenResponse | null>(null);
  const [breakEvenLoading, setBreakEvenLoading] = useState<boolean>(false);
  const [breakEvenError, setBreakEvenError] = useState<string | null>(null);

  const [pinnedOffers, setPinnedOffers] = useState<PinnedOfferItem[]>([]);

  const [methodOpen, setMethodOpen] = useState<boolean>(false);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  const hasBootstrappedRef = useRef(false);

  const runOptimization = useCallback(async (targetProfile: StudentProfileInput) => {
    setLoading(true);
    setError(null);
    setBreakEven(null);
    setBreakEvenError(null);
    setCustomInspectedPathway(null);

    try {
      const res = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(targetProfile),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to solve pathways right now.");
      }
      const typed = json as OptimizeResponse;
      setData(typed);
      setSelectedPathwayId(typed.recommendedId ?? "baseline");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach optimization solver.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasBootstrappedRef.current) return;
    hasBootstrappedRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const qCollege = params.get("college");
    const qMajor = params.get("major");
    const qState = params.get("state");

    if (qCollege && qMajor && qState) {
      const customProfile: StudentProfileInput = {
        ...defaultPreset.profile,
        collegeId: qCollege,
        collegeName: params.get("name") || undefined,
        major: qMajor,
        homeState: qState.toUpperCase().slice(0, 2),
      };
      setActivePresetId(null);
      setProfile(customProfile);
      runOptimization(customProfile);
    } else {
      runOptimization(defaultPreset.profile);
    }
  }, [defaultPreset.profile, runOptimization]);

  function handleSelectPreset(presetId: string) {
    const found = STUDENT_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setProfile({ ...found.profile, inputMode: "estimate", awardOverride: null });
    runOptimization({ ...found.profile, inputMode: "estimate", awardOverride: null });
  }

  function handleProfileChange(next: StudentProfileInput) {
    setActivePresetId(null);
    setProfile(next);
  }

  function handleSwitchMajor(majorName: string) {
    const next: StudentProfileInput = { ...profile, major: majorName };
    setActivePresetId(null);
    setProfile(next);
    runOptimization(next);
  }

  async function handleRunBreakEven(goal: BreakEvenGoal = "auto", targetMonthlyCap?: number) {
    setBreakEvenLoading(true);
    setBreakEvenError(null);
    try {
      const res = await fetch("/api/breakeven", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          goal,
          targetMonthlyCap,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Break-even solver failed.");
      setBreakEven(json as BreakEvenResponse);
    } catch (err) {
      setBreakEvenError(err instanceof Error ? err.message : "Break-even search failed.");
    } finally {
      setBreakEvenLoading(false);
    }
  }

  function handleTogglePin(pw: PathwayStrategyResult, customLabel?: string) {
    if (!data) return;
    const pinKey =
      pw.id === "custom_knapsack"
        ? `${pw.collegeId}:knapsack:${pw.totalRepaid}`
        : `${pw.collegeId}:${pw.id}`;

    setPinnedOffers((prev) => {
      if (prev.some((p) => p.pinKey === pinKey)) {
        return prev.filter((p) => p.pinKey !== pinKey);
      }
      const nextItem: PinnedOfferItem = {
        pinKey,
        label: customLabel || pw.name,
        collegeName: pw.collegeName,
        major: data.profile.major,
        homeState: data.profile.homeState,
        pathway: pw,
      };
      // Keep max 3 pinned items (drop oldest if full)
      const trimmed = prev.length >= 3 ? prev.slice(1) : prev;
      return [...trimmed, nextItem];
    });
  }

  function handleAutoPopulateArena() {
    if (!data) return;
    const feasible = data.pathways
      .filter((p) => p.status === "plan" || p.status === "no-loans")
      .sort((a, b) => a.totalRepaid - b.totalRepaid);

    // Pick 3 distinct contrasting options: best overall, dream-school stacked/2+2, and 3-yr fast-track
    const picks: PathwayStrategyResult[] = [];
    for (const preferredId of [
      "in_state_flagship",
      "stacked_rescue",
      "transfer_2_2",
      "fast_track",
      "work_study",
      "housing",
      "baseline",
    ] as PathwayId[]) {
      const found = feasible.find((p) => p.id === preferredId);
      if (found && !picks.some((x) => x.id === found.id)) {
        picks.push(found);
      }
      if (picks.length >= 3) break;
    }

    setPinnedOffers(
      picks.map((pw) => ({
        pinKey: `${pw.collegeId}:${pw.id}`,
        label: pw.name,
        collegeName: pw.collegeName,
        major: data.profile.major,
        homeState: data.profile.homeState,
        pathway: pw,
      }))
    );
  }

  function handleExportCsv() {
    if (!data) return;
    const headers = [
      "Pathway",
      "College",
      "Status",
      "Total Borrowed ($)",
      "Private Loans ($)",
      "Total Repaid ($)",
      "Monthly Payment ($)",
      "Repayment Months",
      "10-Year Net Wealth ($)",
      "GradBuddy Signed Link",
    ];
    const rows = data.pathways.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.collegeName.replace(/"/g, '""')}"`,
      p.status,
      p.totalBorrowed,
      p.privateLoanAmount,
      p.totalRepaid,
      p.monthlyPayment,
      p.repaymentMonths,
      p.tenYearNetWealth,
      `"${p.gradBuddyUrl ?? ""}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fulcrum-${data.targetCollege.unit_id}-${data.profile.homeState}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyShareLink() {
    if (!data) return;
    const url = new URL(window.location.href);
    url.searchParams.set("college", data.targetCollege.unit_id);
    url.searchParams.set("name", data.targetCollege.name);
    url.searchParams.set("major", data.profile.major);
    url.searchParams.set("state", data.profile.homeState);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  }

  const pinnedKeys = useMemo(
    () => new Set(pinnedOffers.map((p) => p.pinKey)),
    [pinnedOffers]
  );

  const baseline = data?.pathways.find((p) => p.id === "baseline") ?? null;
  const recommended =
    (data?.recommendedId
      ? data.pathways.find((p) => p.id === data.recommendedId)
      : null) ?? baseline;

  const selectedPathway =
    customInspectedPathway ??
    data?.pathways.find((p) => p.id === selectedPathwayId) ??
    recommended ??
    baseline;

  const feasibleRescueCount =
    data?.pathways.filter(
      (p) => p.id !== "baseline" && (p.status === "plan" || p.status === "no-loans")
    ).length ?? 0;

  // Sticker price vs. True Net Price figures for first-gen equity clarity
  const stickerCoa = baseline?.firstYearCostOfAttendance ?? 0;
  const annualFreeGrants = baseline?.estimatedGrantsPerYear ?? 0;
  const trueAnnualNet = Math.max(0, stickerCoa - annualFreeGrants);
  const grantCoveragePct =
    stickerCoa > 0 ? Math.min(100, Math.round((annualFreeGrants / stickerCoa) * 100)) : 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Crisp Top Navigation Header */}
      <header className="bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <FulcrumLogo />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
                  Fulcrum
                </span>
                <span className="hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
                  College Affordability Rescue Studio
                </span>
              </div>
              <p className="text-[11px] text-[var(--ink-muted)] truncate hidden md:block">
                Audit offer letters, stack structural levers, and solve exact scholarship
                break-even thresholds live on GradBuddy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {data && (
              <>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Print brief
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
                >
                  {copiedShare ? (
                    <>
                      <Check
                        className="w-3.5 h-3.5 text-[var(--status-feasible)]"
                        aria-hidden="true"
                      />
                      Link copied
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Share setup
                    </>
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMethodOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-slate-200 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
              How it works
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workbench */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[342px_minmax(0,1fr)] gap-6 items-start">
          {/* Left Control Rail */}
          <div className="no-print">
            <ProfileSidebar
              profile={profile}
              activePresetId={activePresetId}
              loading={loading}
              onSelectPreset={handleSelectPreset}
              onChangeProfile={handleProfileChange}
              onSubmit={(p) => runOptimization(p)}
            />
          </div>

          {/* Right Analytical Canvas */}
          <div className="space-y-5 min-w-0">
            {/* Error State */}
            {error && !loading && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--status-infeasible-border)] bg-[var(--status-infeasible-bg)] p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="w-5 h-5 text-[var(--status-infeasible)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="text-sm font-bold text-[var(--status-infeasible)]">
                      Optimization request could not complete
                    </h2>
                    <p className="text-xs text-[var(--ink-primary)] mt-1">{error}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => runOptimization(profile)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ink-primary)] text-white text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retry solve
                </button>
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <div role="status" aria-live="polite" className="space-y-4">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 flex items-center gap-4">
                  <Loader2 className="w-6 h-6 text-[var(--accent-signal)] animate-spin shrink-0" />
                  <div>
                    <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                      Solving 7 structural degree pathways on GradBuddy HiGHS...
                    </h2>
                    <p className="text-xs text-[var(--ink-secondary)] mt-1">
                      Evaluating baseline, housing arbitrage, 3-year fast-track, work-study
                      leverage, 2+2 community college transfer, stacked dream-school knapsack, and
                      in-state benchmark for{" "}
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {profile.collegeName || `IPEDS #${profile.collegeId}`}
                      </span>
                      .
                    </p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-24 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] animate-pulse"
                    />
                  ))}
                </div>
                <div className="h-72 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] animate-pulse" />
              </div>
            )}

            {/* Live Solved Analytical Workbench */}
            {!loading && data && baseline && (
              <>
                {/* Rescue Verdict Hero Strip */}
                <section
                  aria-label="Optimization summary verdict"
                  className={`rounded-xl border p-5 ${
                    baseline.status === "no-plan"
                      ? feasibleRescueCount > 0
                        ? "bg-[var(--bg-surface)] border-[var(--status-feasible-border)]"
                        : "bg-[var(--status-infeasible-bg)] border-[var(--status-infeasible-border)]"
                      : "bg-[var(--bg-surface)] border-[var(--border-hairline)]"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        {baseline.status === "no-plan" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--status-infeasible-bg)] text-[var(--status-infeasible)] border border-[var(--status-infeasible-border)]">
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            Baseline infeasible
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--status-feasible-bg)] text-[var(--status-feasible)] border border-[var(--status-feasible-border)]">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            Baseline feasible
                          </span>
                        )}
                        {data.profile.inputMode === "award_letter" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-900 border border-blue-200">
                            Audited award letter
                          </span>
                        )}
                        {baseline.freeTuitionProgram && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900">
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            Free-tuition program detected
                          </span>
                        )}
                        <span className="text-xs text-[var(--ink-secondary)]">
                          {data.targetCollege.name} ({data.targetCollege.city},{" "}
                          {data.targetCollege.state})
                        </span>
                      </div>

                      <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] leading-snug">
                        {baseline.status === "no-plan" &&
                        recommended &&
                        recommended.status !== "no-plan"
                          ? `Rescue found: ${recommended.name} turns an infeasible ${data.profile.major} plan into ${formatCurrency(
                              recommended.totalRepaid
                            )} total repaid.`
                          : baseline.status === "no-plan"
                          ? `All single levers exceed the metro budget — use Break-Even or Stack Levers below.`
                          : recommended &&
                            recommended.savedTotalVsBaseline &&
                            recommended.savedTotalVsBaseline > 500
                          ? `${recommended.name} saves ${formatCurrency(
                              recommended.savedTotalVsBaseline
                            )} and cuts payoff to ${formatMonthsToYears(
                              recommended.repaymentMonths
                            )}.`
                          : `Your ${data.profile.major} baseline is strong at ${formatCurrency(
                              baseline.totalRepaid
                            )} total repaid.`}
                      </h1>

                      <p className="text-xs text-[var(--ink-secondary)] mt-1.5 leading-relaxed">
                        {baseline.status === "no-plan"
                          ? `Under GradBuddy's real metro living-wage limit (${
                              baseline.paymentLimit?.living_metro ?? "local metro"
                            }), the standard 4-year package cannot be repaid safely. Fulcrum found ${feasibleRescueCount} feasible alternative${
                              feasibleRescueCount === 1 ? "" : "s"
                            }—including stacked dream-school combinations.`
                          : `Baseline projects ${formatCurrency(
                              baseline.totalBorrowed
                            )} borrowed (${formatCurrency(
                              baseline.privateLoanAmount
                            )} private) on a ${formatCurrency(
                              baseline.startingIncome
                            )} Year-1 salary. Compare all 7 live-solved levers below.`}
                      </p>
                    </div>

                    {/* Live Solver Telemetry Pill */}
                    <div className="shrink-0 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-3 py-2 text-[11px] font-mono tabular-nums text-[var(--ink-secondary)]">
                      <div className="flex items-center gap-1.5 font-sans font-semibold text-[var(--ink-primary)]">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                        <Cpu className="w-3.5 h-3.5 text-[var(--accent-signal)]" aria-hidden="true" />
                        Live GradBuddy {data.solverMeta.engine}
                      </div>
                      <div className="mt-1">
                        {data.solverMeta.liveCalls} live / {data.solverMeta.cacheHits} cached (
                        {(data.solverMeta.elapsedMs / 1000).toFixed(1)}s)
                      </div>
                    </div>
                  </div>

                  {/* 4 Key KPI Comparison Tiles */}
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mt-4 pt-4 border-t border-[var(--border-hairline)]">
                    <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3">
                      <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                        Baseline 4-year outcome
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums text-[var(--ink-primary)] mt-0.5">
                        {baseline.status === "no-plan"
                          ? "Infeasible"
                          : formatCurrency(baseline.totalRepaid)}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono tabular-nums">
                        {baseline.status === "no-plan"
                          ? "Exceeds metro cap"
                          : `${formatCurrency(baseline.privateLoanAmount)} private loans`}
                      </div>
                    </div>

                    <div className="rounded-lg bg-[var(--status-feasible-bg)] border border-[var(--status-feasible-border)] p-3">
                      <div className="text-[11px] font-semibold text-[var(--status-feasible)] flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" aria-hidden="true" />
                        Best rescue strategy
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums text-[var(--ink-primary)] mt-0.5">
                        {recommended && recommended.status !== "no-plan"
                          ? formatCurrency(recommended.totalRepaid)
                          : "Use Break-Even"}
                      </div>
                      <div className="text-[11px] text-[var(--status-feasible)] font-medium mt-0.5 truncate">
                        {recommended ? recommended.name : "Run binary search below"}
                      </div>
                    </div>

                    <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3">
                      <div className="text-[11px] font-semibold text-[var(--ink-secondary)] flex items-center gap-1">
                        <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                        Best 10-yr net wealth
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums text-[var(--status-feasible)] mt-0.5">
                        {recommended && recommended.status !== "no-plan"
                          ? formatCompactCurrency(recommended.tenYearNetWealth)
                          : "—"}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono tabular-nums">
                        {recommended && recommended.status !== "no-plan"
                          ? `${formatCurrency(recommended.monthlyPayment)}/mo · ${formatMonthsToYears(
                              recommended.repaymentMonths
                            )}`
                          : "No feasible plan yet"}
                      </div>
                    </div>

                    <div className="rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3">
                      <div className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                        Sticker vs. True Net/yr
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums text-[var(--ink-primary)] mt-0.5">
                        {formatCurrency(trueAnnualNet)}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 font-mono tabular-nums">
                        {formatCurrency(stickerCoa)} COA ({grantCoveragePct}% grants)
                      </div>
                    </div>
                  </div>
                </section>

                {/* 7-Lever Pathway Matrix */}
                <PathwayMatrix
                  pathways={data.pathways}
                  selectedId={customInspectedPathway ? "custom_knapsack" : selectedPathwayId}
                  recommendedId={data.recommendedId}
                  pinnedKeys={pinnedKeys}
                  onSelect={(id) => {
                    setCustomInspectedPathway(null);
                    setSelectedPathwayId(id);
                  }}
                  onPin={(pw) => handleTogglePin(pw)}
                  onExportCsv={handleExportCsv}
                />

                {/* Visual Split Row: Pareto Frontier + Multi-Goal Break-Even Binary Search */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  <ParetoFrontierChart
                    pathways={data.pathways}
                    selectedId={selectedPathwayId}
                    onSelect={(id) => {
                      setCustomInspectedPathway(null);
                      setSelectedPathwayId(id);
                    }}
                  />
                  <BreakEvenPanel
                    result={breakEven}
                    loading={breakEvenLoading}
                    error={breakEvenError}
                    onRun={handleRunBreakEven}
                  />
                </div>

                {/* Interactive "Pack Your Knapsack" Multi-Lever Combo Builder */}
                <KnapsackBuilder
                  profile={profile}
                  collegeName={data.targetCollege.name}
                  baseline={baseline}
                  breakEven={breakEven}
                  onPinPathway={(pw, lbl) => handleTogglePin(pw, lbl)}
                  onInspectPathway={(pw) => setCustomInspectedPathway(pw)}
                />

                {/* Undermatching Rescue: Hidden-Gem Alternative School Scanner */}
                <HiddenGemScanner
                  profile={profile}
                  pinnedKeys={pinnedKeys}
                  onPinGem={(pw, lbl) => handleTogglePin(pw, lbl)}
                  onSwitchToCollege={(unitId, name) => {
                    const next: StudentProfileInput = {
                      ...profile,
                      collegeId: unitId,
                      collegeName: name,
                      inputMode: "estimate",
                      awardOverride: null,
                    };
                    setActivePresetId(null);
                    setProfile(next);
                    runOptimization(next);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />

                {/* Multi-Offer Head-to-Head Showdown Arena */}
                <CompareArena
                  pinned={pinnedOffers}
                  onRemove={(key) =>
                    setPinnedOffers((prev) => prev.filter((p) => p.pinKey !== key))
                  }
                  onClear={() => setPinnedOffers([])}
                  onAutoPopulate={handleAutoPopulateArena}
                />

                {/* Deep-Dive Tabbed Workbench for Selected Pathway */}
                {selectedPathway && (
                  <PathwayDeepDive
                    data={data}
                    pathway={selectedPathway}
                    breakEven={breakEven}
                    onSwitchMajor={handleSwitchMajor}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] mt-8 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <span>
            Fulcrum — Built for Cosmo Hacks 2026 (College+ Division). Powered live by the{" "}
            <a
              href="https://plan.gradbuddy.io/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[var(--ink-primary)]"
            >
              GradBuddy Plan API
            </a>
            .
          </span>
          <span>
            All costs, grants, salaries, 10-year ROI curves, and repayment plans solved live.
          </span>
        </div>
      </footer>

      <MethodologyDialog open={methodOpen} onClose={() => setMethodOpen(false)} />
    </div>
  );
}
