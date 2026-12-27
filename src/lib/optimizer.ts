import {
  getAllColleges,
  getCollegeDetail,
  solveGradBuddyPlan,
} from "./gradbuddy-client";
import type {
  AmortizationPoint,
  BreakEvenGoal,
  BreakEvenProbe,
  BreakEvenResponse,
  CollegeSummary,
  DiscoveredGemItem,
  DiscoverResponse,
  HousingOption,
  KnapsackRequest,
  KnapsackResponse,
  NetWealthPoint,
  OptimizeResponse,
  PathwayId,
  PathwayStrategyResult,
  PlanAnswer,
  PlanPersonInput,
  PreexistingDebtItem,
  ScholarshipItem,
  StressTestRequest,
  StressTestResponse,
  StudentProfileInput,
} from "./gradbuddy-types";

const STATE_FLAGSHIP_IDS: Record<string, string> = {
  AL: "100751",
  AZ: "104179",
  AR: "106397",
  CA: "110662", // UCLA
  CO: "126614", // CU Boulder
  CT: "129020", // UConn
  DE: "130943",
  FL: "134130", // UF
  GA: "139959", // UGA
  IA: "153658",
  IL: "145637", // UIUC
  IN: "151351", // IU Bloomington
  KS: "155317",
  KY: "157085",
  LA: "159391",
  MA: "166629", // UMass Amherst
  MD: "163286", // UMD College Park
  MI: "170976", // UMich Ann Arbor
  MN: "174066", // UMN Twin Cities
  MO: "178396",
  NC: "199120", // UNC Chapel Hill
  NJ: "186380", // Rutgers
  NY: "196097", // Stony Brook
  OH: "204796", // Ohio State
  OR: "209551",
  PA: "214777", // Penn State
  SC: "218663",
  TN: "221759",
  TX: "228778", // UT Austin
  UT: "230764",
  VA: "234076", // UVA
  WA: "236948", // UW Seattle
  WI: "240444", // UW Madison
};

function sumLoanBuckets(answer: PlanAnswer): {
  privateLoanAmount: number;
  federalLoanAmount: number;
} {
  const loans = answer.headline?.breakdown?.loans ?? [];
  let privateLoanAmount = 0;
  let federalLoanAmount = 0;
  for (const item of loans) {
    const k = `${item.key} ${item.name}`.toLowerCase();
    if (k.includes("federal") || k.includes("direct ") || k.includes("parent plus")) {
      federalLoanAmount += item.borrowed;
    } else {
      privateLoanAmount += item.borrowed;
    }
  }
  return {
    privateLoanAmount: Math.round(privateLoanAmount),
    federalLoanAmount: Math.round(federalLoanAmount),
  };
}

function sumMonthlyBalances(balancesMap: Record<string, number[]> | undefined): number[] {
  if (!balancesMap) return [];
  const arrays = Object.values(balancesMap);
  if (arrays.length === 0) return [];
  const maxLen = Math.max(...arrays.map((a) => a.length));
  const totals = new Array<number>(maxLen).fill(0);
  for (const arr of arrays) {
    for (let i = 0; i < arr.length; i++) {
      totals[i] += arr[i] ?? 0;
    }
  }
  return totals;
}

function buildAmortizationSeries(answer: PlanAnswer): AmortizationPoint[] {
  if (answer.explanation.kind === "no-plan" || answer.explanation.kind === "no-loans") {
    return [];
  }
  const recTotals = sumMonthlyBalances(answer.result?.monthly_balances);
  const minTotals = sumMonthlyBalances(answer.minimum?.monthly_balances);
  const recPayments = answer.result?.total_monthly_payments ?? [];
  const maxMonths = Math.max(recTotals.length, minTotals.length);
  if (maxMonths === 0) return [];

  const step = maxMonths > 180 ? 12 : maxMonths > 96 ? 6 : maxMonths > 48 ? 3 : 2;
  const points: AmortizationPoint[] = [];

  for (let m = 0; m < maxMonths; m += step) {
    points.push({
      month: m,
      yearLabel: m === 0 ? "Grad" : `Yr ${(m / 12).toFixed(1)}`,
      recommendedBalance: Math.round(recTotals[m] ?? 0),
      minimumBalance: Math.round(minTotals[m] ?? 0),
      monthlyPayment: Math.round(recPayments[m] ?? 0),
    });
  }

  const lastIdx = maxMonths - 1;
  if (points[points.length - 1]?.month !== lastIdx) {
    points.push({
      month: lastIdx,
      yearLabel: `Yr ${(lastIdx / 12).toFixed(1)}`,
      recommendedBalance: Math.round(recTotals[lastIdx] ?? 0),
      minimumBalance: Math.round(minTotals[lastIdx] ?? 0),
      monthlyPayment: Math.round(recPayments[Math.max(0, lastIdx - 1)] ?? 0),
    });
  }

  return points;
}

function buildNetWealthCurve(answer: PlanAnswer): {
  tenYearNetWealth: number;
  curve: NetWealthPoint[];
} {
  if (answer.explanation.kind === "no-plan") {
    return { tenYearNetWealth: 0, curve: [] };
  }
  const startSalary = answer.person.starting_income ?? 0;
  const growth =
    typeof answer.person.income_appreciation === "number"
      ? answer.person.income_appreciation
      : 0.03;
  const monthlyPayments = answer.result?.total_monthly_payments ?? [];

  let cumEarnings = 0;
  let cumPaid = 0;
  const curve: NetWealthPoint[] = [
    {
      year: 0,
      yearLabel: "Grad",
      cumulativeEarnings: 0,
      cumulativeLoanPaid: 0,
      netWealthAfterLoans: 0,
    },
  ];

  // Track 10-year cumulative gross earnings minus real monthly loan payments
  // Bonus early-entry year if graduating in 3 years instead of 4 is noted in UI; curve tracks post-grad years 1..10 cleanly
  for (let yr = 1; yr <= 10; yr++) {
    const annualSalary = startSalary * Math.pow(1 + growth, yr - 1);
    cumEarnings += annualSalary;

    const startM = (yr - 1) * 12;
    const endM = yr * 12;
    for (let m = startM; m < endM; m++) {
      cumPaid += monthlyPayments[m] ?? 0;
    }

    curve.push({
      year: yr,
      yearLabel: `Yr ${yr}`,
      cumulativeEarnings: Math.round(cumEarnings),
      cumulativeLoanPaid: Math.round(cumPaid),
      netWealthAfterLoans: Math.round(cumEarnings - cumPaid),
    });
  }

  return {
    tenYearNetWealth: curve[curve.length - 1]?.netWealthAfterLoans ?? 0,
    curve,
  };
}

function extractDebtFreeYear(answer: PlanAnswer): number | null {
  if (answer.explanation.kind === "no-plan") return null;
  if (answer.explanation.kind === "no-loans") {
    return 2027 + (answer.person.graduation_time || 4);
  }
  const match = answer.explanation.title.match(/by\s+(\d{4})/i);
  if (match) return Number(match[1]);
  const years =
    (answer.person.graduation_time || 4) +
    Math.ceil((answer.headline.repayment_months || 0) / 12);
  return 2027 + years;
}

