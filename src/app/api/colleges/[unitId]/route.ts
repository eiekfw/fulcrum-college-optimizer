import { NextRequest, NextResponse } from "next/server";
import { getCollegeDetail } from "@/lib/gradbuddy-client";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ unitId: string }> }
) {
  try {
    const { unitId } = await context.params;
    if (!/^\d+$/.test(unitId)) {
      return NextResponse.json({ error: "Invalid IPEDS unit_id" }, { status: 400 });
    }
    const detail = await getCollegeDetail(unitId);
    return NextResponse.json(detail);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load college details" },
      { status: 500 }
    );
  }
}
