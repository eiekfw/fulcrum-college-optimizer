# Cosmo Hacks 2026 — 第二階段設計、開發與實機驗收報告

> **產品名稱**：**Fulcrum** — *College Affordability Rescue & Multi-Pathway Optimization Studio*  
> **目標對象**：Cosmo Hacks 2026 國際評審（**College+ Division** 主組別＋**GradBuddy 專題獎**），介面與文件採全英文專業呈現  
> **開發與驗證日期**：2026/12/25  

---

## 1. 專屬視覺設計系統（反套版・Precision Swiss Ledger 美學）

刻意避開預設 AI 紫色漸層、深黑霓虹卡片與過度氾濫的暖米色＋赤陶色套版，為 Fulcrum 打造「**瑞士精密帳冊 × 大學建築藍圖（Precision Swiss Ledger × Collegiate Blueprint）**」專屬視覺語言：

### 1.1 色票與語意 Token（`src/app/globals.css`）
| Token | 色碼 | 用途與無障礙對比 |
|---|---|---|
| `--bg-canvas` | `#F8FAFC` | 清爽雪白畫布底色，降低長時間數據判讀疲勞 |
| `--bg-surface` | `#FFFFFF` | 核心帳冊卡片與工作台容器表面 |
| `--ink-primary` | `#0C2340` | 普魯士學院深藍（主要標題、品牌徽章與主要按鈕，對比度 > 14:1） |
| `--ink-secondary` | `#475569` | 冷岩灰次要說明文字（對比度 > 6.5:1） |
| `--accent-signal` | `#1D4ED8` | 精準鈷藍（互動選取態、主要圖表折線、二分搜尋觸發鍵） |
| `--status-feasible` | `#047857` | 翡翠松綠（Feasible / Debt-Free / 柏拉圖最佳節點 / 省息收益） |
| `--status-caution` | `#B45309` | 琥珀警示（高利私貸金額標記與壓力測試緊繃態） |
| `--status-infeasible` | `#B91C1C` | 朱砂紅（`no-plan` 不可行警示與破局狀態，皆搭配圖示與文字，不單靠色彩） |
| `--border-hairline` | `#DBE4EF` | 細線結構分隔，用排版層級而非厚重陰影建立資訊秩序 |

### 1.2 字體排版與現代網頁標準
- **介面與標題字體**：`Plus Jakarta Sans`（清晰俐落的現代幾何人文無襯線，全站採 Sentence Case，無濫用全大寫追蹤字距眉標）。
- **財務數據字體**：`IBM Plex Mono` 搭配 `font-variant-numeric: tabular-nums`，確保所有金額、百分比、年份縱向對齊不跳動。
- **Modern Web Guidance 合規實作**：
  - 說明視窗採用原生 `<dialog>` + `showModal()`、`overscroll-behavior: contain` 捲動鎖定與 Safari Light-Dismiss 漸進降級，無多餘 `role="dialog"` / `aria-modal`。
  - 6 槓桿對照表採用語意化 `<table>` / `<caption>` / `<th scope="col|row">` 與鍵盤可捲動 `tabIndex={0}` `role="region"` 容器。
  - 表單控制項全面使用可視 `<label htmlFor>`、`inputMode="numeric"`、3 選 1 單選住宿採可視 Radio 群組，並完整支援 `prefers-reduced-motion` 與高對比 `:focus-visible`。

---

## 2. 頁面架構與核心功能實作

採 **桌面雙欄工作台（Sticky 336px 左側參數軌 ＋ 右側即時分析畫布）** 並向下優雅收合為單欄 RWD：

