# Fulcrum v3.0 — Cosmo Hacks 2026 Devpost Submission Form Pack

## Basic Fields
- **Project Name:** `Fulcrum`
- **Elevator Pitch / Tagline:**
  `Audit PDF offer letters locally, uncover debt-free undermatching gems, and stack 7 rescue levers live on GradBuddy's HiGHS optimizer.`
- **Division:** `College+` (Undergraduate / Master's / PhD)
- **Country:** `Taiwan`
- **Built With (Tags):**
  `next.js`, `react`, `typescript`, `tailwindcss`, `recharts`, `pdfjs`, `gradbuddy-api`, `vercel`
- **Try it out links:**
  - Live Demo: `https://fulcrum-college-optimizer.vercel.app`
  - GitHub Repository: `https://github.com/eiekfw/fulcrum-college-optimizer`
- **Video Demo Link:** *(Upload `submission/demo.mp4` v3.0 to YouTube and paste the new link here!)*
- **Thumbnail / Cover Image:** `submission/cover.png` (1920×1080 v3.0)

---

## About the Project (Markdown — Copy Directly Into Devpost Story Box)

> **Division Declaration:** This project is submitted to the **College+ Division** of **Cosmo Hacks 2026**, directly addressing **Tech for Student & Community Life** (fighting college undermatching and financial-aid opacity for first-generation students, current college/graduate students, and under-resourced school counselors) and the **GradBuddy Award** for helping students make informed decisions about paying for education.

### Inspiration
Every spring, millions of students in our schools and communities—especially first-generation applicants without $3,000 private college planners—hit three hidden financial traps:
1. **Deceptive Financial Aid PDFs** that bundle high-interest Parent PLUS and student loans under "Total Financial Aid," concealing true borrowing costs.
2. **Infeasible 4-Year Borrowing** under real post-graduation metro living costs—where ordinary calculators stop at a red warning instead of surfacing concrete rescue strategies.
3. **College Undermatching** from sticker-price shock, where low- and middle-income students rule out high-endowment need-based universities ($98k+ sticker) that would actually cost **$0 in loans** after grants.

Inspired by GradBuddy's optimization framing (*"Packing Your Knapsack for College: Big Life Decisions as Optimization Problems"*), we built **Fulcrum** to solve all three problems in one live, zero-mock-data mathematical studio—for high school seniors, current undergrads, **and** graduate/master's students.

### What it does
**Fulcrum** is a live **College Affordability Rescue, Browser-Local PDF Award-Letter Auditor & Undermatching Optimization Studio** powered 100% in real time by the **GradBuddy Plan API** (`https://plan.gradbuddy.io`):

1. **100% Browser-Local PDF Award Letter Auditor & Trap Detector (`pdfjs-dist`)**
   Drag-and-drop any college Financial Aid Offer PDF—or click **Sample PDF** to download and test a real generated offer—parsed **100% locally inside the browser with zero server uploads**. Fulcrum deterministically extracts Tuition, Housing, and Free Grants while flagging **disguised Parent PLUS and student loans bundled as "aid"** and **unearned Federal Work-Study counted as upfront discounts**, exposing True Audited Net Price vs. the letter's claimed net price and re-solving all seven rescue levers automatically.
2. **7-Lever Structural Pathway Optimizer (`POST /api/optimize`)**
   Across **6,000+ U.S. IPEDS universities** and real College Scorecard majors, Fulcrum solves seven strategies simultaneously on GradBuddy's HiGHS optimizer: **Baseline**, **Housing Arbitrage**, **3-Year Fast-Track**, **Strategic Work-Study** (showing exact dollar-for-dollar **Work Leverage Multiplier**, e.g. *"$1 earned saves $2.39 repaid"*), **Two-Stage 2+2 Community College Transfer** (carrying real associate debt forward via `preexisting_debt`), **Dream-School Stacked Knapsack** (combining 2+2 + Work-Study on the target campus), and **In-State Public Flagship Benchmark**.
3. **Undermatching Rescue: Hidden-Gem College Scanner (`POST /api/discover`)**
   Scans 5 real in-state public and high-endowment need-based universities (e.g., Princeton, Stanford, Rice, UIUC) live for the student's exact major and family income—proving in under a second when a $98k-sticker university is actually **$0 debt-free** with **$2.19M** in 10-year net wealth, with 1-click pinning into the showdown table.
4. **Interactive "Pack Your Knapsack" Lever Stacker + Parent PLUS Family Co-Pay (`POST /api/knapsack`)**
   Families interactively stack degree pace, housing, campus work, outside scholarships (with 1-click **"Apply Break-Even Target"**), Standard/RAP/Forgiveness plans, and optional **Parent PLUS Family Co-Pay** (`show_parent_plus` + `parent_monthly_budget`) live on HiGHS.
5. **Multi-Goal Reverse Scholarship Break-Even Solver (`POST /api/breakeven`)**
   Pick a target financial boundary—**Flip Infeasible to Feasible**, **Zero Private Loans ($0)**, or **Custom Monthly Payment Cap (≤ $400–$1,000/mo)**—and watch a bounded live binary search converge within ±$250/yr across 7 transparent probes while preserving GradBuddy's native `Estimated Financial Aid & Scholarships` grant row.
6. **College+ Current Student & Master's Mode + Interest-Drag & 10-Year Net Wealth ROI**
   Supports **Bachelor's, Master's (graduate loan rules), Associate's**, remaining years (`1–4`), and **existing student debt** (`preexisting_debt`)—including an MIT Computer Science Master's preset where stacking levers saves over **$212,000**. Deep-dive analytics visualize **Principal vs. Pre-Grad & Post-Grad Compounding Interest Drag**, compare all **3 official GradBuddy repayment strategies** (Optimal Faster vs. Lowest Fixed vs. Minimum-Only), toggle between **Debt Payoff** and **10-Year Cumulative Net Wealth ROI**, stress-test **-25% to +15% recession salary shocks** against real metro living costs (`payment_limit.living_metro`), compare up to 3 pinned universities in the **Multi-Offer Head-to-Head Showdown**, and export **CSV Ledgers**, **Printable 1-Page Counselor Briefs**, **Data-Backed Financial Aid Appeal Letters**, and **GradBuddy's cryptographically signed share links (`link.url`)**.

### How we built it
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, Recharts, Lucide React, and `pdfjs-dist` (local legacy Web Worker in `/public/pdf.worker.min.mjs` with a built-in zero-worker PDF stream fallback).
- **Live GradBuddy Plan API Orchestration (`src/lib/gradbuddy-client.ts`, `src/lib/optimizer.ts`, `src/lib/award-parser.ts`, `src/lib/pdf-client.ts`):**
  - **Bounded Concurrency Queue (`maxConcurrent = 2`)** tuned directly to `plan.gradbuddy.io`'s live `workers: 2` HiGHS thread pool, preventing solver congestion and `429`/`503` overload.
  - **SHA-256 Plan Memoization Cache** + **ETag-aware 24h IPEDS Directory Cache** with acronym-aware fuzzy search (`MIT`, `UCLA`, `UIUC`, `UMich`, `UT Austin`).
  - **Privacy-First:** Uploaded PDFs are parsed strictly in-browser; family income is used strictly in-flight and never stored or encoded in shareable URLs.
- **Deployment:** Publicly live on Vercel at [https://fulcrum-college-optimizer.vercel.app](https://fulcrum-college-optimizer.vercel.app) with zero login required.

### Challenges we ran into
- **Browser-Local PDF Compatibility Without Server Uploads:** `pdfjs-dist` v5 relies on ES2025 `Promise.try` in its modern build, which failed in older browser worker contexts during Chrome QA. Switching to the legacy build with a lightweight `Promise.try` guard and direct PDF text-stream fallback achieved 100% reliable, zero-upload local PDF extraction.
- **Orchestrating Multi-School Scans & Binary Searches on a 2-Worker Solver:** Combining 7-pathway sweeps, 5-university undermatching scans, and 6-probe binary searches without hitting rate limits required a dedicated server-side bounded concurrency pool, SHA-256 memoization, and graceful `Retry-After` backoff.
- **Preserving Native Grants During Inverse Optimization:** Sending a custom `scholarships` array replaces GradBuddy's native grant estimate; we engineered a two-step preservation flow carrying forward `Estimated Financial Aid & Scholarships` on every binary-search probe.

### Accomplishments that we're proud of
- **100% Live Mathematical Data (Zero Mock Data):** Every tuition figure, grant estimate, projected 2031 salary, 10-year net wealth curve, interest-drag breakdown, metro living-wage ceiling, and signed share URL is solved live by GradBuddy.
- **Tangible Rescues Across Every Student Stage:** Flips an infeasible Purdue CS out-of-state baseline via 5 concrete levers and an exact `$4,000/yr` scholarship threshold; reveals `$0` debt-free `$2.19M`-ROI hidden gems (Princeton/Stanford/Rice) fighting undermatching; saves `$212,827` on an MIT Master's degree; and catches `$24,000/yr` of disguised loans directly from a dropped PDF offer letter.

### What we learned
- Sticker prices mislead students in both directions: they scare qualified low-income students away from debt-free high-endowment universities while bundled Parent PLUS loans mask unaffordable debt at out-of-state institutions.
- Putting **lowest debt**, **compounding interest drag**, and **10-year net wealth ROI** side-by-side empowers families and school counselors to make truly holistic decisions.

### What's next for Fulcrum
- **Scanned Photo / Mobile Camera OCR:** Extend browser-local extraction to photographed paper aid letters using WebAssembly OCR.
- **Title I High School Counselor Cohort Workspace:** Enable counseling offices to batch-compare and print anonymized decision packets for graduating classes.

---

### AI Tools Disclosure (Cosmo Hacks Policy)
In full compliance with Cosmo Hacks 2026 guidelines, AI coding assistants (Antigravity / Gemini) were used during the official build window to accelerate Next.js TypeScript scaffolding, Recharts visualizations, CSS polish, and browser QA automation. All system architecture—including the browser-local `pdfjs-dist` award-letter trap auditor, undermatching hidden-gem discovery engine, bounded concurrency solver queue, two-stage 2+2 transfer modeling via `preexisting_debt`, interactive Knapsack & Parent PLUS co-pay optimizer, multi-goal binary-search break-even solver, 10-year net wealth & interest-drag analytics, and live GradBuddy OpenAPI integration—was designed, reviewed, tested live against `https://plan.gradbuddy.io`, and verified end-to-end by the team.
