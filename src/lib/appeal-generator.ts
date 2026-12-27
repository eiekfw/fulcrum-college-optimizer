import type {
  BreakEvenResponse,
  OptimizeResponse,
  PathwayStrategyResult,
} from "./gradbuddy-types";

export function generateFinancialAidAppeal(params: {
  studentName?: string;
  data: OptimizeResponse;
  selectedPathway: PathwayStrategyResult;
  breakEven: BreakEvenResponse | null;
}): string {
  const { data, selectedPathway, breakEven } = params;
  const studentName = params.studentName?.trim() || "[Your Full Name]";
  const college = data.targetCollege.name;
  const baseline = data.pathways.find((p) => p.id === "baseline") ?? selectedPathway;
  const flagship = data.pathways.find((p) => p.id === "in_state_flagship");
  const awardDisguised = data.profile.awardOverride?.disguisedLoansTotal ?? 0;

  const targetGapPerYear =
    breakEven?.thresholdPerYear && breakEven.thresholdPerYear > 0
      ? breakEven.thresholdPerYear
      : baseline.privateLoanAmount > 0
      ? Math.round(baseline.privateLoanAmount / Math.max(1, baseline.graduationYears))
      : 4000;

  const totalGap = targetGapPerYear * Math.max(1, baseline.graduationYears);
  const firstYearCost =
    baseline.firstYearCostOfAttendance || baseline.collegeYears[0]?.cost || 0;
  const firstYearGrant = baseline.collegeYears[0]?.grants ?? baseline.estimatedGrantsPerYear;

  const lines: string[] = [
    `Subject: Financial Aid Reconsideration Request — ${studentName} (${data.profile.major})`,
    "",
    `Dear Office of Financial Aid at ${college},`,
    "",
    `Thank you for admitting me to ${college} to study ${data.profile.major}. ${college} remains my top choice, and I am eager to contribute to the campus community. Before making my final enrollment commitment, my family and I completed a full multi-year affordability and post-graduation repayment analysis using live federal cost and salary projections.`,
    "",
    `Current Aid & Affordability Gap`,
    `- Estimated First-Year Cost of Attendance: $${firstYearCost.toLocaleString()}`,
    `- Free Grants & Scholarships (excluding loans & unearned work-study): $${firstYearGrant.toLocaleString()}`,
  ];

  if (awardDisguised > 0) {
    lines.push(
      `- Loans Included in Offer Letter Summary: $${awardDisguised.toLocaleString()}/year in Federal/Parent PLUS borrowing (which must be repaid with interest rather than reducing tuition).`
    );
  }

  lines.push(
    baseline.status === "no-plan"
      ? `- Affordability Status: Under the current grant package, projected borrowing exceeds sustainable post-graduation repayment guidelines for a ${data.profile.major} graduate ($${baseline.startingIncome.toLocaleString()} projected Year-1 salary in ${baseline.paymentLimit?.living_metro ?? "the local metro"}).`
      : `- Projected Total Borrowing: $${baseline.totalBorrowed.toLocaleString()} (including $${baseline.privateLoanAmount.toLocaleString()} in higher-interest private loans, totaling $${baseline.totalRepaid.toLocaleString()} repaid over ${(baseline.repaymentMonths / 12).toFixed(1)} years).`
  );

  if (flagship && (flagship.status === "plan" || flagship.status === "no-loans")) {
    lines.push(
      `- Comparable In-State Alternative (${flagship.collegeName}): Projected total repayment of $${flagship.totalRepaid.toLocaleString()} ($${flagship.monthlyPayment.toLocaleString()}/month).`
    );
  }

  lines.push(
    "",
    `Specific Request`,
    `To attend ${college} responsibly—${
      breakEven?.mode === "feasibility"
        ? "turning an infeasible repayment burden into a sustainable repayment plan"
        : breakEven?.mode === "monthly_cap" && breakEven.targetMonthlyCap
        ? `keeping projected monthly loan payments at or below $${breakEven.targetMonthlyCap.toLocaleString()}/month`
        : "eliminating the need for high-interest private student loans"
    }—our optimization model shows that an additional $${targetGapPerYear.toLocaleString()} per year ($${totalGap.toLocaleString()} over ${baseline.graduationYears} years) in institutional grant aid would close the gap.`,
    "",
    `On my side, I am actively committing to personal cost-reduction steps (including part-time campus employment, outside scholarship applications, and accelerated degree planning) to share the responsibility.`,
    "",
    `Would your office be willing to review my financial aid award for any additional institutional grants, departmental scholarships, or work-study eligibility? I would be glad to provide updated household income documentation or discuss our modeling further.`,
    "",
    `Thank you for your time and consideration.`,
    "",
    `Sincerely,`,
    studentName,
    `Intended Major: ${data.profile.major}`,
    `Home State: ${data.profile.homeState.toUpperCase()}`,
    ...(baseline.gradBuddyUrl
      ? ["", `Verified GradBuddy Repayment Model: ${baseline.gradBuddyUrl}`]
      : [])
  );

  return lines.join("\n");
}