function getEstimatedGrantRow(answer: PlanAnswer): ScholarshipItem | null {
  const rows = answer.person?.scholarships ?? [];
  const est = rows.find((s) =>
    s.name.toLowerCase().includes("estimated financial aid")
  );
  if (est) return est;
  if (answer.defaults?.aid?.grants && answer.defaults.aid.grants > 0) {
    return {
      name: "Estimated Financial Aid & Scholarships",
      amount: Math.round(answer.defaults.aid.grants),
      is_recurring: true,
    };
  }
  return null;
}

function buildScholarshipsList(params: {
  awardGrantsTotal?: number | null;
  nativeGrantRow?: ScholarshipItem | null;
  outsideAmount: number;
  outsideLabel?: string;
}): ScholarshipItem[] | undefined {
  const { awardGrantsTotal, nativeGrantRow, outsideAmount } = params;
  const label = params.outsideLabel ?? "Outside Scholarships";

  // If user is in Award Letter mode, always override native estimate with exact Award Letter grants
  if (awardGrantsTotal !== undefined && awardGrantsTotal !== null) {
    const list: ScholarshipItem[] = [];
    if (awardGrantsTotal > 0) {
      list.push({
        name: "Award Letter Grants & Scholarships",
        amount: Math.round(awardGrantsTotal),
        is_recurring: true,
      });
    }
    if (outsideAmount > 0) {
      list.push({
        name: label,
        amount: Math.round(outsideAmount),
        is_recurring: true,
      });
    }
    return list;
  }

  // Estimate mode: only pass scholarships when adding outside scholarships (preserving native row)
  if (outsideAmount <= 0) return undefined;
  const list: ScholarshipItem[] = [];
  if (nativeGrantRow && nativeGrantRow.amount > 0) {
    list.push({
      name: nativeGrantRow.name,
      amount: nativeGrantRow.amount,
      is_recurring: nativeGrantRow.is_recurring,
    });
  }
  list.push({
    name: label,
    amount: Math.round(outsideAmount),
    is_recurring: true,
  });
  return list;
}

function applyAwardOverrideFields(
  req: PlanPersonInput,
  profile: StudentProfileInput
): PlanPersonInput {
  if (profile.inputMode !== "award_letter" || !profile.awardOverride) {
    return req;
  }
  const ov = profile.awardOverride;
  return {
    ...req,
    ...(ov.tuition > 0 ? { tuition: Math.round(ov.tuition) } : {}),
    ...(ov.roomAndBoard > 0 ? { room_and_board: Math.round(ov.roomAndBoard) } : {}),
    ...(ov.otherExpenses > 0 ? { other_expenses: Math.round(ov.otherExpenses) } : {}),
    scholarships: buildScholarshipsList({
      awardGrantsTotal: ov.grantsTotal,
      outsideAmount: profile.outsideScholarship,
    }),
  };
}

function answerToPathway(
  meta: {
    id: PathwayId;
    name: string;
    shortLabel: string;
    leverDescription: string;
    transferSchoolName?: string;
    requestSnapshot: PlanPersonInput;
  },
  answer: PlanAnswer
): PathwayStrategyResult {
  const kind = answer.explanation.kind;
  const { privateLoanAmount, federalLoanAmount } = sumLoanBuckets(answer);
  const totalBorrowed = Math.round(
    answer.headline.total_borrowed ?? answer.result.total_borrowed ?? 0
  );
  const totalRepaid =
    kind === "no-plan"
      ? 0
      : Math.round(answer.headline.breakdown?.repaid ?? answer.result.total_cost ?? 0);
  const minimumTotalRepaid =
    kind === "no-plan" ? 0 : Math.round(answer.minimum?.total_cost ?? totalRepaid);
  const interestSavedVsMinimum =
    kind === "plan" && minimumTotalRepaid > totalRepaid
      ? Math.round(minimumTotalRepaid - totalRepaid)
      : 0;

  const { tenYearNetWealth, curve } = buildNetWealthCurve(answer);

  const payers = answer.headline.payers;
  const parentPlusSummary =
    payers &&
    (typeof payers.parent_first_payment === "number" ||
      typeof payers.student_first_payment === "number")
      ? {
          studentFirstMonthly: Math.round(payers.student_first_payment ?? 0),
          parentFirstMonthly: Math.round(payers.parent_first_payment ?? 0),
        }
      : null;

  const totalGrantFromPerson = (answer.person.scholarships ?? []).reduce(
    (s, r) => s + (r.is_recurring ? r.amount : r.amount / Math.max(1, answer.person.graduation_time || 4)),
    0
  );

  return {
    id: meta.id,
    name: meta.name,
    shortLabel: meta.shortLabel,
    leverDescription: meta.leverDescription,
    status: kind,
    isParetoOptimal: false,
    collegeName: answer.context.college_name,
    collegeId: answer.context.college_id,
    transferSchoolName: meta.transferSchoolName,
    housing: answer.context.housing,
    graduationYears: answer.person.graduation_time,
    startingIncome: Math.round(answer.person.starting_income ?? 0),
    totalBorrowed,
    privateLoanAmount,
    federalLoanAmount,
    totalRepaid,
    minimumTotalRepaid,
    lowestFixedTotalRepaid: answer.lowest_fixed_payment?.result?.total_cost
      ? Math.round(answer.lowest_fixed_payment.result.total_cost)
      : null,
    interestBeforeGrad: Math.round(answer.headline.breakdown?.interest_before_grad ?? 0),
    interestAfterGrad: Math.round(answer.headline.breakdown?.interest_after_grad ?? 0),
    interestSavedVsMinimum,
    monthlyPayment: Math.round(answer.headline.monthly_payment ?? 0),
    lowestFixedMonthly: answer.lowest_fixed_payment?.monthly_payment ?? null,
    repaymentMonths:
      kind === "no-loans" ? 0 : Math.round(answer.headline.repayment_months ?? 0),
    debtFreeYear: extractDebtFreeYear(answer),
    incomeSharePct: Number((answer.headline.income_share_pct ?? 0).toFixed(1)),
    savedTotalVsBaseline: null,
    savedMonthsVsBaseline: null,
    tenYearNetWealth,
    netWealthCurve: curve,
    freeTuitionProgram: Boolean(answer.defaults?.aid?.free_tuition),
    parentPlusSummary,
    paymentLimit: answer.payment_limit,
    explanation: answer.explanation,
    collegeYears: answer.headline.breakdown?.college_years ?? [],
    loans: answer.headline.breakdown?.loans ?? [],
    amortization: buildAmortizationSeries(answer),
    gradBuddyUrl: answer.link?.url ?? null,
    firstYearCostOfAttendance: Math.round(
      answer.defaults?.costs?.total ??
        answer.headline.breakdown?.college_years?.[0]?.cost ??
        (answer.person.tuition ?? 0) +
          (answer.person.room_and_board ?? 0) +
          (answer.person.other_expenses ?? 0)
    ),
    estimatedGrantsPerYear: Math.round(
      totalGrantFromPerson ||
        answer.defaults?.aid?.grants ||
        getEstimatedGrantRow(answer)?.amount ||
        0
    ),
    requestSnapshot: meta.requestSnapshot,
  };
}

