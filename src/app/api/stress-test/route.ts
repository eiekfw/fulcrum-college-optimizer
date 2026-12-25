import { NextRequest, NextResponse } from "next/server";
import { runStressTest } from "@/lib/optimizer";
import type { StressTestRequest } from "@/lib/gradbuddy-types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<StressTestRequest>;
    if (!body.baseRequest || !body.baseRequest.college || !body.baseRequest.major) {
      return NextResponse.json(
        { error: "baseRequest with college and major is required." },
        { status: 400 }
      );
    }

    const result = await runStressTest({
      baseRequest: body.baseRequest,
      salaryDeltaPct: Number(body.salaryDeltaPct ?? 0),
      graduationYears: Number(body.graduationYears ?? 4),
      parentDelta: Number(body.parentDelta ?? 0),
      repaymentPlan: body.repaymentPlan ?? "standard",
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Stress test failed" },
      { status: 500 }
    );
  }
}
