import { NextRequest, NextResponse } from "next/server";
import { searchColleges } from "@/lib/gradbuddy-client";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const state = searchParams.get("state") ?? undefined;
    const degree = searchParams.get("degree") as
      | "bachelors"
      | "associates"
      | "masters"
      | null;
    const limit = Math.min(30, Math.max(1, Number(searchParams.get("limit") ?? 14)));

    const items = await searchColleges(q, {
      state,
      degree: degree ?? undefined,
      limit,
    });

    return NextResponse.json({ colleges: items });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to search colleges" },
      { status: 500 }
    );
  }
}
