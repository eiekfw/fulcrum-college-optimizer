export type DegreeType = "bachelors" | "associates" | "masters";

export type HousingOption =
  | "on_campus"
  | "off_campus_with_family"
  | "off_campus_not_with_family";

export type FederalRepaymentPlan = "standard" | "rap" | "rap_forgiveness";

export type BreakEvenGoal = "auto" | "feasibility" | "zero_private" | "monthly_cap";

export interface CollegeSummary {
  unit_id: string;
  name: string;
  short_name: string;
  alias: string;
  city: string;
  state: string;
  sector: "public" | "private";
  degrees: DegreeType[];
  default_housing: HousingOption;
}

export interface MajorSalaryBasis {
  source: string;
  data_year: number | null;
  projected_to_year: number | null;
  equivalent_major_name?: string;
}

export interface MajorSummary {
  cip_code: string;
  name: string;
  family: { name: string; cip_code: string } | null;
  offering?: "reported" | "modeled" | "not_offered" | "no_data";
  at_school?: boolean;
  pay?: {
    amount: number;
    basis?: MajorSalaryBasis;
  };
}

export interface CollegeHousingPriceOption {
  value: HousingOption;
  label: string;
  offered: boolean;
}

export interface CollegeDetail extends CollegeSummary {
  housings: CollegeHousingPriceOption[];
  majors: Record<string, MajorSummary[]>;
}

export interface ScholarshipItem {
  name: string;
  amount: number;
  is_recurring: boolean;
}

export interface PreexistingDebtItem {
  provider_name: string;
  balance: number;
  rate: number;
  term_years: number;
  payment_status: "making_full_payments" | "making_interest_only" | "no_payments";
  accrues_interest_if_no_payments: boolean;
  loan_type: "student" | "other";
}

export interface PlanPersonInput {
  college: string | number;
  major: string;
  state: string;
  degree_type?: DegreeType;
  housing?: HousingOption;
  family_income?: number;
  graduation_time?: number;
  tuition?: number;
  room_and_board?: number;
  other_expenses?: number;
  parent_contribution?: number;
  student_employment_contribution?: number;
  scholarships?: ScholarshipItem[];
  preexisting_debt?: PreexistingDebtItem[];
  starting_income?: number;
  federal_repayment_plan?: FederalRepaymentPlan;
  max_dti?: number;
  show_parent_plus?: boolean;
  parent_monthly_budget?: number;
  student_monthly_budget?: number;
}

export interface PlanRequestBody {
  partner?: string;
  fill_defaults?: boolean;
  limit_payments_practical?: boolean;
  person: PlanPersonInput;
}

export interface CollegeYearBreakdown {
  cost: number;
  tuition: number;
  housing: number;
  other: number;
  grants: number;
  price: number;
  family: number;
  work: number;
  parents: number;
  borrowed: number;
}

export interface HeadlineLoanItem {
  key: string;
  name: string;
  borrowed: number;
}

export interface PlanHeadline {
  kind: "plan" | "no-loans" | "infeasible" | string;
  total_borrowed: number;
  monthly_payment: number;
  income_share_pct: number;
  fixed_monthly: boolean;
  repayment_months: number;
  college_years: number;
  no_new_loans: boolean;
  payers?: {
    student_first_payment?: number;
    parent_first_payment?: number;
    student_total?: number;
    parent_total?: number;
  } | null;
  breakdown?: {
    borrowed: number;
    borrowed_by_year: number[];
    existing_debt: number;
    loans: HeadlineLoanItem[];
    college_years: CollegeYearBreakdown[];
    interest_before_grad: number;
    interest_after_grad: number;
    forgiven: number;
    repaid: number;
  };
}

export interface WireResult {
  success: boolean;
  error?: string;
  total_cost: number;
  total_borrowed: number;
  federal_repayment_plan?: FederalRepaymentPlan;
  minimum_monthly_payment?: number;
  first_year_income?: number;
  minimum_feasible_budget?: number;
  proven_optimal?: boolean;
  monthly_payments: Record<string, number[]>;
  total_monthly_payments: number[];
  monthly_balances: Record<string, number[]>;
  monthly_interest_paid: Record<string, number[]>;
}

export interface PlanFix {
  key: "earn" | "private" | "school" | "major" | string;
  title: string;
  body: string;
  amount?: string;
}

