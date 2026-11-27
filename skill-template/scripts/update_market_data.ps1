param(
  [int]$Days = 30
)

$ErrorActionPreference = 'Stop'
$symbols = @('TSLA','NVDA','TSM','AMD','INTC')
$period2 = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$period1 = [DateTimeOffset]::UtcNow.AddDays(-$Days).ToUnixTimeSeconds()
$records = @()

foreach ($symbol in $symbols) {
  $url = "https://query2.finance.yahoo.com/v8/finance/chart/${symbol}?period1=${period1}&period2=${period2}&interval=1d"
  $response = Invoke-RestMethod -Uri $url -Headers @{ 'User-Agent' = 'Mozilla/5.0' }
  $result = $response.chart.result[0]
  if ($null -eq $result) { throw "No market data returned for $symbol" }

  $closes = @()
  $history = @()
  $timestamps = @($result.timestamp)
  $quoteCloses = @($result.indicators.quote[0].close)
  for ($i = 0; $i -lt $quoteCloses.Count; $i++) {
    if ($null -ne $quoteCloses[$i]) {
      $close = [double]$quoteCloses[$i]
      $closes += $close
      $date = [DateTimeOffset]::FromUnixTimeSeconds([int64]$timestamps[$i]).ToString('yyyy-MM-dd')
      $history += [ordered]@{ date = $date; close = [math]::Round($close, 2) }
    }
  }
  if ($closes.Count -lt 2) { throw "Not enough observations for $symbol" }

  $returns = @()
  for ($i = 1; $i -lt $closes.Count; $i++) { $returns += (($closes[$i] / $closes[$i - 1]) - 1) }
  $mean = ($returns | Measure-Object -Average).Average
  $variance = 0
  foreach ($value in $returns) { $variance += [math]::Pow($value - $mean, 2) }
  $volatility = [math]::Sqrt($variance / ($returns.Count - 1)) * [math]::Sqrt(252)

  $records += [ordered]@{
    ticker = $symbol
    name = @{ TSLA='Tesla'; NVDA='NVIDIA'; TSM='Taiwan Semiconductor ADR'; AMD='Advanced Micro Devices'; INTC='Intel' }[$symbol]
    days = $closes.Count
    start = [math]::Round($closes[0], 2)
    end = [math]::Round($closes[-1], 2)
    change_pct = [math]::Round((($closes[-1] / $closes[0]) - 1) * 100, 2)
    low = [math]::Round(($closes | Measure-Object -Minimum).Minimum, 2)
    high = [math]::Round(($closes | Measure-Object -Maximum).Maximum, 2)
    avg = [math]::Round(($closes | Measure-Object -Average).Average, 2)
    annualized_vol_pct = [math]::Round($volatility * 100, 2)
    history = $history
  }
}

$output = [ordered]@{
  source = 'Yahoo Finance Chart API'
  retrieved_on = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss zzz')
  period_days = $Days
  currency = 'USD'
  method = 'Daily close returns; change = last close / first close - 1; annualized volatility = sample standard deviation × sqrt(252)'
  stocks = $records
}
$destination = Join-Path $PSScriptRoot '..\website\market_summary.json'
$output | ConvertTo-Json -Depth 6 | Set-Content -Path $destination -Encoding utf8
$embeddedDestination = Join-Path $PSScriptRoot '..\website\market_data.js'
$embeddedJson = $output | ConvertTo-Json -Depth 6 -Compress
Set-Content -Path $embeddedDestination -Value ("window.MARKET_DATA = " + $embeddedJson + ";") -Encoding utf8
Write-Host "Updated $destination"
Write-Host "Updated $embeddedDestination"
