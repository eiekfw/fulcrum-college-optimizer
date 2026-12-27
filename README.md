# Fulcrum — College Affordability Rescue & Multi-Pathway Optimization Studio

> **Cosmo Hacks 2026 Submission — College+ Division**  
> **Tracks:** Tech for Student & Community Life (College+ Division) & GradBuddy Financial Decision Award  
> **Live Demo:** [https://fulcrum-college-optimizer.vercel.app](https://fulcrum-college-optimizer.vercel.app)  
> **Live Solver Backend:** 100% powered in real time by the [GradBuddy Plan API](https://plan.gradbuddy.io/docs) (`highs-wasm` MILP/LP optimization engine)

---

## The Problem

Every spring, millions of students—especially first-generation applicants and families without expensive private college planners—receive admission offers that either **disguise high-interest loans and Parent PLUS debt as "financial aid"**, or turn out to be **mathematically infeasible** under real post-graduation metro living costs. Existing calculators stop at a single static estimate or a plain offer table, leaving students and school counselors without concrete levers to make college affordable.

## What Fulcrum Does (v2.0)

**Fulcrum** transforms single-point college cost estimation into a full **counterfactual rescue, award-letter auditing, and multi-pathway optimization studio**:

1. **Financial Aid Award Letter Auditor & Disguised-Loan Trap Detector**
   Switch between **Estimate from income** and **Audit award letter** (with a 1-click realistic sample offer). Fulcrum's deterministic parser extracts Tuition, Housing, and Free Grants while automatically flagging **disguised student/Parent PLUS loans bundled into "Total Aid"**, **unearned Work-Study counted as upfront discounts**, and **missing indirect expenses**—revealing True Audited Net Price vs. the letter's claimed net price before solving live.
2. **7-Lever Structural Pathway Optimizer (`POST /api/optimize`)**
   Across **6,000+ U.S. IPEDS institutions** and real College Scorecard majors, Fulcrum solves seven pathways simultaneously on GradBuddy's HiGHS optimizer:
   - **Baseline Plan** (under practical metro living-wage ceilings)
   - **Housing Arbitrage** (commuter / off-campus pricing)
   - **3-Year Fast-Track** (`graduation_time: 3`)
   - **Strategic Work-Study** (`+$4,500/yr` with exact dollar-for-dollar **Work Leverage Multiplier**)
   - **2+2 Community College Transfer** (real two-stage solve carrying lower-division borrowing via `preexisting_debt`)
   - **Dream-School Stacked Knapsack** (combines 2+2 Transfer + Work-Study on the student's target university)
   - **In-State Public Flagship Benchmark** (auto-matched in-state public flagship for the exact same major)
3. **Interactive "Pack Your Knapsack" Lever Stacker + Parent PLUS Family Split (`POST /api/knapsack`)**
   Directly inspired by GradBuddy's optimization framing (*"Packing Your Knapsack for College"*), families can stack degree pace, housing, campus work, outside scholarships (with 1-click **"Apply Break-Even Target"**), Standard/RAP/Forgiveness plans, and optional **Parent PLUS Family Co-Pay** (`show_parent_plus` + `parent_monthly_budget`) live on HiGHS.
4. **Multi-Goal Reverse Break-Even Solver (`POST /api/breakeven`)**
   Choose a target financial boundary—**Flip Infeasible to Feasible**, **Eliminate 100% of Private Loans ($0)**, or **Custom Monthly Payment Cap (≤ $400–$1,000/mo)**—and watch a bounded live binary search converge within ±$250/yr while preserving GradBuddy's native estimated grants.
5. **Multi-Offer Head-to-Head Showdown Arena & 10-Year Net Wealth ROI**
   Pin up to 3 strategies across different universities or custom knapsacks side-by-side to compare **Total Repaid**, **Private Loans**, **Payoff Timeline**, and **10-Year Post-Graduation Cumulative Net Wealth After Loans**—plus toggle directly between Debt Payoff and 10-Year Net Wealth curves in the deep-dive workbench.
6. **Metro Paycheck Reality, Live Shock Stress-Tester & Community Action Toolkit (`POST /api/stress-test`)**
   Visualizes Year-1 monthly income vs. state taxes and GradBuddy's metro living-wage floor (`payment_limit.living_metro`), stress-tests **-25% to +15% recession salary shocks** and **5th college years** live, surfaces **Adjacent Major Pay Radar**, exports **CSV Ledgers** and **Printable 1-Page Counselor Briefs**, generates **Data-Backed Financial Aid Appeal Letters**, and attaches **GradBuddy's cryptographically signed share link (`link.url`)** to every single pathway.

---

## Architecture & Engineering Highlights

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, Recharts, Lucide React
- **GradBuddy API Orchestration (`src/lib/gradbuddy-client.ts`, `src/lib/optimizer.ts`, `src/lib/award-parser.ts`):**
  - **Bounded Concurrency Pool (`maxConcurrent = 2`)** tuned to `plan.gradbuddy.io`'s live `workers: 2` HiGHS thread pool.
  - **SHA-256 Plan Memoization Cache** + **ETag-aware 24h IPEDS Directory Cache** with acronym-aware fuzzy search (`MIT`, `UCLA`, `UIUC`, `UMich`, `UT Austin`, etc.).
  - **Zero Mock Data & Privacy-First:** All tuition, grants, 2031 projected salaries, 10-year ROI curves, and signed URLs are solved live; family income is never stored or encoded in shareable URLs.

---

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No API keys or `.env` configuration are required—Fulcrum connects directly to the public GradBuddy Plan API (`https://plan.gradbuddy.io`) with `partner: "fulcrum-cosmohacks"`.

---

## AI Tools Disclosure (Cosmo Hacks Policy)

In full compliance with Cosmo Hacks 2026 guidelines, AI coding assistants (Antigravity / Gemini) were used during the official build window to accelerate Next.js TypeScript scaffolding, Recharts visualizations, CSS polish, and browser QA automation. All system architecture—including the award-letter disguised-loan auditor, bounded concurrency solver queue, two-stage 2+2 transfer modeling via `preexisting_debt`, interactive Knapsack & Parent PLUS co-pay optimizer, multi-goal binary-search break-even solver, 10-year net wealth ROI model, and GradBuddy OpenAPI integration—was designed, reviewed, tested live against `https://plan.gradbuddy.io`, and verified end-to-end by the team.
