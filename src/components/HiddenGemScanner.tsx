"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Compass,
  ExternalLink,
  Gem,
  Loader2,
  Pin,
  Search,
  Sparkles,
} from "lucide-react";
import type {
  DiscoverResponse,
  PathwayStrategyResult,
  StudentProfileInput,
} from "@/lib/gradbuddy-types";
import { formatCompactCurrency, formatCurrency, formatMonthsToYears } from "./formatters";

interface HiddenGemScannerProps {
  profile: StudentProfileInput;
  pinnedKeys: Set<string>;
  onPinGem: (pw: PathwayStrategyResult, customLabel: string) => void;
  onSwitchToCollege: (unitId: string, name: string) => void;
}

export function HiddenGemScanner({
  profile,
  pinnedKeys,
  onPinGem,
  onSwitchToCollege,
}: HiddenGemScannerProps) {
  const [data, setData] = useState<DiscoverResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setError(null);
  }, [profile.collegeId, profile.major, profile.homeState, profile.familyIncome, profile.degreeType]);

  async function runScan() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Discovery scan failed");
      setData(json as DiscoverResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to scan alternative schools");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="discover-heading"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-rail)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="discover-heading"
            className="text-base font-bold text-[var(--ink-primary)] flex items-center gap-2"
          >
            <Gem className="w-4 h-4 text-[var(--status-feasible)]" aria-hidden="true" />
            Undermatching rescue: hidden-gem college scanner
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Fights sticker-price shock by scanning 5 real in-state public &amp; high-endowment
            need-based universities live for{" "}
            <span className="font-semibold text-[var(--ink-primary)]">{profile.major}</span> at{" "}
            <span className="font-mono font-semibold text-[var(--ink-primary)]">
              {formatCurrency(profile.familyIncome)}
            </span>{" "}
            household income.
          </p>
        </div>

        <button
          type="button"
          onClick={runScan}
          disabled={loading}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--status-feasible)] hover:bg-[#065f46] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              Scanning 5 universities live...
            </>
          ) : (
            <>
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              {data ? "Re-scan hidden gems" : "Scan 5 hidden-gem schools"}
            </>
          )}
        </button>
      </div>

      {error && (
        <div role="alert" className="m-5 p-3 rounded-lg bg-red-50 text-red-800 text-xs">
          {error}
        </div>
      )}

      {!data && !loading && !error && (
        <div className="p-5 bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3 max-w-2xl">
            <Compass
              className="w-5 h-5 text-[var(--status-feasible)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Many first-generation and middle-income families rule out high-endowment universities
              (like Princeton, Rice, or Stanford) based on $85k+ sticker prices—even when real
              need-based grants make them{" "}
              <span className="font-semibold text-[var(--ink-primary)]">
                cheaper than out-of-state public tuition
              </span>
              . Click <span className="font-semibold text-[var(--ink-primary)]">Scan 5 hidden-gem schools</span>{" "}
              to test 5 real alternatives live on GradBuddy and pin winners to your showdown table.
            </p>
          </div>
        </div>
      )}

      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="p-6 flex items-center justify-center gap-3 text-xs text-[var(--ink-secondary)]"
        >
          <Loader2 className="w-5 h-5 text-[var(--status-feasible)] animate-spin" />
          <span>
            Running live HiGHS net-price &amp; 10-year ROI solves across in-state public and
            high-aid need-based universities...
          </span>
        </div>
      )}

      {data && !loading && (
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
            <span>
              Solved {data.gems.length} real universities live in{" "}
              <span className="font-mono font-semibold text-[var(--ink-primary)]">
                {(data.elapsedMs / 1000).toFixed(1)}s
              </span>{" "}
              — ranked by lowest total repayment &amp; highest 10-year wealth
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {data.gems.map((gem) => {
              const pw = gem.pathway;
              const pinKey = `${pw.collegeId}:${pw.id}`;
              const isPinned = pinnedKeys.has(pinKey);
              const grantPct =
                gem.stickerCoa > 0
                  ? Math.min(100, Math.round((gem.grantsPerYear / gem.stickerCoa) * 100))
                  : 0;

              return (
                <div
                  key={gem.unitId}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    gem.isUndermatchingGem
                      ? "border-[var(--status-feasible-border)] bg-[var(--status-feasible-bg)]/45"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      {gem.isUndermatchingGem && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--status-feasible)] text-white text-[10px] font-bold">
                          <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                          Undermatching gem
                        </span>
                      )}
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white border border-[var(--border-hairline)] text-[var(--ink-secondary)] capitalize">
                        {gem.sector} · {gem.state}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[var(--ink-primary)] leading-snug">
                      {gem.collegeName}
                    </h3>
                    <p className="text-[11px] text-[var(--ink-secondary)] mt-1 leading-snug">
                      {gem.gemReason}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                      <div>
                        <div className="font-sans text-[10px] text-[var(--ink-muted)]">
                          Total repaid
                        </div>
                        <div className="font-extrabold text-[var(--ink-primary)]">
                          {pw.status === "no-plan"
                            ? "Infeasible"
                            : pw.status === "no-loans"
                            ? "$0 (Debt-free)"
                            : formatCurrency(pw.totalRepaid)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-sans text-[10px] text-[var(--ink-muted)]">
                          10-yr net wealth
                        </div>
                        <div className="font-extrabold text-[var(--status-feasible)]">
                          {pw.status === "no-plan"
                            ? "—"
                            : formatCompactCurrency(pw.tenYearNetWealth)}
                        </div>
                      </div>
                      <div>
                        <div className="font-sans text-[10px] text-[var(--ink-muted)]">
                          Sticker → Grants
                        </div>
                        <div className="text-[11px] text-[var(--ink-secondary)]">
                          {formatCompactCurrency(gem.stickerCoa)} ({grantPct}% off)
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-sans text-[10px] text-[var(--ink-muted)]">
                          Monthly / Payoff
                        </div>
                        <div className="text-[11px] text-[var(--ink-secondary)]">
                          {pw.status === "no-plan"
                            ? "—"
                            : pw.status === "no-loans"
                            ? "$0/mo"
                            : `${formatCurrency(pw.monthlyPayment)}/mo (${formatMonthsToYears(
                                pw.repaymentMonths
                              )})`}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={() => onPinGem(pw, `${gem.collegeName} (Discovered)`)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer ${
                        isPinned
                          ? "border-[var(--accent-signal)] bg-[var(--accent-soft)] text-[var(--accent-signal)]"
                          : "border-[var(--border-hairline)] bg-white hover:border-[var(--border-strong)] text-[var(--ink-primary)]"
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
                    <button
                      type="button"
                      onClick={() => onSwitchToCollege(gem.unitId, gem.collegeName)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[var(--ink-primary)] hover:bg-[#16365e] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Optimize
                    </button>
                    {pw.gradBuddyUrl && (
                      <a
                        href={pw.gradBuddyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-signal)] hover:underline"
                      >
                        Plan
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
