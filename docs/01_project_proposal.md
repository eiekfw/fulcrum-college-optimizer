# Cosmo Hacks 2026 — 第一階段專案企劃書（Project Proposal）

> **參賽組別**：**College+ Division**（大學／碩博士生組）  
> **瞄準賽道**：**主軸《Tech for Student & Community Life》（College+ $1,400 現金獎池）** ＋ **GradBuddy 專題現金獎（$300 USD）**（雙軌並進策略）  
> **正式產品名稱**：**Fulcrum** — *College Affordability Rescue & Multi-Pathway Optimization Studio*  
> **一句話定位**：當夢想大學的學貸試算變成「不可行（Infeasible）」或背上沉重私貸時，即時驅動真實數學最佳化求解器，自動找出扭轉命運的結構槓桿（2+2 轉學、住家通勤、學期打工、3 年加速畢業、精準獎學金門檻與同州公立基準），把「念不起」算成「具體可執行的無債藍圖」。

---

## 1. 官方規則與評分標準查證摘要

依據 `HACKATHON_BRIEF.md` 並交叉查證官方網站（`https://cosmohacks.devpost.com/`、`https://www.cosmohacks.com/`）與 GradBuddy 合作夥伴 OpenAPI 規格（`https://plan.gradbuddy.io/openapi.yaml`），確認核心規則如下：

### 1.1 關鍵時程與參賽合規紅線
| 項目 | 官方查證結果 | 本專案合規策略 |
|---|---|---|
| **賽程與截止** | 2026/12/19 10:00 CST – **2027/01/18 16:00 CST**（台灣時間 2027/01/19 06:00） | 所有 Git Commit 嚴格落於賽程內，預留充裕測試與錄影時間 |
| **報名與組別紅線** | 必須加入官方 Discord，且 Devpost 問卷須填 `Division = College+` 與 `Country = Taiwan` | 提交前於檢查表逐一核對 |
| **影片強制宣告紅線** | **前 5 秒必須口頭明確宣告參賽組別**（`"This is our submission for the College+ Division of Cosmo Hacks 2026..."`） | 鎖定於配音稿第一句並於剪輯 QA 強制查核 |
| **影片時長紅線** | **嚴格限 2–3 分鐘（120–180 秒）**，不可短於 120 秒、不可超過 180 秒 | 精準設計為 **145–160 秒**（1920×1080, 30 FPS, 英文配音＋英文字幕） |
| **AI 使用揭露** | 允許使用 AI 輔助開發，須於 Devpost 說明中誠實揭露工具與用途，並能清楚闡述架構與程式碼 | 於 `README.md` 與 Devpost 提交說明內完整揭露 |
| **GradBuddy API 實測驗證** | 實測 `https://plan.gradbuddy.io` **完全公開可用、免 API Key**，底層為真實 `highs-wasm` MILP/LP 數學求解器，提供 `GET /v1/colleges`、`GET /v1/colleges/{id}/majors`、`POST /v1/plan` 並回傳加密簽章的官方 `gradbuddy.io` 分享連結 | **真接即時 Live API**，並設計伺服器端 ETag 快取、SHA-256 結果記憶化與限流排程佇列（對應官方 `workers: 2` 特性） |

### 1.2 官方評分標準（總分 100 分，五大項各 20 分）
1. **Creativity（20 分）**：點子具原創性，或以極具巧思的方式超越既有工具。
2. **Functionality（20 分）**：核心功能真實可運作、穩定流暢，評審免註冊即可親手操作完整流程。
3. **Technical Implementation（20 分）**：工程架構、演算法設計、資料流與邊界防護紮實，團隊能清楚解釋所有技術決策。
4. **Impact and Theme Fit（20 分，亦為同分決勝項目 Tie-breaker）**：精準解決 *Tech for Student & Community Life* 真實痛點，並深度契合 GradBuddy「協助學生做出明智高等教育財務決策」的任務。
5. **Presentation（20 分）**：Devpost 文件、網站首屏體驗與 2–3 分鐘實機操作影片條理分明、節奏緊湊。

---

## 2. 候選題目發想與深度篩選（6 選 1）

