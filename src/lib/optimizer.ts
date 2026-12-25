import {
  getAllColleges,
  getCollegeDetail,
  solveGradBuddyPlan,
} from "./gradbuddy-client";
import type {
  AmortizationPoint,
  BreakEvenProbe,
  BreakEvenResponse,
  CollegeSummary,
  HousingOption,
  OptimizeResponse,
  PathwayStrategyResult,
  PlanAnswer,
  PlanPersonInput,
  PreexistingDebtItem,
  ScholarshipItem,
  StressTestRequest,
  StressTestResponse,
  StudentProfileInput,
} from "./gradbuddy-types";

// Preferred flagship IPEDS unit_ids per state for clean, recognizable benchmarks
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

  // Sample every 3 or 6 months so chart stays crisp and fast (max ~36 points)
  const step = maxMonths > 180 ? 12 : maxMonths > 96 ? 6 : maxMonths > 48 ? 3 : 2;
  const points: AmortizationPoint[] = [];

  for (let m = 0; m < maxMonths; m += step) {
    const recBal = Math.round(recTotals[m] ?? 0);
    const minBal = Math.round(minTotals[m] ?? 0);
    points.push({
      month: m,
      yearLabel: m === 0 ? "Grad" : `Yr ${(m / 12).toFixed(1)}`,
      recommendedBalance: recBal,
      minimumBalance: minBal,
      monthlyPayment: Math.round(recPayments[m] ?? 0),
    });
  }

  // Always include final zero point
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