function findCommunityCollegeInState(
  colleges: CollegeSummary[],
  homeState: string,
  excludeUnitId: string
): CollegeSummary | null {
  const candidates = colleges.filter(
    (c) =>
      c.state === homeState &&
      c.sector === "public" &&
      c.unit_id !== excludeUnitId &&
      c.degrees.includes("associates") &&
      !c.degrees.includes("masters")
  );

  const scored = candidates.map((c) => {
    const n = c.name.toLowerCase();
    let score = 0;
    if (n.includes("community college")) score += 50;
    if (n.includes("city college") || n.includes("county college")) score += 35;
    if (!c.degrees.includes("bachelors")) score += 20;
    if (n.includes("online") || n.includes("district office")) score -= 40;
    return { c, score };
  });

  scored.sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name));
  return scored[0]?.c ?? null;
}

function findPublicFlagshipInState(
  colleges: CollegeSummary[],
  homeState: string,
  excludeUnitId: string
): CollegeSummary | null {
  const preferredId = STATE_FLAGSHIP_IDS[homeState];
  if (preferredId && preferredId !== excludeUnitId) {
    const found = colleges.find(
      (c) => c.unit_id === preferredId && c.degrees.includes("bachelors")
    );
    if (found) return found;
  }

  const candidates = colleges.filter(
    (c) =>
      c.state === homeState &&
      c.sector === "public" &&
      c.unit_id !== excludeUnitId &&
      c.degrees.includes("bachelors")
  );

  const scored = candidates.map((c) => {
    const n = c.name.toLowerCase();
    let score = 0;
    if (n.startsWith("university of ")) score += 45;
    if (n.includes("state university")) score += 40;
    if (n.includes("main campus") || n.includes("flagship")) score += 20;
    if (c.degrees.includes("masters")) score += 15;
    if (n.includes("online") || n.includes("global") || n.includes("health")) score -= 35;
    return { c, score };
  });

  scored.sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name));
  return scored[0]?.c ?? null;
}

function chooseAlternateHousing(
  current: HousingOption,
  housings: Array<{ value: HousingOption; offered: boolean }>,
  sameState: boolean
): { housing: HousingOption; label: string; description: string } {
  const offeredSet = new Set(housings.filter((h) => h.offered).map((h) => h.value));

  if (current === "on_campus") {
    if (sameState && offeredSet.has("off_campus_with_family")) {
      return {
        housing: "off_campus_with_family",
        label: "Commute From Home",
        description: "Switch from campus dorms to living with family while studying locally.",
      };
    }
    if (offeredSet.has("off_campus_not_with_family")) {
      return {
        housing: "off_campus_not_with_family",
        label: "Off-Campus Shared Housing",
        description:
          "Move out of university dorms into shared off-campus housing priced for this metro.",
      };
    }
    return {
      housing: "off_campus_with_family",
      label: "Family / Commuter Housing",
      description: "Eliminate campus room-and-board by commuting from family housing.",
    };
  }

  if (current === "off_campus_not_with_family") {
    if (offeredSet.has("off_campus_with_family")) {
      return {
        housing: "off_campus_with_family",
        label: "Commute From Home",
        description: "Live with family instead of renting an off-campus apartment.",
      };
    }
    return {
      housing: "on_campus",
      label: "On-Campus Dorm Plan",
      description: "Compare university on-campus housing against local apartment rental rates.",
    };
  }

  return {
    housing: offeredSet.has("off_campus_not_with_family")
      ? "off_campus_not_with_family"
      : "on_campus",
    label: "Independent Housing",
    description: "Compare independent housing costs against living with family.",
  };
}

function computeParetoFlags(pathways: PathwayStrategyResult[]): void {
  const feasible = pathways.filter((p) => p.status === "plan" || p.status === "no-loans");
  for (const candidate of feasible) {
    const dominated = feasible.some(
      (other) =>
        other.id !== candidate.id &&
        other.totalRepaid <= candidate.totalRepaid &&
        other.repaymentMonths <= candidate.repaymentMonths &&
        (other.totalRepaid < candidate.totalRepaid ||
          other.repaymentMonths < candidate.repaymentMonths)
    );
    candidate.isParetoOptimal = !dominated;
  }
}

async function solveCommunityCollegeDebt(
  cc: CollegeSummary,
  profile: StudentProfileInput,
  workOverride: number,
  trackSolve: (person: PlanPersonInput) => Promise<PlanAnswer>
): Promise<{ ccBorrowed: number; carriedDebt: PreexistingDebtItem[] }> {
  const ccReq: PlanPersonInput = {
    college: cc.unit_id,
    major: profile.major,
    state: profile.homeState.toUpperCase(),
    degree_type: "associates",
    housing: "off_campus_with_family",
    family_income: profile.familyIncome,
    graduation_time: 2,
    parent_contribution: profile.parentContribution,
    student_employment_contribution: workOverride,
  };

  let ccBorrowed = 0;
  try {
    const ccAns = await trackSolve(ccReq);
    ccBorrowed = Math.round(
      ccAns.headline.total_borrowed ?? ccAns.result.total_borrowed ?? 0
    );
  } catch {
    const fallbackCc = await trackSolve({
      ...ccReq,
      major: "Liberal Arts and Sciences, General Studies and Humanities",
    });
    ccBorrowed = Math.round(
      fallbackCc.headline.total_borrowed ?? fallbackCc.result.total_borrowed ?? 0
    );
  }

  const carriedDebt: PreexistingDebtItem[] =
    ccBorrowed > 0
      ? [
          {
            provider_name: `${cc.short_name || cc.name} Transfer Balance`,
            balance: ccBorrowed,
            rate: 0.0652,
            term_years: 10,
            payment_status: "no_payments",
            accrues_interest_if_no_payments: true,
            loan_type: "student",
          },
        ]
      : [];

  return { ccBorrowed, carriedDebt };
}