我們刻意避開「普通 AI 聊天機器人」、「無特色 CRUD 校園行事曆」，同時也避開已知在其他 Cosmo Hacks 作品中已出現的單純獎助學金信件解析器（如 *FinePrint*）或靜態多校對照表（如 *AidAtlas*），從 6 個不同切角進行嚴格評估：

| # | 候選題目 | 核心構想 | 創意獨特性 | 痛點與主題契合 | GradBuddy 雙軌加乘 | 技術深度與可行性 | 短時間完整展示力 | 綜合決策 |
|---|---|---|---|---|---|---|---|---|
| **1** | **Fulcrum**（大學負擔力救援與多路徑最佳化工作台） | 當學生夢想大學＋科系出現高私貸或 `no-plan`（不可行）時，自動驅動 GradBuddy HiGHS 求解器執行 **6 大結構槓桿平行最佳化掃描**＋**二分搜尋獎學金損益兩平點**＋**2D 柏拉圖前緣互動圖**＋**都會生活費壓力測試**＋**一鍵財務申訴函** | **★★★★★**（從「算一筆帳」躍升為「反事實多路徑救援求解引擎」，緊扣 GradBuddy 官方工作坊 *Knapsack Optimization* 精神） | **★★★★★**（直擊大學生與第一代大學生最痛的學貸與升學抉擇，兼顧輔導老師與家庭社群使用） | **★★★★★**（深度原生整合 `plan.gradbuddy.io` 全端點＋簽章連結＋`limit_payments_practical`） | **★★★★★**（真實 Live API、並行佇列、二分搜尋演算法、柏拉圖前緣視覺化、全真實數據無假資料） | **★★★★★**（評審 30 秒內見證「不可能念的大學」被精準算成「無私貸可行路徑」） | **✅ 最終拍板獲選** |
| **2** | **ScholarMesh**（社區微型獎學金媒合網） | 彙整地方扶輪社、系所與社區微額獎學金，並串接 GradBuddy 呈現每 $1,000 獎學金的省息槓桿 | ★★★☆☆ | ★★★★☆ | ★★★★☆ | ★★☆☆☆（缺乏真實全台／全美即時微型獎學金 API，極易淪為自建假資料清單，違反誠實鐵律） | ★★★☆☆ | ❌ 淘汰 |
| **3** | **DormSplit**（校外租屋與通勤財務共居平台） | 比較校內宿舍＋餐卡與校外合租＋通勤時間／成本 | ★★★☆☆ | ★★★☆☆ | ★★☆☆☆（核心不在學費、助學金與學貸規劃，易失去 GradBuddy 專題競爭力） | ★★★★☆ | ★★★☆☆ | ❌ 淘汰 |
| **4** | **MajorShift**（在校生轉系與延畢財務轉折模擬器） | 專為大二／大三在校生計算已背學貸＋轉系延畢 1 年的淨現值與還款變化 | ★★★★☆ | ★★★★☆ | ★★★★☆ | ★★★★☆ | ★★★★☆（受眾較窄，排除高三升學與轉學生；其核心情境可完整吸收為 **Fulcrum 的「在校轉系／延畢壓力測試模式」**） | 🔄 吸收整合進 #1 |
| **5** | **CampusCivic**（校園社區互助時間銀行） | 學生以家教、搬家、共乘交換社區互助點數 | ★★★☆☆ | ★★★★☆ | ★☆☆☆☆（完全無法角逐 GradBuddy $300 獎項，放棄極高勝率雙軌優勢） | ★★★☆☆（雙邊市集冷啟動難在 2.5 分鐘展示真實價值） | ★★☆☆☆ | ❌ 淘汰 |
| **6** | **AidNegotiator**（錄取獎助學金對比與議價產生器） | 輸入多校錄取通知單並比較淨成本、生成申訴郵件 | ★★☆☆☆（與既有參賽作品 *FinePrint* / *AidAtlas* 高度重疊，創意分恐偏低） | ★★★★☆ | ★★★★☆ | ★★★★☆ | ★★★☆☆ | ❌ 淘汰 |

---

## 3. 最終拍板方案：**Fulcrum**