1. **左側學生參數控制軌（`src/components/ProfileSidebar.tsx`）**
   - 內建 **3 組一鍵真實案例**：
     - *Out-of-State CS Rescue*（Purdue CS, IL 學生, $95k 家戶所得, $15k/yr 家庭支持 — 基準真實觸發 `no-plan`，同步由 4 條槓桿成功救援！）
     - *Eliminate Private Debt*（University of Minnesota Economics, MN — 基準背負 $22,294 高利私貸，展示住家通勤零負債與 Work-Study 省息乘數）
     - *Pre-Med Biology Transfer*（UC Berkeley Biology, TX — 展示灣區高生活費上限壓縮效應）
   - **全美 6,000+ 所大學即時搜尋**（`GET /api/colleges`）：支援縮寫（MIT, UCLA, UIUC, UMich, UT Austin 等）、IPEDS ID 與城市州別模糊檢索。
   - **該校真實科系與 2031 預估起薪清單**（`GET /api/colleges/[unitId]`）。
2. **首屏救援總結條（`src/components/FulcrumStudio.tsx`）**
   - 立即點出基準可行性狀態、最佳救援路徑、總省下金額與即時求解器遙測（Live calls / Cache hits / 耗時）。
3. **6 大結構槓桿路徑矩陣（`src/components/PathwayMatrix.tsx`）**
   - 平行呈現 Baseline、Housing Arbitrage、3-Year Fast-Track、Strategic Work-Study（含每賺 $1 省息乘數）、2+2 Community College Transfer（真實二階段求解並帶入 `preexisting_debt`）、In-State Public Flagship Benchmark。
   - 每列均標示 Pareto Optimal 標籤與**官方加密簽章 GradBuddy 連結**。
4. **視覺雙欄：2D 柏拉圖前緣圖 ＋ 獎學金損益兩平二分搜尋實驗室**
   - `ParetoFrontierChart.tsx`：橫軸還清年數、縱軸總還款額，點擊任一可行節點即時切換下方深度分析。
   - `BreakEvenPanel.tsx`：呼叫 `POST /api/breakeven` 執行有界二分搜尋（保留 GradBuddy 原生補助列），視覺化呈現每輪收斂軌跡與精準門檻（如 Purdue CS 僅需 `+$4,000/yr` 即可由 Infeasible 轉為 Feasible！）。
5. **路徑深度分析四分頁工作台（`src/components/PathwayDeepDive.tsx`）**
   - **Amortization & costs**：Recharts 面積曲線對比「最佳還款 vs. 只繳最低金額」、貸款堆疊比例條、逐年學費／補助／貸款帳冊。
   - **Metro reality & stress test**：依 GradBuddy `payment_limit.living_metro` 視覺化畢業首年月薪分配（稅與當地生活費 vs. 學貸 vs. 每月餘裕），搭配互動滑桿即時呼叫 `POST /api/stress-test` 測試起薪衝擊（-25%～+15%）、延畢至第 5 年、家庭支援縮水與聯邦還款方案（Standard / RAP / RAP Forgiveness）。
   - **Adjacent major radar**：列出該校其他真實科系起薪差異，一鍵點擊切換模擬。
   - **Aid appeal & counselor brief**：自動代入真實首年總費用（COA）、同州基準與二分搜尋門檻生成專業 Financial Aid Appeal 申訴函，支援一鍵複製與列印版輔導員報告。

---

## 3. 後端與演算法工程設計

| 檔案 | 職責與技術亮點 |
|---|---|
| `src/lib/gradbuddy-client.ts` | 實作 **有界併發佇列（`maxConcurrent = 2`）** 對應 `plan.gradbuddy.io` 真實 `workers: 2` 資源池；內建 SHA-256 請求記憶化快取（LRU 400 筆, 30 分鐘 TTL）、ETag 24 小時全美大學目錄快取、自訂 `User-Agent` 與 `partner: "fulcrum-cosmohacks"` 標記，以及 503/429 自動重試。 |
| `src/lib/optimizer.ts` | 實作 **6 槓桿多路徑編排引擎**、自動配對同州公立社區大學之 **二階段 2+2 轉學求解器**（將前 2 年實際貸款作為 `preexisting_debt` 傳入目標大學後 2 年）、**2D 柏拉圖前緣演算法**、**有界二分搜尋損益兩平求解器（6 次探測收斂至 ±$250/yr）** 與 **即時衝擊壓力測試引擎**。 |
| `src/app/api/*` | 5 支嚴格驗證輸入的 Next.js Route Handlers（`/api/colleges`、`/api/colleges/[unitId]`、`/api/optimize`、`/api/breakeven`、`/api/stress-test`）。 |

