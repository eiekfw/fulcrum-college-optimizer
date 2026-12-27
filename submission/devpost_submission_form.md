# Fulcrum v2.0 — Cosmo Hacks 2026 Devpost Submission Form Pack

## Basic Fields
- **Project Name:** `Fulcrum`
- **Elevator Pitch / Tagline:**
  `Audit disguised loan traps, stack 7 structural degree levers, and solve exact scholarship break-even thresholds live on GradBuddy's HiGHS optimizer.`
- **Division:** `College+` (Undergraduate / Master's / PhD)
- **Country:** `Taiwan`
- **Built With (Tags):**
  `next.js`, `react`, `typescript`, `tailwindcss`, `recharts`, `gradbuddy-api`, `vercel`, `node.js`
- **Try it out links:**
  - Live Demo: `https://fulcrum-college-optimizer.vercel.app`
  - GitHub Repository: `https://github.com/eiekfw/fulcrum-college-optimizer`
- **Video Demo Link:** *(Upload `submission/demo.mp4` v2.0 to YouTube and paste the updated link here!)*
- **Thumbnail / Cover Image:** `submission/cover.png` (1920×1080 v2.0)

---

## About the Project (Markdown — Copy Directly Into Devpost Story Box)

> **Division Declaration:** This project is submitted to the **College+ Division** of **Cosmo Hacks 2026**, addressing **Tech for Student & Community Life** (helping first-generation students, families, and under-resourced school counselors make transparent, mathematically grounded higher-education decisions) and the **GradBuddy Award** for helping students make informed decisions about paying for education.

### Inspiration
Every spring, millions of students—especially first-generation applicants in our schools and local communities who lack $3,000 private college planners—receive financial aid letters that either **disguise high-interest Parent PLUS and student loans as "financial aid"**, or turn out **mathematically infeasible** once real post-graduation metro living costs are accounted for.

Inspired by GradBuddy's optimization framing (*"Packing Your Knapsack for College: Big Life Decisions as Optimization Problems"*), we built **Fulcrum** to go far beyond static cost calculators and passive offer tables: **audit hidden traps in your offer letter, stack concrete structural levers, and solve the exact mathematical thresholds that make college affordable.**

### What it does
**Fulcrum** is a live **College Affordability Rescue, Award-Letter Auditing & Multi-Pathway Optimization Studio** powered 100% in real time by the **GradBuddy Plan API** (`https://plan.gradbuddy.io`, zero mock data):

1. **Financial Aid Award Letter Auditor & Disguised-Loan Trap Detector**
   Switch between **Estimate from income** and **Audit award letter** (with a 1-click realistic sample offer). Fulcrum deterministically extracts Tuition, Housing, and Free Grants while flagging **disguised student and Parent PLUS loans bundled under "Total Aid"** and **unearned Federal Work-Study counted as upfront discounts**—revealing True Audited Net Price vs. the letter's claimed net price before running all seven rescue pathways automatically.
2. **7-Lever Structural Pathway Optimizer (`POST /api/optimize`)**
   Across **6,000+ U.S. IPEDS universities** and real College Scorecard majors, Fulcrum solves seven pathways simultaneously on GradBuddy's HiGHS mathematical solver:
   - **Baseline Plan** (under practical metro living-wage caps via `limit_payments_practical: true`)
   - **Housing Arbitrage** (campus-priced commuter / off-campus options)
   - **3-Year Fast-Track** (`graduation_time: 3` via AP / dual-enrollment / summer credits)
   - **Strategic Work-Study** (`+$4,500/yr` with exact dollar-for-dollar **Work Leverage Multiplier**)
   - **2+2 Community College Transfer** (true two-stage live solve: matches a real in-state public community college, carries actual lower-division debt via `preexisting_debt`, and solves the final 2 years at the target university)
   - **Dream-School Stacked Knapsack** (automatically combines 2+2 Transfer + Work-Study on the student's dream university to slash debt while keeping the dream diploma)
   - **In-State Public Flagship Benchmark** (auto-matched in-state public flagship for the exact same major)
3. **Interactive "Pack Your Knapsack" Lever Stacker + Parent PLUS Family Co-Pay (`POST /api/knapsack`)**
   Families can interactively combine degree pace, housing, campus work, outside scholarships (with a 1-click **"Apply Break-Even Target"** shortcut), Standard/RAP/Forgiveness federal plans, and optional **Parent PLUS Family Co-Pay** (`show_parent_plus` + `parent_monthly_budget`) solved live on HiGHS.
4. **Multi-Goal Reverse Scholarship Break-Even Solver (`POST /api/breakeven`)**
   Pick a target boundary—**Flip Infeasible to Feasible**, **Eliminate 100% of Private Loans ($0)**, or **Custom Monthly Payment Cap (≤ $400–$1,000/mo)**—and watch a bounded live binary search converge within ±$250/yr across 7 visible probes while preserving GradBuddy's native `Estimated Financial Aid & Scholarships` row.
5. **Multi-Offer Head-to-Head Showdown Arena & 10-Year Post-Grad Net Wealth ROI**
   Pin up to 3 strategies across different universities or custom knapsacks side-by-side to compare **Total Repaid**, **Private Loans**, **Monthly Payment**, and **10-Year Cumulative Net Wealth After Loans**—highlighting both **Lowest Debt** and **Top 10-Yr ROI** winners. Inside the deep-dive workbench, toggle directly between GradBuddy's optimal debt payoff curve and the 10-year net wealth curve.
6. **Metro Paycheck Reality, Live Shock Stress-Tester & Community Action Toolkit (`POST /api/stress-test`)**
   Visualizes Year-1 gross monthly salary against state taxes, GradBuddy's real metro basic living-wage floor (`payment_limit.living_metro`), loan payments, and disposable monthly buffer. Live sliders stress-test **-25% to +15% recession salary shocks** and **5th college years**. For community & counselor impact, Fulcrum includes an **Adjacent Major Pay Radar**, auto-generates **Data-Backed Financial Aid Appeal Letters** (explicitly citing audited disguised loans and exact break-even thresholds), exports **CSV Ledgers** and **Printable 1-Page Counselor Briefs**, and attaches **GradBuddy's cryptographically signed share link (`link.url`)** to every single pathway.

### How we built it
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, Recharts, Lucide React, following modern web accessibility guidelines (native `<dialog>`, semantic responsive ledger tables, visible focus indicators, reduced-motion support).
- **Live GradBuddy Plan API Orchestration (`src/lib/gradbuddy-client.ts`, `src/lib/optimizer.ts`, `src/lib/award-parser.ts`):**
  - **Bounded Concurrency Queue (`maxConcurrent = 2`)** tuned directly to `plan.gradbuddy.io`'s live `workers: 2` HiGHS thread pool, preventing solver congestion and `429`/`503` overload.
  - **SHA-256 Plan Memoization Cache** + **ETag-aware 24-hour IPEDS Directory Cache** supporting acronym-aware fuzzy search (`MIT`, `UCLA`, `UIUC`, `UMich`, `UT Austin`, etc.).
  - **Privacy-First:** Family income is used strictly in-flight for live grant estimation and is never stored or encoded in shareable URLs.
- **Deployment:** Publicly live on Vercel at [https://fulcrum-college-optimizer.vercel.app](https://fulcrum-college-optimizer.vercel.app) with zero login required.

### Challenges we ran into
- **Respecting Real Optimization Solver Constraints:** Coordinating 7 parallel pathway solves, interactive knapsack combos, and multi-goal binary searches against GradBuddy's live 2-worker HiGHS WASM pool without triggering rate limits required a custom server-side concurrency limiter with SHA-256 memoization and `Retry-After` handling.
- **Preserving Native Grants During Inverse Binary Search:** Per GradBuddy's OpenAPI specification, passing a custom `scholarships` array replaces the native grant estimate; we engineered a two-step preservation workflow that carries forward `Estimated Financial Aid & Scholarships` on every binary-search probe.
- **Auditing Real-World Aid Letter Deception Deterministically:** College offer letters vary widely in wording; designing a deterministic parser that reliably separates true free grants from bundled Parent PLUS / Direct Unsubsidized loans and unearned work-study—without hallucinating numbers—made the auditor fast, transparent, and trustworthy.

### Accomplishments that we're proud of
- **100% Live Mathematical Data (Zero Mock Data):** Every tuition figure, grant estimate, projected 2031 salary, 10-year net wealth curve, metro living-wage cap, and signed share URL is solved live by GradBuddy.
- **Concrete Rescues in Seconds:** On our default Illinois-to-Purdue Computer Science case, Fulcrum flips an `Infeasible` 4-year baseline into 5 concrete rescues—including a Stacked Dream-School Knapsack at `$83,249` repaid (`$1.25M` 10-yr net wealth) and an exact `$4,000/yr` scholarship break-even threshold—while catching `$24,000/yr` of disguised loans in our award-letter audit mode.
- **Real Student & Community Utility:** Built as a zero-cost, printable, CSV-exportable decision kit for first-generation families and school counseling offices.

### What we learned
- Tuition sticker price alone misleads students in both directions: generous grants can make top schools affordable for low-income families, while metro living costs (`limit_payments_practical`) and disguised Parent PLUS loans can silently turn seemingly manageable offers infeasible.
- Evaluating both **lowest debt** and **10-year net wealth ROI** gives students a far clearer view of true educational return than debt totals alone.

### What's next for Fulcrum
- **PDF / Photo Award Letter OCR Upload:** Add client-side PDF/image extraction feeding directly into our deterministic trap auditor.
- **Title I High School Counselor Cohort Workspace:** Allow school counselors to save anonymized multi-student pathway comparisons for college advising sessions.

---

### AI Tools Disclosure (Cosmo Hacks Policy)
In full compliance with Cosmo Hacks 2026 guidelines, AI coding assistants (Antigravity / Gemini) were used during the official build window to accelerate Next.js TypeScript scaffolding, Recharts visualizations, CSS polish, and browser QA automation. All system architecture—including the award-letter disguised-loan auditor, bounded concurrency solver queue, two-stage 2+2 transfer modeling via `preexisting_debt`, interactive Knapsack & Parent PLUS co-pay optimizer, multi-goal binary-search break-even solver, 10-year net wealth ROI engine, and live GradBuddy OpenAPI integration—was designed, reviewed, tested live against `https://plan.gradbuddy.io`, and verified end-to-end by the team.