### 3.1 產品定位與核心價值
- **產品名稱**：**Fulcrum**（支點 — *"Find the exact levers that make your degree financially feasible."*）
- **核心解決的痛點**：
  1. **「不可行（Infeasible）」的絕望黑盒**：當家庭收入中等偏低或第一代大學生輸入夢想校系（特別是外州公立名校或私立大學）時，現有計算機只會冷冰冰回報「總學費 $180,000」或「無可行還款方案（`no-plan`）」，卻不告訴學生**該拉動哪幾個具體槓桿**才能讓這張文憑變得負擔得起。
  2. **隱藏的高利私貸陷阱與都會生活現實脫節**：學生往往低估「私貸複利」與「畢業後當地房租與稅負」的雙重夾殺；即便 DTI（債務收入比）看似只有 18%，在舊金山或紐約都會區扣除基本生活費後實際上早已入不敷出。
  3. **缺乏數據支撐的家庭溝通與獎助學金申訴工具**：沒有 $3,000 升學財務顧問的普通家庭與高中輔導室，缺乏一套客觀、可驗證的數據藍圖，來討論「2+2 社區大學轉學值不值得？」或「還差多少獎學金就能免背私貸？」。

### 3.2 目標受眾
1. **準大學生與第一代大學生家庭**：在做出人生第一筆六位數財務決策前，需要清楚看見每一種替代路徑的真實總還款與還清年份。
2. **在校大學生（大一～大三）**：面臨「要不要轉系？」、「搬回家／校外合租省多少？」、「每周打工 12 小時到底能幫我少繳多少利息？」、「延畢一年會不會壓垮現金流？」等真實抉擇。
3. **高中升學輔導員與非營利教育社群（Community Impact）**：可將完整分析藍圖透過連結與列印版報告分享給學生家庭，並直接點開官方簽章的 GradBuddy 連結進行後續追蹤。

### 3.3 最大特色與競品差異化（為什麼 Fulcrum 能擊敗普通計算機與獎學金對照表）
| 比較維度 | 一般學費計算機 | 單一錄取單對比工具（如 AidAtlas / FinePrint） | **Fulcrum（本作品）** |
|---|---|---|---|
| **核心思維** | 靜態估價（單一數字） | 被動比較「校 A vs 校 B」 | **主動反事實最佳化（Counterfactual Rescue Engine）**：為同一夢想校系找出最省錢的可行組合 |
| **當方案不可行（`no-plan`）時** | 只顯示警告 | 無法自動化給出精確解方 | **自動執行二分搜尋（Binary Search）**，即時算出「讓方案起死回生的精確最低獎學金額度」與「零私貸門檻」 |
| **路徑多樣性** | 僅預設 4 年校內住宿 | 固定 4 年方案並列 | **6 大結構槓桿即時並算**：基準 4 年、住宿套利、3 年加速畢業、策略打工（含每 $1 省息乘數）、2+2 社區大學轉學（真實串接 `preexisting_debt`）、同州公立基準 |
| **風險壓力測試** | 無 | 無 | **即時衝擊壓力測試（Shock Stress-Test）**：起薪 -15% 景氣衰退、延畢至第 5 年、家庭支援縮水，驗證路徑韌性 |
| **都會生活與行動輸出** | 僅看月繳金額 | 缺乏社群與申訴行動 | 視覺化 **畢業後真實都會月薪水桶（稅＋都會房租基本生活費＋學貸＝真實每月餘裕）** ＋ **一鍵生成數據化 Financial Aid Appeal 申訴函** ＋ **每張卡片附官方加密簽章 GradBuddy 連結** |

---

## 4. 評審奪分對齊策略（100 分＋GradBuddy 雙軌）

1. **Creativity（20/20）**：
   - 首創把「學貸試算」轉化為 **「可行性救援與柏拉圖前緣最佳化工作台」**，直接呼應 GradBuddy 官方工作坊 *"Packing Your Knapsack for College: Big Life Decisions as Optimization Problems"*，卻在產品層面做出全新互動體驗（二分搜尋獎學金門檻＋槓桿省息乘數＋2+2 轉學模擬）。