export async function runMultiPathwayOptimization(
  profile: StudentProfileInput
): Promise<OptimizeResponse> {
  const startedAt = Date.now();
  let cacheHits = 0;
  let liveCalls = 0;

  const trackSolve = async (person: PlanPersonInput) => {
    const res = await solveGradBuddyPlan({
      person,
      fill_defaults: true,
      limit_payments_practical: true,
    });
    if (res.fromCache) cacheHits++;
    else liveCalls++;
    return res.answer;
  };

  const [detail, allColleges] = await Promise.all([
    getCollegeDetail(profile.collegeId),
    getAllColleges(),
  ]);

  const degreeType = detail.degrees.includes(profile.degreeType)
    ? profile.degreeType
    : detail.degrees[0] ?? "bachelors";

  const isAwardMode = profile.inputMode === "award_letter" && Boolean(profile.awardOverride);

  const existingDebtItems: PreexistingDebtItem[] =
    profile.existingDebtBalance && profile.existingDebtBalance > 0
      ? [
          {
            provider_name: "Existing Student Loans",
            balance: Math.round(profile.existingDebtBalance),
            rate: 0.0652,
            term_years: 10,
            payment_status: "no_payments",
            accrues_interest_if_no_payments: true,
            loan_type: "student",
          },
        ]
      : [];

  const baseRequestRaw: PlanPersonInput = applyAwardOverrideFields(
    {
      college: detail.unit_id,
      major: profile.major,
      state: profile.homeState.toUpperCase(),
      degree_type: degreeType,
      housing: profile.housing,
      family_income: profile.familyIncome,
      parent_contribution: profile.parentContribution,
      student_employment_contribution: profile.workContribution,
      ...(profile.yearsRemaining && profile.yearsRemaining >= 1 && profile.yearsRemaining <= 6
        ? { graduation_time: Math.round(profile.yearsRemaining) }
        : {}),
      ...(existingDebtItems.length > 0 ? { preexisting_debt: existingDebtItems } : {}),
    },
    profile
  );

  let baselineAnswer = await trackSolve(baseRequestRaw);
  const nativeGrantRow = isAwardMode ? null : getEstimatedGrantRow(baselineAnswer);
  let baselineFinalRequest = baseRequestRaw;

  if (!isAwardMode && profile.outsideScholarship > 0) {
    baselineFinalRequest = {
      ...baseRequestRaw,
      scholarships: buildScholarshipsList({
        nativeGrantRow,
        outsideAmount: profile.outsideScholarship,
      }),
    };
    baselineAnswer = await trackSolve(baselineFinalRequest);
  }

  const baselinePathway = answerToPathway(
    {
      id: "baseline",
      name: isAwardMode ? "Award Letter Baseline" : "Baseline Plan",
      shortLabel: "Baseline",
      leverDescription: isAwardMode
        ? `Exact audited ${baselineAnswer.person.graduation_time}-year offer (true free grants only; disguised loans stripped).`
        : `Standard ${baselineAnswer.person.graduation_time}-year track with your current housing and contributions.`,
      requestSnapshot: baselineFinalRequest,
    },
    baselineAnswer
  );

  const sameState = detail.state === profile.homeState.toUpperCase();
  const altHousing = chooseAlternateHousing(profile.housing, detail.housings, sameState);
  const addedWorkPerYear = 4500;
  const isBachelors = degreeType === "bachelors";
  const communityCollege = isBachelors
    ? findCommunityCollegeInState(allColleges, profile.homeState.toUpperCase(), detail.unit_id)
    : null;
  const publicFlagship = isBachelors
    ? findPublicFlagshipInState(allColleges, profile.homeState.toUpperCase(), detail.unit_id)
    : null;

  const extraTasks: Array<Promise<PathwayStrategyResult | null>> = [];

  // Lever 2: Housing Arbitrage (in award mode drop fixed room_and_board override so GradBuddy prices the alt housing)
  extraTasks.push(
    (async (): Promise<PathwayStrategyResult> => {
      const req: PlanPersonInput = {
        ...baselineFinalRequest,
        housing: altHousing.housing,
      };
      if (isAwardMode) {
        delete req.room_and_board;
      }
      try {
        const ans = await trackSolve(req);
        return answerToPathway(
          {
            id: "housing",
            name: altHousing.label,
            shortLabel: "Housing",
            leverDescription: altHousing.description,
            requestSnapshot: req,
          },
          ans
        );
      } catch (err) {
        return {
          ...baselinePathway,
          id: "housing",
          name: altHousing.label,
          shortLabel: "Housing",
          leverDescription: altHousing.description,
          status: "error",
          errorMessage: err instanceof Error ? err.message : "Housing scenario unavailable",
        };
      }
    })()
  );

  // Lever 3: 3-Year Fast-Track
  const fastYears = Math.max(1, (baselineAnswer.person.graduation_time || 4) - 1);
  extraTasks.push(
    (async (): Promise<PathwayStrategyResult> => {
      const req: PlanPersonInput = {
        ...baselineFinalRequest,
        graduation_time: fastYears,
      };
      try {
        const ans = await trackSolve(req);
        return answerToPathway(
          {
            id: "fast_track",
            name: `${fastYears}-Year Fast-Track`,
            shortLabel: `${fastYears}-Yr Fast`,
            leverDescription: `Graduate in ${fastYears} years via AP, dual-enrollment, or summer credits—cutting a full year of tuition and entering the workforce earlier.`,
            requestSnapshot: req,
          },
          ans
        );
      } catch (err) {
        return {
          ...baselinePathway,
          id: "fast_track",
          name: `${fastYears}-Year Fast-Track`,
          shortLabel: `${fastYears}-Yr Fast`,
          leverDescription: `Graduate in ${fastYears} years to eliminate a full year of cost.`,
          status: "error",
          errorMessage: err instanceof Error ? err.message : "Fast-track scenario unavailable",
        };
      }
    })()
  );

  // Lever 4: Strategic Campus Work (+$4,500/yr)
  extraTasks.push(
    (async (): Promise<PathwayStrategyResult> => {
      const newWork = profile.workContribution + addedWorkPerYear;
      const req: PlanPersonInput = {
        ...baselineFinalRequest,
        student_employment_contribution: newWork,
      };
      try {
        const ans = await trackSolve(req);
        const pw = answerToPathway(
          {
            id: "work_study",
            name: "Strategic Work-Study",
            shortLabel: "Work-Study",
            leverDescription: `Add $${addedWorkPerYear.toLocaleString()}/yr from part-time campus work (~10 hrs/wk) and summer internships.`,
            requestSnapshot: req,
          },
          ans
        );
        if (
          baselinePathway.status === "plan" &&
          (pw.status === "plan" || pw.status === "no-loans")
        ) {
          const totalAddedEarned = addedWorkPerYear * pw.graduationYears;
          const totalRepaidSaved = baselinePathway.totalRepaid - pw.totalRepaid;
          if (totalAddedEarned > 0 && totalRepaidSaved > 0) {
            pw.workLeverageMultiplier = Number((totalRepaidSaved / totalAddedEarned).toFixed(2));
          }
        }
        return pw;
      } catch (err) {
        return {
          ...baselinePathway,
          id: "work_study",
          name: "Strategic Work-Study",
          shortLabel: "Work-Study",
          leverDescription: `Add $${addedWorkPerYear.toLocaleString()}/yr via part-time work and summer earnings.`,
          status: "error",
          errorMessage: err instanceof Error ? err.message : "Work-study scenario unavailable",
        };
      }
    })()
  );

  // Lever 5 & 7: 2+2 Community College Transfer AND Stacked Dream-School Knapsack (2+2 + Work-Study!)
  if (communityCollege) {
    extraTasks.push(
      (async (): Promise<PathwayStrategyResult> => {
        try {
          const { ccBorrowed, carriedDebt } = await solveCommunityCollegeDebt(
            communityCollege,
            profile,
            profile.workContribution,
            trackSolve
          );
          const transferReq: PlanPersonInput = {
            ...baselineFinalRequest,
            graduation_time: 2,
            preexisting_debt: carriedDebt,
          };
          const finishAns = await trackSolve(transferReq);
          const pw = answerToPathway(
            {
              id: "transfer_2_2",
              name: "2+2 Community College Transfer",
              shortLabel: "2+2 Transfer",
              leverDescription: `Complete lower-division credits at ${communityCollege.name} (${
                ccBorrowed > 0 ? `$${ccBorrowed.toLocaleString()} carried` : "$0 borrowed"
              }), then transfer for final 2 years at ${detail.short_name || detail.name}.`,
              transferSchoolName: communityCollege.name,
              requestSnapshot: transferReq,
            },
            finishAns
          );
          pw.graduationYears = 4;
          return pw;
        } catch (err) {
          return {
            ...baselinePathway,
            id: "transfer_2_2",
            name: "2+2 Community College Transfer",
            shortLabel: "2+2 Transfer",
            leverDescription: `Start at ${communityCollege.name} for 2 years, then transfer to ${detail.short_name || detail.name}.`,
            status: "error",
            errorMessage: err instanceof Error ? err.message : "Transfer pathway unavailable",
          };
        }
      })()
    );

    // Lever 7: Stacked Dream-School Knapsack (2+2 Transfer + Strategic Work-Study)
    extraTasks.push(
      (async (): Promise<PathwayStrategyResult> => {
        try {
          const stackedWork = profile.workContribution + addedWorkPerYear;
          const { ccBorrowed, carriedDebt } = await solveCommunityCollegeDebt(
            communityCollege,
            profile,
            stackedWork,
            trackSolve
          );
          const stackedReq: PlanPersonInput = {
            ...baselineFinalRequest,
            graduation_time: 2,
            student_employment_contribution: stackedWork,
            preexisting_debt: carriedDebt,
          };
          const finishAns = await trackSolve(stackedReq);
          const pw = answerToPathway(
            {
              id: "stacked_rescue",
              name: "Dream-School Stacked Knapsack",
              shortLabel: "Stacked Dream",
              leverDescription: `Stack 2+2 Transfer (${communityCollege.short_name || communityCollege.name}, ${
                ccBorrowed > 0 ? `$${ccBorrowed.toLocaleString()} carried` : "$0 carried"
              }) + $${addedWorkPerYear.toLocaleString()}/yr Work-Study to graduate from ${detail.short_name || detail.name} with dramatically lower debt.`,
              transferSchoolName: communityCollege.name,
              requestSnapshot: stackedReq,
            },
            finishAns
          );
          pw.graduationYears = 4;
          return pw;
        } catch (err) {
          return {
            ...baselinePathway,
            id: "stacked_rescue",
            name: "Dream-School Stacked Knapsack",
            shortLabel: "Stacked Dream",
            leverDescription: `Combine 2+2 Transfer + Work-Study at ${detail.short_name || detail.name}.`,
            status: "error",
            errorMessage: err instanceof Error ? err.message : "Stacked knapsack unavailable",
          };
        }
      })()
    );
  } else {
    // Non-bachelor's or no CC: stack Fast-Track + Work-Study
    extraTasks.push(
      (async (): Promise<PathwayStrategyResult> => {
        const stackedReq: PlanPersonInput = {
          ...baselineFinalRequest,
          graduation_time: fastYears,
          student_employment_contribution: profile.workContribution + addedWorkPerYear,
        };
        try {
          const ans = await trackSolve(stackedReq);
          return answerToPathway(
            {
              id: "stacked_rescue",
              name: "Dream-School Stacked Knapsack",
              shortLabel: "Stacked Dream",
              leverDescription: `Stack ${fastYears}-Year Fast-Track + $${addedWorkPerYear.toLocaleString()}/yr Work-Study at ${detail.short_name || detail.name}.`,
              requestSnapshot: stackedReq,
            },
            ans
          );
        } catch (err) {
          return {
            ...baselinePathway,
            id: "stacked_rescue",
            name: "Dream-School Stacked Knapsack",
            shortLabel: "Stacked Dream",
            leverDescription: `Stack Fast-Track + Work-Study.`,
            status: "error",
            errorMessage: err instanceof Error ? err.message : "Stacked knapsack unavailable",
          };
        }
      })()
    );
  }

  // Lever 6: In-State Public Flagship Benchmark
  if (publicFlagship) {
    extraTasks.push(
      (async (): Promise<PathwayStrategyResult> => {
        const flagshipReq: PlanPersonInput = {
          college: publicFlagship.unit_id,
          major: profile.major,
          state: profile.homeState.toUpperCase(),
          degree_type: "bachelors",
          housing: publicFlagship.default_housing,
          family_income: profile.familyIncome,
          parent_contribution: profile.parentContribution,
          student_employment_contribution: profile.workContribution,
        };
        try {
          const ans = await trackSolve(flagshipReq);
          return answerToPathway(
            {
              id: "in_state_flagship",
              name: `In-State Benchmark (${publicFlagship.short_name || publicFlagship.name})`,
              shortLabel: "In-State Public",
              leverDescription: `Compare your target university against an in-state public flagship in ${profile.homeState.toUpperCase()} for the exact same major.`,
              requestSnapshot: flagshipReq,
            },
            ans
          );
        } catch (err) {
          return {
            ...baselinePathway,
            id: "in_state_flagship",
            name: `In-State Benchmark (${publicFlagship.short_name || publicFlagship.name})`,
            shortLabel: "In-State Public",
            leverDescription: `In-state public university comparison in ${profile.homeState.toUpperCase()}.`,
            status: "error",
            errorMessage: err instanceof Error ? err.message : "In-state benchmark unavailable",
          };
        }
      })()
    );
  }

  const settledExtras = (await Promise.all(extraTasks)).filter(
    (x): x is PathwayStrategyResult => x !== null
  );

  const pathways: PathwayStrategyResult[] = [baselinePathway, ...settledExtras];

  for (const pw of pathways) {
    if (pw.id === "baseline") {
      pw.savedTotalVsBaseline = 0;
      pw.savedMonthsVsBaseline = 0;
      continue;
    }
    if (
      (baselinePathway.status === "plan" || baselinePathway.status === "no-loans") &&
      (pw.status === "plan" || pw.status === "no-loans")
    ) {
      pw.savedTotalVsBaseline = baselinePathway.totalRepaid - pw.totalRepaid;
      pw.savedMonthsVsBaseline = baselinePathway.repaymentMonths - pw.repaymentMonths;
    }
  }

  computeParetoFlags(pathways);

  const feasibleRescues = pathways.filter(
    (p) => p.id !== "baseline" && (p.status === "plan" || p.status === "no-loans")
  );
  feasibleRescues.sort(
    (a, b) => a.totalRepaid - b.totalRepaid || a.repaymentMonths - b.repaymentMonths
  );
  const recommendedId =
    feasibleRescues[0]?.id ?? (baselinePathway.status !== "no-plan" ? "baseline" : null);

  const collegeMajors = detail.majors?.[degreeType] ?? [];
  const currentSalary = baselinePathway.startingIncome;
  const currentFamily = baselineAnswer.context.major_family?.name ?? null;

  const offeredMajors = collegeMajors.filter(
    (m) =>
      m.pay?.amount &&
      m.pay.amount > 0 &&
      m.name.toLowerCase() !== baselineAnswer.person.major.toLowerCase() &&
      m.offering !== "not_offered"
  );

  offeredMajors.sort((a, b) => {
    const aSameFam = currentFamily && a.family?.name === currentFamily ? 1 : 0;
    const bSameFam = currentFamily && b.family?.name === currentFamily ? 1 : 0;
    if (aSameFam !== bSameFam) return bSameFam - aSameFam;
    const aRep = a.at_school ? 1 : 0;
    const bRep = b.at_school ? 1 : 0;
    if (aRep !== bRep) return bRep - aRep;
    return (b.pay?.amount ?? 0) - (a.pay?.amount ?? 0);
  });

  const adjacentMajors = offeredMajors.slice(0, 8).map((m) => ({
    cip_code: m.cip_code,
    name: m.name,
    pay: Math.round(m.pay?.amount ?? 0),
    familyName: m.family?.name ?? null,
    deltaPay: Math.round((m.pay?.amount ?? 0) - currentSalary),
    offering: m.offering ?? (m.at_school ? "reported" : "modeled"),
  }));

  return {
    profile,
    targetCollege: {
      unit_id: detail.unit_id,
      name: detail.name,
      city: detail.city,
      state: detail.state,
      sector: detail.sector,
      housings: detail.housings,
    },
    pathways,
    recommendedId,
    adjacentMajors,
    solverMeta: {
      engine: baselineAnswer.engine,
      version: baselineAnswer.version,
      elapsedMs: Date.now() - startedAt,
      cacheHits,
      liveCalls,
    },
  };
}

