---
name: student-stock-data-audit
description: >-
  啟動於使用者要求整理、清理、檢查、分析或視覺化大學生股票／ETF
  模擬投資資料，根據存款與必要支出試算可投資金額，或依公開市場資料產生股票配置與圖表時。若任務只是在詢問即時股價、
  要求買賣推薦、一般理財聊天，或與投資資料無關，請不要啟動。
---

# 股票資料分析與投資配置 Skill

## 用途

將股票／ETF資料轉換成可重算、可追溯的分析成果，包含資料清理、品質檢查、交易與持倉分析、投資預算試算、公開市場資料圖表及自動化報告。本 Skill 不提供即時報價、個人化買賣建議或獲利保證。

## 啟動判定

### 應啟動

使用者同時提出下列任一類需求：

- 整理或清理股票、ETF、交易紀錄、持倉資料。
- 分析投資組合、報酬、成本、集中度或風險。
- 將投資資料製成圖表、CSV、JSON 或自動化報告。
- 根據存款、每月必要支出與風險程度計算投資預算，並把金額分配到指定股票。
- 檢查投資資料的欄位、缺漏值、重複列、格式或計算一致性。
- 使用 TSLA、NVDA、TSM、AMD、INTC 的公開歷史收盤價，分析近一個月每日股價。

### 不應啟動

- 只問某支股票現在該不該買、賣，或要求即時股價。
- 只問一般投資名詞而沒有資料處理或報告任務。
- 與投資資料無關的寫作、翻譯、旅遊或生活問題。

### 啟動證據

展示時至少提供一項可核對證據：平台選用 Skill 的紀錄、讀入 `SKILL.md` 的紀錄、執行 log，或角色 A／B／C 的交接檔案。若平台只能手動指定 Skill，必須標明「手動觸發」，不能宣稱自動啟動成功。

## 輸入契約

最小輸入為 CSV、Excel、JSON，或可轉成表格的文字紀錄。建議欄位：

`trade_id,date,ticker,action,shares,price,sector,source`

- `action` 只能是 `BUY` 或 `SELL`。
- `shares` 與 `price` 必須是非負數；交易金額為 `shares * price`。
- `source` 標示資料來源；本專案的 `data/sample_trades.csv` 是模擬資料。

公開市場資料由 `scripts/update_market_data.ps1` 取得，寫入 `website/market_summary.json`，並同步產生 `website/market_data.js`，讓 `file://` 開啟網站時也能讀取每日資料。

## 角色流程

`使用者需求 → 角色 A 資料整理員 → 角色 B 投資分析與配置員 → 角色 C 報告與圖表員 → 品質閘門 → 最終成果`

### 角色 A：資料整理與品質檢查員

- 輸入：原始 CSV／Excel／JSON。
- 任務：確認欄位、統一日期與數值格式、去除完全重複列、標記缺漏值與無效交易。
- 輸出：`clean_trades.csv`、`quality_report.json`。
- 交接格式：JSON 必須包含 `row_count_before`、`row_count_after`、`invalid_rows`、`warnings`、`clean_file`。

### 角色 B：投資組合分析與配置員

- 輸入：角色 A 的 `clean_trades.csv`。
- 任務：計算各標的買入成本、賣出收入、持倉股數、已實現損益、交易金額占比與標的集中度。
- 若輸入存款、每月必要支出與風險程度：先保留 `3 × monthly_expenses` 緊急預備金，再依風險程度計算可投入金額；用近期波動度反向調整配置比例，並附上公司／產業特性說明。
- 輸出：`portfolio_summary.csv`、`analysis.json`、`allocation_plan.json`。
- 交接格式：JSON 必須包含 `total_buy_value`、`total_sell_value`、`holdings`、`top_concentration`、`assumptions`；配置檔必須包含 `savings`、`monthly_expenses`、`reserve`、`investable_amount`、`risk_level`、`allocations`。

### 角色 C：報告與視覺化自動化員

- 輸入：角色 A 的品質報告與角色 B 的分析結果。
- 任務：產生可核對的摘要、圖表規格與 Markdown 報告；每個數字都要能回溯至輸入欄位。
- 輸出：`final_report.md`、`charts_spec.json`；圖表至少包含各公司獨立的近一月每日收盤股價折線圖（縱軸 USD、橫軸日期日）、年化波動度與參考配置金額。
- 交接格式：報告必須列出資料來源、模擬資料聲明、計算假設、品質警告和限制。

## 品質閘門

只有在以下條件都通過時，才標記 `PASS`：

1. 必要欄位存在。
2. `date` 可解析，`shares` 與 `price` 為非負數。
3. `trade_id` 不重複。
4. 清理前後列數差異可解釋。
5. 投資組合總額等於各列交易金額加總。
6. 報告明確標示資料來源與「模擬資料」限制。
7. 公開市場資料每檔至少有兩個日期與收盤價。

若失敗：停止產出投資結論，輸出 `BLOCKED`、錯誤欄位、列號與修正建議。

## 最終成果格式

- `clean_trades.csv`：清理後資料。
- `quality_report.json`：品質檢查紀錄。
- `portfolio_summary.csv`：依標的彙總。
- `analysis.json`：可重算的分析數字。
- `allocation_plan.json`：緊急預備金、可投入金額、風險程度與各股票參考配置。
- `final_report.md`：含方法、結果、限制與資料來源。
- `charts_spec.json`：圖表標題、欄位、聚合方式。

## 最小可重現範例

使用 `data/sample_trades.csv`。該檔案是自行建立的模擬交易資料，不代表真實市場價格，也不構成投資建議。使用說明與 A／B／C 測試記錄見 `tests/TEST_PLAN.md` 與 `tests/demo_run.md`。

網站展示入口：`website/index.html` 的「投資試算」會示範同一套配置邏輯；配置是資料導向的參考分配，不是個人化買賣建議。

## 作業展示與影片腳本

影片控制在 5 分鐘內，必須讓觀眾看見實際操作畫面、`SKILL.md`、啟動證據、三角色流程及結果。建議時間：

| 時間 | 展示內容 |
|---|---|
| 0:00–0:40 | 主題、資料來源、預期成果 |
| 0:40–1:30 | 開啟 `SKILL.md`，說明啟動與不啟動條件、A／B／C分工 |
| 1:30–3:50 | 實際操作測試 A、B、C，展示啟動判定、交接檔與品質閘門 |
| 3:50–4:30 | 說明成功或失敗原因、修正內容與驗證結果 |
| 4:30–5:00 | 展示網站、每日股價圖、限制與 AI Tutor 使用方式 |

字幕或逐字稿需明確使用 `SKILL.md`、Agent、Trigger、角色 A／B／C、品質閘門等詞，並標示公開資料與模擬資料的差異。影片不得只放投影片，必須錄到實際操作畫面；API Key、帳號與個人資料要遮蔽。