2. **Functionality（20/20）**：
   - 免註冊、零假資料、開頁即用。內建 **3 組真實美國大學學生典型劇本（一鍵體驗）**（含一組會觸發真實 `no-plan` 並被即時救援的經典外州名校案例），同時支援評審自由搜尋全美 **6,000+ 所真實大學**與各校真實科系！
3. **Technical Implementation（20/20）**：
   - 深度原生串接 `https://plan.gradbuddy.io` 全套端點（`/v1/colleges`、`/v1/colleges/{id}`、`/v1/colleges/{id}/majors`、`/v1/plan`），遵守官方 `partner: "fulcrum-cosmohacks"` 規範、ETag 快取與 `Estimated Financial Aid & Scholarships` 疊加規則。
   - 針對官方求解器 `workers: 2` 與超時防護，實作 **伺服器端有界併發佇列（Bounded Concurrency Pool）＋ SHA-256 請求記憶化快取（Memoization）＋ 503/429 指數退避重試**。
   - 在伺服器端實作 **Bounded Binary Search Feasibility Solver**（最多 5–6 次收斂至 ±$250/yr 精度），精準定位「可行性門檻」與「零私貸門檻」。
4. **Impact and Theme Fit（20/20，Tie-breaker 關鍵）**：
   - 同時解決個人升學財務決策（GradBuddy 核心）與教育資源平權／社區輔導工具（Student & Community Life 核心）：一鍵匯出 **Financial Aid Appeal Brief** 與 **Counselor / Family Shareable Report**，讓第一代大學生家庭無需付費顧問也能做出百萬台幣等級的理性決策。
5. **Presentation（20/20）**：
   - 採用 **編輯級財經報刊 × 建築製圖桌美學（Editorial Financial Studio）**：溫潤象牙紙底（`#F7F5F0`）、深石板墨字（`#141B24`）、可行性翡翠綠（`#0F766E`）、私貸警戒赤陶橘（`#C2410C`）與經典襯線數字排版（Serif Display + Tabular Sans/Mono），徹底擺脫 AI 紫色漸層套版感，讓評審第一眼就記住。

---

## 5. 技術選型與系統架構

### 5.1 技術棧
- **前端框架**：**Next.js 15 (App Router) + React 19 + TypeScript (Strict Mode)**
- **樣式與設計系統**：**Tailwind CSS v4** + 專屬 Design Tokens（Editorial Warm Ivory / Ink / Emerald / Terracotta）+ Google Fonts（`Fraunces` 標題襯線、`Plus Jakarta Sans` UI 內文、`JetBrains Mono` 財務等寬數字）
- **資料視覺化**：**Recharts**（客製化 2D 柏拉圖前緣散佈圖、逐月還款餘額與利息堆疊面積圖、都會薪資現金流水桶圖）＋ 輕量 SVG 槓桿儀表
- **後端與 API 層**：Next.js Route Handlers（Node.js Runtime）作為 GradBuddy Plan API 智慧編排代理層
  - `GET /api/colleges`：伺服器端快取（ETag + 24 小時記憶體快取）6,000+ 所美國大學，提供毫秒級關鍵字／縮寫（MIT, UCLA, UT, NYU 等）／州別模糊搜尋
  - `GET /api/colleges/[unitId]`：取得該校定價支援的住宿方案（`housings`）與各學位真實科系及 2031 預估起薪（`majors`）
  - `POST /api/optimize`：核心多路徑編排引擎，執行 6 大結構槓桿平行求解（嚴控併發數 ≤ 2 保護求解器，並回傳即時進度／快取命中）
  - `POST /api/breakeven`：二分搜尋獎學金門檻求解器（保留官方原始補助列，自動搜尋「可行性門檻」與「零私貸門檻」）
  - `POST /api/stress-test`：即時衝擊壓力測試端點（起薪跌幅、延畢年數、家庭支持變動）
- **部署平台**：**Vercel**（全球邊緣網路＋正式公開 HTTPS 網址，評審零設定直接點開操作）

