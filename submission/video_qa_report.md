# Cosmo Hacks 2026 — 第三階段 v3.0 影片規格與品質驗收報告（Video QA Report）

> **產品名稱**：**Fulcrum v3.0** — *College Affordability Rescue, Local PDF Award-Letter Auditor & Undermatching Optimizer*  
> **參賽組別**：**College+ Division**（Cosmo Hacks 2026）  
> **產出與驗收日期**：2026/12/27  

---

## 1. 媒體規格檢核（FFmpeg 串流探測實測結果）

```text
File:       submission/demo.mp4
Size:       17.64 MB
Duration:   00:02:31.10 (151.10 seconds)
Bitrate:    979 kb/s overall (+faststart enabled for instant web streaming)
Video:      h264 (High) (avc1 / 0x31637661), yuv420p(progressive),
            1920x1080 [SAR 1:1 DAR 16:9], 786 kb/s, 30 fps, 30 tbr
Audio:      aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 183 kb/s
```

### 官方與規範合規矩陣
| 檢核項目 | 規格要求 | v3.0 實測結果 | 驗收判定 |
|---|---|---|---|
| **真實瀏覽器實錄紅線** | 嚴禁靜態簡報／AI 假畫面，須實錄真實運作網站 | 100% 真實 Chrome（Playwright 1920×1080）操作 Fulcrum v3.0 並即時呼叫活體 `plan.gradbuddy.io`（含現場 PDF 本地端解析） | **PASS** |
| **強制開頭組別宣告** | 前 5 秒內須口頭宣告 `College+ Division` | `00:00:00.50 – 00:00:04.20` 清晰口頭宣告 `"Hi judges! This is our submission for the College+ Division of Cosmo Hacks 2026."` 且同步燒錄字幕 | **PASS** |
| **官方影片長度紅線** | **嚴格限 2–3 分鐘（120–180 秒）** | **151.10 秒（2 分 31.10 秒）**，精準落於 120–180 秒區間正中央 | **PASS** |
| **解析度與長寬比** | `1920×1080`、`16:9` | `1920×1080`（SAR 1:1, DAR 16:9），無黑邊、無拉伸 | **PASS** |
| **幀率與影像編碼** | `30 FPS`、`MP4 (H.264 / yuv420p)` | `30 fps`、`h264 (High)`、`yuv420p(progressive)` | **PASS** |
| **音訊與響度品質** | `AAC 48 kHz`、自然英文旁白、無爆音 | Microsoft Neural TTS（`en-US-AndrewNeural`, `+11%`）經 EBU R128 `loudnorm=I=-16:TP=-1.5` 標準化，`AAC 48000 Hz stereo 183 kb/s` | **PASS** |
| **字幕一致與燒錄** | 與旁白完全一致，同時燒錄與獨立輸出 `.srt` | 49 條精準時間軸字幕以普魯士深藍半透明底框燒錄於 `demo.mp4`，並獨立輸出 `submission/subtitles.srt` | **PASS** |
| **獨立設計封面圖** | `1920×1080` `16:9` 獨立視覺設計（禁止截影片） | 獨立向量繪製之 v3.0 品牌封面 `submission/cover.png`（`Local PDF Audit: Trap Radar` / `Undermatching: Gem Scan` / `±$250/yr`） | **PASS** |

---

## 2. v3.0 抽幀目視覆驗摘要（全 6 關鍵畫面通過）

| 時間戳 | 畫面實況確認 | 畫質／字幕／同步檢查 |
|---|---|---|
| `00:03` | 無雜亂游標首屏：Purdue CS 救援總結、4 組預設（含 `Grad School Master's ROI`）、`$1.86M` 10 年淨資產與 `College+ Division` 開頭字幕 | 無黑邊、無裁切、字體銳利 |
| `00:38` | 7 槓桿矩陣＋翡翠綠虛線 Pareto 前緣＋多目標二分搜尋 7 步收斂表（`Target` 高亮 `+$4,000`） | 零捲動裁切、無重疊 |
| `01:02` | **5 校 Undermatching Rescue**（Princeton `$0 / $2.19M`、Stanford `$0 / $2.07M`、Rice `$0 / $1.03M`）＋下方多校對決擂台（Purdue Custom Knapsack vs. Princeton 雙冠軍） | 視覺衝擊力與差異化極強 |
| `01:28` | **MIT 碩士 CS**（`Dream-School Stacked Knapsack` 省下 `$212,827`）＋本金 vs. 複利利息拖累條＋GradBuddy 3 種還款策略對照 | 完美切合 College+ 大學與碩博士生組 |
| `02:00` | **瀏覽器本地端 PDF 上傳解析實況**（`Extracted locally in browser (zero upload)`）揭露 `$24,000` 偽裝貸款與真實淨價 `$44,574/yr`，並呈現 Work-Study `$1 earned saves $2.39` 乘數 | 100% 真實端對端 PDF 解析 |
| `02:28` | 俐落清晰結尾畫面與品牌結語字幕 | 音畫同步、無爆音、無殘影 |

---

## 3. 建議命名與提交檢核清單

- **GitHub Repository**：`https://github.com/eiekfw/fulcrum-college-optimizer`（v3.0 最新版已同步）
- **Vercel Live Demo**：`https://fulcrum-college-optimizer.vercel.app`（`READY`，公開免登入）
- **建議 YouTube 展示影片標題（v3.0）**：
  1. `Fulcrum — College Affordability Rescue, Local PDF Award Auditor & Undermatching Optimizer | Cosmo Hacks 2026 (College+)`
  2. `Fulcrum v3: Local PDF Trap Audit, Undermatching Gem Scanner & 7-Lever Knapsack | Cosmo Hacks 2026 (College+)`
- **集中提交清單（`submission/`）**：
  - [x] `submission/demo.mp4`（151.10s v3.0 實機錄影＋燒錄字幕）
  - [x] `submission/cover.png`（1920×1080 v3.0 獨立品牌封面）
  - [x] `submission/subtitles.srt`（49 條 v3.0 獨立英文字幕）
  - [x] `submission/voiceover_script.md`（完整 v3.0 英文配音稿）
  - [x] `submission/devpost_submission_form.md`（完整 v3.0 Devpost 英文 Markdown 提交文案）
  - [x] `submission/video_qa_report.md`（本 v3.0 QA 檢核報告）
