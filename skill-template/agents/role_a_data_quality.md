# 角色 A：資料整理與品質檢查員

## 輸入

原始交易表，至少包含 `trade_id,date,ticker,action,shares,price`。

## 處理

1. 檢查必要欄位。
2. 將日期統一為 `YYYY-MM-DD`。
3. 將股數與價格轉成數值。
4. 移除完全重複列，保留錯誤列供追蹤。
5. 計算清理前後筆數與交易金額。

## 輸出

`clean_trades.csv` 與 `quality_report.json`。

## 交接 JSON

```json
{
  "row_count_before": 0,
  "row_count_after": 0,
  "invalid_rows": [],
  "warnings": [],
  "clean_file": "clean_trades.csv"
}
```
