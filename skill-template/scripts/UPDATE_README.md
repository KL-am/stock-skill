# 更新近一個月股票資料

在專案根目錄執行：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\update_market_data.ps1
```

也可以直接雙擊 `update_market_data.cmd`。

腳本會自動下載 TSLA、NVDA、TSM、AMD、INTC 的最近 30 天公開日線資料，計算漲跌幅、區間高低、平均收盤價和年化波動度，並更新 `website/market_summary.json` 與供離線網站使用的 `website/market_data.js`。

網站重新整理後即可看到新的數字。資料來源、更新時間和計算方式會一起寫入 JSON。

## 注意

- 這是歷史資料摘要，不是即時報價，也不是投資建議。
- Yahoo Finance 服務中斷或網路不可用時，腳本會停止並保留原本資料。
- 若要每天自動執行，可在 Windows 工作排程器建立每日工作，動作設定為上述 PowerShell 指令。
- 網站用 `file://` 開啟時，瀏覽器不允許頁面直接執行下載腳本；更新完成後請重新整理網站。
