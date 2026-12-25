# Fulcrum — Cosmo Hacks 2026 Devpost Submission Form Pack

## Basic Fields
- **Project Name:** `Fulcrum`
- **Elevator Pitch / Tagline:**
  `Turn infeasible college offers into feasible, debt-light degree pathways with live 6-lever optimization and break-even scholarship search.`
- **Division:** `College+` (Undergraduate / Master's / PhD)
- **Country:** `Taiwan`
- **Built With (Tags):**
  `next.js`, `react`, `typescript`, `tailwindcss`, `recharts`, `gradbuddy-api`, `vercel`, `node.js`, `highs-wasm`
- **Try it out links:**
  - Live Demo: `https://fulcrum-college-optimizer.vercel.app`
  - GitHub Repository: `https://github.com/eiekfw/fulcrum-college-optimizer`
- **Video Demo Link:** `https://youtu.be/3wxoZIY517Y`
- **Thumbnail / Cover Image:** `submission/cover.png` (1920×1080)

---

## About the Project (Markdown — Copy Directly Into Devpost Story Box)

> **Division Declaration:** This project is submitted to the **College+ Division** of **Cosmo Hacks 2026**, targeting both **Tech for Student & Community Life (College+ Division)** and the **GradBuddy Award** for helping students make informed decisions about paying for higher education.

### Inspiration
Every spring, millions of college applicants—especially first-generation students and families without $3,000 private college financial planners—receive admission offers only to discover that standard four-year out-of-state or private borrowing is **mathematically infeasible** under realistic post-graduation metro living costs, or forces them into tens of thousands of dollars in high-interest private student loans.

Existing college calculators stop at a single static number or a passive side-by-side table. Inspired by GradBuddy's optimization philosophy (*"Packing Your Knapsack for College: Big Life Decisions as Optimization Problems"*), we asked: **when a dream degree comes back infeasible, what are the exact structural levers that turn "impossible" into a concrete, verifiable, debt-light blueprint?**

### What it does
**Fulcrum** is a live **College Affordability Rescue & Multi-Pathway Optimization Studio** powered 100% in real time by the **GradBuddy Plan API** (`https://plan.gradbuddy.io`, zero mock data):

1. **6-Lever Structural Pathway Optimizer (`POST /api/optimize`)**
   For any of the **6,000+ U.S. IPEDS universities** and real College Scorecard majors, Fulcrum solves six actionable pathways live on GradBuddy's HiGHS mathematical solver:
   - **Baseline Plan:** 4-year standard track under GradBuddy's practical metro living-wage payment ceiling (`limit_payments_practical: true`).
   - **Housing Arbitrage:** Dynamically switches to valid campus-priced commuter or off-campus housing.
   - **3-Year Fast-Track:** Models AP, dual-enrollment, or summer credit acceleration (`graduation_time: 3`).
   - **Strategic Work-Study:** Adds part-time campus work + summer earnings (`+$4,500/yr`) and computes the exact dollar-for-dollar **Work Leverage Multiplier** (e.g., *"$1 earned saves $1.68 in total loan repayment"*).
   - **2+2 Community College Transfer:** Two-stage live solve—matches a real public associate-granting community college in the student's home state, carries actual lower-division debt forward via `preexisting_debt`, and solves the final 2 years at the target university.
   - **In-State Public Flagship Benchmark:** Matches a public flagship university in the student's home state for the exact same major.
2. **Interactive 2D Pareto Payoff Frontier**
   Plots Total Repaid vs. Years to Debt-Free across all feasible pathways and automatically highlights every mathematically non-dominated (Pareto-optimal) strategy.
3. **Scholarship Break-Even Binary Search Finder (`POST /api/breakeven`)**
   When a baseline offer is `Infeasible` (`no-plan`) or carries private student loans, Fulcrum preserves GradBuddy's native `Estimated Financial Aid & Scholarships` grant row and executes a bounded live binary search (converging within ±$250/yr in ~6 probes) to find the exact annual scholarship or institutional aid appeal needed—complete with a transparent convergence trace.
4. **Post-Grad Metro Reality & Live Shock Stress-Tester (`POST /api/stress-test`)**
   Visualizes Year-1 gross monthly salary against state taxes, GradBuddy's metro basic living-wage floor (`payment_limit.living_metro`), loan payment, and true monthly life buffer. Interactive sliders let students stress-test a **-25% to +15% recession salary shock**, a **5th college year**, **family contribution drops**, and **Standard vs. RAP / RAP Forgiveness** federal repayment plans live.
5. **Adjacent Major Pay Radar & Community Action Toolkit**
   Compares real offered majors on the same campus by projected Year-1 pay, generates a polite, data-backed **Financial Aid Appeal Letter** (populated with real Cost of Attendance, in-state benchmark, and exact break-even target) ready to copy or print as a Counselor Brief, and attaches **GradBuddy's cryptographically signed share URL (`link.url`)** to every single pathway.

### How we built it
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, Recharts, Lucide React, following modern web accessibility standards (native `<dialog>`, semantic responsive ledger tables, visible focus states, reduced-motion support).
- **Live GradBuddy Plan API Orchestration (`src/lib/gradbuddy-client.ts`, `src/lib/optimizer.ts`):**
  - **Bounded Concurrency Queue (`maxConcurrent = 2`)** tuned directly to `plan.gradbuddy.io`'s live `workers: 2` HiGHS thread pool, preventing solver congestion and `429` bursts.
  - **SHA-256 Plan Memoization Cache** + **ETag-aware 24-hour IPEDS College Directory Cache** with acronym-aware fuzzy search (`MIT`, `UCLA`, `UIUC`, `UMich`, `UT Austin`, etc.).
  - **Privacy-First Architecture:** Family income is used strictly in-flight for live grant estimation and is never persisted or encoded in shareable URLs.
- **Deployment:** Hosted publicly on Vercel at [https://fulcrum-college-optimizer.vercel.app](https://fulcrum-college-optimizer.vercel.app) with zero login required.

### Challenges we ran into
- **Respecting Real Optimization Solver Constraints:** GradBuddy's live HiGHS WASM solver runs a 2-worker pool, so firing 6+ parallel plans plus binary-search probes naively could trigger `503 overloaded` or `429` responses. Building a server-side bounded concurrency pool with SHA-256 memoization and Retry-After handling made multi-pathway sweeps fast (~3–4s cold, instant cached) and rock-solid.
- **Preserving Native Grants During Binary Search:** Per GradBuddy's OpenAPI specification, sending a custom `scholarships` array overrides the native grant estimate. We implemented a two-step preservation flow that extracts GradBuddy's `Estimated Financial Aid & Scholarships` row before appending target outside scholarship probes.
- **Modeling Realistic 2+2 Transfers:** Rather than faking a transfer discount, we engineered a true two-stage solve: first solving 2 years at an in-state public community college, then injecting any real lower-division borrowing into the target university's final 2 years via `preexisting_debt`.

### Accomplishments that we're proud of
- **Zero Mock Data:** Every tuition figure, grant estimate, projected 2031 salary, monthly amortization curve, metro living-wage cap, and signed share link is solved live by GradBuddy.
- **Real Rescues in Seconds:** In our default Illinois-to-Purdue Computer Science case, Fulcrum takes a real `Infeasible` 4-year offer and proves in seconds that 4 distinct levers make it feasible—and that just **$4,000/yr** in additional scholarships flips the 4-year baseline itself to feasible.
- **Accessible Community Utility:** Built not just for individual applicants, but as a zero-cost printable briefing and appeal tool for first-generation families and high school counselors.

### What we learned
- Financial feasibility isn't just about tuition—post-graduation metro living costs (`limit_payments_practical`) can silently make seemingly moderate debt loads unpayable unless modeled alongside real local rent and taxes.
- Small, targeted structural interventions (like 10 hours/week of work-study or 2+2 transfer) have nonlinear compounding effects when they displace high-interest private loans.

### What's next for Fulcrum
- **Multi-Offer Family Portfolio Mode:** Compare multiple real admission packages side-by-side while running the 6-lever optimizer on each school simultaneously.
- **Custom Loan & Parent PLUS Co-Optimization:** Let families compare Parent PLUS vs. credit union vs. federal-only mixes directly inside the shock stress-tester.
- **School Counselor Batch Workspace:** Enable Title I high school counseling offices to save and print anonymized pathway comparisons for graduating cohorts.

---

### AI Tools Disclosure (Cosmo Hacks Policy)
In full compliance with Cosmo Hacks 2026 guidelines, AI coding assistants (Antigravity / Gemini) were used during the official build window to accelerate Next.js TypeScript scaffolding, Recharts visualization components, CSS styling polish, and browser QA automation. All system architecture—including the bounded concurrency solver queue, two-stage 2+2 transfer modeling via `preexisting_debt`, bounded binary-search break-even algorithm, and GradBuddy OpenAPI integration—was designed, reviewed, tested live against `https://plan.gradbuddy.io`, and verified end-to-end by the team.