export async function runBreakEvenBinarySearch(
  profile: StudentProfileInput,
  options?: { goal?: BreakEvenGoal; targetMonthlyCap?: number }
): Promise<BreakEvenResponse> {
  const detail = await getCollegeDetail(profile.collegeId);
  const degreeType = detail.degrees.includes(profile.degreeType)
    ? profile.degreeType
    : detail.degrees[0] ?? "bachelors";

  const isAwardMode = profile.inputMode === "award_letter" && Boolean(profile.awardOverride);
  const awardGrants = isAwardMode ? profile.awardOverride!.grantsTotal : null;

  const baseRaw: PlanPersonInput = applyAwardOverrideFields(
    {
      college: detail.unit_id,
      major: profile.major,
      state: profile.homeState.toUpperCase(),
      degree_type: degreeType,
      housing: profile.housing,
      family_income: profile.familyIncome,
      parent_contribution: profile.parentContribution,
      student_employment_contribution: profile.workContribution,
    },
    profile
  );

  // First solve raw baseline to preserve GradBuddy's native estimated grant row when in estimate mode
  const { answer: nativeAnswer } = await solveGradBuddyPlan({
    person: baseRaw,
    fill_defaults: true,
    limit_payments_practical: true,
  });
  const nativeGrantRow = isAwardMode ? null : getEstimatedGrantRow(nativeAnswer);

  let currentBaseline = nativeAnswer;
  if (!isAwardMode && profile.outsideScholarship > 0) {
    const withExisting = await solveGradBuddyPlan({
      person: {
        ...baseRaw,
        scholarships: buildScholarshipsList({
          nativeGrantRow,
          outsideAmount: profile.outsideScholarship,
        }),
      },
      fill_defaults: true,
      limit_payments_practical: true,
    });
    currentBaseline = withExisting.answer;
  }

  const baselineStatus = currentBaseline.explanation.kind;
  const baselinePrivate = sumLoanBuckets(currentBaseline).privateLoanAmount;
  const baselineRepaid =
    baselineStatus === "no-plan"
      ? 0
      : Math.round(
          currentBaseline.headline.breakdown?.repaid ?? currentBaseline.result.total_cost ?? 0
        );
  const baselineMonthly = Math.round(currentBaseline.headline.monthly_payment ?? 0);

  const requestedGoal = options?.goal ?? "auto";
  const targetMonthlyCap = Math.max(100, Math.round(options?.targetMonthlyCap ?? 600));

  let mode: "feasibility" | "zero_private" | "monthly_cap";
  if (requestedGoal === "auto") {
    mode = baselineStatus === "no-plan" ? "feasibility" : "zero_private";
  } else {
    mode = requestedGoal;
  }

  const satisfies = (ans: PlanAnswer): boolean => {
    if (ans.explanation.kind === "no-plan") return false;
    if (mode === "feasibility") return true;
    if (mode === "zero_private") {
      return sumLoanBuckets(ans).privateLoanAmount <= 0;
    }
    // monthly_cap
    const mo = Math.round(ans.headline.monthly_payment ?? 0);
    return ans.explanation.kind === "no-loans" || mo <= targetMonthlyCap;
  };

  if (satisfies(currentBaseline)) {
    return {
      mode: "already_clear",
      targetMonthlyCap: mode === "monthly_cap" ? targetMonthlyCap : undefined,
      baselineStatus,
      baselinePrivateLoans: baselinePrivate,
      baselineTotalRepaid: baselineRepaid,
      baselineMonthlyPayment: baselineMonthly,
      thresholdPerYear: 0,
      thresholdFourYearTotal: 0,
      resultingTotalRepaid: baselineRepaid,
      resultingMonthlyPayment: baselineMonthly,
      resultingGradBuddyUrl: currentBaseline.link?.url ?? null,
      probes: [
        {
          iteration: 0,
          extraScholarshipPerYear: 0,
          status: baselineStatus,
          privateLoans: baselinePrivate,
          totalRepaid: baselineRepaid,
          monthlyPayment: baselineMonthly,
          matchedGoal: true,
        },
      ],
      summary:
        mode === "monthly_cap"
          ? `Your baseline plan already meets your ≤ $${targetMonthlyCap.toLocaleString()}/mo target (${formatDollarsSimple(baselineMonthly)}/mo).`
          : "Your current plan already satisfies this threshold with $0 additional aid required.",
    };
  }

  const firstYearNet = Math.max(
    14000,
    Math.ceil(
      ((currentBaseline.person.tuition || 32000) +
        (currentBaseline.person.room_and_board || 14000) +
        (currentBaseline.person.other_expenses || 3400) -
        (awardGrants ?? nativeGrantRow?.amount ?? 0)) /
        1000
    ) * 1000
  );

  let low = 0;
  let high = Math.min(85000, Math.max(28000, firstYearNet));
  let bestAmount: number | null = null;
  let bestAnswer: PlanAnswer | null = null;

  const probes: BreakEvenProbe[] = [
    {
      iteration: 0,
      extraScholarshipPerYear: 0,
      status: baselineStatus,
      privateLoans: baselinePrivate,
      totalRepaid: baselineRepaid,
      monthlyPayment: baselineMonthly,
      matchedGoal: false,
    },
  ];

  const MAX_ITERS = 6;
  for (let iter = 1; iter <= MAX_ITERS; iter++) {
    const mid = Math.round(((low + high) / 2) / 250) * 250;
    const totalOutside = profile.outsideScholarship + mid;
    const scholarships = buildScholarshipsList({
      awardGrantsTotal: awardGrants,
      nativeGrantRow,
      outsideAmount: totalOutside,
      outsideLabel: "Target Scholarship / Aid Appeal",
    });

    const { answer: probeAns } = await solveGradBuddyPlan({
      person: {
        ...baseRaw,
        scholarships,
      },
      fill_defaults: true,
      limit_payments_practical: true,
    });

    const probePriv = sumLoanBuckets(probeAns).privateLoanAmount;
    const probeRepaid =
      probeAns.explanation.kind === "no-plan"
        ? 0
        : Math.round(probeAns.headline.breakdown?.repaid ?? probeAns.result.total_cost ?? 0);
    const probeMonthly = Math.round(probeAns.headline.monthly_payment ?? 0);
    const ok = satisfies(probeAns);

    probes.push({
      iteration: iter,
      extraScholarshipPerYear: mid,
      status: probeAns.explanation.kind,
      privateLoans: probePriv,
      totalRepaid: probeRepaid,
      monthlyPayment: probeMonthly,
      matchedGoal: ok,
    });

    if (ok) {
      bestAmount = mid;
      bestAnswer = probeAns;
      high = mid;
    } else {
      low = mid;
    }

    if (high - low <= 500) break;
  }

  const gradYears = currentBaseline.person.graduation_time || 4;
  const thresholdFourYearTotal = bestAmount !== null ? bestAmount * gradYears : null;

  let summary = "";
  if (bestAmount !== null) {
    if (mode === "feasibility") {
      summary = `Securing $${bestAmount.toLocaleString()}/year ($${(bestAmount * gradYears).toLocaleString()} total) in additional grants or financial aid appeal flips this plan from Infeasible to a sustainable GradBuddy repayment plan.`;
    } else if (mode === "zero_private") {
      summary = `Securing $${bestAmount.toLocaleString()}/year ($${(bestAmount * gradYears).toLocaleString()} total) in additional scholarships completely eliminates all high-rate private loans.`;
    } else {
      summary = `Securing $${bestAmount.toLocaleString()}/year ($${(bestAmount * gradYears).toLocaleString()} total) in additional scholarships brings your starting monthly loan payment to or below $${targetMonthlyCap.toLocaleString()}/month.`;
    }
  } else {
    summary = `Even with up to $${high.toLocaleString()}/year in additional grants, structural levers (like 2+2 transfer or an in-state benchmark) are needed to hit this target.`;
  }

  return {
    mode,
    targetMonthlyCap: mode === "monthly_cap" ? targetMonthlyCap : undefined,
    baselineStatus,
    baselinePrivateLoans: baselinePrivate,
    baselineTotalRepaid: baselineRepaid,
    baselineMonthlyPayment: baselineMonthly,
    thresholdPerYear: bestAmount,
    thresholdFourYearTotal,
    resultingTotalRepaid: bestAnswer
      ? Math.round(bestAnswer.headline.breakdown?.repaid ?? bestAnswer.result.total_cost ?? 0)
      : null,
    resultingMonthlyPayment: bestAnswer
      ? Math.round(bestAnswer.headline.monthly_payment ?? 0)
      : null,
    resultingGradBuddyUrl: bestAnswer?.link?.url ?? null,
    probes,
    summary,
  };
}