function extractDebtFreeYear(answer: PlanAnswer): number | null {
  if (answer.explanation.kind === "no-plan") return null;
  if (answer.explanation.kind === "no-loans") {
    return 2027 + (answer.person.graduation_time || 4);
  }
  const match = answer.explanation.title.match(/by\s+(\d{4})/i);
  if (match) return Number(match[1]);
  const years = (answer.person.graduation_time || 4) + Math.ceil((answer.headline.repayment_months || 0) / 12);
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

function buildScholarshipsWithOutside(
  estimatedGrant: ScholarshipItem | null,
  outsideAmount: number,
  label = "Outside Scholarships"
): ScholarshipItem[] | undefined {
  if (outsideAmount <= 0) return undefined;
  const list: ScholarshipItem[] = [];
  if (estimatedGrant && estimatedGrant.amount > 0) {
    list.push({
      name: estimatedGrant.name,
      amount: estimatedGrant.amount,
      is_recurring: estimatedGrant.is_recurring,
    });
  }
  list.push({
    name: label,
    amount: Math.round(outsideAmount),
    is_recurring: true,
  });
  return list;
}

function answerToPathway(
  meta: {
    id: PathwayStrategyResult["id"];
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
  const totalBorrowed = Math.round(answer.headline.total_borrowed ?? answer.result.total_borrowed ?? 0);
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
    interestSavedVsMinimum,
    monthlyPayment: Math.round(answer.headline.monthly_payment ?? 0),
    lowestFixedMonthly: answer.lowest_fixed_payment?.monthly_payment ?? null,
    repaymentMonths: kind === "no-loans" ? 0 : Math.round(answer.headline.repayment_months ?? 0),
    debtFreeYear: extractDebtFreeYear(answer),
    incomeSharePct: Number((answer.headline.income_share_pct ?? 0).toFixed(1)),
    savedTotalVsBaseline: null,
    savedMonthsVsBaseline: null,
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
    estimatedGrantsPerYear: Math.round(answer.defaults?.aid?.grants ?? getEstimatedGrantRow(answer)?.amount ?? 0),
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

  // Prefer named community colleges or state colleges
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
        description: "Move out of university dorms into shared off-campus housing priced for this metro.",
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

  // 1. Solve initial probe to get GradBuddy's native grant estimate if outsideScholarship > 0
  const baseRequestRaw: PlanPersonInput = {
    college: detail.unit_id,
    major: profile.major,
    state: profile.homeState.toUpperCase(),
    degree_type: degreeType,
    housing: profile.housing,
    family_income: profile.familyIncome,
    parent_contribution: profile.parentContribution,
    student_employment_contribution: profile.workContribution,
  };

  let baselineAnswer = await trackSolve(baseRequestRaw);
  const nativeGrantRow = getEstimatedGrantRow(baselineAnswer);
  const baseScholarships = buildScholarshipsWithOutside(
    nativeGrantRow,
    profile.outsideScholarship
  );

  let baselineFinalRequest = baseRequestRaw;
  if (baseScholarships) {
    baselineFinalRequest = {
      ...baseRequestRaw,
      scholarships: baseScholarships,
    };
    baselineAnswer = await trackSolve(baselineFinalRequest);
  }

  const baselinePathway = answerToPathway(
    {
      id: "baseline",
      name: "Baseline Plan",
      shortLabel: "Baseline",
      leverDescription: `Standard ${baselineAnswer.person.graduation_time}-year track with your current housing and contributions.`,
      requestSnapshot: baselineFinalRequest,
    },
    baselineAnswer
  );

  const sameState = detail.state === profile.homeState.toUpperCase();
  const altHousing = chooseAlternateHousing(profile.housing, detail.housings, sameState);
  const addedWorkPerYear = 4500; // ~10 hrs/wk during school + summer earnings
  const isBachelors = degreeType === "bachelors";
  const communityCollege = isBachelors
    ? findCommunityCollegeInState(allColleges, profile.homeState.toUpperCase(), detail.unit_id)
    : null;
  const publicFlagship = isBachelors
    ? findPublicFlagshipInState(allColleges, profile.homeState.toUpperCase(), detail.unit_id)
    : null;

  const extraTasks: Array<Promise<PathwayStrategyResult | null>> = [];

  // Lever 2: Housing Arbitrage
  extraTasks.push(
    (async (): Promise<PathwayStrategyResult> => {
      const req: PlanPersonInput = {
        ...baselineFinalRequest,
        housing: altHousing.housing,
      };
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

  // Lever 3: 3-Year Fast-Track (AP / Dual-Enrollment / Summer Credits)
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

  // Lever 5: 2+2 Community College Transfer (live two-stage solve!)
  if (communityCollege) {
    extraTasks.push(
      (async (): Promise<PathwayStrategyResult> => {
        try {
          // Stage A: 2 years at in-state public community college
          const ccReq: PlanPersonInput = {
            college: communityCollege.unit_id,
            major: profile.major,
            state: profile.homeState.toUpperCase(),
            degree_type: "associates",
            housing: "off_campus_with_family",
            family_income: profile.familyIncome,
            graduation_time: 2,
            parent_contribution: profile.parentContribution,
            student_employment_contribution: profile.workContribution,
          };

          let ccBorrowed = 0;
          try {
            const ccAns = await trackSolve(ccReq);
            ccBorrowed = Math.round(ccAns.headline.total_borrowed ?? ccAns.result.total_borrowed ?? 0);
          } catch {
            // Fallback to major-agnostic associates check if specific CIP isn't on CC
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
                    provider_name: `${communityCollege.short_name || communityCollege.name} Transfer Balance`,
                    balance: ccBorrowed,
                    rate: 0.0652,
                    term_years: 10,
                    payment_status: "no_payments",
                    accrues_interest_if_no_payments: true,
                    loan_type: "student",
                  },
                ]
              : [];

          // Stage B: 2 years finishing Bachelor's at the dream university with carried transfer debt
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
              leverDescription: `Complete lower-division credits at ${communityCollege.name} (${ccBorrowed > 0 ? `$${ccBorrowed.toLocaleString()} carried` : "$0 borrowed"}), then transfer for final 2 years at ${detail.short_name || detail.name}.`,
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

  // Calculate deltas vs Baseline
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

  // Choose recommended rescue strategy (prefer feasible non-baseline at same target school first, else lowest total repaid feasible)
  const feasibleRescues = pathways.filter(
    (p) => p.id !== "baseline" && (p.status === "plan" || p.status === "no-loans")
  );
  feasibleRescues.sort((a, b) => a.totalRepaid - b.totalRepaid || a.repaymentMonths - b.repaymentMonths);
  const recommendedId =
    feasibleRescues[0]?.id ??
    (baselinePathway.status !== "no-plan" ? "baseline" : null);

  // Build Adjacent Major Pay Radar from the target college's real majors list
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

  // Prioritize same major family first, then highest ROI majors offered at this school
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
  profile: StudentProfileInput
): Promise<BreakEvenResponse> {
  const detail = await getCollegeDetail(profile.collegeId);
  const degreeType = detail.degrees.includes(profile.degreeType)
    ? profile.degreeType
    : detail.degrees[0] ?? "bachelors";

  const baseRaw: PlanPersonInput = {
    college: detail.unit_id,
    major: profile.major,
    state: profile.homeState.toUpperCase(),
    degree_type: degreeType,
    housing: profile.housing,
    family_income: profile.familyIncome,
    parent_contribution: profile.parentContribution,
    student_employment_contribution: profile.workContribution,
  };

  // First solve raw baseline to preserve GradBuddy's native estimated grant row
  const { answer: nativeAnswer } = await solveGradBuddyPlan({
    person: baseRaw,
    fill_defaults: true,
    limit_payments_practical: true,
  });
  const nativeGrantRow = getEstimatedGrantRow(nativeAnswer);

  // Solve actual current baseline (with any existing outsideScholarship)
  let currentBaseline = nativeAnswer;
  if (profile.outsideScholarship > 0) {
    const withExisting = await solveGradBuddyPlan({
      person: {
        ...baseRaw,
        scholarships: buildScholarshipsWithOutside(nativeGrantRow, profile.outsideScholarship),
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
      : Math.round(currentBaseline.headline.breakdown?.repaid ?? currentBaseline.result.total_cost ?? 0);

  if (baselineStatus !== "no-plan" && baselinePrivate <= 0) {
    return {
      mode: "already_clear",
      baselineStatus,
      baselinePrivateLoans: 0,
      baselineTotalRepaid: baselineRepaid,
      thresholdPerYear: 0,
      thresholdFourYearTotal: 0,
      resultingTotalRepaid: baselineRepaid,
      resultingMonthlyPayment: Math.round(currentBaseline.headline.monthly_payment ?? 0),
      resultingGradBuddyUrl: currentBaseline.link?.url ?? null,
      probes: [
        {
          iteration: 0,
          extraScholarshipPerYear: 0,
          status: baselineStatus,
          privateLoans: 0,
          totalRepaid: baselineRepaid,
          monthlyPayment: Math.round(currentBaseline.headline.monthly_payment ?? 0),
        },
      ],
      summary:
        "Your current plan is already feasible with $0 in private student loans. Every additional scholarship dollar now directly reduces your federal loan balance.",
    };
  }

  const mode: "feasibility" | "zero_private" =
    baselineStatus === "no-plan" ? "feasibility" : "zero_private";

  const satisfies = (ans: PlanAnswer): boolean => {
    if (mode === "feasibility") {
      return ans.explanation.kind !== "no-plan";
    }
    return ans.explanation.kind !== "no-plan" && sumLoanBuckets(ans).privateLoanAmount <= 0;
  };

  // Compute smart upper bound from published first-year net cost
  const firstYearNet = Math.max(
    12000,
    Math.ceil(
      ((currentBaseline.person.tuition || 30000) +
        (currentBaseline.person.room_and_board || 12000) +
        (currentBaseline.person.other_expenses || 3000) -
        (nativeGrantRow?.amount ?? 0)) /
        1000
    ) * 1000
  );

  let low = 0;
  let high = Math.min(85000, Math.max(24000, firstYearNet));
  let bestAmount: number | null = null;
  let bestAnswer: PlanAnswer | null = null;

  const probes: BreakEvenProbe[] = [
    {
      iteration: 0,
      extraScholarshipPerYear: 0,
      status: baselineStatus,
      privateLoans: baselinePrivate,
      totalRepaid: baselineRepaid,
      monthlyPayment: Math.round(currentBaseline.headline.monthly_payment ?? 0),
    },
  ];

  // Bounded binary search: 6 probes narrow a $48k bracket to ~$750 precision cleanly
  const MAX_ITERS = 6;
  for (let iter = 1; iter <= MAX_ITERS; iter++) {
    const mid = Math.round(((low + high) / 2) / 250) * 250;
    const totalOutside = profile.outsideScholarship + mid;
    const scholarships = buildScholarshipsWithOutside(
      nativeGrantRow,
      totalOutside,
      "Target Scholarship / Aid Appeal"
    );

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

    probes.push({
      iteration: iter,
      extraScholarshipPerYear: mid,
      status: probeAns.explanation.kind,
      privateLoans: probePriv,
      totalRepaid: probeRepaid,
      monthlyPayment: Math.round(probeAns.headline.monthly_payment ?? 0),
    });

    if (satisfies(probeAns)) {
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

  const summary =
    bestAmount !== null
      ? mode === "feasibility"
        ? `Securing $${bestAmount.toLocaleString()}/year ($${(bestAmount * gradYears).toLocaleString()} total) in additional grants or financial aid appeal flips this plan from Infeasible to a sustainable GradBuddy repayment plan.`
        : `Securing $${bestAmount.toLocaleString()}/year ($${(bestAmount * gradYears).toLocaleString()} total) in additional scholarships completely eliminates $${baselinePrivate.toLocaleString()} in high-rate private loans.`
      : `Even with up to $${high.toLocaleString()}/year in additional grants, the solver still requires structural changes (such as 2+2 transfer or an in-state benchmark) to satisfy the target.`;

  return {
    mode,
    baselineStatus,
    baselinePrivateLoans: baselinePrivate,
    baselineTotalRepaid: baselineRepaid,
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

export async function runStressTest(
  req: StressTestRequest
): Promise<StressTestResponse> {
  // First resolve baseline starting salary if not explicitly present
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