export interface PlanExplanation {
  kind: "plan" | "no-loans" | "no-plan";
  title: string;
  lead: string;
  details: string[];
  reason?: string;
  gap?: {
    kind: "monthly" | "years";
    budget?: number;
    need?: number;
    gap?: number;
    years?: Array<{ year: number; amount: number }>;
    total?: number;
  };
  fixes: PlanFix[];
}

export interface PaymentLimit {
  limit_payments_practical: boolean;
  guideline_share: number;
  practical_share: number | null;
  living_state: string | null;
  living_metro: string | null;
  applied: boolean;
}

export interface PlanAnswer {
  version: string;
  engine: string;
  person: {
    starting_income: number;
    parent_contribution: number;
    student_employment_contribution: number;
    tuition: number;
    room_and_board: number;
    other_expenses: number;
    scholarships: ScholarshipItem[];
    graduation_time: number;
    major: string;
    max_dti: number;
    income_appreciation?: number;
    federal_repayment_plan: FederalRepaymentPlan;
    [key: string]: unknown;
  };
  context: {
    college_id: string;
    college_name: string;
    degree_type: DegreeType;
    cip_code: string;
    major_family: { name: string; cip_code: string } | null;
    state: string;
    housing: HousingOption;
  };
  defaults: {
    filled: string[];
    college: {
      id: string;
      name: string;
      state: string;
      sector: "public" | "private";
    };
    costs: {
      tuition: number;
      room_and_board: number;
      other_expenses: number;
      total: number;
      housing: HousingOption;
      default_housing: HousingOption;
      years: number;
    };
    aid: {
      grants: number;
      free_tuition: boolean;
      full_cost_of_attendance: boolean;
    };
    salary: {
      amount: number;
      major: string;
      cip_code: string;
      offering: string;
    };
    notes: string[];
  } | null;
  payment_limit: PaymentLimit;
  outcome: {
    kind: "plan" | "no-plan";
    reason?: string;
    problem?: string | null;
    minimum_feasible_budget?: number | null;
    gap_note?: string | null;
  };
  result: WireResult;
  minimum: WireResult;
  lowest_fixed_payment: {
    monthly_payment: number;
    share_of_salary: number;
    result: WireResult;
  } | null;
  headline: PlanHeadline;
  explanation: PlanExplanation;
  link: {
    url: string;
    partner: { id: string; name: string } | null;
    note: string;
  };
  solver: {
    timed_out: boolean;
    exhaustive: boolean;
  };
}

export interface AwardLetterOverride {
  tuition: number;
  roomAndBoard: number;
  otherExpenses: number;
  grantsTotal: number;
  disguisedLoansTotal?: number;
}

export interface StudentProfileInput {
  collegeId: string;
  collegeName?: string;
  major: string;
  homeState: string;
  familyIncome: number;
  degreeType: DegreeType;
  housing: HousingOption;
  parentContribution: number;
  workContribution: number;
  outsideScholarship: number;
  yearsRemaining?: number;
  existingDebtBalance?: number;
  inputMode?: "estimate" | "award_letter";
  awardOverride?: AwardLetterOverride | null;
}

export interface AmortizationPoint {
  month: number;
  yearLabel: string;
  recommendedBalance: number;
  minimumBalance: number;
  monthlyPayment: number;
}

export interface NetWealthPoint {
  year: number;
  yearLabel: string;
  cumulativeEarnings: number;
  cumulativeLoanPaid: number;
  netWealthAfterLoans: number;
}

export type PathwayId =
  | "baseline"
  | "housing"
  | "fast_track"
  | "work_study"
  | "transfer_2_2"
  | "stacked_rescue"
  | "in_state_flagship"
  | "custom_knapsack";

export interface PathwayStrategyResult {
  id: PathwayId;
  name: string;
  shortLabel: string;
  leverDescription: string;
  status: "no-loans" | "plan" | "no-plan" | "error";
  errorMessage?: string;
  isParetoOptimal: boolean;
  collegeName: string;
  collegeId: string;
  transferSchoolName?: string;
  housing: HousingOption;
  graduationYears: number;
  startingIncome: number;
  totalBorrowed: number;
  privateLoanAmount: number;
  federalLoanAmount: number;
  totalRepaid: number;
  minimumTotalRepaid: number;
  lowestFixedTotalRepaid: number | null;
  interestBeforeGrad: number;
  interestAfterGrad: number;
  interestSavedVsMinimum: number;
  monthlyPayment: number;
  lowestFixedMonthly: number | null;
  repaymentMonths: number;
  debtFreeYear: number | null;
  incomeSharePct: number;
  savedTotalVsBaseline: number | null;
  savedMonthsVsBaseline: number | null;
  workLeverageMultiplier?: number;
  tenYearNetWealth: number;
  netWealthCurve: NetWealthPoint[];
  freeTuitionProgram: boolean;
  parentPlusSummary?: {
    studentFirstMonthly: number;
    parentFirstMonthly: number;
  } | null;
  paymentLimit: PaymentLimit | null;
  explanation: PlanExplanation | null;
  collegeYears: CollegeYearBreakdown[];
  loans: HeadlineLoanItem[];
  amortization: AmortizationPoint[];
  gradBuddyUrl: string | null;
  firstYearCostOfAttendance: number;
  estimatedGrantsPerYear: number;
  requestSnapshot: PlanPersonInput;
}

