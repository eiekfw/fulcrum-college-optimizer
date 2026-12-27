# Fulcrum — College Affordability Rescue, Award-Letter PDF Auditor & Undermatching Optimizer

> **Cosmo Hacks 2026 Submission — College+ Division**  
> **Tracks:** Tech for Student & Community Life (College+ Division) & GradBuddy Financial Decision Award  
> **Live Demo:** [https://fulcrum-college-optimizer.vercel.app](https://fulcrum-college-optimizer.vercel.app)  
> **Demo Video (2m 31s):** [Watch on YouTube](https://youtu.be/90w4Sax1qJE)  
> **Live Solver Backend:** 100% powered in real time by the [GradBuddy Plan API](https://plan.gradbuddy.io/docs) (`highs-wasm` MILP/LP optimization engine)

---

## The Problem

Every spring, millions of students—especially first-generation applicants in our schools and communities who cannot afford $3,000 private college planners—face three compounding traps:
1. **Deceptive Financial Aid Letters** that bundle high-interest Parent PLUS and student loans under "Total Financial Aid," masking true borrowing costs.
2. **Infeasible 4-Year Borrowing** under real post-graduation metro living costs—with existing calculators stopping at a red warning instead of showing actionable rescue pathways.
3. **College Undermatching** caused by sticker-price shock, where low- and middle-income students rule out high-endowment need-based universities ($98k+ sticker) that would actually be **$0 debt-free** after grants.

## What Fulcrum Does (v3.0)

**Fulcrum** turns single-point college cost estimation into an end-to-end **counterfactual rescue, local PDF award-letter auditing, undermatching discovery, and multi-pathway optimization studio** across **6,000+ U.S. IPEDS institutions** (serving high school seniors, current college transfers, **and** graduate/master's students):

1. **100% Browser-Local PDF Financial Aid Award Letter Auditor & Trap Detector (`pdfjs-dist`)**
   Drag-and-drop any college Financial Aid Offer PDF (or download & test our real generated sample PDF) completely inside the browser—**zero server uploads, complete family privacy**. Fulcrum deterministically extracts Tuition, Housing, and Free Grants while flagging **disguised student/Parent PLUS loans bundled as "aid"** and **unearned Work-Study treated as upfront discounts**, exposing True Audited Net Price vs. the letter's claimed net price and solving all 7 rescue pathways live.
2. **7-Lever Structural Pathway Optimizer (`POST /api/optimize`)**
   Simultaneously solves **Baseline**, **Housing Arbitrage**, **3-Year Fast-Track**, **Strategic Work-Study** (with dollar-for-dollar **Work Leverage Multiplier**), **Two-Stage 2+2 Community College Transfer** (carrying real associate debt via `preexisting_debt`), **Dream-School Stacked Knapsack** (2+2 + Work-Study), and **In-State Public Flagship Benchmark** live on GradBuddy's HiGHS solver.
3. **Undermatching Rescue: Hidden-Gem College Scanner (`POST /api/discover`)**
   Scans 5 real in-state public and high-endowment need-based universities (e.g., Princeton, Stanford, Rice, UIUC) live for the student's exact major and family income—proving in under a second when a $98k-sticker school is actually **$0 debt-free** with **$2.19M** in 10-year net wealth, with 1-click pinning into the showdown table.
4. **Interactive "Pack Your Knapsack" Lever Stacker + Parent PLUS Family Co-Pay (`POST /api/knapsack`)**
   Directly inspired by GradBuddy's optimization workshop (*"Packing Your Knapsack for College"*), families interactively combine degree pace, housing, campus work, outside scholarships (with 1-click **"Apply Break-Even Target"**), Standard/RAP/Forgiveness plans, and optional **Parent PLUS Family Co-Pay** (`show_parent_plus` + `parent_monthly_budget`).
5. **Multi-Goal Reverse Break-Even Solver (`POST /api/breakeven`)**
   Choose **Flip to Feasible**, **Zero Private Loans ($0)**, or **Custom Monthly Payment Cap (≤ $400–$1,000/mo)** and watch a bounded live binary search converge within ±$250/yr across 7 transparent probes while preserving GradBuddy's native grant row.
6. **College+ Current Student & Master's Mode + Principal vs. Interest-Drag & 10-Year Net Wealth ROI**
   Supports Bachelor's, **Master's (Graduate loan rules)**, Associate's, remaining years (`1–4`), and existing student debt (`preexisting_debt`). Deep-dive views compare **Debt Payoff vs. 10-Year Cumulative Net Wealth ROI**, visualize **Principal vs. Pre-Grad & Post-Grad Interest Drag**, compare all **3 official GradBuddy repayment strategies** (Optimal Faster vs. Lowest Fixed vs. Minimum-Only), stress-test **-25% to +15% recession shocks** in the real college metro, and export **Multi-Offer Head-to-Head Showdowns**, **CSV Ledgers**, **Printable 1-Page Counselor Briefs**, **Data-Backed Financial Aid Appeal Letters**, and **GradBuddy's cryptographically signed share links (`link.url`)**.

---

## Architecture & Engineering Highlights

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, Recharts, Lucide React, `pdfjs-dist` (local Web Worker in `/public/pdf.worker.min.mjs` with zero-CDN fallback)
- **Live GradBuddy Plan API Orchestration (`src/lib/gradbuddy-client.ts`, `src/lib/optimizer.ts`, `src/lib/award-parser.ts`, `src/lib/pdf-client.ts`):**
  - **Bounded Concurrency Pool (`maxConcurrent = 2`)** tuned to `plan.gradbuddy.io`'s live `workers: 2` HiGHS thread pool.
  - **SHA-256 Plan Memoization Cache** + **ETag-aware 24h IPEDS Directory Cache** across 6,000+ universities.
  - **Zero Mock Data & Privacy-First:** Every figure and signed share URL is solved live; family income and uploaded PDFs are never persisted or uploaded to our servers.

---

## AI Tools Disclosure (Cosmo Hacks Policy)

In full compliance with Cosmo Hacks 2026 guidelines, AI coding assistants (Antigravity / Gemini) were used during the official build window to accelerate Next.js TypeScript scaffolding, Recharts visualizations, CSS polish, and browser QA automation. All system architecture—including the browser-local `pdfjs-dist` award-letter trap auditor, undermatching hidden-gem discovery engine, bounded concurrency solver queue, two-stage 2+2 transfer modeling via `preexisting_debt`, interactive Knapsack & Parent PLUS co-pay optimizer, multi-goal binary-search break-even solver, 10-year net wealth & interest-drag analytics, and GradBuddy OpenAPI integration—was designed, reviewed, tested live against `https://plan.gradbuddy.io`, and verified end-to-end by the team.
