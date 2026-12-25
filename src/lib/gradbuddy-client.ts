import crypto from "crypto";
import type {
  CollegeDetail,
  CollegeSummary,
  MajorSummary,
  PlanAnswer,
  PlanRequestBody,
} from "./gradbuddy-types";

const BASE_URL = "https://plan.gradbuddy.io";
const USER_AGENT = "Fulcrum-CosmoHacks2026/1.0 (+https://cosmohacks.devpost.com)";
export const PARTNER_ID = "fulcrum-cosmohacks";

// Bounded concurrency queue tuned to GradBuddy's live `workers: 2` HiGHS pool
class ConcurrencyLimiter {
  private active = 0;
  private readonly queue: Array<() => void> = [];

  constructor(private readonly maxConcurrent: number) {}

  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrent) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.active++;
    try {
      return await fn();
    } finally {
      this.active--;
      const next = this.queue.shift();
      if (next) next();
    }
  }
}

const planLimiter = new ConcurrencyLimiter(2);

// In-memory server caches (survive across requests in Node runtime)
interface CachedEntry<T> {
  value: T;
  expiresAt: number;
}

const PLAN_CACHE_TTL_MS = 30 * 60 * 1000;
const LOOKUP_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_PLAN_CACHE = 400;

const planCache = new Map<string, CachedEntry<PlanAnswer>>();
const collegeDetailCache = new Map<string, CachedEntry<CollegeDetail>>();
let collegesCache: {
  items: CollegeSummary[];
  etag: string | null;
  expiresAt: number;
} | null = null;

// Common college acronyms mapped to official IPEDS unit_ids or exact phrases
const ALIAS_EXPANSIONS: Record<string, string> = {
  mit: "Massachusetts Institute of Technology",
  ucla: "University of California-Los Angeles",
  ucb: "University of California-Berkeley",
  berkeley: "University of California-Berkeley",
  ucsd: "University of California-San Diego",
  ucsb: "University of California-Santa Barbara",
  uci: "University of California-Irvine",
  ucd: "University of California-Davis",
  usc: "University of Southern California",
  nyu: "New York University",
  umich: "University of Michigan-Ann Arbor",
  "ut austin": "The University of Texas at Austin",
  ut: "The University of Texas at Austin",
  "georgia tech": "Georgia Institute of Technology",
  gatech: "Georgia Institute of Technology",
  unc: "University of North Carolina at Chapel Hill",
  osu: "Ohio State University-Main Campus",
  psu: "Pennsylvania State University-Main Campus",
  uf: "University of Florida",
  uw: "University of Washington-Seattle Campus",
  uiuc: "University of Illinois Urbana-Champaign",
  cmu: "Carnegie Mellon University",
  caltech: "California Institute of Technology",
  upenn: "University of Pennsylvania",
  penn: "University of Pennsylvania",
  uva: "University of Virginia-Main Campus",
  bu: "Boston University",
  bc: "Boston College",
  neu: "Northeastern University",
  asu: "Arizona State University Campus Immersion",
  umn: "University of Minnesota-Twin Cities",
  wisc: "University of Wisconsin-Madison",
  utd: "The University of Texas at Dallas",
  tamu: "Texas A & M University-College Station",
  purdue: "Purdue University-Main Campus",
  stanford: "Stanford University",
  harvard: "Harvard University",
  yale: "Yale University",
  princeton: "Princeton University",
  columbia: "Columbia University in the City of New York",
  cornell: "Cornell University",
  duke: "Duke University",
};

function stableStringify(obj: unknown): string {
  if (obj === null || typeof obj !== "object") {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return `[${obj.map(stableStringify).join(",")}]`;
  }
  const keys = Object.keys(obj as Record<string, unknown>).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${stableStringify((obj as Record<string, unknown>)[k])}`)
    .join(",")}}`;
}

