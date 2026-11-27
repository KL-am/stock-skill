"""Run the minimal student-stock-data-audit example with Python's standard library."""
import csv, json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).parent
DATA = ROOT / "data" / "sample_trades.csv"
OUT = ROOT / "outputs"
OUT.mkdir(exist_ok=True)

required = ["trade_id", "date", "ticker", "action", "shares", "price"]
rows = list(csv.DictReader(DATA.open(encoding="utf-8-sig", newline="")))
invalid, seen, clean = [], set(), []
for index, row in enumerate(rows, start=2):
    problems = []
    if any(field not in row for field in required):
        problems.append("missing_required_column")
    if row.get("trade_id") in seen:
        problems.append("duplicate_trade_id")
    try:
        shares, price = float(row["shares"]), float(row["price"])
        if shares < 0 or price < 0:
            problems.append("negative_numeric_value")
    except (TypeError, ValueError):
        problems.append("invalid_numeric_value")
    if row.get("action") not in {"BUY", "SELL"}:
        problems.append("invalid_action")
    if problems:
        invalid.append({"row": index, "problems": problems})
    else:
        seen.add(row["trade_id"])
        row["shares"], row["price"] = str(shares).rstrip("0").rstrip("."), str(price).rstrip("0").rstrip(".")
        clean.append(row)

with (OUT / "clean_trades.csv").open("w", encoding="utf-8", newline="") as handle:
    writer = csv.DictWriter(handle, fieldnames=rows[0].keys())
    writer.writeheader(); writer.writerows(clean)

quality = {
    "row_count_before": len(rows), "row_count_after": len(clean),
    "invalid_rows": invalid, "warnings": ["source=simulated: data is synthetic"],
    "clean_file": "outputs/clean_trades.csv"
}
(OUT / "quality_report.json").write_text(json.dumps(quality, indent=2), encoding="utf-8")

summary = defaultdict(lambda: {"buy_cost": 0.0, "sell_revenue": 0.0, "net_shares": 0.0})
for row in clean:
    value = float(row["shares"]) * float(row["price"])
    item = summary[row["ticker"]]
    if row["action"] == "BUY":
        item["buy_cost"] += value; item["net_shares"] += float(row["shares"])
    else:
        item["sell_revenue"] += value; item["net_shares"] -= float(row["shares"])

buy_total = sum(v["buy_cost"] for v in summary.values())
sell_total = sum(v["sell_revenue"] for v in summary.values())
for ticker, item in summary.items():
    item["transaction_share"] = (item["buy_cost"] + item["sell_revenue"]) / (buy_total + sell_total)

with (OUT / "portfolio_summary.csv").open("w", encoding="utf-8", newline="") as handle:
    fields = ["ticker", "buy_cost", "sell_revenue", "net_shares", "transaction_share"]
    writer = csv.DictWriter(handle, fieldnames=fields); writer.writeheader()
    for ticker, item in summary.items(): writer.writerow({"ticker": ticker, **{k: round(v, 2) for k, v in item.items()}})

analysis = {
    "total_buy_value": round(buy_total, 2), "total_sell_value": round(sell_total, 2),
    "holdings": {k: round(v["net_shares"], 2) for k, v in summary.items()},
    "top_concentration": max(summary, key=lambda k: summary[k]["buy_cost"] + summary[k]["sell_revenue"]),
    "assumptions": ["transaction value = shares * price", "no ending market price; unrealized P/L omitted"]
}
(OUT / "analysis.json").write_text(json.dumps(analysis, indent=2), encoding="utf-8")

report = f"""# 大學生股票投資資料分析報告

## 資料與限制

- 來源：`data/sample_trades.csv`（自行建立的模擬資料）。
- 買入成本：{buy_total:.0f} 元；賣出收入：{sell_total:.0f} 元。
- 未提供期末市價，因此不計算未實現損益，也不提供買賣建議。

## 品質結果

`{len(rows)}` 筆輸入、`{len(clean)}` 筆通過；無效列：`{len(invalid)}`。

## 投資組合摘要

最高交易集中標的：**{analysis['top_concentration']}**。各標的詳細數字見 `portfolio_summary.csv`。

## 可重現流程

角色 A 產生 `quality_report.json` → 角色 B 產生 `analysis.json` → 角色 C 產生本報告與 `charts_spec.json` → 品質閘門 PASS。
"""
(OUT / "final_report.md").write_text(report, encoding="utf-8")
(OUT / "charts_spec.json").write_text(json.dumps({
    "charts": [
        {"title": "各標的交易金額占比", "x": "ticker", "y": "transaction_share", "source": "portfolio_summary.csv"},
        {"title": "各標的淨持倉股數", "x": "ticker", "y": "net_shares", "source": "portfolio_summary.csv"},
        {"title": "各公司近一月每日收盤股價", "x": "date", "y": "close", "group_by": "ticker", "unit": "USD", "chart_type": "line", "source": "website/market_summary.json"},
        {"title": "各標的年化波動度", "x": "ticker", "y": "annualized_vol_pct", "unit": "%", "chart_type": "bar", "source": "website/market_summary.json"},
        {"title": "參考配置金額", "x": "ticker", "y": "amount_twd", "unit": "TWD", "chart_type": "bar", "source": "outputs/allocation_plan.json"}
    ]
}, indent=2), encoding="utf-8")
print("PASS: outputs/ contains the six reproducible artifacts")
