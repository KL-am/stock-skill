# 股票資料分析與投資配置 Skill

## 重現方式

1. 閱讀根目錄的 `SKILL.md`。
2. 使用 `data/sample_trades.csv` 作為最小輸入。
3. 執行 `python run_pipeline.py`。
4. 檢查 `outputs/` 中的六個產出檔。
5. 依 `tests/TEST_PLAN.md` 執行測試 A、B、C；使用 `tests/demo_run.md` 展示一次完整的三角色流程與啟動證據。
6. 依 `tests/VIDEO_SCRIPT.md` 錄製 5 分鐘內的實際操作解說影片。

## 資料聲明

範例資料是自行建立的模擬資料，不代表真實市場價格或投資建議。此 Skill 只做資料處理與可驗證的統計摘要，不預測股價。

## 產出檔案

`clean_trades.csv`、`quality_report.json`、`portfolio_summary.csv`、`analysis.json`、`final_report.md`、`charts_spec.json`。

Skill 也支援以存款、每月必要支出與風險程度試算可投資金額，並由角色 B 產生 `allocation_plan.json`，由角色 C 產生配置金額與市場資料圖表。網站會分別顯示五檔股票近一個月每日收盤價折線圖，縱軸為 USD、橫軸為日期日。

## 更新近一個月股票資料

執行 `powershell -ExecutionPolicy Bypass -File .\scripts\update_market_data.ps1`，或雙擊 `scripts/update_market_data.cmd`。腳本會更新網站使用的 `website/market_summary.json` 與 `website/market_data.js`；更新完成後重新整理 `website/index.html`。詳細說明見 `scripts/UPDATE_README.md`。

## 作業展示提醒

影片控制在 6 分鐘內，必須錄到實際操作畫面。請展示 `SKILL.md`、啟動證據、A→B→C完整流程、品質閘門與網站結果。若是手動指定 Skill，請明確說明，不能把手動觸發當成自動啟動成功。