function hashPayload(payload: unknown): string {
  return crypto.createHash("sha256").update(stableStringify(payload)).digest("hex");
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getAllColleges(): Promise<CollegeSummary[]> {
  const now = Date.now();
  if (collegesCache && collegesCache.expiresAt > now) {
    return collegesCache.items;
  }

  const headers: Record<string, string> = {
    "User-Agent": USER_AGENT,
    Accept: "application/json",
  };
  if (collegesCache?.etag) {
    headers["If-None-Match"] = collegesCache.etag;
  }

  const res = await fetch(`${BASE_URL}/v1/colleges`, {
    headers,
    cache: "no-store",
  });

  if (res.status === 304 && collegesCache) {
    collegesCache.expiresAt = now + LOOKUP_CACHE_TTL_MS;
    return collegesCache.items;
  }

  if (!res.ok) {
    if (collegesCache) return collegesCache.items;
    throw new Error(`GradBuddy /v1/colleges failed (${res.status})`);
  }

  const data = (await res.json()) as CollegeSummary[];
  collegesCache = {
    items: data,
    etag: res.headers.get("etag"),
    expiresAt: now + LOOKUP_CACHE_TTL_MS,
  };
  return data;
}

export async function searchColleges(
  query: string,
  options?: { state?: string; degree?: "bachelors" | "associates" | "masters"; limit?: number }
): Promise<CollegeSummary[]> {
  const all = await getAllColleges();
  const limit = options?.limit ?? 15;
  const rawQ = query.trim().toLowerCase();
  const expanded = ALIAS_EXPANSIONS[rawQ]?.toLowerCase() ?? null;
  const stateFilter = options?.state?.trim().toUpperCase();
  const degreeFilter = options?.degree;

  const filtered = all.filter((c) => {
    if (stateFilter && c.state !== stateFilter) return false;
    if (degreeFilter && !c.degrees.includes(degreeFilter)) return false;
    return true;
  });

  if (!rawQ) {
    // Return recognizable bachelor's institutions first
    return filtered
      .filter((c) => c.degrees.includes("bachelors"))
      .slice(0, limit);
  }

  const tokens = rawQ.split(/\s+/).filter(Boolean);
  const scored: Array<{ college: CollegeSummary; score: number }> = [];

  for (const c of filtered) {
    const nameL = c.name.toLowerCase();
    const shortL = c.short_name.toLowerCase();
    const aliasL = c.alias.toLowerCase();
    const cityL = c.city.toLowerCase();
    const stateL = c.state.toLowerCase();
    const haystack = `${nameL} ${shortL} ${aliasL} ${cityL} ${stateL} ${c.unit_id}`;

    let score = 0;

    if (c.unit_id === rawQ) {
      score = 1000;
    } else if (expanded && nameL === expanded) {
      score = 950;
    } else if (expanded && nameL.includes(expanded)) {
      score = 880;
    } else if (nameL === rawQ || shortL === rawQ || aliasL === rawQ) {
      score = 900;
    } else if (nameL.startsWith(rawQ) || shortL.startsWith(rawQ)) {
      score = 720;
    } else if (aliasL.split(/\s+/).includes(rawQ)) {
      score = 700;
    } else if (tokens.every((t) => haystack.includes(t))) {
      score = 450;
      if (nameL.includes(rawQ)) score += 120;
      if (shortL.includes(rawQ)) score += 80;
    }

    if (score > 0) {
      // Slight preference for degree-granting universities (bachelors) over non-degree trade entries
      if (c.degrees.includes("bachelors")) score += 45;
      if (c.degrees.includes("masters")) score += 10;
      scored.push({ college: c, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.college.name.localeCompare(b.college.name));
  return scored.slice(0, limit).map((s) => s.college);
}

export async function getCollegeDetail(unitId: string): Promise<CollegeDetail> {
  const now = Date.now();
  const cached = collegeDetailCache.get(unitId);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const res = await fetch(`${BASE_URL}/v1/colleges/${encodeURIComponent(unitId)}`, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`GradBuddy /v1/colleges/${unitId} failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const detail = (await res.json()) as CollegeDetail;
  collegeDetailCache.set(unitId, {
    value: detail,
    expiresAt: now + LOOKUP_CACHE_TTL_MS,
  });
  return detail;
}

export async function getCollegeMajors(
  unitId: string,
  degreeType: "bachelors" | "associates" | "masters" = "bachelors"
): Promise<MajorSummary[]> {
  const detail = await getCollegeDetail(unitId);
  const majors = detail.majors?.[degreeType];
  if (majors && majors.length > 0) return majors;

  const res = await fetch(
    `${BASE_URL}/v1/colleges/${encodeURIComponent(unitId)}/majors?degree_type=${degreeType}`,
    {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw new Error(`GradBuddy majors lookup failed (${res.status})`);
  }
  const payload = (await res.json()) as { majors: MajorSummary[] };
  return payload.majors;
}

export async function solveGradBuddyPlan(
  request: PlanRequestBody
): Promise<{ answer: PlanAnswer; fromCache: boolean }> {
  const normalized: PlanRequestBody = {
    partner: request.partner ?? PARTNER_ID,
    fill_defaults: request.fill_defaults ?? true,
    limit_payments_practical: request.limit_payments_practical ?? true,
    person: request.person,
  };

  const cacheKey = hashPayload(normalized);
  const now = Date.now();
  const hit = planCache.get(cacheKey);
  if (hit && hit.expiresAt > now) {
    return { answer: hit.value, fromCache: true };
  }

  const answer = await planLimiter.run(async () => {
    let attempt = 0;
    const maxAttempts = 3;

    while (attempt < maxAttempts) {
      attempt++;
      const res = await fetch(`${BASE_URL}/v1/plan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": USER_AGENT,
          Accept: "application/json",
        },
        body: JSON.stringify(normalized),
        cache: "no-store",
      });

      if (res.ok) {
        return (await res.json()) as PlanAnswer;
      }

      const rawText = await res.text().catch(() => "");
      let parsedErr: { error?: string; reason?: string; retry_after?: number } = {};
      try {
        parsedErr = JSON.parse(rawText);
      } catch {
        // ignore JSON parse errors
      }

      if (
        (res.status === 503 && parsedErr.reason === "overloaded") ||
        (res.status === 429 && parsedErr.reason !== "too_many_timeouts")
      ) {
        if (attempt < maxAttempts) {
          const waitSec = Math.min(parsedErr.retry_after ?? 1.5 * attempt, 4);
          await delay(waitSec * 1000);
          continue;
        }
      }

      throw new Error(
        parsedErr.error || `GradBuddy Plan API returned ${res.status}: ${rawText.slice(0, 180)}`
      );
    }

    throw new Error("GradBuddy Plan API retries exhausted.");
  });

  // Maintain bounded LRU cache size
  if (planCache.size >= MAX_PLAN_CACHE) {
    const firstKey = planCache.keys().next().value;
    if (firstKey) planCache.delete(firstKey);
  }
  planCache.set(cacheKey, {
    value: answer,
    expiresAt: now + PLAN_CACHE_TTL_MS,
  });

  return { answer, fromCache: false };
}