---

## 4. 建置與實機瀏覽器測試結果

### 4.1 靜態與建置驗證（全數零錯誤通過）
- `npm run typecheck`（`tsc --noEmit`）：**PASS（0 errors）**
- `npm run lint`（`next lint`）：**PASS（✔ No ESLint warnings or errors）**
- `npm run build`（`next build`）：**PASS（全 5 支動態 API Route 與 `/` 靜態頁面編譯成功）**

### 4.2 真實瀏覽器端對端 QA 驗收（`http://localhost:3000`）
以真實無頭／可視瀏覽器執行兩輪完整操作與多解析度檢驗（`1440×900` 桌面與 `375×812` 手機）：
1. **第一輪 QA 發現並立即修正的 4 個真實問題**：
   - **問題 1（資料缺漏）**：當 Baseline 為 `no-plan`（無 `collegeYears`）時，Appeal 申訴函中的首年總費用顯示為 `$0`。  
     → **解法**：於 `PathwayStrategyResult` 新增 `firstYearCostOfAttendance` 直接萃取 GradBuddy `defaults.costs.total`，複測確認 Purdue CS 正確顯示真實首年總費用 **`$49,575`**。
   - **問題 2（預設案例示範力）**：初始 Michigan CS 外州案僅 1 條路徑可行，柏拉圖圖表僅 1 個點。  
     → **解法**：升級為真實 **Purdue CS（IL 外州, $95k 所得, $15k/yr 家庭支持）**，基準真實 `Infeasible`，但 **3-Year Fast-Track（`$177,467`）、Strategic Work-Study（`$235,303`）、2+2 Transfer（`$98,463`）、In-State UIUC（`$502`）** 4 條路徑同時翻轉為 Feasible，柏拉圖圖表 4 點完整呈現！
   - **問題 3（圖表微裁切）**：柏拉圖散佈圖最上緣節點文字貼近邊界。  
     → **解法**：擴充 Y 軸上限 `1.24×` 留白與 `top: 28` margin，複測確認頂端標籤完全無裁切。
   - **問題 4（鍵盤與行動版微調）**：大學搜尋框改為 `type="text"` 並監聽 `Escape` 關閉下拉清單但不清空已選校名；為 6 槓桿表格首欄加入 `min-w-[230px]` 優化行動版橫向捲動可讀性。
2. **第二輪複測全數通過（0 Console Errors, 0 HTTP 4xx/5xx）**：
   - Purdue CS 6 槓桿 4.0 秒即時完成求解（`7 live / 0 cached`）。
   - Break-Even 二分搜尋 7 步精準收斂至 **`+$4,000/yr`（$16,000 總額）** 即可將 Purdue CS 翻轉為 Feasible。
   - Metro Reality & Live Shock Test、Adjacent Major Radar、Minnesota 預設切換、UCLA 即時搜尋、原生 `<dialog>` 說明窗與 `375×812` 手機零橫向溢位（`scrollWidth <= innerWidth`）全數通過。

### 4.3 公開部署與審查斷點備註
- 本機環境目前未登入 Vercel CLI（亦未設定 GitHub Remote），因此第二階段已完成完整 `next build` 與本地 `http://localhost:3000` 正式模式實機驗收；進入最終提交前，您可授權登入 Vercel / 推送至公開 GitHub Repo 即可一鍵上線取得公開 Live URL（零環境變數需求）。