export interface OptimizeResponse {
  profile: StudentProfileInput;
  targetCollege: {
    unit_id: string;
    name: string;
    city: string;
    state: string;
    sector: "public" | "private";
    housings: CollegeHousingPriceOption[];
  };
  pathways: PathwayStrategyResult[];
  recommendedId: PathwayId | null;
  adjacentMajors: Array<{
    cip_code: string;
    name: string;
    pay: number;
    familyName: string | null;
    deltaPay: number;
    offering: string;
  }>;
  solverMeta: {
    engine: string;
    version: string;
    elapsedMs: number;
    cacheHits: number;
    liveCalls: number;
  };
}

export interface BreakEvenProbe {
  iteration: number;
  extraScholarshipPerYear: number;
  status: "no-loans" | "plan" | "no-plan";
  privateLoans: number;
  totalRepaid: number;
  monthlyPayment: number;
  matchedGoal: boolean;
}

export interface BreakEvenRequest {
  profile: StudentProfileInput;
  goal?: BreakEvenGoal;
  targetMonthlyCap?: number;
}

export interface BreakEvenResponse {
  mode: "feasibility" | "zero_private" | "monthly_cap" | "already_clear";
  targetMonthlyCap?: number;
  baselineStatus: "no-loans" | "plan" | "no-plan";
  baselinePrivateLoans: number;
  baselineTotalRepaid: number;
  baselineMonthlyPayment: number;
  thresholdPerYear: number | null;
  thresholdFourYearTotal: number | null;
  resultingTotalRepaid: number | null;
  resultingMonthlyPayment: number | null;
  resultingGradBuddyUrl: string | null;
  probes: BreakEvenProbe[];
  summary: string;
}

export interface KnapsackRequest {
  profile: StudentProfileInput;
  pace: "standard_4yr" | "fast_3yr" | "transfer_2_2";
  housing: HousingOption;
  workPerYear: number;
  outsideScholarshipPerYear: number;
  repaymentPlan: FederalRepaymentPlan;
  enableParentPlus: boolean;
  parentMonthlyBudget: number;
}

export interface KnapsackResponse {
  pathway: PathwayStrategyResult;
  activeLevers: string[];
  elapsedMs: number;
}

export interface StressTestRequest {
  baseRequest: PlanPersonInput;
  salaryDeltaPct: number;
  graduationYears: number;
  parentDelta: number;
  repaymentPlan: FederalRepaymentPlan;
}

export interface StressTestResponse {
  status: "no-loans" | "plan" | "no-plan";
  resilience: "resilient" | "strained" | "breaks";
  adjustedSalary: number;
  graduationYears: number;
  totalBorrowed: number;
  privateLoanAmount: number;
  totalRepaid: number;
  monthlyPayment: number;
  repaymentMonths: number;
  incomeSharePct: number;
  paymentLimit: PaymentLimit;
  explanation: PlanExplanation;
  gradBuddyUrl: string;
}

export interface PinnedOfferItem {
  pinKey: string;
  label: string;
  collegeName: string;
  major: string;
  homeState: string;
  pathway: PathwayStrategyResult;
}

export interface DiscoveredGemItem {
  unitId: string;
  collegeName: string;
  city: string;
  state: string;
  sector: "public" | "private";
  category: "in_state_public" | "need_based_private" | "national_value";
  isUndermatchingGem: boolean;
  gemReason: string;
  stickerCoa: number;
  grantsPerYear: number;
  pathway: PathwayStrategyResult;
}

export interface DiscoverResponse {
  major: string;
  homeState: string;
  familyIncome: number;
  gems: DiscoveredGemItem[];
  elapsedMs: number;
}
