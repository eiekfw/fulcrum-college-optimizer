# Fulcrum — College Affordability Rescue & Multi-Pathway Optimization Studio

> **Cosmo Hacks 2026 Submission — College+ Division**  
> **Tracks:** Tech for Student & Community Life (College+ Division) & GradBuddy Financial Decision Award  
> **Live Demo:** [https://fulcrum-college-optimizer.vercel.app](https://fulcrum-college-optimizer.vercel.app)  
> **Demo Video (2m 36s):** [Watch on YouTube](https://youtu.be/3wxoZIY517Y)  
> **Live Solver Backend:** 100% powered in real time by the [GradBuddy Plan API](https://plan.gradbuddy.io/docs) (`highs-wasm` MILP/LP optimization engine)

---

## The Problem

Every spring, millions of students receive college admission offers only to discover that standard 4-year out-of-state or private tuition packages are **mathematically infeasible** under realistic post-graduation metro living costs—or force families into tens of thousands of dollars in high-interest private student loans. Existing calculators stop at a single static estimate or a plain side-by-side table, leaving first-generation students and under-resourced school counselors without concrete, actionable strategies to make a dream degree work.

## What Fulcrum Does

**Fulcrum** transforms single-point college cost estimation into an interactive **counterfactual rescue & multi-pathway optimization studio**:

1. **6-Lever Structural Pathway Optimizer (`POST /api/optimize`)**
   For any of the **6,000+ U.S. IPEDS institutions** and real College Scorecard majors, Fulcrum orchestrates live GradBuddy HiGHS solves across six actionable strategies simultaneously:
   - **Baseline Plan** (4-year standard track under practical metro living-wage caps)
   - **Housing Arbitrage** (dynamically selects valid campus-priced commuter or off-campus alternatives)
   - **3-Year Fast-Track** (`graduation_time: 3` via AP, dual-enrollment, or summer credits)
   - **Strategic Work-Study** (`+$4,500/yr` term + summer earnings, computing the exact dollar-for-dollar **Work Leverage Multiplier**)
   - **2+2 Community College Transfer** (two-stage live solve: matches a real public associate-granting community college in the student's home state, carries actual lower-division debt via `preexisting_debt`, and solves the final 2 years at the dream university)
   - **In-State Public Flagship Benchmark** (matches a public flagship university in the student's home state for the exact same major)
2. **Interactive 2D Pareto Payoff Frontier**
   Automatically computes and tags Pareto-optimal strategies (no alternative has both lower total repaid and faster debt-free timeline) on a clickable scatter plot.
3. **Scholarship Break-Even Binary Search Finder (`POST /api/breakeven`)**
   Runs a bounded live binary search (preserving GradBuddy's native `Estimated Financial Aid & Scholarships` grant row) to converge within ±$250/yr on the exact annual scholarship or aid appeal needed to flip an `Infeasible` plan to `Feasible`, or eliminate 100% of private student loans—complete with a transparent iteration trace.
4. **Post-Grad Metro Paycheck Reality & Live Shock Stress-Tester (`POST /api/stress-test`)**
   Visualizes Year-1 gross monthly income against state taxes, GradBuddy's real metro basic living-wage floor (`payment_limit.living_metro`), loan payment, and disposable monthly buffer. Interactive sliders let students stress-test a **-25% to +15% salary shock**, **5th college year**, **family contribution drop**, or **Standard vs. RAP / RAP Forgiveness** federal repayment plans live.
5. **Adjacent Major Pay Radar & Community Action Toolkit**
   Surfaces real offered majors at the same campus sorted by projected Year-1 earnings, generates a data-backed **Financial Aid Appeal Letter** (copyable or printable as a Counselor Brief), and attaches **GradBuddy's cryptographically signed official share link (`link.url`)** to every solved pathway.

---

## Architecture & Engineering Highlights

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (Strict), Tailwind CSS v4, Recharts, Lucide React
- **GradBuddy API Orchestration (`src/lib/gradbuddy-client.ts`, `src/lib/optimizer.ts`):**
  - **Bounded Concurrency Pool (`maxConcurrent = 2`)** calibrated to `plan.gradbuddy.io`'s live `workers: 2` HiGHS thread pool, preventing solver overload and `429` bursts.
  - **SHA-256 Plan Memoization Cache** + **ETag-aware 24h College Directory Cache** across 6,000+ IPEDS institutions with acronym-aware fuzzy search (`MIT`, `UCLA`, `UIUC`, `UMich`, `UT Austin`, etc.).
  - **Zero Mock Data:** Every tuition figure, grant estimate, projected 2031 salary, monthly amortization curve, and signed share URL is solved live by GradBuddy.
  - **Privacy-First:** Family income is used strictly in-flight for grant estimation and is never persisted or encoded in shareable URLs.

---

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No API keys or `.env` configuration are required—Fulcrum connects directly to the public GradBuddy Plan API (`https://plan.gradbuddy.io`) with `partner: "fulcrum-cosmohacks"`.

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
```

---

## AI Tools Disclosure (Cosmo Hacks Policy)

In compliance with Cosmo Hacks 2026 rules, AI coding assistants (Antigravity / Gemini) were used during the official build window to accelerate Next.js TypeScript scaffolding, Recharts visualization components, CSS styling refinement, and browser QA verification. All architectural decisions—including the bounded concurrency solver queue, two-stage 2+2 community college transfer modeling via `preexisting_debt`, bounded binary-search break-even algorithm, and GradBuddy OpenAPI schema integration—were designed, reviewed, tested live against `https://plan.gradbuddy.io`, and verified end-to-end by the team.
