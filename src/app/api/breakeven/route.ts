import { NextRequest, NextResponse } from "next/server";
import { runBreakEvenBinarySearch } from "@/lib/optimizer";
import type {
  BreakEvenGoal,
  BreakEvenRequest,
  StudentProfileInput,
} from "@/lib/gradbuddy-types";

export async function POST(req: NextRequest) {
  try {
    const raw = (await req.json()) as Partial<BreakEvenRequest> & Partial<StudentProfileInput>;
    const body = raw.profile ? raw.profile : raw;
    const goal = (raw.goal ?? "auto") as BreakEvenGoal;
    const targetMonthlyCap = raw.targetMonthlyCap ? Number(raw.targetMonthlyCap) : undefined;

    if (!body.collegeId || !body.major || !body.homeState) {
      return NextResponse.json(
        { error: "collegeId, major, and homeState are required." },
        { status: 400 }
      );
    }

    const profile: StudentProfileInput = {
      collegeId: String(body.collegeId),
      collegeName: body.collegeName,
      major: String(body.major),
      homeState: String(body.homeState).toUpperCase().slice(0, 2),
      familyIncome: Math.max(0, Number(body.familyIncome ?? 65000)),
      degreeType: body.degreeType ?? "bachelors",
      housing: body.housing ?? "on_campus",
      parentContribution: Math.max(0, Number(body.parentContribution ?? 0)),
      workContribution: Math.max(0, Number(body.workContribution ?? 0)),
      outsideScholarship: Math.max(0, Number(body.outsideScholarship ?? 0)),
      inputMode: body.inputMode === "award_letter" ? "award_letter" : "estimate",
      awardOverride: body.awardOverride ?? null,
    };

    const result = await runBreakEvenBinarySearch(profile, { goal, targetMonthlyCap });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Break-even solver failed" },
      { status: 500 }
    );
  }
}
