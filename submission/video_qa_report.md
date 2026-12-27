# Cosmo Hacks 2026 — 第三階段 v2.0 影片規格與品質驗收報告（Video QA Report）

> **產品名稱**：**Fulcrum v2.0** — *College Affordability Rescue & Multi-Pathway Optimization Studio*  
> **參賽組別**：**College+ Division**（Cosmo Hacks 2026）  
> **產出與驗收日期**：2026/12/27  

---

## 1. 媒體規格檢核（FFmpeg 串流探測實測結果）

對最終提交檔 `submission/demo.mp4`（v2.0 完整功能實錄版）執行串流檢核，實測數據如下：

```text
File:       submission/demo.mp4
Size:       20.05 MB
Duration:   00:02:46.27 (166.27 seconds)
Bitrate:    1011 kb/s overall (+faststart enabled for instant web streaming)
Video:      h264 (High) (avc1 / 0x31637661), yuv420p(progressive),
            1920x1080 [SAR 1:1 DAR 16:9], 819 kb/s, 30 fps, 30 tbr
Audio:      aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 182 kb/s
```

### 官方與規範合規矩陣
| 檢核項目 | 規格要求 | v2.0 實測結果 | 驗收判定 |
|---|---|---|---|
| **真實瀏覽器實錄紅線** | 嚴禁靜態簡報／AI 假畫面，須實錄真實運作網站 | 100% 由真實 Chrome（Playwright 1920×1080）操作運作中的 Fulcrum v2.0 並即時呼叫活體 `plan.gradbuddy.io` | **PASS** |
| **強制開頭組別宣告** | 前 5 秒內須口頭宣告 `College+ Division` | `00:00:00.50 – 00:00:04.20` 清晰宣告 `"Hi judges! This is our submission for the College+ Division of Cosmo Hacks 2026."` 且同步燒錄字幕 | **PASS** |
| **官方影片長度紅線** | **嚴格限 2–3 分鐘（120–180 秒）** | **166.27 秒（2 分 46.27 秒）**，完美落於 120–180 秒安全區間 | **PASS** |
| **解析度與長寬比** | `1920×1080`、`16:9`（SAR 1:1 DAR 16:9） | `1920×1080`（SAR 1:1, DAR 16:9），無黑邊、無拉伸 | **PASS** |
| **幀率與影像編碼** | `30 FPS`、`MP4 (H.264 / yuv420p)` | `30 fps`、`h264 (High)`、`yuv420p(progressive)` | **PASS** |
| **音訊與響度品質** | `AAC 48 kHz`、自然英文旁白、無爆音 | Microsoft Neural TTS（`en-US-AndrewNeural`, `+10%`）經 EBU R128 `loudnorm=I=-16:TP=-1.5` 標準化，`AAC 48000 Hz stereo 182 kb/s` | **PASS** |
| **字幕一致與燒錄** | 與旁白完全一致，同時燒錄與獨立輸出 `.srt` | 53 條精準時間軸字幕以普魯士深藍半透明底框燒錄於 `demo.mp4`，並獨立輸出 `submission/subtitles.srt` | **PASS** |
| **獨立設計封面圖** | `1920×1080` `16:9` 獨立視覺設計（禁止截影片） | 獨立向量繪製之 v2.0 品牌封面 `submission/cover.png`（含 `7 Levers` / `Trap Radar` / `±$250/yr` 與單行底部規格列） | **PASS** |

---

## 2. v2.0 抽幀目視覆驗摘要（全 6 關鍵畫面通過）

| 時間戳 | 畫面實況確認 | 畫質／字幕／同步檢查 |
|---|---|---|
| `00:03` | 無雜亂游標首屏：Purdue CS 救援總結、`$1.86M` 10 年淨資產 KPI、`$49,575` Sticker vs. Net 與 `College+ Division` 開頭字幕 | 無黑邊、無裁切、字體銳利 |
| `00:30` | 7 槓桿矩陣完整展現含 **`Dream-School Stacked Knapsack`**（`$83,249`、`3.5 yrs`、`$1.25M`）與百萬單位排版 | 數值齊整、焦點清晰 |
| `00:56` | 翡翠綠虛線 Pareto 前緣（`Stacked Dream` 與 `2+2 Transfer` 標籤完美錯開）＋多目標二分搜尋即時運作中 | 即時運算、零重疊 |
| `01:18` | 7 步二分收斂表無捲軸完整展開（`Target` 高亮 `+$4,000`）＋**`Pack your knapsack`** 互動疊加點擊求解 | 介面乾淨、字幕不遮操作 |
| `01:42` | **Multi-Offer 3/3 對決擂台**（`Lowest debt`＋`Top 10-yr ROI` 徽章）＋深度分頁 `Debt payoff` / `10-yr net wealth` 雙圖切換 | 資訊層級清楚、對比強烈 |
| `02:06` | **Award Letter Trap Detector** 劃掉宣稱 `$17,574/yr` 揭露真實 `$44,574/yr` 與 `$24,000` 偽裝貸款陷阱並即時重算 7 槓桿 | 痛點與差異化極度鮮明 |

---

## 3. 建議命名與提交檢核清單

- **GitHub Repository**：`https://github.com/eiekfw/fulcrum-college-optimizer`（已同步 v2.0 最新版）
- **Vercel Live Demo**：`https://fulcrum-college-optimizer.vercel.app`（`READY`，免登入公開訪問）
- **建議 YouTube 展示影片標題（v2.0）**：
  1. `Fulcrum — College Affordability Rescue, Award Letter Auditor & Knapsack Optimizer | Cosmo Hacks 2026 (College+)`
  2. `Fulcrum v2: Exposing Disguised College Loans & Solving 7 Rescue Levers Live | Cosmo Hacks 2026 (College+)`
- **集中提交清單（`submission/`）**：
  - [x] `submission/demo.mp4`（166.27s v2.0 實機錄影＋燒錄字幕）
  - [x] `submission/cover.png`（1920×1080 v2.0 獨立品牌封面）
  - [x] `submission/subtitles.srt`（53 條 v2.0 獨立英文字幕）
  - [x] `submission/voiceover_script.md`（完整 v2.0 英文配音稿）
  - [x] `submission/devpost_submission_form.md`（完整 v2.0 Devpost 英文 Markdown 提交文案）
  - [x] `submission/video_qa_report.md`（本 v2.0 QA 檢核報告）
