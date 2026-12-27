export interface AwardTrapFlag {
  id: string;
  severity: "high" | "medium";
  title: string;
  detail: string;
  dollarImpact: number;
}

export interface ParsedAwardLetter {
  tuition: number;
  roomAndBoard: number;
  otherExpenses: number;
  totalGrants: number;
  grantItems: Array<{ name: string; amount: number }>;
  disguisedLoansTotal: number;
  disguisedLoanItems: Array<{ name: string; amount: number }>;
  workStudyAmount: number;
  claimedNetPrice: number;
  trueNetPrice: number;
  traps: AwardTrapFlag[];
}

export const SAMPLE_AWARD_LETTER = `PURDUE UNIVERSITY — FINANCIAL AID OFFER (2026-2027 ACADEMIC YEAR)
Student: Out-of-State Undergraduate (Computer Science, On-Campus)

ESTIMATED COST OF ATTENDANCE
Tuition and Fees: $31,104
Housing and Food (On-Campus): $14,820
Books, Supplies & Personal Expenses: $3,650

FINANCIAL AID AWARD SUMMARY
Presidential Merit Scholarship (Grant): $5,000
Federal Direct Subsidized Loan: $3,500
Federal Direct Unsubsidized Loan: $2,000
Federal Parent PLUS Loan Option: $18,500
Federal Work-Study Eligibility: $3,000

Total Financial Aid Offered: $32,000
Estimated Remaining Out-of-Pocket Cost: $17,574`;

function extractAmountFromLine(line: string): number | null {
  const match = line.match(/\$\s*([\d,]+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const val = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(val) && val >= 0 ? Math.round(val) : null;
}

function cleanLabel(line: string): string {
  return line
    .replace(/\$\s*[\d,]+(?:\.\d{1,2})?/g, "")
    .replace(/[:\-–—\s]+$/g, "")
    .trim();
}

export function parseAwardLetterText(rawText: string): ParsedAwardLetter {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let tuition = 0;
  let roomAndBoard = 0;
  let otherExpenses = 0;
  let workStudyAmount = 0;
  const grantItems: Array<{ name: string; amount: number }> = [];
  const disguisedLoanItems: Array<{ name: string; amount: number }> = [];

  for (const line of lines) {
    const amount = extractAmountFromLine(line);
    if (amount === null || amount === 0) continue;
    const lower = line.toLowerCase();

    // Skip summary/total rows so we don't double-count
    if (
      lower.startsWith("total ") ||
      lower.includes("total financial aid") ||
      lower.includes("total cost") ||
      lower.includes("remaining") ||
      lower.includes("net price") ||
      lower.includes("out-of-pocket")
    ) {
      continue;
    }

    if (lower.includes("tuition") || (lower.includes("fees") && !lower.includes("loan"))) {
      tuition += amount;
      continue;
    }
    if (
      lower.includes("housing") ||
      lower.includes("room") ||
      lower.includes("board") ||
      lower.includes("meal") ||
      lower.includes("dorm")
    ) {
      roomAndBoard += amount;
      continue;
    }
    if (
      lower.includes("book") ||
      lower.includes("suppl") ||
      lower.includes("personal") ||
      lower.includes("transport") ||
      lower.includes("indirect") ||
      lower.includes("other expense")
    ) {
      otherExpenses += amount;
      continue;
    }
    if (lower.includes("work-study") || lower.includes("work study")) {
      workStudyAmount += amount;
      continue;
    }
    if (
      lower.includes("loan") ||
      lower.includes("parent plus") ||
      lower.includes("plus ") ||
      lower.includes("subsidized") ||
      lower.includes("unsubsidized")
    ) {
      disguisedLoanItems.push({
        name: cleanLabel(line) || "Student / Parent Loan",
        amount,
      });
      continue;
    }
    if (
      lower.includes("grant") ||
      lower.includes("scholarship") ||
      lower.includes("pell") ||
      lower.includes("waiver") ||
      lower.includes("award") ||
      lower.includes("fellowship")
    ) {
      grantItems.push({
        name: cleanLabel(line) || "Institutional Grant",
        amount,
      });
    }
  }

  const totalGrants = grantItems.reduce((sum, g) => sum + g.amount, 0);
  const disguisedLoansTotal = disguisedLoanItems.reduce((sum, d) => sum + d.amount, 0);
  const totalCoa = tuition + roomAndBoard + otherExpenses;

  const trueNetPrice = Math.max(0, totalCoa - totalGrants);
  const claimedNetPrice = Math.max(
    0,
    totalCoa - totalGrants - disguisedLoansTotal - workStudyAmount
  );

  const traps: AwardTrapFlag[] = [];

  if (disguisedLoansTotal > 0) {
    const hasParentPlus = disguisedLoanItems.some((d) =>
      d.name.toLowerCase().includes("plus")
    );
    traps.push({
      id: "disguised-loans",
      severity: "high",
      title: hasParentPlus
        ? "Loans & Parent PLUS disguised as financial aid"
        : "Student loans bundled as financial aid",
      detail: `This letter counts $${disguisedLoansTotal.toLocaleString()}/yr of debt (${disguisedLoanItems
        .map((d) => d.name)
        .join(", ")}) alongside free grants—hiding your true annual borrowing cost.`,
      dollarImpact: disguisedLoansTotal,
    });
  }

  if (workStudyAmount > 0) {
    traps.push({
      id: "work-study-upfront",
      severity: "medium",
      title: "Unearned work-study treated as upfront discount",
      detail: `$${workStudyAmount.toLocaleString()}/yr in Federal Work-Study is not deducted from your tuition bill—it must be earned paycheck-by-paycheck during the semester. Fulcrum models it honestly under work contribution.`,
      dollarImpact: workStudyAmount,
    });
  }

  if (tuition > 0 && otherExpenses === 0) {
    traps.push({
      id: "missing-indirect",
      severity: "medium",
      title: "Indirect costs omitted from Cost of Attendance",
      detail:
        "Books, travel, and personal living expenses were not listed. Typical annual indirect expenses add ~$3,200–$3,800/yr to real cash flow.",
      dollarImpact: 3400,
    });
  }

  return {
    tuition,
    roomAndBoard,
    otherExpenses,
    totalGrants,
    grantItems,
    disguisedLoansTotal,
    disguisedLoanItems,
    workStudyAmount,
    claimedNetPrice,
    trueNetPrice,
    traps,
  };
}