function formatDollarsSimple(n: number): string {
  return `$${Math.round(n).toLocaleString()}`;
}

export async function runKnapsackCombo(req: KnapsackRequest): Promise<KnapsackResponse> {
  const startedAt = Date.now();
  const { profile } = req;

  const trackSolve = async (person: PlanPersonInput) => {
    const { answer } = await solveGradBuddyPlan({
      person,
      fill_defaults: true,
      limit_payments_practical: true,
    });
    return answer;
  };

  const [detail, allColleges] = await Promise.all([
    getCollegeDetail(profile.collegeId),
    getAllColleges(),
  ]);

  const degreeType = detail.degrees.includes(profile.degreeType)
    ? profile.degreeType
    : detail.degrees[0] ?? "bachelors";

  const isAwardMode = profile.inputMode === "award_letter" && Boolean(profile.awardOverride);
  const awardGrants = isAwardMode ? profile.awardOverride!.grantsTotal : null;

  const baseRaw: PlanPersonInput = applyAwardOverrideFields(
    {
      college: detail.unit_id,
      major: profile.major,
      state: profile.homeState.toUpperCase(),
      degree_type: degreeType,
      housing: req.housing,
      family_income: profile.familyIncome,
      parent_contribution: profile.parentContribution,
      student_employment_contribution: req.workPerYear,
      federal_repayment_plan: req.repaymentPlan,
    },
    profile
  );

  // If user changed housing in award mode, clear fixed dorm price so GradBuddy prices the selected housing
  if (isAwardMode && req.housing !== profile.housing) {
    delete baseRaw.room_and_board;
  }

  let nativeGrantRow: ScholarshipItem | null = null;
  const totalOutside = profile.outsideScholarship + Math.max(0, req.outsideScholarshipPerYear);
  if (!isAwardMode && totalOutside > 0) {
    const probe = await trackSolve({
      college: detail.unit_id,
      major: profile.major,
      state: profile.homeState.toUpperCase(),
      degree_type: degreeType,
      housing: req.housing,
      family_income: profile.familyIncome,
    });
    nativeGrantRow = getEstimatedGrantRow(probe);
  }

  const scholarships = buildScholarshipsList({
    awardGrantsTotal: awardGrants,
    nativeGrantRow,
    outsideAmount: totalOutside,
    outsideLabel: "Knapsack Target Scholarships",
  });

  const activeLevers: string[] = [];
  let transferSchoolName: string | undefined;
  let gradYears = 4;
  let carriedDebt: PreexistingDebtItem[] = [];

  if (req.pace === "fast_3yr") {
    gradYears = 3;
    activeLevers.push("3-Year Fast-Track");
  } else if (req.pace === "transfer_2_2") {
    const cc = findCommunityCollegeInState(
      allColleges,
      profile.homeState.toUpperCase(),
      detail.unit_id
    );
    gradYears = 2;
    if (cc) {
      transferSchoolName = cc.name;
      const ccRes = await solveCommunityCollegeDebt(cc, profile, req.workPerYear, trackSolve);
      carriedDebt = ccRes.carriedDebt;
      activeLevers.push(`2+2 Transfer (${cc.short_name || cc.name})`);
    } else {
      activeLevers.push("2-Year Transfer Completion");
    }
  } else {
    activeLevers.push("4-Year Pace");
  }

  if (req.housing !== profile.housing) {
    activeLevers.push(
      req.housing === "off_campus_with_family"
        ? "Commute From Home"
        : req.housing === "off_campus_not_with_family"
        ? "Off-Campus Housing"
        : "On-Campus Dorm"
    );
  }
  if (req.workPerYear > 0) {
    activeLevers.push(`$${req.workPerYear.toLocaleString()}/yr Work`);
  }
  if (req.outsideScholarshipPerYear > 0) {
    activeLevers.push(`+$${req.outsideScholarshipPerYear.toLocaleString()}/yr Scholarships`);
  }
  if (req.repaymentPlan !== "standard") {
    activeLevers.push(req.repaymentPlan === "rap" ? "RAP Plan" : "RAP Forgiveness");
  }
  if (req.enableParentPlus) {
    activeLevers.push(`Parent PLUS Co-Pay ($${req.parentMonthlyBudget}/mo)`);
  }

  const comboPerson: PlanPersonInput = {
    ...baseRaw,
    graduation_time: gradYears,
    ...(scholarships ? { scholarships } : {}),
    ...(carriedDebt.length > 0 ? { preexisting_debt: carriedDebt } : {}),
    ...(req.enableParentPlus
      ? {
          show_parent_plus: true,
          parent_monthly_budget: Math.max(0, Math.round(req.parentMonthlyBudget)),
        }
      : {}),
  };

  const answer = await trackSolve(comboPerson);
  const pathway = answerToPathway(
    {
      id: "custom_knapsack",
      name: "Custom Packed Knapsack",
      shortLabel: "Your Knapsack",
      leverDescription: `Custom stacked levers at ${detail.short_name || detail.name}: ${activeLevers.join(" + ")}.`,
      transferSchoolName,
      requestSnapshot: comboPerson,
    },
    answer
  );
  if (req.pace === "transfer_2_2") {
    pathway.graduationYears = 4;
  }

  return {
    pathway,
    activeLevers,
    elapsedMs: Date.now() - startedAt,
  };
}

