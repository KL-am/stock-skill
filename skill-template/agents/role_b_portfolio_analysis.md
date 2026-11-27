# 角色 B：投資組合分析與配置員

## 輸入

角色 A 的 `clean_trades.csv` 與品質報告。

## 處理

- 依 `ticker` 彙總 BUY／SELL 股數。
- 計算買入成本、賣出收入與交易金額占比。
- 計算目前持倉股數：`BUY shares - SELL shares`。
- 找出交易金額占比最高的標的。
- 明確寫出「未提供期末市價，因此不計算未實現損益」。
- 如果輸入存款、每月必要支出與風險程度：保留三個月必要支出，計算可投入金額；依近期年化波動度反向調整股票權重，再加入公司／產業特性作為說明。

## 輸出

`portfolio_summary.csv`、`analysis.json` 與 `allocation_plan.json`。
