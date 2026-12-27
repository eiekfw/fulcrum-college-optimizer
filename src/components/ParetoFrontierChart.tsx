"use client";

import React from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { PathwayId, PathwayStrategyResult } from "@/lib/gradbuddy-types";
import { formatCompactCurrency, formatCurrency, formatMonthsToYears } from "./formatters";

interface ParetoFrontierChartProps {
  pathways: PathwayStrategyResult[];
  selectedId: PathwayId;
  onSelect: (id: PathwayId) => void;
}

interface ChartPoint {
  id: PathwayId;
  name: string;
  shortLabel: string;
  years: number;
  totalRepaid: number;
  monthlyPayment: number;
  tenYearNetWealth: number;
  isPareto: boolean;
  isSelected: boolean;
  status: PathwayStrategyResult["status"];
}

export function ParetoFrontierChart({
  pathways,
  selectedId,
  onSelect,
}: ParetoFrontierChartProps) {
  const feasiblePoints: ChartPoint[] = pathways
    .filter((p) => p.status === "plan" || p.status === "no-loans")
    .map((p) => ({
      id: p.id,
      name: p.name,
      shortLabel: p.shortLabel,
      years: Number((p.repaymentMonths / 12).toFixed(2)),
      totalRepaid: p.totalRepaid,
      monthlyPayment: p.monthlyPayment,
      tenYearNetWealth: p.tenYearNetWealth,
      isPareto: p.isParetoOptimal,
      isSelected: p.id === selectedId,
      status: p.status,
    }));

  const infeasibleCount = pathways.filter((p) => p.status === "no-plan").length;

  const paretoPoints = feasiblePoints
    .filter((p) => p.isPareto)
    .sort((a, b) => a.years - b.years || a.totalRepaid - b.totalRepaid);

  const dominatedPoints = feasiblePoints
    .filter((p) => !p.isPareto)
    .sort((a, b) => a.years - b.years || a.totalRepaid - b.totalRepaid);

  // Also trace a faint frontier curve across all feasible sorted points so visual direction is immediate
  const allSortedForLine = [...feasiblePoints].sort(
    (a, b) => a.years - b.years || a.totalRepaid - b.totalRepaid
  );

  return (
    <section
      aria-labelledby="pareto-heading"
      className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl p-5 flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h3 id="pareto-heading" className="text-base font-bold text-[var(--ink-primary)]">
            Pareto payoff frontier
          </h3>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Closer to bottom-left means lower total repayment and faster debt freedom. Click any
            node to inspect its amortization and ROI curve.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium">
          <span className="inline-flex items-center gap-1.5 text-[var(--status-feasible)]">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--status-feasible)]" />
            Pareto optimal
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#64748B]" />
            Feasible
          </span>
        </div>
      </div>

      {feasiblePoints.length === 0 ? (
        <div className="h-64 rounded-lg border border-dashed border-[var(--status-infeasible-border)] bg-[var(--status-infeasible-bg)] flex flex-col items-center justify-center p-6 text-center">
          <p className="text-sm font-semibold text-[var(--status-infeasible)]">
            No feasible pathways on the current frontier
          </p>
          <p className="text-xs text-[var(--ink-secondary)] mt-1 max-w-sm">
            Use the Multi-Goal Break-Even Solver on the right or stack levers in the Knapsack
            Builder to uncover a feasible rescue.
          </p>
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 28, right: 32, bottom: 22, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                dataKey="years"
                name="Repayment years"
                unit=" yrs"
                domain={[0, (dataMax: number) => Math.max(2, Math.ceil(dataMax + 1))]}
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: "Years to debt-free after graduation",
                  position: "insideBottom",
                  offset: -10,
                  style: { fontSize: 11, fill: "#64748B" },
                }}
              />
              <YAxis
                type="number"
                dataKey="totalRepaid"
                name="Total repaid"
                domain={[
                  0,
                  (dataMax: number) => Math.max(10000, Math.ceil((dataMax * 1.24) / 5000) * 5000),
                ]}
                tickFormatter={(v) => formatCompactCurrency(Number(v))}
                tick={{ fontSize: 11, fill: "#475569" }}
                width={58}
              />
              <ZAxis type="number" dataKey="monthlyPayment" range={[95, 250]} />
              <Tooltip
                cursor={{ strokeDasharray: "3 3", stroke: "#94A3B8" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const pt = payload[0].payload as ChartPoint;
                  return (
                    <div className="bg-[var(--ink-primary)] text-white rounded-lg px-3 py-2 text-xs shadow-lg">
                      <div className="font-bold">{pt.name}</div>
                      <div className="mt-1 space-y-0.5 font-mono tabular-nums text-slate-200">
                        <div>Total repaid: {formatCurrency(pt.totalRepaid)}</div>
                        <div>Payoff time: {formatMonthsToYears(Math.round(pt.years * 12))}</div>
                        <div>Monthly start: {formatCurrency(pt.monthlyPayment)}/mo</div>
                        <div>10-yr net wealth: {formatCurrency(pt.tenYearNetWealth)}</div>
                      </div>
                      {pt.isPareto && (
                        <div className="mt-1 text-[10px] text-emerald-300 font-semibold">
                          Pareto optimal strategy
                        </div>
                      )}
                    </div>
                  );
                }}
              />

              {/* Subtle connecting trajectory line across sorted feasible strategies */}
              {allSortedForLine.length > 1 && (
                <Scatter
                  name="Frontier Guide"
                  data={allSortedForLine}
                  line={{ stroke: "#047857", strokeWidth: 2, strokeDasharray: "5 4" }}
                  lineType="joint"
                  shape={() => <g />}
                  legendType="none"
                  tooltipType="none"
                />
              )}

              <Scatter
                name="Feasible"
                data={dominatedPoints}
                fill="#64748B"
                onClick={(d) => {
                  if (d?.id) onSelect(d.id as PathwayId);
                }}
                shape={(props: unknown) => {
                  const p = props as { cx: number; cy: number; payload: ChartPoint };
                  const sel = p.payload.isSelected;
                  return (
                    <g style={{ cursor: "pointer" }}>
                      {sel && (
                        <circle
                          cx={p.cx}
                          cy={p.cy}
                          r={13}
                          fill="#1D4ED8"
                          fillOpacity={0.16}
                        />
                      )}
                      <circle
                        cx={p.cx}
                        cy={p.cy}
                        r={sel ? 9 : 6.5}
                        fill={sel ? "#1D4ED8" : "#64748B"}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                      <text
                        x={p.cx}
                        y={p.payload.id === "stacked_rescue" ? p.cy + 20 : p.cy - 12}
                        textAnchor="middle"
                        fontSize={10}
                        fontWeight={sel ? 700 : 500}
                        fill="#334155"
                      >
                        {p.payload.shortLabel}
                      </text>
                    </g>
                  );
                }}
              />
              <Scatter
                name="Pareto Optimal"
                data={paretoPoints}
                fill="#047857"
                onClick={(d) => {
                  if (d?.id) onSelect(d.id as PathwayId);
                }}
                shape={(props: unknown) => {
                  const p = props as { cx: number; cy: number; payload: ChartPoint };
                  const sel = p.payload.isSelected;
                  return (
                    <g style={{ cursor: "pointer" }}>
                      {sel && (
                        <circle
                          cx={p.cx}
                          cy={p.cy}
                          r={14}
                          fill="#1D4ED8"
                          fillOpacity={0.16}
                        />
                      )}
                      <circle
                        cx={p.cx}
                        cy={p.cy}
                        r={sel ? 9.5 : 7.5}
                        fill={sel ? "#1D4ED8" : "#047857"}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                      <text
                        x={p.cx}
                        y={p.payload.id === "stacked_rescue" ? p.cy + 21 : p.cy - 12}
                        textAnchor="middle"
                        fontSize={10.5}
                        fontWeight={700}
                        fill="#0C2340"
                      >
                        {p.payload.shortLabel}
                      </text>
                    </g>
                  );
                }}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}

      {infeasibleCount > 0 && (
        <p className="text-[11px] text-[var(--status-infeasible)] mt-2">
          {infeasibleCount} pathway{infeasibleCount > 1 ? "s" : ""} returned{" "}
          <span className="font-mono font-semibold">no-plan</span> (infeasible under practical
          living-wage limits) and {infeasibleCount > 1 ? "are" : "is"} excluded from the feasible
          frontier.
        </p>
      )}
    </section>
  );
}