### 5.2 系統架構圖
```mermaid
flowchart LR
    U["Student / Family / Counselor<br/>(Browser UI)"] --> UI["Next.js App Router<br/>Editorial Rescue Studio"]
    UI --> API_C["GET /api/colleges<br/>Fuzzy Search + ETag Cache"]
    UI --> API_O["POST /api/optimize<br/>6-Lever Strategy Orchestrator"]
    UI --> API_B["POST /api/breakeven<br/>Binary Search Frontier Solver"]
    UI --> API_S["POST /api/stress-test<br/>Recession & 5th-Year Shock Engine"]

    API_C --> Q["Bounded Concurrency Queue (max=2)<br/>+ SHA-256 Plan Cache + Retry"]
    API_O --> Q
    API_B --> Q
    API_S --> Q

    Q --> GB["Live GradBuddy Plan API<br/>https://plan.gradbuddy.io<br/>(HiGHS WASM MILP/LP Solver)"]
    GB --> Q
    Q --> OUT["Pareto Frontier + Amortization Curves<br/>+ Metro Living-Wage Buffer<br/>+ Signed GradBuddy Links<br/>+ Financial Aid Appeal Brief"]
```

---

## 6. 功能規劃與開發優先順序

### 6.1 MVP 必做功能（P0 — 缺一不可）
1. **首屏即時價值主張與快速啟動列**：清晰的評審導引，提供 **3 個一鍵預設真實案例**（例如：*① 外州夢想校不可行救援*、*② 私立名校零私貸最佳化*、*③ 社區大學 2+2 轉學逆轉*），同時支援 6,000+ 所全美大學與真實科系自由搜尋。
2. **6 大結構槓桿多路徑即時最佳化工作台**：
   - *Baseline（原案 4 年）*
   - *Housing Arbitrage（校外／住家住宿切換，自動讀取該校有效住宿定價）*
   - *3-Year Fast-Track（AP／暑修 3 年畢業，`graduation_time: 3`）*
   - *Strategic Campus Work（學期打工＋暑期實習，自動呈現「每賺 $1 省下 $X 還款」的真實省息乘數）*
   - *2+2 Community College Transfer（自動配對同州公立社區大學 2 年副學士成本＋轉入目標大學完成後 2 年，`graduation_time: 2` 搭配真實承接貸款）*
   - *In-State Public Flagship Benchmark（自動配對同州開辦相同科系的公立大學基準）*
3. **互動式 2D 柏拉圖前緣圖（Pareto Frontier）＋ 路徑深度檢視面板**：
   - 橫軸「還清所需年數」、縱軸「總還款金額」、顏色區分「無需貸款／可行／不可行」，點選任一節點立即切換下方詳細財務拆解。
   - **逐月還款餘額與本息曲線圖**（直接繪製 GradBuddy 回傳的真實 `monthly_balances` / `total_monthly_payments`），並與「只繳最低金額（`minimum`）」直接對比省下多少萬元利息。
4. **獎學金損益兩平二分搜尋求解器（Scholarship Break-Even Finder）**：
   - 一鍵啟動即時二分搜尋，視覺化展示每輪收斂過程，精準產出「轉為可行門檻（Feasibility Threshold）」與「消除私貸門檻（Zero-Private-Loan Threshold）」。
5. **都會生活費現實檢核（Post-Grad Metro Reality Check）**：
   - 善用 GradBuddy `payment_limit.living_metro`、`practical_share` 與 `starting_income`，呈現畢業第一年每月薪資的真實流向（稅負與當地基本生活費 vs. 學貸月繳 vs. 每月真實可支配餘裕）。
6. **每張路徑皆附官方加密簽章 GradBuddy 連結（`link.url`）＋ 數據化 Financial Aid Appeal 申訴函一鍵生成與複製／列印**。
7. **完整系統健壯性**：真實 Loading 骨架與求解進度、Empty / Error 友善提示、超時保護與單一路徑重試、桌面優先且完整 RWD 響應式支援。

