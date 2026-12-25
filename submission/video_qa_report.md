# Cosmo Hacks 2026 — 第三階段影片規格與品質驗收報告（Video QA Report）

> **產品名稱**：**Fulcrum** — *College Affordability Rescue & Multi-Pathway Optimization Studio*  
> **參賽組別**：**College+ Division**（Cosmo Hacks 2026）  
> **產出與驗收日期**：2026/12/25  

---

## 1. 媒體規格檢核（FFmpeg 串流探測實測結果）

對最終提交檔 `submission/demo.mp4` 執行串流檢核，實測數據如下：

```text
File:       submission/demo.mp4
Size:       14.85 MB (15,572,718 bytes)
Duration:   00:02:35.97 (155.97 seconds)
Bitrate:    798 kb/s overall (+faststart enabled for instant web streaming)
Video:      h264 (High) (avc1 / 0x31637661), yuv420p(progressive),
            1920x1080 [SAR 1:1 DAR 16:9], 608 kb/s, 30 fps, 30 tbr
Audio:      aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 181 kb/s
```

### 官方與規範合規矩陣
| 檢核項目 | 規格要求 | 實測結果 | 驗收判定 |
|---|---|---|---|
| **真實瀏覽器實錄紅線** | 嚴禁靜態簡報／AI 假畫面，須實錄真實運作網站 | 100% 由真實 Chrome（Playwright 1920×1080）操作本地正式伺服器 `http://localhost:3000` 並即時呼叫活體 `plan.gradbuddy.io` | **PASS** |
| **強制開頭組別宣告** | 前 5 秒內須口頭宣告 `College+ Division` | `00:00:00.50 – 00:00:04.20` 清晰口頭宣告 `"Hi judges! This is our submission for the College+ Division of Cosmo Hacks 2026."` 且同步燒錄字幕 | **PASS** |
| **官方影片長度紅線** | **嚴格限 2–3 分鐘（120–180 秒）** | **155.97 秒（2 分 35.97 秒）**，完美落於安全區間正中央 | **PASS** |
| **解析度與長寬比** | `1920×1080`、`16:9`（SAR 1:1 DAR 16:9） | `1920×1080`（SAR 1:1, DAR 16:9），無黑邊、無拉伸 | **PASS** |
| **幀率與影像編碼** | `30 FPS`、`MP4 (H.264 / yuv420p)` | `30 fps`、`h264 (High)`、`yuv420p(progressive)` | **PASS** |
| **音訊與響度品質** | `AAC 48 kHz`、自然英文旁白、無爆音 | Microsoft Neural TTS（`en-US-AndrewNeural`, `+8%`）經 EBU R128 `loudnorm=I=-16:TP=-1.5` 標準化，`AAC 48000 Hz stereo 181 kb/s` | **PASS** |
| **字幕一致與燒錄** | 與旁白完全一致，同時燒錄與獨立輸出 `.srt` | 50 條精準時間軸字幕同時燒錄於 `demo.mp4` 並輸出 `submission/subtitles.srt` | **PASS** |
| **獨立設計封面圖** | `1920×1080` `16:9` 獨立視覺設計（禁止截影片） | 獨立排版繪製之向量品牌封面 `submission/cover.png`（1920×1080, 527 KB） | **PASS** |

---

## 2. 抽幀目視檢查與即時修正紀錄

於封裝過程中抽樣檢視 6 個關鍵時間點（`00:03`、`00:28`、`00:62`、`00:79`、`00:98`、`01:34`）以及獨立封面 `cover.png`，發現並即時修正以下兩項視覺細節：

1. **字幕縮放比例與品牌色碼修正（第一版 → 第二版重出）**
   - **初版目視檢出**：`libass` 預設以 288p 虛擬高度縮放導致 `FontSize=20` 字幕過大，且 ASS 色碼位元序為 ABGR 導致底框偏褐、些微遮及壓力測試卡片下緣。
   - **修正重出**：調整為 `FontSize=12`、`MarginV=12`、ABGR 正確普魯士學院深藍半透明底框（`&H3840230C`），重新封裝後再度抽幀目視覆驗 `00:03`、`00:79`、`00:98` 確認字幕精緻銳利、完全不遮擋操作圖表與數值。
2. **封面圖 Pareto SVG 標籤微調**
   - **初版目視檢出**：`3-Yr Fast-Track` 標籤左端略微貼近綠色曲線。
   - **修正重出**：微調標籤座標留白後重新輸出 `submission/cover.png`，目視覆驗全部節點與文字皆清晰無重疊。

### 6 幀時間軸覆驗摘要
| 時間戳 | 畫面實況確認 | 畫質／字幕／同步檢查 |
|---|---|---|
| `00:03` | 首屏 Purdue CS 救援總結＋開頭 `College+ Division of Cosmo Hacks 2026` 字幕 | 無黑邊、無裁切、字體清晰 |
| `00:28` | 6 大結構槓桿矩陣完整呈現（Baseline Infeasible 對比 4 條綠色可行路徑） | 焦點游標清楚、數值對齊銳利 |
| `00:62` | Pareto 散佈圖 4 點分佈＋Break-Even 二分搜尋收斂至 `$4,000/yr` 與 7 步軌跡 | 真實即時求解畫面、無重疊 |
| `00:79` | 切換至 `2+2 Community College Transfer` 檢視 Optimal vs. Minimum 曲線與貸款堆疊 | 圖表與字幕分區明確 |
| `00:98` | Metro Reality 月薪條＋`-15%` 衰退衝擊壓力測試即時回傳 `Verdict: Survives, but stretched` | 關鍵數據與判決完全可見 |
| `01:34` | 切換 Minnesota 預設案顯示 `Commute From Home ($0)` 與 `Leverage: $1 earned saves $1.68`＋即時搜尋 `UCLA` 下拉清單 | 互動清晰流暢、音畫同步 |

---

## 3. 集中提交清單最終總勾選（`submission/`）

- [x] `submission/demo.mp4` — 正式 1920×1080 / 30 FPS / H.264 / AAC 48 kHz / 155.97 秒實機操作展示影片（含開頭 College+ Division 宣告與燒錄英文字幕）
- [x] `submission/cover.png` — 獨立設計 1920×1080 16:9 品牌封面圖
- [x] `submission/subtitles.srt` — 50 條精準對齊獨立英文字幕檔
- [x] `submission/voiceover_script.md` — 完整英文配音稿與分鏡對照
- [x] `submission/video_qa_report.md` — 本媒體規格與抽幀驗收報告

### 賽前提交上線最後 3 個手動確認提醒
1. **GitHub & Vercel 公開部署**：將本專案推上公開 GitHub Repository（Commit 日期已全數落於 2026/12/19–2027/01/18 賽程內）並連結 Vercel 取得免登入公開 Live Demo URL（零環境變數需求）。
2. **YouTube / Vimeo 上傳**：將 `submission/demo.mp4` 上傳設為 Public 或 Unlisted，並可同步掛載 `submission/subtitles.srt` 與 `submission/cover.png` 作為縮圖。
3. **Devpost & Discord 合規紅線**：確認已加入 Cosmo Hacks 官方 Discord、Devpost 問卷已選填 **`Division = College+`** 與 **`Country = Taiwan`**，並在 Devpost 專案頁貼入 `README.md` 中的英文簡介與 AI 工具誠實揭露說明。