export async function runStressTest(
  req: StressTestRequest
): Promise<StressTestResponse> {
  const { answer: baseAns } = await solveGradBuddyPlan({
    person: req.baseRequest,
    fill_defaults: true,
    limit_payments_practical: true,
  });

  const baseSalary = baseAns.person.starting_income || 55000;
  const adjustedSalary = Math.max(
    22000,
    Math.round(baseSalary * (1 + req.salaryDeltaPct / 100))
  );
  const adjustedParent = Math.max(
    0,
    Math.round((req.baseRequest.parent_contribution ?? 0) + req.parentDelta)
  );

  const shockedPerson: PlanPersonInput = {
    ...req.baseRequest,
    starting_income: adjustedSalary,
    graduation_time: Math.min(6, Math.max(1, req.graduationYears)),
    parent_contribution: adjustedParent,
    federal_repayment_plan: req.repaymentPlan,
  };

  const { answer } = await solveGradBuddyPlan({
    person: shockedPerson,
    fill_defaults: true,
    limit_payments_practical: true,
  });

  const kind = answer.explanation.kind;
  const { privateLoanAmount } = sumLoanBuckets(answer);
  const incomeSharePct = Number((answer.headline.income_share_pct ?? 0).toFixed(1));

  let resilience: "resilient" | "strained" | "breaks" = "resilient";
  if (kind === "no-plan") {
    resilience = "breaks";
  } else if (incomeSharePct >= 18 || privateLoanAmount > 25000) {
    resilience = "strained";
  }

  return {
    status: kind,
    resilience,
    adjustedSalary,
    graduationYears: answer.person.graduation_time,
    totalBorrowed: Math.round(answer.headline.total_borrowed ?? 0),
    privateLoanAmount,
    totalRepaid:
      kind === "no-plan"
        ? 0
        : Math.round(answer.headline.breakdown?.repaid ?? answer.result.total_cost ?? 0),
    monthlyPayment: Math.round(answer.headline.monthly_payment ?? 0),
    repaymentMonths: kind === "no-loans" ? 0 : Math.round(answer.headline.repayment_months ?? 0),
    incomeSharePct,
    paymentLimit: answer.payment_limit,
    explanation: answer.explanation,
    gradBuddyUrl: answer.link.url,
  };
}