### 6.2 加分亮點功能（P1 — 高投資報酬率）
1. **衝擊壓力測試面板（Shock Stress-Tester）**：讓評審親手拖動滑桿測試「畢業遇景氣衰退起薪 -15%」、「延畢成第 5 年（`graduation_time: 5`）」、「聯邦還款計畫切換（Standard vs. RAP / Forgiveness）」，即時重算並顯示方案是否仍存活（Resilience Badge）。
2. **相鄰高回報科系雷達（Adjacent Major Pay Radar）**：在同一所大學的 `GET /v1/colleges/{id}/majors` 中，自動篩出同領域或相近高起薪科系對照，展示科系選擇對學貸可行性的槓桿效果。
3. **可分享 URL 狀態保存與輔導員列印視圖（Counselor Print Blueprint）**：將非敏感設定編碼進 URL Query，方便輔導老師與家長直接開啟同組比較結果。

### 6.3 開發執行順序
1. **Step 1**：初始化 Next.js + Tailwind v4 + TypeScript 專案，建立專屬 Editorial Design Tokens 與字體系統。
2. **Step 2**：實作後端 GradBuddy API 客戶端、有界併發佇列、ETag 大學快取與核心演算法（6 槓桿編排、2+2 轉學配對、二分搜尋損益兩平）。
3. **Step 3**：實作首屏英雄區、預設案例切換器、全美大學／科系智慧搜尋列、6 路徑卡片與互動柏拉圖前緣圖。
4. **Step 4**：實作單一路徑深度儀表板（逐月還款曲線、都會生活現金流、衝擊壓力測試、相鄰科系雷達、Financial Aid Appeal 申訴函＋簽章連結）。
5. **Step 5**：執行 `npm run build` / Lint / 單元驗證、部署公開線上版本，並以真實瀏覽器全流程操作與多解析度檢驗。

---

## 7. 最終展示影片最佳操作動線（預計 150 秒，嚴守 120–180 秒紅線）

| 時段 | 秒數 | 畫面內容與旁白重點（全英文配音＋英文字幕） |
|---|---|---|
| **0:00 – 0:15** | 15s | **【強制宣告＋品牌與痛點】** 開頭第一句宣告 `"Hi judges! This is our submission for the College+ Division of Cosmo Hacks 2026..."`。呈現 Fulcrum 精練編輯級首頁，直指痛點：多數學生拿到夢想校系錄取單，算出來卻是 `Infeasible` 或背上沉重私貸，沒人告訴他們該如何翻盤。 |
| **0:15 – 0:45** | 30s | **【實機操作 1：一鍵救援「不可行」夢想校】** 點選真實外州夢想大學案例（如外州學生申請頂尖校系，原案觸發高私貸／`no-plan` 警戒），即時跑出 6 大結構槓桿結果，清楚對比 Baseline 與 2+2 轉學、3 年加速、住家／校外住宿、策略打工的總還款差距（動輒省下 $30k–$70k+ 與縮短數年還債期）。 |
| **0:45 – 1:15** | 30s | **【實機操作 2：柏拉圖前緣＋獎學金二分搜尋】** 互動點擊 2D 柏拉圖前緣圖節點切換分析；啟動 **Scholarship Break-Even Finder**，親眼見證演算法即時收斂出「轉為可行」與「消除全部私貸」的精準獎學金金額。 |
| **1:15 – 1:45** | 30s | **【實機操作 3：都會生活現實檢核＋衝擊壓力測試】** 展示畢業後當地都會月薪分配（稅與基本生活費 vs 學貸 vs 每月餘裕），拖動滑桿測試「起薪 -15% 衰退」與「延畢第 5 年」，即時重新呼叫 GradBuddy HiGHS 求解器驗證路徑韌性。 |
| **1:45 – 2:10** | 25s | **【實機操作 4：自由搜尋全美大學＋社群行動輸出】** 展示即時搜尋全美 6,000+ 大學與真實科系，一鍵生成數據化 **Financial Aid Appeal 申訴函**，並點擊任一路徑的 **官方簽章 GradBuddy 連結** 驗證開啟真實方案。 |
| **2:10 – 2:30** | 20s | **【技術架構亮點＋收尾】** 簡潔總結 Live GradBuddy HiGHS API、有界併發編排與二分搜尋演算法如何協助第一代大學生與校園輔導社群，收於 Fulcrum 品牌主畫面。 |
