import type { StudentProfileInput } from "./gradbuddy-types";

export interface StudentPreset {
  id: string;
  label: string;
  tagline: string;
  story: string;
  profile: StudentProfileInput;
}

export const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL",
  "GA","HI","ID","IL","IN","IA","KS","KY","LA","ME",
  "MD","MA","MI","MN","MS","MO","MT","NE","NV","NH",
  "NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI",
  "SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
] as const;

export const STUDENT_PRESETS: StudentPreset[] = [
  {
    id: "purdue-out-of-state-rescue",
    label: "Out-of-State CS Rescue",
    tagline: "Infeasible baseline rescued by 5 levers",
    story:
      "Illinois student admitted to Purdue University for Computer Science ($95k family income, $15k/yr family support). Standard 4-year out-of-state debt is infeasible—watch Work-Study, 3-Yr Fast-Track, 2+2 Transfer, Stacked Dream Knapsack, and UIUC rescue it.",
    profile: {
      collegeId: "243780",
      collegeName: "Purdue University-Main Campus",
      major: "Computer Science",
      homeState: "IL",
      familyIncome: 95000,
      degreeType: "bachelors",
      housing: "on_campus",
      parentContribution: 15000,
      workContribution: 0,
      outsideScholarship: 0,
    },
  },
  {
    id: "umn-private-loan-elimination",
    label: "Eliminate Private Debt",
    tagline: "Cut $22k+ high-rate private loans",
    story:
      "In-state Minnesota Economics student ($48k family income). The baseline plan works, but relies on over $22,000 in private loans—watch how commuting, fast-track, or work-study slash interest.",
    profile: {
      collegeId: "174066",
      collegeName: "University of Minnesota-Twin Cities",
      major: "Economics",
      homeState: "MN",
      familyIncome: 48000,
      degreeType: "bachelors",
      housing: "on_campus",
      parentContribution: 0,
      workContribution: 0,
      outsideScholarship: 0,
    },
  },
  {
    id: "mit-masters-grad-roi",
    label: "Grad School Master's ROI",
    tagline: "College+ Master's loans & interest drag",
    story:
      "Master's applicant for MIT Computer Science (CA resident, $85k income). Graduate loan rules eliminate subsidized loans and generate $136k+ in interest drag—test fast-track, work assistantships, and ROI.",
    profile: {
      collegeId: "166683",
      collegeName: "Massachusetts Institute of Technology",
      major: "Computer Science",
      homeState: "CA",
      familyIncome: 85000,
      degreeType: "masters",
      housing: "off_campus_not_with_family",
      parentContribution: 0,
      workContribution: 0,
      outsideScholarship: 0,
    },
  },
  {
    id: "berkeley-biology-transfer",
    label: "Pre-Med Biology Transfer",
    tagline: "High-cost metro living-wage squeeze",
    story:
      "Texas Biology applicant admitted to UC Berkeley ($75k family income). High Bay Area living costs tighten the practical payment ceiling—compare 2+2 transfer, UT Austin in-state, and hidden-gem high-aid schools.",
    profile: {
      collegeId: "110635",
      collegeName: "University of California-Berkeley",
      major: "Biology, General",
      homeState: "TX",
      familyIncome: 75000,
      degreeType: "bachelors",
      housing: "on_campus",
      parentContribution: 3000,
      workContribution: 0,
      outsideScholarship: 0,
    },
  },
];
