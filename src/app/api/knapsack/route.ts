import { NextRequest, NextResponse } from "next/server";
import { runKnapsackCombo } from "@/lib/optimizer";
import type { KnapsackRequest } from "@/lib/gradbuddy-types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<KnapsackRequest>;
    if (!body.profile?.collegeId || !body.profile?.major || !body.profile?.homeState) {
      return NextResponse.json(
        { error: "profile with collegeId, major, and homeState is required." },
        { status: 400 }
      );
    }

    const request: KnapsackRequest = {
      profile: {
        ...body.profile,
        collegeId: String(body.profile.collegeId),
        major: String(body.profile.major),
        homeState: String(body.profile.homeState).toUpperCase().slice(0, 2),
        familyIncome: Math.max(0, Number(body.profile.familyIncome ?? 65000)),
        degreeType: body.profile.degreeType ?? "bachelors",
        housing: body.profile.housing ?? "on_campus",
        parentContribution: Math.max(0, Number(body.profile.parentContribution ?? 0)),
        workContribution: Math.max(0, Number(body.profile.workContribution ?? 0)),
        outsideScholarship: Math.max(0, Number(body.profile.outsideScholarship ?? 0)),
        inputMode: body.profile.inputMode === "award_letter" ? "award_letter" : "estimate",
        awardOverride: body.profile.awardOverride ?? null,
      },
      pace: body.pace ?? "standard_4yr",
      housing: body.housing ?? body.profile.housing ?? "on_campus",
      workPerYear: Math.max(0, Number(body.workPerYear ?? 0)),
      outsideScholarshipPerYear: Math.max(0, Number(body.outsideScholarshipPerYear ?? 0)),
      repaymentPlan: body.repaymentPlan ?? "standard",
      enableParentPlus: Boolean(body.enableParentPlus),
      parentMonthlyBudget: Math.max(0, Number(body.parentMonthlyBudget ?? 0)),
    };

    const result = await runKnapsackCombo(request);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Knapsack combo solver failed" },
      { status: 500 }
    );
  }
}