// High-endowment, generous need-based aid universities that frequently eliminate tuition for low/middle-income families
const HIGH_AID_BENCHMARK_IDS = [
  "186131", // Princeton University
  "227757", // Rice University
  "243744", // Stanford University
  "221999", // Vanderbilt University
  "166683", // MIT
  "199120", // UNC Chapel Hill
];

export async function runHiddenGemDiscovery(
  profile: StudentProfileInput
): Promise<DiscoverResponse> {
  const startedAt = Date.now();
  const allColleges = await getAllColleges();
  const homeState = profile.homeState.toUpperCase();
  const degreeType = profile.degreeType ?? "bachelors";

  const selected: Array<{
    college: CollegeSummary;
    category: DiscoveredGemItem["category"];
  }> = [];

  const addIfNew = (c: CollegeSummary | undefined, category: DiscoveredGemItem["category"]) => {
    if (!c) return;
    if (c.unit_id === profile.collegeId) return;
    if (!c.degrees.includes(degreeType)) return;
    if (selected.some((s) => s.college.unit_id === c.unit_id)) return;
    selected.push({ college: c, category });
  };

  // 1. Primary in-state public flagship
  const flagship = findPublicFlagshipInState(allColleges, homeState, profile.collegeId);
  addIfNew(flagship ?? undefined, "in_state_public");

  // 2. Secondary in-state public university (strong regional / state option)
  const statePublics = allColleges
    .filter(
      (c) =>
        c.state === homeState &&
        c.sector === "public" &&
        c.unit_id !== profile.collegeId &&
        c.unit_id !== flagship?.unit_id &&
        c.degrees.includes(degreeType) &&
        !c.name.toLowerCase().includes("online") &&
        !c.name.toLowerCase().includes("health")
    )
    .sort((a, b) => {
      const score = (x: CollegeSummary) =>
        (x.name.toLowerCase().includes("university") ? 20 : 0) +
        (x.degrees.includes("masters") ? 10 : 0);
      return score(b) - score(a) || a.name.localeCompare(b.name);
    });
  addIfNew(statePublics[0], "in_state_public");

  // 3. Up to 3 high-endowment need-based / national high-ROI schools to fight undermatching
  for (const id of HIGH_AID_BENCHMARK_IDS) {
    if (selected.length >= 5) break;
    const found = allColleges.find((c) => c.unit_id === id);
    addIfNew(
      found,
      found?.sector === "private" ? "need_based_private" : "national_value"
    );
  }

  const results = await Promise.all(
    selected.map(async ({ college, category }): Promise<DiscoveredGemItem | null> => {
      const req: PlanPersonInput = {
        college: college.unit_id,
        major: profile.major,
        state: homeState,
        degree_type: degreeType,
        housing: college.default_housing,
        family_income: profile.familyIncome,
        parent_contribution: profile.parentContribution,
        student_employment_contribution: profile.workContribution,
      };
      try {
        const { answer } = await solveGradBuddyPlan({
          person: req,
          fill_defaults: true,
          limit_payments_practical: true,
        });
        const pw = answerToPathway(
          {
            id: "in_state_flagship",
            name: college.short_name || college.name,
            shortLabel: college.short_name || college.name,
            leverDescription: `${college.city}, ${college.state} (${college.sector})`,
            requestSnapshot: req,
          },
          answer
        );

        const stickerCoa = pw.firstYearCostOfAttendance;
        const grantsPerYear = pw.estimatedGrantsPerYear;
        const grantRatio = stickerCoa > 0 ? grantsPerYear / stickerCoa : 0;

        const isUndermatchingGem =
          pw.status === "no-loans" ||
          (pw.status === "plan" && (grantRatio >= 0.55 || pw.privateLoanAmount === 0));

        let gemReason = "Feasible lower-debt alternative";
        if (pw.status === "no-loans") {
          gemReason = `Debt-free ($0 borrowed) — ${Math.round(grantRatio * 100)}% covered by grants & support`;
        } else if (category === "need_based_private" && grantRatio >= 0.55) {
          gemReason = `High-aid private gem: ${Math.round(
            grantRatio * 100
          )}% of $${stickerCoa.toLocaleString()} sticker price covered by need-based grants`;
        } else if (pw.privateLoanAmount === 0 && pw.status === "plan") {
          gemReason = `Zero private loans — 100% federal-only repayment`;
        } else if (pw.status === "no-plan") {
          gemReason = "Exceeds metro budget cap at this income level";
        }

        return {
          unitId: college.unit_id,
          collegeName: college.name,
          city: college.city,
          state: college.state,
          sector: college.sector,
          category,
          isUndermatchingGem,
          gemReason,
          stickerCoa,
          grantsPerYear,
          pathway: pw,
        };
      } catch {
        return null;
      }
    })
  );

  const gems = results
    .filter((x): x is DiscoveredGemItem => x !== null)
    .sort((a, b) => {
      const aFeas = a.pathway.status === "no-plan" ? 1 : 0;
      const bFeas = b.pathway.status === "no-plan" ? 1 : 0;
      if (aFeas !== bFeas) return aFeas - bFeas;
      return (
        a.pathway.totalRepaid - b.pathway.totalRepaid ||
        b.pathway.tenYearNetWealth - a.pathway.tenYearNetWealth
      );
    });

  return {
    major: profile.major,
    homeState,
    familyIncome: profile.familyIncome,
    gems,
    elapsedMs: Date.now() - startedAt,
  };
}
